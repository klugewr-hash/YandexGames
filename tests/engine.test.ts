import { describe, expect, it } from 'vitest';
import {
  DISPATCH_BONUS,
  GameState,
  MAX_LIVES,
  PENALTY_PER_MISTAKE,
  PERFECT_NIGHT_BONUS,
  REWARD_PER_CAR
} from '../src/engine/GameState';
import {
  ANOMALIES,
  DRIVER_PERSONAS,
  NIGHTS,
  UPGRADES,
  createAnomalyMap,
  formatVehicleLabel,
  generateNightEncounters,
  getNightConfig
} from '../src/engine/NightGenerator';
import { detectAnomalies, evaluateDecision, getRadioHintForCar } from '../src/engine/RuleEngine';
import { GameStorage, type StorageLike } from '../src/engine/Storage';
import type { AnomalyId, CarEncounter, PassedLogEntry } from '../src/engine/types';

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

const EXPECTED_ANOMALY_IDS: AnomalyId[] = [
  'plate_mismatch',
  'missing_stamp',
  'expired_date',
  'car_mismatch',
  'headlights_off',
  'handprint_glass',
  'duplicate_car',
  'forest_eyes',
  'extra_passenger',
  'empty_driver_seat',
  'distorted_driver',
  'radio_static',
  'bone_anomaly',
  'trunk_entity',
  'undercarriage_device',
  'uv_forged_stamp',
  'voice_loop_echo',
  'interrogation_lie_route',
  'interrogation_lie_cargo',
  'blinkless_stare',
  'heartbeat_zero',
  'photo_mismatch',
  'clock_desync_pass',
  'wrong_reflection_mirror',
  'queue_ghost_skip',
  'wrong_weather_car',
  'mimic_known_npc',
  'camera_feed_loop',
  'booth_knock_mimic',
  'self_pass_doppelganger'
];

describe('1. Config integrity (anomalies.json & nights.json)', () => {
  it('defines all 30 unique anomalies with complete metadata', () => {
    expect(ANOMALIES).toHaveLength(30);
    const ids = ANOMALIES.map((a) => a.id);
    expect(new Set(ids).size).toBe(30);
    expect(ids).toEqual(expect.arrayContaining(EXPECTED_ANOMALY_IDS));

    for (const anomaly of ANOMALIES) {
      expect(anomaly.minNight).toBeGreaterThanOrEqual(1);
      expect(anomaly.minNight).toBeLessThanOrEqual(14);
      expect(anomaly.radioHint.trim().length).toBeGreaterThan(5);
      expect(anomaly.failReason.trim().length).toBeGreaterThan(5);
    }
  });

  it('defines 14 ordered nights with valid anomaly references and minNight constraints', () => {
    expect(NIGHTS).toHaveLength(14);
    const anomalyMap = createAnomalyMap(ANOMALIES);

    NIGHTS.forEach((night, idx) => {
      expect(night.nightNumber).toBe(idx + 1);
      expect(night.carCount).toBeGreaterThanOrEqual(5);
      expect(night.anomalyCount).toBeGreaterThan(0);
      expect(night.anomalyCount).toBeLessThan(night.carCount);
      expect(night.rules.length).toBeGreaterThanOrEqual(2);
      expect(night.rules.length).toBeLessThanOrEqual(4);
      expect(night.shiftDate).not.toBe(night.expiredDate);

      for (const id of night.allowedAnomalies) {
        const cfg = anomalyMap.get(id);
        expect(cfg).toBeDefined();
        expect(cfg!.minNight).toBeLessThanOrEqual(night.nightNumber);
      }

      for (const id of night.featuredAnomalies) {
        expect(night.allowedAnomalies).toContain(id);
      }
    });

    // Night 14 must allow all 30 anomalies
    expect(NIGHTS[13].allowedAnomalies).toHaveLength(30);
    expect(NIGHTS[0].firstCarSafe).toBe(true);
  });
});

