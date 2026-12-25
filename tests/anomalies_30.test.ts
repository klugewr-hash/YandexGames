import { describe, expect, it } from 'vitest';
import { BALANCE, GameState } from '../src/engine/GameState';
import {
  ANOMALIES,
  CONSUMABLES,
  CORKBOARD,
  DRIVER_PERSONAS,
  NIGHTS,
  UPGRADES,
  createAnomalyMap,
  formatVehicleLabel,
  generateNightEncounters,
  getNightConfig
} from '../src/engine/NightGenerator';
import { detectAnomalies, evaluateDecision, getRadioHintForCar } from '../src/engine/RuleEngine';
import { SaveManager } from '../src/engine/SaveManager';
import { GameStorage, type StorageLike } from '../src/engine/Storage';
import {
  CHARACTERS,
  buildMorningReport,
  getCharacterCurrentStatus,
  injectStoryEncounters,
  pickSiegeKnockVoice
} from '../src/engine/StoryDirector';
import { createDefaultWorldFlags } from '../src/engine/WorldFlags';
import type { AnomalyId, CarEncounter, PassedLogEntry } from '../src/engine/types';
import { renderGuardDeskMarkup } from '../src/ui/DeskRenderer';
import { renderJournalMarkup } from '../src/ui/JournalModal';
import { renderPassDocumentMarkup } from '../src/ui/PassModal';
import { renderPeepholeMarkup } from '../src/ui/PeepholeModal';
import { renderCheckpointScene } from '../src/ui/SceneRenderer';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    }
  };
}

function createState(): GameState {
  const store = createMemoryStorage();
  return new GameState({
    storage: new GameStorage(store),
    saveManager: new SaveManager(store)
  });
}

function makeCleanNight14Car(plate = 'А 714 КВ'): CarEncounter {
  const night14 = getNightConfig(14);
  return {
    index: 1,
    id: 'n14-test-car',
    plate,
    vehicle: {
      type: 'sedan',
      typeLabel: 'Седан',
      colorId: 'slate',
      colorLabel: 'тёмно-синий',
      hex: '#384c5e',
      accentHex: '#253442'
    },
    pass: {
      plate,
      vehicleLabel: 'Седан · тёмно-синий',
      vehicleType: 'sedan',
      vehicleColor: 'slate',
      shiftDate: night14.shiftDate,
      issuedTime: '22:55',
      hasStamp: true,
      uvWatermarkValid: true,
      routeSector: 'Сектор А-1 · Подстанция',
      cargoLabel: 'Инструменты и реле',
      waybillVerified: true,
      authorizedOccupants: 1,
      driverCode: 'Д-14',
      driverRole: DRIVER_PERSONAS[0].roleLabel,
      photoNpcId: undefined,
      holderName: undefined
    },
    driver: { ...DRIVER_PERSONAS[0] },
    headlightsOn: true,
    handprintOnGlass: false,
    forestEyes: false,
    extraPassenger: false,
    driverState: 'normal',
    radioStatic: false,
    xrayBoneAnomaly: false,
    xrayTrunkEntity: false,
    xrayUndercarriageDevice: false,
    xrayHeartRateBpm: 74,
    xrayCargoLabel: 'Инструменты и реле',
    uvForgedStamp: false,
    blinklessStare: false,
    voiceLoopEcho: false,
    oscilloscopeProfile: 'natural',
    spokenRoute: 'Сектор А-1 · Подстанция',
    spokenCargo: 'Инструменты и реле',
    clockDesync: false,
    wrongMirrorReflection: false,
    queueGhostSkip: false,
    wrongWeatherCar: false,
    mimicKnownNpc: false,
    cameraFeedLoop: false,
    boothKnockMimic: false,
    selfPassDoppelganger: false,
    fixableIssue: null,
    anomalyId: null,
    duplicateOfIndex: null,
    intercomLine: 'Ночная смена, всё по регламенту.',
    impatientLine: 'Дежурный, не держи, шлагбаум подними.'
  };
}

