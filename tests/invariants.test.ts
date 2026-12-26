import { describe, expect, it } from 'vitest';
import {
  DAILY_COMPLETION_BONUS,
  GameState,
  XRAY_GRID_COST_BASE
} from '../src/engine/GameState';
import {
  ANOMALIES,
  CONSUMABLES,
  DIRECTIVES,
  NIGHTS,
  buildDailyShift,
  createAnomalyMap,
  formatVehicleLabel,
  generateNightEncounters,
  getNightConfig
} from '../src/engine/NightGenerator';
import { detectAnomalies, evaluateDecision, getRadioHintForCar } from '../src/engine/RuleEngine';
import { createDefaultSaveData, GameStorage, type CloudSyncAdapter, type StorageLike } from '../src/engine/Storage';
import { YandexSdkBridge } from '../src/sdk/yandexSdk';
import type { ActiveDirective, PassedLogEntry, SaveData } from '../src/engine/types';

const SAVE_KEY = 'kpp9_night_shift_save_v1';

function createMemoryStorage(initial?: Record<string, string>): StorageLike {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    }
  };
}

describe('A. NightGenerator fuzz tests (2,500 deterministic shifts)', () => {
  it('maintains every structural and anomaly invariant across 500 seeds x 5 nights', () => {
    for (const night of NIGHTS) {
      for (let seed = 1; seed <= 500; seed += 1) {
        const cars = generateNightEncounters(night, seed * 7919 + night.nightNumber * 17);
        expect(cars).toHaveLength(night.carCount);

        if (night.firstCarSafe) {
          expect(cars[0].anomalyId).toBeNull();
        }

        const anomalous = cars.filter((c) => c.anomalyId !== null);
        expect(anomalous).toHaveLength(night.anomalyCount);

        const passedLog: PassedLogEntry[] = [];
        for (const car of cars) {
          const detected = detectAnomalies(car, night, passedLog);
          if (car.anomalyId === null) {
            expect(detected).toEqual([]);
            passedLog.push({
              carIndex: car.index,
              plate: car.plate,
              vehicleLabel: formatVehicleLabel(car.vehicle),
              timeLabel: '23:10'
            });
          } else {
            expect(night.allowedAnomalies).toContain(car.anomalyId);
            expect(detected).toEqual([car.anomalyId]);
            if (car.anomalyId === 'duplicate_car') {
              expect(car.index).toBeGreaterThan(0);
              expect(car.duplicateOfIndex).not.toBeNull();
              expect(car.duplicateOfIndex!).toBeLessThan(car.index);
              expect(passedLog.some((e) => e.plate === car.plate)).toBe(true);
            }
          }
        }
      }
    }
  }, 20000);
});