describe('2. NightGenerator determinism and invariants', () => {
  it('generates exact car counts, anomaly counts, and zero contradictions across all 5 nights and multiple seeds', () => {
    for (const night of NIGHTS) {
      for (let seed = 1; seed <= 25; seed += 1) {
        const cars = generateNightEncounters(night, seed * 313 + night.nightNumber);
        expect(cars).toHaveLength(night.carCount);

        if (night.firstCarSafe) {
          expect(cars[0].anomalyId).toBeNull();
        }

        const anomalousCars = cars.filter((c) => c.anomalyId !== null);
        expect(anomalousCars).toHaveLength(night.anomalyCount);

        // Simulate realistic passed log as cars arrive in sequence
        const passedLog: PassedLogEntry[] = [];
        for (const car of cars) {
          const detected = detectAnomalies(car, night, passedLog);
          if (car.anomalyId === null) {
            expect(detected).toEqual([]);
            passedLog.push({
              carIndex: car.index,
              plate: car.plate,
              vehicleLabel: formatVehicleLabel(car.vehicle),
              timeLabel: '23:15'
            });
          } else {
            expect(night.allowedAnomalies).toContain(car.anomalyId);
            // Every anomalous car exhibits exactly its own anomaly with no contradictions
            expect(detected).toEqual([car.anomalyId]);
          }

          if (car.anomalyId === 'duplicate_car') {
            expect(car.index).toBeGreaterThan(0);
            expect(car.duplicateOfIndex).not.toBeNull();
            expect(car.duplicateOfIndex!).toBeLessThan(car.index);
            const sourceCar = cars[car.duplicateOfIndex!];
            expect(sourceCar.anomalyId).toBeNull();
            expect(sourceCar.plate).toBe(car.plate);
            expect(passedLog.some((e) => e.plate === car.plate)).toBe(true);
          }
        }
      }
    }
  });

  it('produces identical encounters for the same seed', () => {
    const night3 = getNightConfig(3);
    const runA = generateNightEncounters(night3, 4242);
    const runB = generateNightEncounters(night3, 4242);
    expect(runA).toEqual(runB);
  });
});