describe('Phase 5: Full 30-anomaly RuleEngine matrix & visual indicators', () => {
  const night14 = getNightConfig(14);
  const anomalyMap = createAnomalyMap(ANOMALIES);

  it('detects, evaluates, and provides radio hints for all 30 anomalies individually', () => {
    expect(ANOMALIES).toHaveLength(30);

    const cases: Array<{ id: AnomalyId; mutate: (car: CarEncounter) => PassedLogEntry[] }> = [
      { id: 'plate_mismatch', mutate: (c) => { c.pass.plate = 'О 999 ХА'; return []; } },
      { id: 'missing_stamp', mutate: (c) => { c.pass.hasStamp = false; return []; } },
      { id: 'expired_date', mutate: (c) => { c.pass.shiftDate = night14.expiredDate; return []; } },
      {
        id: 'car_mismatch',
        mutate: (c) => {
          c.pass.vehicleType = 'van';
          c.pass.vehicleColor = 'rust';
          c.pass.vehicleLabel = 'Фургон · бордовый';
          return [];
        }
      },
      { id: 'headlights_off', mutate: (c) => { c.headlightsOn = false; return []; } },
      { id: 'handprint_glass', mutate: (c) => { c.handprintOnGlass = true; return []; } },
      {
        id: 'duplicate_car',
        mutate: (c) => [{
          carIndex: 0,
          plate: c.plate,
          vehicleLabel: formatVehicleLabel(c.vehicle),
          timeLabel: '23:05'
        }]
      },
      { id: 'forest_eyes', mutate: (c) => { c.forestEyes = true; return []; } },
      { id: 'extra_passenger', mutate: (c) => { c.extraPassenger = true; return []; } },
      { id: 'empty_driver_seat', mutate: (c) => { c.driverState = 'empty'; return []; } },
      { id: 'distorted_driver', mutate: (c) => { c.driverState = 'distorted'; return []; } },
      { id: 'radio_static', mutate: (c) => { c.radioStatic = true; return []; } },
      { id: 'bone_anomaly', mutate: (c) => { c.xrayBoneAnomaly = true; return []; } },
      { id: 'trunk_entity', mutate: (c) => { c.xrayTrunkEntity = true; return []; } },
      { id: 'undercarriage_device', mutate: (c) => { c.xrayUndercarriageDevice = true; return []; } },
      { id: 'uv_forged_stamp', mutate: (c) => { c.uvForgedStamp = true; c.pass.uvWatermarkValid = false; return []; } },
      { id: 'voice_loop_echo', mutate: (c) => { c.voiceLoopEcho = true; c.oscilloscopeProfile = 'loop'; return []; } },
      { id: 'interrogation_lie_route', mutate: (c) => { c.spokenRoute = 'Сектор Г-4 · Склады'; return []; } },
      { id: 'interrogation_lie_cargo', mutate: (c) => { c.xrayCargoLabel = 'Неизвестный контейнер'; return []; } },
      { id: 'blinkless_stare', mutate: (c) => { c.blinklessStare = true; return []; } },
      { id: 'heartbeat_zero', mutate: (c) => { c.xrayHeartRateBpm = 0; return []; } },
      { id: 'photo_mismatch', mutate: (c) => { c.driver.npcId = 'mikhalych'; c.pass.photoNpcId = 'krasnov'; return []; } },
      { id: 'clock_desync_pass', mutate: (c) => { c.clockDesync = true; c.pass.issuedTime = '02:40'; return []; } },
      { id: 'wrong_reflection_mirror', mutate: (c) => { c.wrongMirrorReflection = true; return []; } },
      { id: 'queue_ghost_skip', mutate: (c) => { c.queueGhostSkip = true; return []; } },
      { id: 'wrong_weather_car', mutate: (c) => { c.wrongWeatherCar = true; return []; } },
      { id: 'mimic_known_npc', mutate: (c) => { c.mimicKnownNpc = true; c.driver.npcId = 'mikhalych'; return []; } },
      { id: 'camera_feed_loop', mutate: (c) => { c.cameraFeedLoop = true; return []; } },
      { id: 'booth_knock_mimic', mutate: (c) => { c.boothKnockMimic = true; return []; } },
      { id: 'self_pass_doppelganger', mutate: (c) => { c.selfPassDoppelganger = true; c.pass.holderName = 'Громов Алексей'; return []; } }
    ];

    expect(cases).toHaveLength(30);
    expect(new Set(cases.map((c) => c.id)).size).toBe(30);

    for (const tc of cases) {
      const car = makeCleanNight14Car();
      car.anomalyId = tc.id;
      const log = tc.mutate(car);
      const cfg = anomalyMap.get(tc.id)!;

      expect(detectAnomalies(car, night14, log)).toEqual([tc.id]);

      const allowRes = evaluateDecision('allow', car, night14, log, anomalyMap);
      expect(allowRes.correct).toBe(false);
      expect(allowRes.reason).toBe(cfg.failReason);

      const denyRes = evaluateDecision('deny', car, night14, log, anomalyMap);
      expect(denyRes.correct).toBe(true);
      expect(denyRes.anomalyId).toBe(tc.id);

      const hint = getRadioHintForCar(car, night14, log, anomalyMap);
      expect(hint.text).toBe(cfg.radioHint);
      expect(hint.zone).toBe(cfg.highlightZone);
    }
  });

  it('renders visual telltale cues for new Phase 5 anomalies across Pass, CAM-1, CAM-3, CAM-4, and CAM-00', () => {
    const mirrorCar = makeCleanNight14Car();
    mirrorCar.wrongMirrorReflection = true;
    const cam3Html = renderCheckpointScene({
      car: mirrorCar,
      upcomingCars: [],
      camera: 'cam3',
      mode: 'story',
      shiftPhase: 'inspecting',
      remainingQueueCount: 1,
      spotlightOn: true,
      feedback: null,
      highlightZone: null
    });
    expect(cam3Html).toContain('mirror-wrong-reflection');

    const ghostCar = makeCleanNight14Car();
    ghostCar.queueGhostSkip = true;
    const cam4Html = renderCheckpointScene({
      car: ghostCar,
      upcomingCars: [],
      camera: 'cam4',
      mode: 'story',
      shiftPhase: 'inspecting',
      remainingQueueCount: 1,
      spotlightOn: false,
      feedback: null,
      highlightZone: 'queue'
    });
    expect(cam4Html).toContain('queue-ghost-alert');

    const loopCar = makeCleanNight14Car();
    loopCar.cameraFeedLoop = true;
    loopCar.wrongWeatherCar = true;
    const cam1Html = renderCheckpointScene({
      car: loopCar,
      upcomingCars: [],
      camera: 'cam1',
      mode: 'story',
      shiftPhase: 'inspecting',
      remainingQueueCount: 1,
      spotlightOn: false,
      feedback: null,
      highlightZone: null,
      weatherBiome: 'rain'
    });
    expect(cam1Html).toContain('cam-loop-overlay');
    expect(cam1Html).toContain('car-dry-sheen');

    const cam00Html = renderCheckpointScene({
      car: null,
      upcomingCars: [],
      camera: 'cam00',
      mode: 'story',
      shiftPhase: 'inspecting',
      remainingQueueCount: 0,
      spotlightOn: false,
      feedback: null,
      highlightZone: null,
      lucidity: 60
    });
    expect(cam00Html).toContain('cam00-svg');
    expect(cam00Html).toContain('cam00-watcher');

    const selfPassCar = makeCleanNight14Car();
    selfPassCar.clockDesync = true;
    selfPassCar.pass.issuedTime = '02:45';
    selfPassCar.pass.holderName = 'Громов Алексей · Дежурный КПП-9';
    const passHtml = renderPassDocumentMarkup(
      selfPassCar.pass,
      night14.shiftDate,
      { enabled: true, duplicateFound: false, dateMismatch: false, clockDesync: true, uvBooster: true, shiftClockTime: '23:10' },
      { uvLightOn: true }
    );
    expect(passHtml).toContain('ВРЕМЯ ИЗ БУДУЩЕГО');
    expect(passHtml).toContain('pass-holder-alert');
  });
});

