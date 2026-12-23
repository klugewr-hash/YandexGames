import { describe, expect, it } from 'vitest';
import { GameState, MAX_LIVES } from '../src/engine/GameState';
import {
  ANOMALIES,
  NIGHTS,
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
  'radio_static'
];

describe('1. Config integrity (anomalies.json & nights.json)', () => {
  it('defines all 12 unique anomalies with complete metadata', () => {
    expect(ANOMALIES).toHaveLength(12);
    const ids = ANOMALIES.map((a) => a.id);
    expect(new Set(ids).size).toBe(12);
    expect(ids).toEqual(expect.arrayContaining(EXPECTED_ANOMALY_IDS));

    for (const anomaly of ANOMALIES) {
      expect(anomaly.minNight).toBeGreaterThanOrEqual(1);
      expect(anomaly.minNight).toBeLessThanOrEqual(5);
      expect(anomaly.radioHint.trim().length).toBeGreaterThan(5);
      expect(anomaly.failReason.trim().length).toBeGreaterThan(5);
    }
  });

  it('defines 5 ordered nights with valid anomaly references and minNight constraints', () => {
    expect(NIGHTS).toHaveLength(5);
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

    // Night 5 must allow all 12 anomalies
    expect(NIGHTS[4].allowedAnomalies).toHaveLength(12);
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

describe('3. RuleEngine evaluation for all 12 anomalies and clean cars', () => {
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
        authorizedOccupants: 1,
        driverCode: 'Д-11'
      },
      headlightsOn: true,
      handprintOnGlass: false,
      forestEyes: false,
      extraPassenger: false,
      driverState: 'normal',
      radioStatic: false,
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

  it('accurately detects and explains every single one of the 12 anomalies', () => {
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
      }
    ];

    expect(cases).toHaveLength(12);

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

    // Complete Night 5 -> reaches victory screen
    game2.startNight(5, 5050);
    while (game2.getSnapshot().screen === 'playing') {
      const car = game2.getSnapshot().currentCar!;
      const decision = car.anomalyId ? 'deny' : 'allow';
      const res = game2.submitDecision(decision);
      expect(res?.correct).toBe(true);
      game2.advanceAfterFeedback();
    }
    expect(game2.getSnapshot().screen).toBe('victory');
    expect(game2.getSnapshot().save.completedNights).toContain(5);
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
    expect(game.getSnapshot().briefing?.fileName).toBe('АРХИВ_04.TXT');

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
    game.submitDecision(car.anomalyId ? 'deny' : 'allow');
    expect(game.getSnapshot().activeCamera).toBe('cam1');
  });

  it('unlocks narrow_escape ending when Night 5 finishes with 1 mistake', () => {
    const storage = new GameStorage(createMemoryStorage());
    const game = new GameState({ storage });
    game.startNight(5, 5555);

    let madeMistake = false;
    while (game.getSnapshot().screen === 'playing') {
      const car = game.getSnapshot().currentCar!;
      const right = car.anomalyId ? 'deny' : 'allow';
      if (!madeMistake) {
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

    // Solve 8 cars cleanly in Endless Shift
    for (let i = 0; i < 8; i += 1) {
      const car = game.getSnapshot().currentCar!;
      const detected = detectAnomalies(
        car,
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
      const wrong = car.anomalyId ? 'allow' : 'deny';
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

    // Cool down for 3.5 seconds (-26/s -> drops below 25 threshold)
    for (let i = 0; i < 14; i += 1) {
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

    game.startNight(5, 5151);
    game.setCamera('cam2');
    game.setCamera('cam1');
    game.setCamera('cam2');
    expect(game.getSnapshot().forestInspectCount).toBe(2);

    // Complete Night 5 in Paranoia mode catching all anomalies
    while (game.getSnapshot().screen === 'playing') {
      const car = game.getSnapshot().currentCar!;
      const res = game.submitDecision(car.anomalyId ? 'deny' : 'allow');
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