describe('3. RuleEngine evaluation for all 15 anomalies and clean cars', () => {
  const night5 = getNightConfig(5);
  const anomalyMap = createAnomalyMap(ANOMALIES);

  function makeCleanCar(plate = 'А 101 ВК'): CarEncounter {
    return {
      index: 0,
      id: 'test-car',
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
        shiftDate: night5.shiftDate,
        hasStamp: true,
        uvWatermarkValid: true,
        routeSector: 'Сектор А-1 · Подстанция',
        cargoLabel: 'Инструменты и реле',
        waybillVerified: true,
        authorizedOccupants: 1,
        driverCode: 'Д-11',
        driverRole: DRIVER_PERSONAS[0].roleLabel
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
      xrayHeartRateBpm: 76,
      xrayCargoLabel: 'Инструменты и реле',
      uvForgedStamp: false,
      blinklessStare: false,
      voiceLoopEcho: false,
      oscilloscopeProfile: 'natural',
      spokenRoute: 'Сектор А-1 · Подстанция',
      spokenCargo: 'Инструменты и реле',
      fixableIssue: null,
      anomalyId: null,
      duplicateOfIndex: null,
      intercomLine: 'Ночная смена, документы в порядке.',
      impatientLine: 'Эй, дежурный, открывай уже!'
    };
  }

  it('approves clean cars and flags false denials', () => {
    const car = makeCleanCar();
    const allowRes = evaluateDecision('allow', car, night5, [], anomalyMap);
    expect(allowRes.correct).toBe(true);
    expect(allowRes.expectedDecision).toBe('allow');
    expect(allowRes.anomalyId).toBeNull();
    expect(allowRes.carPassed).toBe(true);

    const denyRes = evaluateDecision('deny', car, night5, [], anomalyMap);
    expect(denyRes.correct).toBe(false);
    expect(denyRes.expectedDecision).toBe('allow');
    expect(denyRes.reason.length).toBeGreaterThan(10);
  });

  it('accurately detects and explains every single one of the 15 anomalies', () => {
    const cases: Array<{
      id: AnomalyId;
      mutate: (car: CarEncounter) => PassedLogEntry[];
    }> = [
      {
        id: 'plate_mismatch',
        mutate: (car) => {
          car.pass.plate = 'М 999 ХТ';
          return [];
        }
      },
      {
        id: 'missing_stamp',
        mutate: (car) => {
          car.pass.hasStamp = false;
          return [];
        }
      },
      {
        id: 'expired_date',
        mutate: (car) => {
          car.pass.shiftDate = night5.expiredDate;
          return [];
        }
      },
      {
        id: 'car_mismatch',
        mutate: (car) => {
          car.pass.vehicleType = 'van';
          car.pass.vehicleColor = 'rust';
          car.pass.vehicleLabel = 'Фургон · бордовый';
          return [];
        }
      },
      {
        id: 'headlights_off',
        mutate: (car) => {
          car.headlightsOn = false;
          return [];
        }
      },
      {
        id: 'handprint_glass',
        mutate: (car) => {
          car.handprintOnGlass = true;
          return [];
        }
      },
      {
        id: 'duplicate_car',
        mutate: (car) => [
          {
            carIndex: 0,
            plate: car.plate,
            vehicleLabel: formatVehicleLabel(car.vehicle),
            timeLabel: '23:12'
          }
        ]
      },
      {
        id: 'forest_eyes',
        mutate: (car) => {
          car.forestEyes = true;
          return [];
        }
      },
      {
        id: 'extra_passenger',
        mutate: (car) => {
          car.extraPassenger = true;
          return [];
        }
      },
      {
        id: 'empty_driver_seat',
        mutate: (car) => {
          car.driverState = 'empty';
          return [];
        }
      },
      {
        id: 'distorted_driver',
        mutate: (car) => {
          car.driverState = 'distorted';
          return [];
        }
      },
      {
        id: 'radio_static',
        mutate: (car) => {
          car.radioStatic = true;
          return [];
        }
      },
      {
        id: 'bone_anomaly',
        mutate: (car) => {
          car.xrayBoneAnomaly = true;
          return [];
        }
      },
      {
        id: 'trunk_entity',
        mutate: (car) => {
          car.xrayTrunkEntity = true;
          return [];
        }
      },
      {
        id: 'undercarriage_device',
        mutate: (car) => {
          car.xrayUndercarriageDevice = true;
          return [];
        }
      }
    ];

    expect(cases).toHaveLength(15);

    for (const testCase of cases) {
      const car = makeCleanCar('Е 512 МН');
      car.anomalyId = testCase.id;
      const log = testCase.mutate(car);
      const expectedConfig = anomalyMap.get(testCase.id)!;

      const allowResult = evaluateDecision('allow', car, night5, log, anomalyMap);
      expect(allowResult.correct).toBe(false);
      expect(allowResult.expectedDecision).toBe('deny');
      expect(allowResult.anomalyId).toBe(testCase.id);
      expect(allowResult.reason).toBe(expectedConfig.failReason);

      const denyResult = evaluateDecision('deny', car, night5, log, anomalyMap);
      expect(denyResult.correct).toBe(true);
      expect(denyResult.anomalyId).toBe(testCase.id);
      expect(denyResult.carPassed).toBe(false);

      const hint = getRadioHintForCar(car, night5, log, anomalyMap);
      expect(hint.text).toBe(expectedConfig.radioHint);
      expect(hint.zone).toBe(expectedConfig.highlightZone);
    }
  });
});