describe('Phase 5: 14-night campaign, Dilemmas #3-#6, Siege, and Final Convoy', () => {
  it('injects Dilemmas #3-#6, Night 9 Quiet Passenger, and Night 14 Convoy without breaking anomaly counts', () => {
    const expectedDilemmas: Array<{ night: number; id: string }> = [
      { night: 3, id: 'dilemma_anna_ambulance' },
      { night: 5, id: 'dilemma_father_child' },
      { night: 6, id: 'dilemma_lena_disks' },
      { night: 7, id: 'dilemma_krasnov_trunk' },
      { night: 10, id: 'dilemma_mikhalych_soot' },
      { night: 12, id: 'dilemma_volkov_return' },
      { night: 14, id: 'dilemma_final_evac_convoy' },
      { night: 14, id: 'dilemma_final_krasnov_squad' }
    ];

    for (const item of expectedDilemmas) {
      const cfg = getNightConfig(item.night);
      const base = generateNightEncounters(cfg, 9000 + item.night);
      const withStory = injectStoryEncounters(item.night, base, cfg);
      expect(withStory).toHaveLength(cfg.carCount);
      expect(withStory.filter((c) => c.anomalyId !== null)).toHaveLength(cfg.anomalyCount);
      expect(withStory.some((c) => c.storyDilemma?.id === item.id)).toBe(true);
    }

    // Night 9 Quiet Passenger injects story encounter unlocking clue_passenger_name
    const n9Cfg = getNightConfig(9);
    const n9Cars = injectStoryEncounters(9, generateNightEncounters(n9Cfg, 9009), n9Cfg);
    expect(n9Cars.some((c) => c.storyClueOnTalk === 'clue_passenger_name')).toBe(true);
  });

  it('tracks Night 9 urgent hospital letter and Night 13 siege voices from denied NPCs', () => {
    const flags = createDefaultWorldFlags();
    flags.deniedVoices.push('Анна Соколова');
    flags.npcDecisions.dilemma_lena_disks = 'allow';
    flags.npcDecisions.dilemma_mikhalych_soot = 'allow';
    flags.npcDecisions.dilemma_volkov_return = 'allow';

    const reportN9 = buildMorningReport(9, flags, { checked: 7, correct: 7, mistakes: 0, earnedCredits: 350, perfectBonus: 150 }, 0);
    expect(reportN9.personalLetters.some((l) => l.toLowerCase().includes('больницы'))).toBe(true);

    const siegeVoice = pickSiegeKnockVoice(flags, 0);
    expect(siegeVoice.voiceName).toContain('Анн');

    for (const ch of CHARACTERS) {
      const status = getCharacterCurrentStatus(ch.id, flags);
      expect(status.length).toBeGreaterThan(10);
    }
  });
});

