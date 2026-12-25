import { describe, expect, it } from 'vitest';
import {
  buildInterrogationQuestions,
  evaluateInterrogationQuestion
} from '../src/engine/DialogueEngine';
import { FIXABLE_HELP_BONUS, GameState, REWARD_PER_CAR } from '../src/engine/GameState';
import {
  ANOMALIES,
  DRIVER_PERSONAS,
  createAnomalyMap,
  generateNightEncounters,
  getNightConfig
} from '../src/engine/NightGenerator';
import { detectAnomalies, evaluateDecision, getRadioHintForCar } from '../src/engine/RuleEngine';
import { SaveManager } from '../src/engine/SaveManager';
import { applyWorldFlagsDelta, createDefaultWorldFlags, sanitizeWorldFlags } from '../src/engine/WorldFlags';
import type { AnomalyId, CarEncounter } from '../src/engine/types';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
}

function makeBaseCar(nightNumber = 5): CarEncounter {
  const night = getNightConfig(nightNumber);
  return {
    index: 1,
    id: 'p2-test-car',
    plate: 'Е 402 КМ',
    vehicle: {
      type: 'van',
      typeLabel: 'Фургон',
      colorId: 'forest',
      colorLabel: 'хвойный',
      hex: '#2f4b44',
      accentHex: '#1f332e'
    },
    driver: { ...DRIVER_PERSONAS[1] },
    pass: {
      plate: 'Е 402 КМ',
      vehicleLabel: 'Фургон · хвойный',
      vehicleType: 'van',
      vehicleColor: 'forest',
      shiftDate: night.shiftDate,
      hasStamp: true,
      uvWatermarkValid: true,
      routeSector: 'Сектор А-1 · Подстанция',
      cargoLabel: 'Запчасти насоса',
      waybillVerified: true,
      authorizedOccupants: 1,
      driverCode: 'Д-52',
      driverRole: DRIVER_PERSONAS[1].roleLabel
    },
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
    xrayCargoLabel: 'Запчасти насоса',
    uvForgedStamp: false,
    blinklessStare: false,
    voiceLoopEcho: false,
    oscilloscopeProfile: 'natural',
    spokenRoute: 'Сектор А-1 · Подстанция',
    spokenCargo: 'Запчасти насоса',
    fixableIssue: null,
    anomalyId: null,
    duplicateOfIndex: null,
    intercomLine: 'Доставка техдеталей на подстанцию.',
    impatientLine: 'Дежурный, открывай быстрее!'
  };
}

describe('Phase 2: 6 New Forensic & Behavioral Anomalies', () => {
  const night5 = getNightConfig(5);
  const anomalyMap = createAnomalyMap(ANOMALIES);

  it('detects and evaluates all 6 new Phase 2 anomalies cleanly', () => {
    const cases: Array<{ id: AnomalyId; mutate: (car: CarEncounter) => void }> = [
      {
        id: 'uv_forged_stamp',
        mutate: (c) => {
          c.uvForgedStamp = true;
          c.pass.uvWatermarkValid = false;
        }
      },
      {
        id: 'voice_loop_echo',
        mutate: (c) => {
          c.voiceLoopEcho = true;
          c.oscilloscopeProfile = 'loop';
        }
      },
      {
        id: 'interrogation_lie_route',
        mutate: (c) => {
          c.spokenRoute = 'Сектор Д-7 · Ремзона';
        }
      },
      {
        id: 'interrogation_lie_cargo',
        mutate: (c) => {
          c.xrayCargoLabel = 'Герметичные колбы с сажей';
        }
      },
      {
        id: 'blinkless_stare',
        mutate: (c) => {
          c.blinklessStare = true;
        }
      },
      {
        id: 'heartbeat_zero',
        mutate: (c) => {
          c.xrayHeartRateBpm = 0;
        }
      }
    ];

    for (const testCase of cases) {
      const car = makeBaseCar(5);
      car.anomalyId = testCase.id;
      testCase.mutate(car);

      const detected = detectAnomalies(car, night5, []);
      expect(detected).toEqual([testCase.id]);

      const denyRes = evaluateDecision('deny', car, night5, [], anomalyMap);
      expect(denyRes.correct).toBe(true);
      expect(denyRes.anomalyId).toBe(testCase.id);

      const allowRes = evaluateDecision('allow', car, night5, [], anomalyMap);
      expect(allowRes.correct).toBe(false);
      expect(allowRes.anomalyId).toBe(testCase.id);

      const hint = getRadioHintForCar(car, night5, [], anomalyMap);
      expect(hint.text.length).toBeGreaterThan(10);
    }
  });
});