describe('4. GameState lifecycle: 2 lives, free restart, rewarded continue, and persistence', () => {
  it('enforces 2 lives, triggers game_over on 2nd mistake, supports rewarded continue and free restart', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    game.startNight(1, 1001);
    let snap = game.getSnapshot();
    expect(snap.screen).toBe('playing');
    expect(snap.lives).toBe(MAX_LIVES);
    expect(snap.activeHint?.text).toContain('Сверь номер');

    // Mistake 1 on car 0 (which is safe in Night 1) -> deny is wrong
    const res1 = game.submitDecision('deny');
    expect(res1?.correct).toBe(false);
    snap = game.getSnapshot();
    expect(snap.screen).toBe('feedback');
    expect(snap.lives).toBe(1);
    expect(snap.feedback?.reason.length).toBeGreaterThan(5);

    game.advanceAfterFeedback();
    snap = game.getSnapshot();
    expect(snap.screen).toBe('playing');
    expect(snap.currentCarIndex).toBe(1);

    // Mistake 2 on car 1
    const wrongDecision = snap.currentCar!.anomalyId ? 'allow' : 'deny';
    const res2 = game.submitDecision(wrongDecision);
    expect(res2?.correct).toBe(false);
    expect(game.getSnapshot().lives).toBe(0);

    game.advanceAfterFeedback();
    snap = game.getSnapshot();
    expect(snap.screen).toBe('game_over');
    expect(snap.currentCarIndex).toBe(1);

    // Rewarded continue restores 1 life on the exact same car
    const continued = game.continueAfterReward();
    expect(continued).toBe(true);
    snap = game.getSnapshot();
    expect(snap.screen).toBe('playing');
    expect(snap.lives).toBe(1);
    expect(snap.currentCarIndex).toBe(1);

    // Free restart resets night to car 0 with 2 full lives
    game.restartNight(1002);
    snap = game.getSnapshot();
    expect(snap.screen).toBe('playing');
    expect(snap.lives).toBe(2);
    expect(snap.currentCarIndex).toBe(0);
    expect(snap.passedLog).toHaveLength(0);
  });

  it('persists unlocked nights, stats, and mute preference across sessions', () => {
    const backend = createMemoryStorage();
    const storage1 = new GameStorage(backend);
    const game1 = new GameState({ storage: storage1 });

    game1.setMuted(true);
    game1.startNight(1, 2025);

    // Play through Night 1 perfectly
    while (game1.getSnapshot().screen === 'playing') {
      const car = game1.getSnapshot().currentCar!;
      const decision = car.anomalyId ? 'deny' : 'allow';
      const res = game1.submitDecision(decision);
      expect(res?.correct).toBe(true);
      game1.advanceAfterFeedback();
    }

    expect(game1.getSnapshot().screen).toBe('night_complete');
    expect(game1.getSnapshot().save.unlockedNight).toBe(2);
    expect(game1.getSnapshot().save.completedNights).toEqual([1]);

    // Reload from same storage in a brand-new GameState instance
    const storage2 = new GameStorage(backend);
    const game2 = new GameState({ storage: storage2 });
    const loaded = game2.getSnapshot().save;
    expect(loaded.unlockedNight).toBe(2);
    expect(loaded.completedNights).toEqual([1]);
    expect(loaded.totalChecked).toBe(5);
    expect(loaded.totalCorrect).toBe(5);
    expect(loaded.bestAccuracy).toBe(100);
    expect(loaded.muted).toBe(true);

    // Complete final Night 14 -> reaches victory screen
    game2.startNight(14, 5050);
    while (game2.getSnapshot().screen === 'playing') {
      const car = game2.getSnapshot().currentCar!;
      const decision = car.anomalyId || car.fixableIssue ? 'deny' : 'allow';
      const res = game2.submitDecision(decision);
      expect(res?.correct).toBe(true);
      game2.advanceAfterFeedback();
    }
    expect(game2.getSnapshot().screen).toBe('victory');
    expect(game2.getSnapshot().save.completedNights).toContain(14);
    expect(game2.getSnapshot().activeEnding?.id).toBe('perfect_protocol');
    expect(game2.getSnapshot().save.unlockedEndings).toContain('perfect_protocol');
  });
});