describe('Phase 5: Peephole/Deadbolt, Spoofed Radio, CAM-00, Lucidity Glitches, Corkboard 18/8 & Shop 7/4', () => {
  it('opens peephole, toggles deadbolt, and renders desk armored door hotspot', () => {
    const game = createState();
    game.startNight(13, 1313);
    game.setPeepholeOpen(true);
    expect(game.getSnapshot().doorKnock.peepholeOpen).toBe(true);

    expect(game.toggleDoorBolt()).toBe(true);
    expect(game.getSnapshot().doorKnock.bolted).toBe(true);

    const peepHtml = renderPeepholeMarkup(game.getSnapshot().doorKnock, false);
    expect(peepHtml).toContain('ЗАСОВ ЗАПЕРТ');

    game.setPeepholeOpen(false);
    game.setWorkspaceView('desk');
    const deskHtml = renderGuardDeskMarkup(game.getSnapshot());
    expect(deskHtml).toContain('hs-door');
    expect(deskHtml).toContain('БРОНЕДВЕРЬ [L]');
  });

  it('handles spoofed radio calls on Night 8+: reject awards bonus, accept triggers trap', () => {
    const gameA = createState();
    gameA.startNight(8, 8080);
    gameA.setWorkspaceView('desk');
    let sawSpoof = false;
    for (let i = 0; i < 160; i += 1) {
      const evs = gameA.tick(0.5);
      if (evs.includes('dispatch_spoof_ring')) {
        sawSpoof = true;
        break;
      }
      if (evs.includes('dispatch_ring')) {
        gameA.answerDispatchCall();
      }
    }
    expect(sawSpoof).toBe(true);
    const beforeCredits = gameA.getSnapshot().save.credits;
    const beforeBlocked = gameA.getSnapshot().worldFlags.spoofedCallsBlocked;
    const rej = gameA.rejectDispatchCall();
    expect(rej?.isSpoofed).toBe(true);
    expect(rej?.rejected).toBe(true);
    expect(gameA.getSnapshot().save.credits).toBe(beforeCredits + BALANCE.radioSpoof.blockBonus);
    expect(gameA.getSnapshot().worldFlags.spoofedCallsBlocked).toBe(beforeBlocked + 1);

    // Second session: accept spoofed call -> trap penalty + lucidity drop
    const gameB = createState();
    gameB.startNight(8, 8080);
    gameB.setWorkspaceView('desk');
    for (let i = 0; i < 160; i += 1) {
      const evs = gameB.tick(0.5);
      if (evs.includes('dispatch_spoof_ring')) break;
      if (evs.includes('dispatch_ring')) gameB.answerDispatchCall();
    }
    const lucBefore = gameB.getSnapshot().worldFlags.lucidity;
    const ans = gameB.answerDispatchCall();
    expect(ans?.isSpoofed).toBe(true);
    expect(gameB.getSnapshot().worldFlags.lucidity).toBe(lucBefore - BALANCE.radioSpoof.trapLucidityLoss);
  });

  it('gates CAM-00 until Night 11 / low lucidity and keeps lucidity journal glitches non-blocking', () => {
    const game = createState();
    game.startNight(2, 2022);
    expect(game.getSnapshot().cam00Unlocked).toBe(false);
    game.setCamera('cam00');
    expect(game.getSnapshot().activeCamera).toBe('cam1');

    game.startNight(11, 1111);
    expect(game.getSnapshot().cam00Unlocked).toBe(true);
    expect(game.getSnapshot().lucidityGlitchActive).toBe(true);
    game.setCamera('cam00');
    expect(game.getSnapshot().activeCamera).toBe('cam00');

    // Soft journal glitch adds footnote without polluting real passedLog entries
    const journalHtml = renderJournalMarkup(game.getSnapshot().passedLog, true);
    expect(journalHtml).toContain('journal-phantom-note');
    expect(game.getSnapshot().passedLog).toHaveLength(0);
  });

  it('validates 18 corkboard clues, 8 Volkov tapes, 7 permanent upgrades, 4 consumables, and clarity pills recovery', () => {
    expect(CORKBOARD.clues).toHaveLength(18);
    expect(CORKBOARD.tapes).toHaveLength(8);
    expect(UPGRADES).toHaveLength(7);
    expect(CONSUMABLES).toHaveLength(4);
    expect(NIGHTS).toHaveLength(14);

    const clueIds = new Set(CORKBOARD.clues.map((c) => c.id));
    expect(clueIds.size).toBe(18);
    for (const clue of CORKBOARD.clues) {
      for (const target of clue.linksTo) {
        expect(clueIds.has(target), `Invalid clue link ${clue.id} -> ${target}`).toBe(true);
        expect(target).not.toBe(clue.id);
      }
    }

    // Buy clarity pills and recover lucidity
    const store = createMemoryStorage();
    const storage = new GameStorage(store);
    storage.save({
      ...storage.load(),
      credits: 2000
    });
    const game = new GameState({ storage, saveManager: new SaveManager(store) });
    expect(game.buyUpgrade('uv_booster')).toBe(true);
    expect(game.buyUpgrade('osc_digital')).toBe(true);
    expect(game.buyUpgrade('heavy_bolt')).toBe(true);
    expect(game.buyConsumable('clarity_pills')).toBe(true);
    expect(game.buyConsumable('reserve_battery')).toBe(true);

    // Drop lucidity via spoof trap on Night 8, then heal with clarity pills
    game.startNight(8, 8080);
    game.setWorkspaceView('desk');
    for (let i = 0; i < 160; i += 1) {
      const evs = game.tick(0.5);
      if (evs.includes('dispatch_spoof_ring')) break;
      if (evs.includes('dispatch_ring')) game.answerDispatchCall();
    }
    game.answerDispatchCall();
    const lowered = game.getSnapshot().worldFlags.lucidity;
    expect(lowered).toBeLessThan(100);
    expect(game.useClarityPills()).toBe(true);
    expect(game.getSnapshot().worldFlags.lucidity).toBeGreaterThan(lowered);
    expect(game.getSnapshot().save.consumables.clarity_pills).toBe(0);
  });
});