describe('Phase 2: Interrogation, Oscilloscope & Fixable Living Offenders', () => {
  const night2 = getNightConfig(2);
  const anomalyMap = createAnomalyMap(ANOMALIES);

  it('resolves forgot_headlights via interrogation and turns headlights ON live', () => {
    const car = makeBaseCar(2);
    car.headlightsOn = false;
    car.fixableIssue = {
      kind: 'forgot_headlights',
      resolved: false,
      resolutionNote: 'Водитель извинился и включил ближний свет.'
    };

    // Before interrogation: not an anomaly, but unresolved protocol defect
    expect(detectAnomalies(car, night2, [])).toEqual([]);
    const allowBefore = evaluateDecision('allow', car, night2, [], anomalyMap);
    expect(allowBefore.correct).toBe(false);
    expect(allowBefore.fixableUnresolved).toBe(true);

    const denyBefore = evaluateDecision('deny', car, night2, [], anomalyMap);
    expect(denyBefore.correct).toBe(true);
    expect(denyBefore.fixableUnresolved).toBe(true);

    // Ask about headlights -> living driver fixes it!
    const qs = buildInterrogationQuestions(car);
    expect(qs.some((q) => q.id === 'headlights')).toBe(true);
    const outcome = evaluateInterrogationQuestion(car, 'headlights', 'Почему без фар?');
    expect(outcome.resolvedFixable).toBe(true);
    expect(outcome.headlightsTurnedOn).toBe(true);
    expect(outcome.mutatedCar.headlightsOn).toBe(true);
    expect(outcome.mutatedCar.fixableIssue?.resolved).toBe(true);

    // After interrogation: clean car -> ALLOW succeeds with fixableHelped flag
    const allowAfter = evaluateDecision('allow', outcome.mutatedCar, night2, [], anomalyMap);
    expect(allowAfter.correct).toBe(true);
    expect(allowAfter.fixableHelped).toBe(true);
  });

  it('does NOT fix real headlights_off anomaly when interrogated', () => {
    const car = makeBaseCar(2);
    car.headlightsOn = false;
    car.anomalyId = 'headlights_off';

    const outcome = evaluateInterrogationQuestion(car, 'headlights', 'Почему без фар?');
    expect(outcome.resolvedFixable).toBe(false);
    expect(outcome.headlightsTurnedOn).toBe(false);
    expect(outcome.mutatedCar.headlightsOn).toBe(false);
    expect(detectAnomalies(outcome.mutatedCar, night2, [])).toEqual(['headlights_off']);
  });

  it('resolves missing_waybill via cargo interrogation and exposes voice_loop_echo on oscilloscope', () => {
    const waybillCar = makeBaseCar(2);
    waybillCar.pass.waybillVerified = false;
    waybillCar.fixableIssue = {
      kind: 'missing_waybill',
      resolved: false,
      resolutionNote: 'Водитель предъявил доп. накладную на груз.'
    };
    const cargoOut = evaluateInterrogationQuestion(waybillCar, 'cargo', 'Где накладная?');
    expect(cargoOut.resolvedFixable).toBe(true);
    expect(cargoOut.mutatedCar.pass.waybillVerified).toBe(true);

    const echoCar = makeBaseCar(3);
    echoCar.anomalyId = 'voice_loop_echo';
    echoCar.voiceLoopEcho = true;
    echoCar.oscilloscopeProfile = 'loop';
    const echoOut = evaluateInterrogationQuestion(echoCar, 'route', 'Куда едете?');
    expect(echoOut.exchange.oscilloscope).toBe('loop');
    expect(echoOut.exchange.suspiciousTag).toBe('МЕХАНИЧЕСКИЙ ЦИКЛ');
    expect(echoOut.exchange.answer).toContain(echoCar.intercomLine);
  });
});

