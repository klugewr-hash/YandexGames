import { describe, expect, it } from 'vitest';
import { GameState } from '../src/engine/GameState';
import { generateNightEncounters, getNightConfig } from '../src/engine/NightGenerator';
import { detectAnomalies, evaluateDecision } from '../src/engine/RuleEngine';
import { SaveManager } from '../src/engine/SaveManager';
import { GameStorage } from '../src/engine/Storage';
import { buildMorningReport, getCharacterCurrentStatus } from '../src/engine/StoryDirector';
import { renderCorkboardMarkup } from '../src/ui/CorkboardModal';
import { renderPassDocumentMarkup } from '../src/ui/PassModal';

class MemoryStore {
  private readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function createState(): GameState {
  const store = new MemoryStore();
  return new GameState({
    storage: new GameStorage(store),
    saveManager: new SaveManager(store)
  });
}

describe('Phase 4: photo_mismatch (22nd anomaly), Prologue, Moral Dilemmas & Morning Report', () => {
  it('detects photo_mismatch in RuleEngine and renders 3x4 driver ID photo on PassModal', () => {
    const night4 = getNightConfig(4);
    const car = generateNightEncounters(night4, 4041)[0];
    expect(car.pass.photoNpcId).toBe(car.driver.npcId);
    expect(detectAnomalies(car, night4, [])).toEqual([]);

    const passHtml = renderPassDocumentMarkup(car.pass, night4.shiftDate);
    expect(passHtml).toContain('pass-photo-frame');
    expect(passHtml).toContain('ФОТО 3×4');

    const forged = {
      ...car,
      pass: {
        ...car.pass,
        photoNpcId: car.driver.npcId === 'mikhalych' ? ('krasnov' as const) : ('mikhalych' as const)
      }
    };
    expect(detectAnomalies(forged, night4, [])).toContain('photo_mismatch');
    const res = evaluateDecision('deny', forged, night4, []);
    expect(res.correct).toBe(true);
    expect(res.anomalyId).toBe('photo_mismatch');
  });

  it('runs Interactive Prologue cleanly, unlocks Volkov clue & Tape 1, and enters Barracks', () => {
    const state = createState();
    state.startNewGameInSlot('slot_1', 'standard', undefined, false, {
      showBriefing: true,
      includePrologue: true
    });

    expect(state.getSnapshot().screen).toBe('briefing');
    expect(state.getSnapshot().mode).toBe('prologue');
    state.confirmBriefing();

    // Car 0: Mikhalych (clean, untimed)
    expect(state.getSnapshot().patienceActive).toBe(false);
    expect(state.getSnapshot().currentCar?.driver.npcId).toBe('mikhalych');
    const talk = state.askInterrogationQuestion('dilemma');
    expect(talk?.exchange.answer).toContain('Волков');
    expect(state.submitDecision('allow')?.correct).toBe(true);
    state.advanceAfterFeedback();

    // Car 1: Missing stamp
    expect(state.getSnapshot().currentCar?.anomalyId).toBe('missing_stamp');
    expect(state.submitDecision('deny')?.correct).toBe(true);
    state.advanceAfterFeedback();

    const done = state.getSnapshot();
    expect(done.screen).toBe('night_complete');
    expect(done.worldFlags.discoveredClues).toContain('clue_volkov_note');
    expect(done.worldFlags.collectedTapes).toContain('tape_01');

    // Enter Barracks after Prologue
    expect(state.enterBarracks()).toBe(true);
    expect(state.getSnapshot().screen).toBe('barracks');
  });

  it('triggers Krasnov clue on Night 2 interrogation and updates character status', () => {
    const state = createState();
    state.startNight(2, 2022);

    while (state.getSnapshot().screen === 'playing') {
      const car = state.getSnapshot().currentCar!;
      if (car.driver.npcId === 'krasnov' && car.storyClueOnTalk) {
        const out = state.askInterrogationQuestion('dilemma');
        expect(out?.unlockedClueId).toBe('clue_krasnov_offer');
        break;
      }
      const shouldDeny = Boolean(car.anomalyId || car.fixableIssue);
      state.submitDecision(shouldDeny ? 'deny' : 'allow');
      state.advanceAfterFeedback();
    }

    const flags = state.getSnapshot().worldFlags;
    expect(flags.discoveredClues).toContain('clue_krasnov_offer');
    expect(flags.npcDecisions.krasnov).toBe('met_n2');
    expect(getCharacterCurrentStatus('krasnov', flags)).toContain('операцию матери');
  });

  it('resolves Moral Dilemma #1 (Anna Ambulance, Night 3) along both mercy and protocol paths', () => {
    // Path A: Mercy (allow Anna without stamp)
    const stateMercy = createState();
    stateMercy.startNight(3, 3033);
    while (stateMercy.getSnapshot().screen === 'playing') {
      const car = stateMercy.getSnapshot().currentCar!;
      if (car.storyDilemma?.id === 'dilemma_anna_ambulance') {
        const q = stateMercy.askInterrogationQuestion('dilemma');
        expect(q?.exchange.answer).toContain('чёрной пыли');
        const res = stateMercy.submitDecision('allow');
        expect(res?.correct).toBe(true);
        expect(res?.storyOutcome?.npcDecisionValue).toBe('saved_n3');
        break;
      }
      const shouldDeny = Boolean(car.anomalyId || car.fixableIssue);
      stateMercy.submitDecision(shouldDeny ? 'deny' : 'allow');
      stateMercy.advanceAfterFeedback();
    }

    const mercyFlags = stateMercy.getSnapshot().worldFlags;
    expect(mercyFlags.npcDecisions.anna).toBe('saved_n3');
    expect(mercyFlags.discoveredClues).toContain('clue_anna_report');
    expect(mercyFlags.humanity).toBeGreaterThan(0);

    const mercyReport = buildMorningReport(3, mercyFlags, stateMercy.getSnapshot().nightStats, 0);
    expect(mercyReport.personalLetters.join(' ')).toContain('Записка от Анны');

    const corkHtml = renderCorkboardMarkup({
      completedNight: 3,
      worldFlags: mercyFlags,
      activeTab: 'roster',
      selectedClueId: null,
      activeTapeId: null
    });
    expect(corkHtml).toContain('Довезла раненого рабочего');

    // Path B: Protocol (deny Anna)
    const stateProtocol = createState();
    stateProtocol.startNight(3, 3033);
    while (stateProtocol.getSnapshot().screen === 'playing') {
      const car = stateProtocol.getSnapshot().currentCar!;
      if (car.storyDilemma?.id === 'dilemma_anna_ambulance') {
        const beforeCredits = stateProtocol.getSnapshot().save.credits;
        const res = stateProtocol.submitDecision('deny');
        expect(res?.correct).toBe(true);
        expect(stateProtocol.getSnapshot().save.credits).toBe(beforeCredits + 90);
        break;
      }
      const shouldDeny = Boolean(car.anomalyId || car.fixableIssue);
      stateProtocol.submitDecision(shouldDeny ? 'deny' : 'allow');
      stateProtocol.advanceAfterFeedback();
    }

    const protocolFlags = stateProtocol.getSnapshot().worldFlags;
    expect(protocolFlags.npcDecisions.anna).toBe('denied_n3');
    expect(protocolFlags.loyalty).toBeGreaterThan(0);
    const protocolReport = buildMorningReport(
      3,
      protocolFlags,
      stateProtocol.getSnapshot().nightStats,
      0
    );
    expect(protocolReport.personalLetters.join(' ')).toContain('не успели');
  });

  it('resolves Moral Dilemma #2 (Father & Child, Night 5) and unlocks evacuation clue on mercy', () => {
    const state = createState();
    state.startNight(5, 5055);

    let sawDilemma = false;
    while (state.getSnapshot().screen === 'playing') {
      const car = state.getSnapshot().currentCar!;
      if (car.storyDilemma?.id === 'dilemma_father_child') {
        sawDilemma = true;
        expect(car.extraPassenger).toBe(true);
        expect(car.xrayHeartRateBpm).toBeGreaterThan(0);
        const res = state.submitDecision('allow');
        expect(res?.correct).toBe(true);
        break;
      }
      const shouldDeny = Boolean(car.anomalyId || car.fixableIssue);
      state.submitDecision(shouldDeny ? 'deny' : 'allow');
      state.advanceAfterFeedback();
    }

    expect(sawDilemma).toBe(true);
    const flags = state.getSnapshot().worldFlags;
    expect(flags.npcDecisions.family_n5).toBe('saved');
    expect(flags.discoveredClues).toContain('clue_evac_list');
  });
});