describe('5. Sprint 1: 3 cameras, intercom, pre-shift briefings, 3 endings, and Endless Shift', () => {
  it('populates non-empty intercom lines for every car and validates camera switching', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    game.startNight(4, 4040, { showBriefing: true });
    expect(game.getSnapshot().screen).toBe('briefing');
    expect(game.getSnapshot().briefing?.fileName).toBe('Записка, лист 4');

    game.confirmBriefing();
    let snap = game.getSnapshot();
    expect(snap.screen).toBe('playing');
    expect(snap.activeCamera).toBe('cam1');
    expect(snap.currentCar!.intercomLine.trim().length).toBeGreaterThan(5);

    game.setCamera('cam2');
    expect(game.getSnapshot().activeCamera).toBe('cam2');
    game.setCamera('cam3');
    expect(game.getSnapshot().activeCamera).toBe('cam3');

    // Submitting a decision resets camera back to cam1 for barrier/gate animation
    const car = game.getSnapshot().currentCar!;
    game.submitDecision(car.anomalyId || car.fixableIssue ? 'deny' : 'allow');
    expect(game.getSnapshot().activeCamera).toBe('cam1');
  });

  it('unlocks narrow_escape ending when final Night 14 finishes with 1 mistake', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });
    game.startNight(14, 5555);

    let madeMistake = false;
    while (game.getSnapshot().screen === 'playing') {
      const car = game.getSnapshot().currentCar!;
      const right = car.anomalyId || car.fixableIssue ? 'deny' : 'allow';
      if (!madeMistake && !car.storyDilemma) {
        madeMistake = true;
        game.submitDecision(right === 'allow' ? 'deny' : 'allow');
      } else {
        game.submitDecision(right);
      }
      game.advanceAfterFeedback();
    }

    const snap = game.getSnapshot();
    expect(snap.screen).toBe('victory');
    expect(snap.activeEnding?.id).toBe('narrow_escape');
    expect(snap.save.unlockedEndings).toContain('narrow_escape');
  });

  it('runs Endless Shift continuously, tracks streak & best record, and supports rewarded continue', () => {
    const backend = createMemoryStorage();
    const storage = new GameStorage(backend);
    const game = new GameState({ storage });

    game.startEndlessShift(7777, { showBriefing: true });
    expect(game.getSnapshot().screen).toBe('briefing');
    game.confirmBriefing();
    expect(game.getSnapshot().mode).toBe('endless');

    // Solve 8 cars cleanly in Endless Shift (interrogating fixable living drivers if needed)
    for (let i = 0; i < 8; i += 1) {
      const car = game.getSnapshot().currentCar!;
      if (car.fixableIssue && !car.fixableIssue.resolved) {
        game.askInterrogationQuestion(
          car.fixableIssue.kind === 'forgot_headlights' ? 'headlights' : 'cargo'
        );
      }
      const updatedCar = game.getSnapshot().currentCar!;
      const detected = detectAnomalies(
        updatedCar,
        game.getSnapshot().nightConfig,
        game.getSnapshot().passedLog
      );
      const decision = detected.length > 0 ? 'deny' : 'allow';
      const res = game.submitDecision(decision);
      expect(res?.correct).toBe(true);
      game.advanceAfterFeedback();
    }

    expect(game.getSnapshot().endlessStreak).toBe(8);
    expect(game.getSnapshot().save.endlessBestStreak).toBe(8);

    // Reload storage to confirm endlessBestStreak persisted
    const reloaded = new GameStorage(backend).load();
    expect(reloaded.endlessBestStreak).toBe(8);

    // Make 2 mistakes -> game_over -> rewarded continue keeps streak
    for (let m = 0; m < 2; m += 1) {
      const car = game.getSnapshot().currentCar!;
      const shouldDeny = Boolean(car.anomalyId || (car.fixableIssue && !car.fixableIssue.resolved));
      const wrong = shouldDeny ? 'allow' : 'deny';
      game.submitDecision(wrong);
      game.advanceAfterFeedback();
    }
    expect(game.getSnapshot().screen).toBe('game_over');
    expect(game.continueAfterReward()).toBe(true);
    expect(game.getSnapshot().screen).toBe('playing');
    expect(game.getSnapshot().lives).toBe(1);
    expect(game.getSnapshot().endlessStreak).toBe(8);
  });
});