describe('B. Audit bug regressions & state-machine action x state matrix', () => {
  it('sets carPassed accurately in RuleEngine and never pollutes passedLog on false denial or timeout', () => {
    const night1 = getNightConfig(1);
    const anomalyMap = createAnomalyMap(ANOMALIES);
    const cars = generateNightEncounters(night1, 1001);
    const safeCar = cars[0];
    const anomCar = cars.find((c) => c.anomalyId !== null)!;

    // Denying a clean car: wrong, car did NOT pass
    const falseDeny = evaluateDecision('deny', safeCar, night1, [], anomalyMap);
    expect(falseDeny.correct).toBe(false);
    expect(falseDeny.carPassed).toBe(false);

    // Allowing an anomalous car: wrong, car DID pass
    const falseAllow = evaluateDecision('allow', anomCar, night1, [], anomalyMap);
    expect(falseAllow.correct).toBe(false);
    expect(falseAllow.carPassed).toBe(true);

    // GameState: false denial must NOT record car in passedLog
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });
    game.startNight(1, 1001);
    expect(game.getSnapshot().passedLog).toHaveLength(0);
    const res = game.submitDecision('deny');
    expect(res?.correct).toBe(false);
    expect(game.getSnapshot().passedLog).toHaveLength(0);

    // GameState: timeout failure must NOT record unpassed car in passedLog
    game.advanceAfterFeedback(); // car 1 (timed)
    expect(game.getSnapshot().patienceActive).toBe(true);
    for (let i = 0; i < 120; i += 1) {
      const evs = game.tick(0.5);
      if (evs.includes('timeout')) break;
    }
    expect(game.getSnapshot().screen).toBe('feedback');
    expect(game.getSnapshot().passedLog).toHaveLength(0);
  });

  it('pauses timers when Shop opens during shift, resumes on close, and clears shop pause on menu/restart', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    game.startNight(2, 2024);
    expect(game.getSnapshot().patienceActive).toBe(true);
    game.tick(0.5);
    game.tick(0.5);
    const patienceBeforeShop = game.getSnapshot().patienceRatio;
    expect(patienceBeforeShop).toBeGreaterThan(0);

    // Opening shop pauses simulation with 'shop' reason (NOT 'user' or 'blur')
    game.setShopOpen(true);
    let snap = game.getSnapshot();
    expect(snap.shopOpen).toBe(true);
    expect(snap.paused).toBe(true);
    expect(snap.pauseReasons).toEqual(['shop']);

    // Ticks do nothing while shop is open
    const evsDuringShop = game.tick(0.5);
    expect(evsDuringShop).toEqual([]);
    expect(game.getSnapshot().patienceRatio).toBe(patienceBeforeShop);

    // Closing shop resumes cleanly
    game.setShopOpen(false);
    snap = game.getSnapshot();
    expect(snap.shopOpen).toBe(false);
    expect(snap.paused).toBe(false);
    expect(snap.pauseReasons).toEqual([]);

    // Opening shop and returning to menu must clear 'shop' pause reason
    game.setShopOpen(true);
    game.goToMenu();
    expect(game.getSnapshot().paused).toBe(false);
    expect(game.getSnapshot().pauseReasons).toEqual([]);
  });

  it('rejects illegal actions across menu, briefing, idle_empty, arriving, feedback, and paused states', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    // Menu state
    expect(game.submitDecision('allow')).toBeNull();
    expect(game.callNextCar()).toBe(false);
    expect(game.toggleSpotlight()).toBe(false);
    expect(game.triggerXRayScan()).toBe(false);

    // Briefing state
    game.startNight(1, 55, { showBriefing: true, manualStart: true });
    expect(game.getSnapshot().screen).toBe('briefing');
    expect(game.submitDecision('allow')).toBeNull();
    expect(game.callNextCar()).toBe(false);

    // idle_empty state
    game.confirmBriefing();
    expect(game.getSnapshot().shiftPhase).toBe('idle_empty');
    expect(game.submitDecision('allow')).toBeNull();
    expect(game.triggerXRayScan()).toBe(false);

    // arriving state
    expect(game.callNextCar()).toBe(true);
    expect(game.getSnapshot().shiftPhase).toBe('arriving');
    expect(game.submitDecision('allow')).toBeNull();
    expect(game.callNextCar()).toBe(false);

    // inspecting + paused state (tick clamps dt to 0.5s, so 2x0.5s completes 0.95s arrival)
    game.tick(0.5);
    game.tick(0.5);
    expect(game.getSnapshot().shiftPhase).toBe('inspecting');
    game.pause('user');
    expect(game.submitDecision('allow')).toBeNull();
    expect(game.toggleSpotlight()).toBe(false);

    // unpause -> decision -> feedback state blocks double submission
    game.resume('user');
    const res = game.submitDecision('allow');
    expect(res).not.toBeNull();
    expect(game.getSnapshot().screen).toBe('feedback');
    expect(game.submitDecision('deny')).toBeNull();
  });
});