describe('Phase 2: UV Lamp, WorldFlags persistence & GameState integration', () => {
  it('tracks UV checks, interrogations, and humanity/loyalty bonuses inside active save slot', () => {
    const mem = createMemoryStorage();
    const state = new GameState({ saveManager: new SaveManager(mem) });

    // Find a seed on Night 1 that produces a forgot_headlights fixable car
    const night1 = getNightConfig(1);
    let chosenSeed = 1001;
    let fixableIdx = -1;
    for (let s = 1; s <= 100; s += 1) {
      const cars = generateNightEncounters(night1, s);
      const idx = cars.findIndex((c) => c.fixableIssue?.kind === 'forgot_headlights');
      if (idx > 0) {
        chosenSeed = s;
        fixableIdx = idx;
        break;
      }
    }
    expect(fixableIdx).toBeGreaterThan(0);

    state.startNight(1, chosenSeed);

    // Test UV toggle on car 0
    expect(state.toggleUvLight()).toBe(true);
    expect(state.getSnapshot().passOpen).toBe(true);
    expect(state.getSnapshot().uvLightOn).toBe(true);
    expect(state.getSnapshot().worldFlags.uvChecksCount).toBe(1);
    expect(state.toggleUvLight()).toBe(false);

    // Advance cleanly to the fixable car
    for (let i = 0; i < fixableIdx; i += 1) {
      const car = state.getSnapshot().currentCar!;
      const decision = car.anomalyId || (car.fixableIssue && !car.fixableIssue.resolved) ? 'deny' : 'allow';
      state.submitDecision(decision);
      state.advanceAfterFeedback();
    }

    const fixableCar = state.getSnapshot().currentCar!;
    expect(fixableCar.fixableIssue?.kind).toBe('forgot_headlights');
    expect(fixableCar.headlightsOn).toBe(false);

    // Interrogate -> headlights turn ON -> allow -> +15 bonus & humanity +2
    const creditsBefore = state.getSnapshot().save.credits;
    const outcome = state.askInterrogationQuestion('headlights');
    expect(outcome?.headlightsTurnedOn).toBe(true);
    expect(state.getSnapshot().currentCar?.headlightsOn).toBe(true);

    const decisionRes = state.submitDecision('allow');
    expect(decisionRes?.correct).toBe(true);
    expect(decisionRes?.fixableHelped).toBe(true);
    expect(state.getSnapshot().save.credits).toBe(
      creditsBefore + REWARD_PER_CAR.standard + FIXABLE_HELP_BONUS
    );

    // Reload from SaveManager and verify WorldFlags persisted cleanly
    const reloaded = new GameState({ saveManager: new SaveManager(mem) });
    const flags = reloaded.getSnapshot().worldFlags;
    expect(flags.uvChecksCount).toBe(1);
    expect(flags.interrogationsCount).toBe(1);
    expect(flags.fixableHelped).toBe(1);
    expect(flags.humanity).toBeGreaterThanOrEqual(2);
  });

  it('sanitizes and clamps WorldFlags safely', () => {
    const base = createDefaultWorldFlags();
    const updated = applyWorldFlagsDelta(base, {
      loyalty: 200,
      humanity: -999,
      lucidity: -150,
      breach: 3,
      npcDecision: ['anna', 'helped'],
      clueId: 'tape_01',
      tapeId: 'volkov_1'
    });
    expect(updated.loyalty).toBe(100);
    expect(updated.humanity).toBe(-50);
    expect(updated.lucidity).toBe(0);
    expect(updated.breach).toBe(3);
    expect(updated.npcDecisions.anna).toBe('helped');
    expect(updated.discoveredClues).toEqual(['tape_01']);
    expect(updated.collectedTapes).toEqual(['volkov_1']);

    const clean = sanitizeWorldFlags({ loyalty: NaN, lucidity: 500, breach: -4 });
    expect(clean.loyalty).toBe(0);
    expect(clean.lucidity).toBe(100);
    expect(clean.breach).toBe(0);
  });
});