describe('6. Psychological horror & tension mechanics: overheat, patience, Dossier 12/12, Paranoia 4th ending', () => {
  it('heats spotlight, trips overheat at 100%, blocks toggling until cooled, then recovers', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });
    game.startNight(2, 2020);

    expect(game.toggleSpotlight()).toBe(true);
    expect(game.getSnapshot().spotlightOn).toBe(true);

    // Tick 5 seconds in 0.25s steps -> exceeds 100 heat at +22/s
    let tripped = false;
    for (let i = 0; i < 20; i += 1) {
      const evs = game.tick(0.25);
      if (evs.includes('overheat')) tripped = true;
    }
    expect(tripped).toBe(true);
    expect(game.getSnapshot().spotlightOn).toBe(false);
    expect(game.getSnapshot().spotlightOverheated).toBe(true);
    // Cannot turn spotlight back on while overheated
    expect(game.toggleSpotlight()).toBe(false);

    // Cool down for 4.0 seconds (-22/s -> drops below 25 threshold)
    for (let i = 0; i < 16; i += 1) {
      game.tick(0.25);
    }
    expect(game.getSnapshot().spotlightOverheated).toBe(false);
    expect(game.toggleSpotlight()).toBe(true);
  });

  it('keeps Night 1 Car 1 untimed, escalates tension on later cars, and triggers fair timeout loss', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });
    game.startNight(1, 1111);

    // Night 1 Car 1 tutorial must stay calm and untimed
    expect(game.getSnapshot().patienceActive).toBe(false);
    for (let i = 0; i < 40; i += 1) {
      game.tick(0.5);
    }
    expect(game.getSnapshot().screen).toBe('playing');
    expect(game.getSnapshot().tensionLevel).toBe('calm');

    // Move to Car 2 where patience pressure is active
    game.submitDecision('allow');
    game.advanceAfterFeedback();
    expect(game.getSnapshot().patienceActive).toBe(true);

    let sawImpatient = false;
    let sawCritical = false;
    let sawTimeout = false;
    for (let i = 0; i < 100; i += 1) {
      const evs = game.tick(0.5);
      if (evs.includes('tension_impatient')) sawImpatient = true;
      if (evs.includes('tension_critical')) sawCritical = true;
      if (evs.includes('timeout')) {
        sawTimeout = true;
        break;
      }
    }

    expect(sawImpatient).toBe(true);
    expect(sawCritical).toBe(true);
    expect(sawTimeout).toBe(true);
    expect(game.getSnapshot().screen).toBe('feedback');
    expect(game.getSnapshot().lives).toBe(1);
  });

  it('tracks CAM-02 repeat inspections, Dossier anomaly discovery, and Paranoia 4th ending', () => {
    const backend = createMemoryStorage();
    const storage = new GameStorage(backend);
    const game = new GameState({ storage });

    game.setDifficulty('paranoia');
    expect(game.getSnapshot().difficulty).toBe('paranoia');

    game.startNight(14, 5151);
    game.setCamera('cam2');
    game.setCamera('cam1');
    game.setCamera('cam2');
    expect(game.getSnapshot().forestInspectCount).toBe(2);

    // Complete Night 14 in Paranoia mode catching all anomalies
    while (game.getSnapshot().screen === 'playing') {
      const car = game.getSnapshot().currentCar!;
      const res = game.submitDecision(car.anomalyId || car.fixableIssue ? 'deny' : 'allow');
      expect(res?.correct).toBe(true);
      game.advanceAfterFeedback();
    }

    const snap = game.getSnapshot();
    expect(snap.screen).toBe('victory');
    expect(snap.activeEnding?.id).toBe('paranoia_master');
    expect(snap.save.unlockedEndings).toContain('paranoia_master');
    expect(snap.save.discoveredAnomalies.length).toBeGreaterThanOrEqual(3);

    // Reload save and confirm Dossier + difficulty persisted
    const reloaded = new GameStorage(backend).load();
    expect(reloaded.difficulty).toBe('paranoia');
    expect(reloaded.discoveredAnomalies).toEqual(snap.save.discoveredAnomalies);
    expect(reloaded.unlockedEndings).toContain('paranoia_master');
  });
});