describe('C. Storage corruption resilience, cloud sync integrity, and SDK save queue', () => {
  it('sanitizes corrupt JSON, NaN/Infinity/negative fields, and invalid enum IDs', () => {
    const corrupt = createMemoryStorage({ [SAVE_KEY]: '{not valid json!!!' });
    expect(new GameStorage(corrupt).load()).toEqual(createDefaultSaveData());

    const poisoned = createMemoryStorage({
      [SAVE_KEY]: JSON.stringify({
        unlockedNight: 99,
        completedNights: [1, 99, -2, 1, 'bad'],
        totalChecked: -50,
        totalCorrect: 999,
        bestAccuracy: 250,
        muted: 'yes',
        difficulty: 'nightmare',
        discoveredAnomalies: ['plate_mismatch', 'fake_anomaly', 'plate_mismatch'],
        unlockedEndings: ['perfect_protocol', 'bogus'],
        endlessBestStreak: -10,
        credits: -500,
        upgrades: ['cooler', 'hacked_gun', 'cooler'],
        anomalyCatchCounts: { plate_mismatch: 4, fake_anomaly: 10, missing_stamp: -3 },
        updatedAt: -99
      })
    });

    const loaded = new GameStorage(poisoned).load();
    expect(loaded.unlockedNight).toBe(14);
    expect(loaded.completedNights).toEqual([1]);
    expect(loaded.totalChecked).toBe(0);
    expect(loaded.totalCorrect).toBe(0);
    expect(loaded.bestAccuracy).toBe(100);
    expect(loaded.muted).toBe(false);
    expect(loaded.difficulty).toBe('standard');
    expect(loaded.discoveredAnomalies).toEqual(['plate_mismatch']);
    expect(loaded.unlockedEndings).toEqual(['perfect_protocol']);
    expect(loaded.endlessBestStreak).toBe(0);
    expect(loaded.credits).toBe(0);
    expect(loaded.upgrades).toEqual(['cooler']);
    expect(loaded.anomalyCatchCounts).toEqual({ plate_mismatch: 4 });
    expect(loaded.updatedAt).toBe(0);
  });

  it('uses newest updatedAt whole-save-wins on syncFromCloud without duplicating credits after spending', async () => {
    let remotePayload: Partial<SaveData> | null = null;
    const pushed: SaveData[] = [];
    const cloud: CloudSyncAdapter = {
      async saveCloudData(data: SaveData) {
        pushed.push(data);
      },
      async loadCloudData() {
        return remotePayload;
      }
    };

    const storage = new GameStorage(createMemoryStorage(), cloud);

    // Local player spent 380 credits to buy stabilizer (balance is now 20)
    const localSaved = storage.save({
      ...createDefaultSaveData(),
      unlockedNight: 2,
      completedNights: [1],
      credits: 20,
      upgrades: ['stabilizer']
    });

    // Older cloud snapshot from before purchase still had 400 credits and 0 upgrades
    remotePayload = {
      ...createDefaultSaveData(),
      unlockedNight: 2,
      completedNights: [1],
      credits: 400,
      upgrades: [],
      updatedAt: localSaved.updatedAt - 5000
    };
    const mergedOlder = await storage.syncFromCloud();
    expect(mergedOlder.credits).toBe(20);
    expect(mergedOlder.upgrades).toEqual(['stabilizer']);

    // Newer cloud snapshot from another device wins cleanly
    remotePayload = {
      ...createDefaultSaveData(),
      unlockedNight: 3,
      completedNights: [1, 2],
      credits: 150,
      upgrades: ['stabilizer', 'cooler'],
      updatedAt: localSaved.updatedAt + 5000
    };
    const mergedNewer = await storage.syncFromCloud();
    expect(mergedNewer.unlockedNight).toBe(3);
    expect(mergedNewer.credits).toBe(150);
    expect(mergedNewer.upgrades).toEqual(['stabilizer', 'cooler']);
    expect(storage.load().credits).toBe(150);
  });

  it('serializes concurrent cloud writes in YandexSdkBridge', async () => {
    const bridge = new YandexSdkBridge();
    const order: number[] = [];
    // Inject a mock player with slow first write and fast second write
    (bridge as unknown as { player: unknown }).player = {
      async setData(data: Record<string, unknown>) {
        const seq = Number(data.credits);
        await new Promise((r) => setTimeout(r, seq === 1 ? 30 : 5));
        order.push(seq);
      },
      async getData() {
        return {};
      }
    };

    const base = createDefaultSaveData();
    const p1 = bridge.saveCloudData({ ...base, credits: 1 });
    const p2 = bridge.saveCloudData({ ...base, credits: 2 });
    const p3 = bridge.saveCloudData({ ...base, credits: 3 });
    await Promise.all([p1, p2, p3]);
    expect(order).toEqual([1, 2, 3]);
  });
});

