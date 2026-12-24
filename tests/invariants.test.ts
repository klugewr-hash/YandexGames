import { describe, expect, it } from 'vitest';
import { GameState } from '../src/engine/GameState';
import {
  ANOMALIES,
  NIGHTS,
  createAnomalyMap,
  formatVehicleLabel,
  generateNightEncounters,
  getNightConfig
} from '../src/engine/NightGenerator';
import { detectAnomalies, evaluateDecision } from '../src/engine/RuleEngine';
import { createDefaultSaveData, GameStorage, type CloudSyncAdapter, type StorageLike } from '../src/engine/Storage';
import { YandexSdkBridge } from '../src/sdk/yandexSdk';
import type { PassedLogEntry, SaveData } from '../src/engine/types';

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
  });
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
    expect(loaded.unlockedNight).toBe(5);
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