describe('7. Expansion: Desk start, CAM-4 upcoming cars, X-Ray scanner, Fuse & Dispatch events, Credits/Shop, and Hallucinations', () => {
  it('starts on Desk in idle_empty with manualStart, exposes exact upcomingCars for CAM-4, and animates arrival', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    game.startNight(1, 3030, { manualStart: true });
    let snap = game.getSnapshot();
    expect(snap.screen).toBe('playing');
    expect(snap.workspaceView).toBe('desk');
    expect(snap.shiftPhase).toBe('idle_empty');
    expect(snap.currentCar).toBeNull();
    expect(snap.remainingQueueCount).toBe(5);
    expect(snap.upcomingCars).toHaveLength(5);
    expect(snap.upcomingCars[0].plate).toBe(snap.cars[0].plate);
    expect(snap.patienceActive).toBe(false);

    // Cannot submit decision before calling first car
    expect(game.submitDecision('allow')).toBeNull();

    // Switch to CAM-4 while road is empty -> switches to monitor & cam4
    game.setCamera('cam4');
    expect(game.getSnapshot().activeCamera).toBe('cam4');
    expect(game.getSnapshot().workspaceView).toBe('monitor');

    // Call first car -> switches to cam1 & arriving phase
    expect(game.callNextCar()).toBe(true);
    snap = game.getSnapshot();
    expect(snap.shiftPhase).toBe('arriving');
    expect(snap.activeCamera).toBe('cam1');
    expect(snap.currentCar).not.toBeNull();
    expect(snap.remainingQueueCount).toBe(4);
    expect(snap.upcomingCars).toHaveLength(4);
    expect(snap.upcomingCars[0].plate).toBe(snap.cars[1].plate);

    // Tick 1.0s (2x0.5s) -> completes arrival
    const evs1 = game.tick(0.5);
    expect(evs1).not.toContain('car_arrived');
    const evs2 = game.tick(0.5);
    expect(evs2).toContain('car_arrived');
    expect(game.getSnapshot().shiftPhase).toBe('inspecting');

    // Correct allow sets departing_allow, advance moves next car into arriving
    game.submitDecision('allow');
    expect(game.getSnapshot().shiftPhase).toBe('departing_allow');
    game.advanceAfterFeedback();
    expect(game.getSnapshot().shiftPhase).toBe('arriving');
    expect(game.getSnapshot().remainingQueueCount).toBe(3);
  });

  it('assigns distinct driver personas per night and faithfully copies persona on duplicate_car', () => {
    expect(DRIVER_PERSONAS).toHaveLength(6);
    const night3 = getNightConfig(3);
    const cars = generateNightEncounters(night3, 8888);

    const nonDupPersonas = new Set(
      cars.filter((c) => c.anomalyId !== 'duplicate_car').map((c) => c.driver.personaId)
    );
    expect(nonDupPersonas.size).toBeGreaterThanOrEqual(4);

    for (const car of cars) {
      expect(car.pass.driverRole).toBe(car.driver.roleLabel);
      if (car.anomalyId === 'duplicate_car' && car.duplicateOfIndex !== null) {
        const src = cars[car.duplicateOfIndex];
        expect(car.driver.personaId).toBe(src.driver.personaId);
        expect(car.pass.driverRole).toBe(src.pass.driverRole);
      }
    }
  });

  it('slows patience gently at Desk/X-Ray, runs X-Ray scan to ready, handles fuse trip & dispatch radio bonus', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    game.startNight(2, 4444);
    expect(game.toggleSpotlight()).toBe(true);

    // Stepping to X-Ray turns off spotlight and slows patience progression to 35%
    game.setWorkspaceView('xray');
    expect(game.getSnapshot().workspaceView).toBe('xray');
    expect(game.getSnapshot().spotlightOn).toBe(false);

    expect(game.triggerXRayScan()).toBe(true);
    expect(game.getSnapshot().xrayPhase).toBe('scanning');
    const x1 = game.tick(0.5);
    expect(x1).not.toContain('xray_ready');
    const x2 = game.tick(0.5);
    expect(x2).toContain('xray_ready');
    expect(game.getSnapshot().xrayPhase).toBe('ready');

    // Verify patience advanced gently (1.0s * 0.35 / 42s < 0.02)
    expect(game.getSnapshot().patienceRatio).toBeGreaterThan(0);
    expect(game.getSnapshot().patienceRatio).toBeLessThan(0.03);

    // Advance time on Desk to trigger Dispatch call (14s) and Electrical Fuse trip (30s)
    game.setWorkspaceView('desk');
    let sawDispatchRing = false;
    let sawFuseTrip = false;
    for (let i = 0; i < 65; i += 1) {
      const evs = game.tick(0.5);
      if (evs.includes('dispatch_ring')) {
        sawDispatchRing = true;
        const beforeCredits = game.getSnapshot().save.credits;
        const call = game.answerDispatchCall();
        expect(call?.answered).toBe(true);
        expect(game.getSnapshot().save.credits).toBe(beforeCredits + DISPATCH_BONUS);
      }
      if (evs.includes('fuse_trip')) {
        sawFuseTrip = true;
        expect(game.getSnapshot().fuseTripped).toBe(true);
        // Spotlight blocked while fuse is tripped
        game.setWorkspaceView('monitor');
        expect(game.toggleSpotlight()).toBe(false);
        game.setWorkspaceView('desk');
        expect(game.resetFuse()).toBe(true);
        expect(game.getSnapshot().fuseTripped).toBe(false);
        break;
      }
    }
    expect(sawDispatchRing).toBe(true);
    expect(sawFuseTrip).toBe(true);
  });

  it('awards credits, verifies clean original upgrade descriptions, persists catch counts, and applies shop upgrades', () => {
    const backend = createMemoryStorage();
    const storage = new GameStorage(backend);
    const game = new GameState({ storage });

    expect(UPGRADES).toHaveLength(7);
    for (const u of UPGRADES) {
      expect(u.description.toLowerCase()).not.toContain('papers');
      expect(u.description.toLowerCase()).not.toContain('monkeys');
    }

    // Complete Night 1 cleanly (5 cars * 50₽ + 150₽ perfect bonus = 400₽)
    game.startNight(1, 1234);
    while (game.getSnapshot().screen === 'playing') {
      const car = game.getSnapshot().currentCar!;
      game.submitDecision(car.anomalyId ? 'deny' : 'allow');
      game.advanceAfterFeedback();
    }

    let snap = game.getSnapshot();
    expect(snap.screen).toBe('night_complete');
    expect(snap.nightStats.earnedCredits).toBe(5 * REWARD_PER_CAR.standard);
    expect(snap.nightStats.perfectBonus).toBe(PERFECT_NIGHT_BONUS);
    expect(snap.save.credits).toBe(5 * REWARD_PER_CAR.standard + PERFECT_NIGHT_BONUS);
    const totalCatches = Object.values(snap.save.anomalyCatchCounts).reduce((a, b) => a + b, 0);
    expect(totalCatches).toBe(2);

    // Purchase stabilizer (380₽) -> leaves 20₽, grants 3 maxLives on next night
    expect(game.buyUpgrade('stabilizer')).toBe(true);
    expect(game.buyUpgrade('stabilizer')).toBe(false);
    expect(game.buyUpgrade('cooler')).toBe(false);
    expect(game.getSnapshot().save.credits).toBe(20);
    expect(game.getSnapshot().maxLives).toBe(MAX_LIVES + 1);

    game.startNight(2, 2222);
    expect(game.getSnapshot().lives).toBe(3);

    // Mistake deducts up to PENALTY_PER_MISTAKE (clamped at 0)
    const car = game.getSnapshot().currentCar!;
    game.submitDecision(car.anomalyId ? 'allow' : 'deny');
    expect(game.getSnapshot().save.credits).toBe(0);
    expect(game.getSnapshot().feedback?.creditsDelta).toBe(-Math.min(20, PENALTY_PER_MISTAKE));

    // Persistence check across reload
    const reloaded = new GameStorage(backend).load();
    expect(reloaded.upgrades).toContain('stabilizer');
    expect(Object.values(reloaded.anomalyCatchCounts).reduce((a, b) => a + b, 0)).toBe(2);
  });

  it('spawns non-jumpscare CAM-4 watcher hallucination after cooldown, auto-clears it, and never alters rule outcomes', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });

    // Start Night 2 and tick past initial 12s hallucination cooldown
    game.startNight(2, 7070);
    for (let i = 0; i < 26; i += 1) {
      game.tick(0.5);
    }

    const camEvents = game.setCamera('cam4');
    expect(camEvents).toContain('hallucination');
    let snap = game.getSnapshot();
    expect(snap.activeHallucination?.kind).toBe('cam4_watcher');
    expect(snap.activeHallucination?.camera).toBe('cam4');

    // Auto-clears after its ~2.6s duration
    for (let i = 0; i < 6; i += 1) {
      game.tick(0.5);
    }
    expect(game.getSnapshot().activeHallucination).toBeNull();

    // Verify RuleEngine decision on current car is completely unaffected by hallucinations
    const car = game.getSnapshot().currentCar!;
    const res = game.submitDecision(car.anomalyId ? 'deny' : 'allow');
    expect(res?.correct).toBe(true);
  });
});