describe('D. Content & Yandex Games compliance lint', () => {
  it('contains zero system emojis, fake OS extensions, or external CDN links in UI/config source', () => {
    const rawFiles = import.meta.glob('../src/**/*.{ts,json,css}', {
      query: '?raw',
      import: 'default',
      eager: true
    }) as Record<string, string>;

    const forbiddenContentPatterns = [
      /⚡/,
      /📻/,
      /✓/,
      /\.(EXE|LOG|DB|TXT|DOC)\b/,
      /ОКО-КПП v2\.1/,
      /fonts\.googleapis\.com/,
      /fonts\.gstatic\.com/
    ];

    const entries = Object.entries(rawFiles);
    expect(entries.length).toBeGreaterThan(10);

    for (const [relPath, text] of entries) {
      if (relPath.endsWith('.css')) {
        expect(text, `External URL found in ${relPath}`).not.toMatch(/https?:\/\//);
        continue;
      }
      for (const pattern of forbiddenContentPatterns) {
        expect(text, `Forbidden pattern ${pattern} matched in ${relPath}`).not.toMatch(pattern);
      }
    }
  });
});

describe('E. Stage 1 mechanics: X-Ray grid load, consumables, directives, breach dread & Daily Shift', () => {
  it('tracks X-Ray grid load, overloads fuse on rapid scans, clears on reset, and auto-saves with spare_fuse', () => {
    const backend = createMemoryStorage();
    const storage = new GameStorage(backend);
    storage.save({
      ...createDefaultSaveData(),
      credits: 300
    });
    const game = new GameState({ storage });

    expect(CONSUMABLES).toHaveLength(4);
    expect(game.buyConsumable('spare_fuse')).toBe(true);
    expect(game.getSnapshot().save.consumables.spare_fuse).toBe(1);

    game.startNight(3, 3003);
    expect(game.getSnapshot().gridLoad).toBe(0);

    // Scan car 0 -> +38% grid load
    expect(game.triggerXRayScan()).toBe(true);
    expect(game.getSnapshot().gridLoad).toBe(XRAY_GRID_COST_BASE);

    // Advance immediately to car 1 (minimal cooling) and scan -> +76%
    const car0 = game.getSnapshot().currentCar!;
    game.submitDecision(car0.anomalyId ? 'deny' : 'allow');
    game.advanceAfterFeedback();
    expect(game.triggerXRayScan()).toBe(true);
    expect(game.getSnapshot().gridLoad).toBe(XRAY_GRID_COST_BASE * 2);

    // Advance immediately to car 2 and scan -> 114% >= 100%, spare_fuse intercepts and saves!
    const car1 = game.getSnapshot().currentCar!;
    game.submitDecision(car1.anomalyId ? 'deny' : 'allow');
    game.advanceAfterFeedback();
    expect(game.triggerXRayScan()).toBe(true);
    expect(game.getSnapshot().fuseTripped).toBe(false);
    expect(game.getSnapshot().save.consumables.spare_fuse).toBe(0);
    expect(game.getSnapshot().gridLoad).toBe(35);

    // Two more quick scans with 0 spare fuses -> 35 + 38 = 73 -> 73 + 38 = 111 >= 100 -> trips fuse!
    const car2 = game.getSnapshot().currentCar!;
    game.submitDecision(car2.anomalyId ? 'deny' : 'allow');
    game.advanceAfterFeedback();
    expect(game.triggerXRayScan()).toBe(true);
    expect(game.getSnapshot().gridLoad).toBe(73);

    const car3 = game.getSnapshot().currentCar!;
    game.submitDecision(car3.anomalyId ? 'deny' : 'allow');
    game.advanceAfterFeedback();
    expect(game.triggerXRayScan()).toBe(false);
    expect(game.getSnapshot().fuseTripped).toBe(true);
    expect(game.getSnapshot().gridLoad).toBe(100);

    // Resetting fuse clears gridLoad back to 0
    expect(game.resetFuse()).toBe(true);
    expect(game.getSnapshot().fuseTripped).toBe(false);
    expect(game.getSnapshot().gridLoad).toBe(0);
  });

  it('consumes coolant_cartridge on shift start and slows spotlight heating by 30%', () => {
    const storage1 = new GameStorage(createMemoryStorage());
    const baselineGame = new GameState({ storage: storage1 });
    baselineGame.startNight(2, 2100);
    baselineGame.toggleSpotlight();
    baselineGame.tick(0.5);
    baselineGame.tick(0.5);
    const baselineHeat = baselineGame.getSnapshot().spotlightHeat;

    const storage2 = new GameStorage(createMemoryStorage());
    storage2.save({
      ...createDefaultSaveData(),
      credits: 200
    });
    const cooledGame = new GameState({ storage: storage2 });
    expect(cooledGame.buyConsumable('coolant_cartridge')).toBe(true);
    expect(cooledGame.getSnapshot().save.consumables.coolant_cartridge).toBe(1);

    cooledGame.startNight(2, 2100);
    expect(cooledGame.getSnapshot().coolantActive).toBe(true);
    expect(cooledGame.getSnapshot().save.consumables.coolant_cartridge).toBe(0);

    cooledGame.toggleSpotlight();
    cooledGame.tick(0.5);
    cooledGame.tick(0.5);
    const cooledHeat = cooledGame.getSnapshot().spotlightHeat;
    expect(cooledHeat).toBeLessThan(baselineHeat);
    expect(Math.abs(cooledHeat - Math.round(baselineHeat * 0.7))).toBeLessThanOrEqual(1);
  });

  it('applies directives (headlights_exempt, ban_color, xray_bounty) and pins missed directives via teletype', () => {
    expect(DIRECTIVES.length).toBeGreaterThanOrEqual(4);
    const night5 = getNightConfig(5);
    const anomalyMap = createAnomalyMap(ANOMALIES);
    const cars = generateNightEncounters(night5, 9090);
    const cleanCar = cars.find((c) => c.anomalyId === null)!;

    // 1. headlights_exempt makes a car whose only issue is headlights_off legal to allow
    const headlightsCar = { ...cleanCar, headlightsOn: false, anomalyId: 'headlights_off' as const };
    const exemptDirective: ActiveDirective = {
      id: 'dir_headlights_exempt',
      effect: 'headlights_exempt',
      stickyTitle: 'ОРИЕНТИРОВКА · ФАРЫ',
      stickyText: 'Без фар можно пропускать.'
    };
    const allowRes = evaluateDecision('allow', headlightsCar, night5, [], anomalyMap, exemptDirective);
    expect(allowRes.correct).toBe(true);
    expect(allowRes.directiveTriggered).toBe(true);

    // 2. ban_color blocks even a clean vehicle of that color and updates radio hint
    const banDirective: ActiveDirective = {
      id: 'dir_ban_test',
      effect: 'ban_color',
      targetColor: cleanCar.vehicle.colorId,
      stickyTitle: 'КАРАНТИН ЦВЕТА',
      stickyText: 'Заворачивать этот цвет.'
    };
    const banDenyRes = evaluateDecision('deny', cleanCar, night5, [], anomalyMap, banDirective);
    expect(banDenyRes.correct).toBe(true);
    expect(banDenyRes.directiveTriggered).toBe(true);
    const banAllowRes = evaluateDecision('allow', cleanCar, night5, [], anomalyMap, banDirective);
    expect(banAllowRes.correct).toBe(false);
    expect(banAllowRes.directiveTriggered).toBe(true);
    const banHint = getRadioHintForCar(cleanCar, night5, [], anomalyMap, banDirective);
    expect(banHint.zone).toBe('scene');
    expect(banHint.text).toContain('ориентировк');

    // 3. Missing the directive dispatch call still pins activeDirective via teletype so rules stay fair
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });
    game.startNight(2, 2424);
    game.setWorkspaceView('desk'); // slower patience while letting call ring out
    let sawRing = false;
    let sawDirectiveTeletype = false;
    for (let i = 0; i < 80; i += 1) {
      const evs = game.tick(0.5);
      if (evs.includes('dispatch_ring')) sawRing = true;
      if (evs.includes('directive_active')) {
        sawDirectiveTeletype = true;
        break;
      }
    }
    expect(sawRing).toBe(true);
    expect(sawDirectiveTeletype).toBe(true);
    expect(game.getSnapshot().activeDirective).not.toBeNull();
  });

  it('tracks perimeter breaches when an anomalous car is let through and plays breach_scratch on next arrival', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });
    game.startNight(2, 6060, { manualStart: true });
    game.callNextCar();
    game.tick(0.5);
    game.tick(0.5);

    // Walk until we hit an anomalous car (with 2 lives available)
    while (game.getSnapshot().currentCar && !game.getSnapshot().currentCar!.anomalyId) {
      game.submitDecision('allow');
      game.advanceAfterFeedback();
      game.tick(0.5);
      game.tick(0.5);
    }

    const anomCar = game.getSnapshot().currentCar!;
    expect(anomCar.anomalyId).not.toBeNull();

    // Wrongly allow the anomalous car -> perimeter breached!
    const badRes = game.submitDecision('allow');
    expect(badRes?.correct).toBe(false);
    expect(game.getSnapshot().breachCount).toBe(1);
    expect(game.getSnapshot().feedback?.reason).toContain('Периметр нарушен');

    // Advance to next car -> arriving emits breach_scratch when car stops at gate, and dread stays active even on clean cars
    game.advanceAfterFeedback();
    expect(game.getSnapshot().shiftPhase).toBe('arriving');
    const ev1 = game.tick(0.5);
    const ev2 = game.tick(0.5);
    const allEvs = [...ev1, ...ev2];
    expect(allEvs).toContain('car_arrived');
    expect(allEvs).toContain('breach_scratch');
    expect(game.getSnapshot().dreadActive).toBe(true);
  });

  it('awards +35 ₽ X-Ray bounty when xray_bounty directive is active and an X-Ray anomaly is rejected', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    // Find a Night 5 seed whose shift directive is dir_xray_bounty and has an X-Ray anomaly
    const xraySet = new Set(['bone_anomaly', 'trunk_entity', 'undercarriage_device']);
    let foundSeed = -1;
    for (let s = 1; s <= 120; s += 1) {
      game.startNight(5, s);
      // Trigger dispatch ring at 14s and answer it
      game.setWorkspaceView('desk');
      for (let t = 0; t < 35; t += 1) {
        const evs = game.tick(0.5);
        if (evs.includes('dispatch_ring')) {
          game.answerDispatchCall();
          break;
        }
      }
      const snap = game.getSnapshot();
      if (
        snap.activeDirective?.effect === 'xray_bounty' &&
        snap.cars.some((c) => c.anomalyId && xraySet.has(c.anomalyId))
      ) {
        foundSeed = s;
        break;
      }
    }
    expect(foundSeed).toBeGreaterThan(0);

    // Inspect through the cars until we reject the X-Ray anomaly car
    game.setWorkspaceView('monitor');
    let sawBounty = false;
    while (game.getSnapshot().screen === 'playing') {
      const snap = game.getSnapshot();
      const car = snap.currentCar!;
      const decision = car.anomalyId ? 'deny' : 'allow';
      game.submitDecision(decision);
      const fb = game.getSnapshot().feedback!;
      if (car.anomalyId && xraySet.has(car.anomalyId)) {
        expect(fb.creditsDelta).toBe(50 + 35);
        expect(fb.headline).toContain('РЕНТГЕН');
        sawBounty = true;
        break;
      }
      game.advanceAfterFeedback();
    }
    expect(sawBounty).toBe(true);
  });

  it('generates deterministic Daily Shifts and saves daily completion bonus cleanly', () => {
    const shiftA = buildDailyShift('20261225');
    const shiftB = buildDailyShift('20261225');
    expect(shiftA).toEqual(shiftB);
    expect(shiftA.meta.dateLabel).toBe('25.12');
    expect(shiftA.nightConfig.allowedAnomalies).toHaveLength(30);

    const backend = createMemoryStorage();
    const storage = new GameStorage(backend);
    const game = new GameState({ storage });
    game.startDailyShift('20261225', { showBriefing: true });
    expect(game.getSnapshot().screen).toBe('briefing');
    expect(game.getSnapshot().mode).toBe('daily');
    expect(game.getSnapshot().dailyMeta?.dateKey).toBe('20261225');

    game.confirmBriefing();
    expect(game.getSnapshot().cars).toHaveLength(6);

    while (game.getSnapshot().screen === 'playing') {
      const snap = game.getSnapshot();
      const car = snap.currentCar!;
      const detected = detectAnomalies(car, snap.nightConfig, snap.passedLog, snap.activeDirective);
      const hasFixable = Boolean(car.fixableIssue && !car.fixableIssue.resolved);
      const decision = detected.length > 0 || hasFixable ? 'deny' : 'allow';
      const res = game.submitDecision(decision);
      expect(res?.correct).toBe(true);
      game.advanceAfterFeedback();
    }

    const doneSnap = game.getSnapshot();
    expect(doneSnap.screen).toBe('night_complete');
    expect(doneSnap.mode).toBe('daily');
    expect(doneSnap.nightStats.perfectBonus).toBeGreaterThanOrEqual(DAILY_COMPLETION_BONUS);
    expect(doneSnap.save.dailyCompletedDate).toBe('20261225');
    expect(doneSnap.save.dailyBestAccuracy).toBe(100);

    // Reload save and confirm daily completion persisted
    const reloaded = new GameStorage(backend).load();
    expect(reloaded.dailyCompletedDate).toBe('20261225');
    expect(reloaded.dailyBestAccuracy).toBe(100);
  });
});
