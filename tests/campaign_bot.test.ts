import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, ALL_ENDING_IDS, evaluateAchievements } from '../src/engine/Achievements';
import { BALANCE, GameState } from '../src/engine/GameState';
import { ANOMALIES, CORKBOARD, NIGHTS, STORY } from '../src/engine/NightGenerator';
import { detectAnomalies } from '../src/engine/RuleEngine';
import { SaveManager } from '../src/engine/SaveManager';
import { buildNpcEpilogues } from '../src/engine/StoryDirector';
import { createDefaultSaveData, type StorageLike } from '../src/engine/Storage';
import { createDefaultWorldFlags } from '../src/engine/WorldFlags';
import type { CarEncounter, EndingId, PlayerDecision } from '../src/engine/types';
import { renderArchiveMarkup } from '../src/ui/ArchiveModal';
import { renderBarracksMarkup } from '../src/ui/BarracksView';
import { renderCorkboardMarkup } from '../src/ui/CorkboardModal';
import { renderEndingViewMarkup } from '../src/ui/EndingView';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      map.set(key, value);
    }
  };
}

type DilemmaPolicy = (dilemmaId: string) => PlayerDecision;

function solveCarCleanly(
  game: GameState,
  car: CarEncounter,
  dilemmaPolicy: DilemmaPolicy
): void {
  if (car.storyDilemma) {
    const dec = dilemmaPolicy(car.storyDilemma.id);
    const res = game.submitDecision(dec);
    expect(res?.correct).toBe(true);
    game.advanceAfterFeedback();
    return;
  }

  if (car.fixableIssue && !car.fixableIssue.resolved) {
    game.askInterrogationQuestion(
      car.fixableIssue.kind === 'forgot_headlights' ? 'headlights' : 'cargo'
    );
  }
  const snap = game.getSnapshot();
  const updatedCar = snap.currentCar!;
  const anomalies = detectAnomalies(
    updatedCar,
    snap.nightConfig,
    snap.passedLog,
    snap.activeDirective
  );
  const decision: PlayerDecision = anomalies.length > 0 ? 'deny' : 'allow';
  const res = game.submitDecision(decision);
  expect(
    res?.correct,
    `Expected clean decision (${decision}) on Night ${snap.nightNumber}, car ${updatedCar.id}, anomaly=${updatedCar.anomalyId}`
  ).toBe(true);
  game.advanceAfterFeedback();
}

function playFullCampaign(options: {
  seedBase: number;
  difficulty?: 'story' | 'standard' | 'paranoia';
  dilemmaPolicy?: DilemmaPolicy;
  payMotherFund?: boolean;
  collectAllTapes?: boolean;
  mistakeOnNight14?: boolean;
  mistakeOnEarlyNights?: number;
  saveManager?: SaveManager;
}): GameState {
  const saveManager = options.saveManager ?? new SaveManager(createMemoryStorage());
  const game = new GameState({ saveManager });
  const difficulty = options.difficulty ?? 'standard';
  const policy: DilemmaPolicy = options.dilemmaPolicy ?? (() => 'allow');

  game.startNewGameInSlot('slot_1', difficulty, undefined, false, {
    showBriefing: false,
    manualStart: false,
    includePrologue: false
  });

  let earlyMistakesLeft = options.mistakeOnEarlyNights ?? 0;

  for (let night = 1; night <= NIGHTS.length; night += 1) {
    if (night > 1) {
      game.startNight(night, options.seedBase + night * 97, {
        showBriefing: false,
        manualStart: false
      });
    } else {
      game.startNight(1, options.seedBase + 97, {
        showBriefing: false,
        manualStart: false
      });
    }

    let madeN14Mistake = false;
    let madeEarlyMistakeThisNight = false;
    while (game.getSnapshot().screen === 'playing') {
      const car = game.getSnapshot().currentCar!;
      if (night === 14 && options.mistakeOnNight14 && !madeN14Mistake && !car.storyDilemma) {
        madeN14Mistake = true;
        const shouldDeny = Boolean(car.anomalyId || car.fixableIssue);
        game.submitDecision(shouldDeny ? 'allow' : 'deny');
        game.advanceAfterFeedback();
      } else if (
        night >= 2 &&
        night <= 10 &&
        earlyMistakesLeft > 0 &&
        !madeEarlyMistakeThisNight &&
        !car.storyDilemma &&
        !car.anomalyId &&
        !car.fixableIssue
      ) {
        earlyMistakesLeft -= 1;
        madeEarlyMistakeThisNight = true;
        game.submitDecision('deny');
        game.advanceAfterFeedback();
      } else {
        solveCarCleanly(game, car, policy);
      }
    }

    const afterNight = game.getSnapshot();
    if (night < NIGHTS.length) {
      expect(afterNight.screen).toBe('night_complete');
      game.enterBarracks();
      if (options.collectAllTapes) {
        for (const tape of CORKBOARD.tapes) {
          if (tape.unlockNight <= night) {
            game.collectTape(tape.id);
          }
        }
      }
      if (options.payMotherFund) {
        while (game.payMotherFund(100)) {
          // pay as much as available each morning
        }
      }
    } else {
      expect(afterNight.screen).toBe('victory');
    }
  }

  return game;
}

describe('Phase 6: 14-Night Campaign Bot (200 Seeds) & Economy Balance', () => {
  it(
    'completes all 14 nights cleanly across 200 seeds with zero contradictions and balanced economy',
    () => {
      let minTotalCreditsEarned = Number.POSITIVE_INFINITY;
      let totalCarsChecked = 0;

      for (let s = 0; s < 200; s += 1) {
        const saveManager = new SaveManager(createMemoryStorage());
        const game = new GameState({ saveManager });
        const seedBase = 10000 + s * 31;

        for (let night = 1; night <= NIGHTS.length; night += 1) {
          game.startNight(night, seedBase + night * 13, {
            showBriefing: false,
            manualStart: false
          });

          while (game.getSnapshot().screen === 'playing') {
            const car = game.getSnapshot().currentCar!;
            solveCarCleanly(game, car, (dilemmaId) => {
              if (dilemmaId === 'dilemma_final_krasnov_squad') return 'allow';
              return 'deny';
            });
            totalCarsChecked += 1;
          }

          const expectedScreen = night === NIGHTS.length ? 'victory' : 'night_complete';
          expect(game.getSnapshot().screen).toBe(expectedScreen);
        }

        const finalCredits = game.getSnapshot().save.credits;
        if (finalCredits < minTotalCreditsEarned) {
          minTotalCreditsEarned = finalCredits;
        }
      }

      expect(totalCarsChecked).toBeGreaterThanOrEqual(200 * 80);
      // Clean campaign easily pays 1200 RUB mother fund + key upgrades (cooler 140 + scanner 180 + uv_booster 160 = 480)
      expect(minTotalCreditsEarned).toBeGreaterThanOrEqual(1200 + 480);
    },
    25000
  );
});

describe('Phase 6: All 7 Endings Deterministically Reachable & 6 NPC Epilogues', () => {
  it('reaches every single one of the 7 endings deterministically and generates 6 NPC epilogues', () => {
    const reached = new Set<EndingId>();

    // 1. perfect_protocol (High accuracy + loyal to OKO-1)
    const gPerfect = playFullCampaign({
      seedBase: 2100,
      dilemmaPolicy: (id) => (id === 'dilemma_final_krasnov_squad' ? 'allow' : 'deny')
    });
    expect(gPerfect.getSnapshot().activeEnding?.id).toBe('perfect_protocol');
    reached.add('perfect_protocol');

    // 2. witness (Investigation >= 70% + helped Lena or Volkov)
    const gWitness = playFullCampaign({
      seedBase: 2200,
      collectAllTapes: true,
      dilemmaPolicy: (id) =>
        id === 'dilemma_lena_disks' || id === 'dilemma_volkov_return' ? 'allow' : 'deny'
    });
    expect(gWitness.getSnapshot().investigationProgress).toBeGreaterThanOrEqual(70);
    expect(gWitness.getSnapshot().activeEnding?.id).toBe('witness');
    reached.add('witness');

    // 3. last_barrier (High humanity >= 6 + saved evac convoy, without Lena/Volkov witness override)
    const gBarrier = playFullCampaign({
      seedBase: 2300,
      dilemmaPolicy: (id) => {
        if (id === 'dilemma_anna_ambulance') return 'allow';
        if (id === 'dilemma_father_child') return 'allow';
        if (id === 'dilemma_final_evac_convoy') return 'allow';
        return 'deny';
      }
    });
    expect(gBarrier.getSnapshot().activeEnding?.id).toBe('last_barrier');
    reached.add('last_barrier');

    // 4. escape_fog (Paid 1200 mother fund + defied Krasnov squad, without evac convoy/witness)
    const gEscape = playFullCampaign({
      seedBase: 2400,
      payMotherFund: true,
      dilemmaPolicy: () => 'deny'
    });
    expect(gEscape.getSnapshot().worldFlags.motherFundPaid).toBe(1200);
    expect(gEscape.getSnapshot().activeEnding?.id).toBe('escape_fog');
    reached.add('escape_fog');

    // 5. cold_observer (Clean Night 14, overall accuracy < 95%, loyalty < 5, no major branch)
    const gCold = playFullCampaign({
      seedBase: 2500,
      mistakeOnEarlyNights: 5,
      dilemmaPolicy: (id) => {
        if (id === 'dilemma_anna_ambulance') return 'allow';
        if (id === 'dilemma_father_child') return 'allow';
        if (id === 'dilemma_krasnov_trunk') return 'deny';
        if (id === 'dilemma_mikhalych_soot') return 'allow';
        return 'deny';
      }
    });
    expect(gCold.getSnapshot().activeEnding?.id).toBe('cold_observer');
    reached.add('cold_observer');

    // 6. paranoia_master (Paranoia mode clear)
    const gParanoia = playFullCampaign({
      seedBase: 2600,
      difficulty: 'paranoia',
      dilemmaPolicy: () => 'deny'
    });
    expect(gParanoia.getSnapshot().activeEnding?.id).toBe('paranoia_master');
    reached.add('paranoia_master');

    // 7. narrow_escape (Night 14 finished with 1 mistake)
    const gNarrow = playFullCampaign({
      seedBase: 2700,
      mistakeOnNight14: true,
      dilemmaPolicy: () => 'deny'
    });
    expect(gNarrow.getSnapshot().activeEnding?.id).toBe('narrow_escape');
    reached.add('narrow_escape');

    expect(Array.from(reached).sort()).toEqual([...ALL_ENDING_IDS].sort());

    // Validate all 6 recurring NPC epilogues exist and have non-empty fates for every ending
    for (const endingId of ALL_ENDING_IDS) {
      const cfg = STORY.endings[endingId];
      expect(cfg.title.length).toBeGreaterThan(3);
      expect(cfg.epilogueLines?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(cfg.unlockHint?.length ?? 0).toBeGreaterThan(10);

      const epilogues = buildNpcEpilogues(gBarrier.getSnapshot().worldFlags, endingId);
      expect(epilogues.length).toBe(6);
      for (const item of epilogues) {
        expect(item.fate.length).toBeGreaterThan(25);
        expect(['good', 'neutral', 'grim']).toContain(item.tone);
      }
    }
  });

  it('unlocks narrow_escape on Ironman game over and allows opening the Write-Off epilogue', () => {
    const saveManager = new SaveManager(createMemoryStorage());
    const game = new GameState({ saveManager });
    game.startNewGameInSlot('slot_1', 'standard', undefined, true, {
      showBriefing: false,
      manualStart: false,
      includePrologue: false
    });
    expect(game.getSnapshot().ironman).toBe(true);

    // Exhaust both lives intentionally
    for (let i = 0; i < 2; i += 1) {
      const car = game.getSnapshot().currentCar!;
      const wrong: PlayerDecision = car.anomalyId || car.fixableIssue ? 'allow' : 'deny';
      game.submitDecision(wrong);
      game.advanceAfterFeedback();
    }

    const failSnap = game.getSnapshot();
    expect(failSnap.screen).toBe('game_over');
    expect(failSnap.save.unlockedEndings).toContain('narrow_escape');
    expect(game.openWriteOffEnding()).toBe(true);
    expect(game.getSnapshot().screen).toBe('victory');
    expect(game.getSnapshot().activeEnding?.id).toBe('narrow_escape');
    expect(game.getSnapshot().npcEpilogues.length).toBe(6);
  });
});

describe('Phase 6: New Game+ Carry-Over & All 12 Achievements', () => {
  it('carries over upgrades, grants +200 RUB, unlocks CAM-00 on Night 1, and scales reward x1.2 in NG+', () => {
    const backend = createMemoryStorage();
    const saveManager = new SaveManager(backend);
    const game = new GameState({ saveManager });

    // Complete Night 14 to unlock NG+ and buy an upgrade
    game.startNight(14, 9090);
    while (game.getSnapshot().screen === 'playing') {
      solveCarCleanly(game, game.getSnapshot().currentCar!, () => 'deny');
    }
    expect(game.getSnapshot().screen).toBe('victory');
    expect(game.buyUpgrade('cooler')).toBe(true);
    expect(game.buyUpgrade('scanner')).toBe(true);

    // Start New Game+
    expect(game.startNewGamePlus('slot_2', { showBriefing: false, manualStart: false })).toBe(true);
    const ngSnap = game.getSnapshot();
    expect(ngSnap.ngPlus).toBe(true);
    expect(ngSnap.nightNumber).toBe(1);
    expect(ngSnap.save.credits).toBe(BALANCE.ngPlus.startingBonusCredits);
    expect(ngSnap.save.upgrades).toContain('cooler');
    expect(ngSnap.save.upgrades).toContain('scanner');
    expect(ngSnap.cam00Unlocked).toBe(true);

    // Verify reward multiplier x1.2 on a clean Night 1 car (50 * 1.2 = 60)
    const car = ngSnap.currentCar!;
    const creditsBefore = ngSnap.save.credits;
    const dec: PlayerDecision = car.anomalyId || car.fixableIssue ? 'deny' : 'allow';
    const res = game.submitDecision(dec);
    expect(res?.correct).toBe(true);
    expect(game.getSnapshot().save.credits - creditsBefore).toBe(
      Math.round(BALANCE.rewardPerCar.standard * BALANCE.ngPlus.rewardMultiplier)
    );

    // Verify persistence across reload
    const reloaded = new GameState({ saveManager: new SaveManager(backend) });
    expect(reloaded.getSnapshot().ngPlus).toBe(true);
    expect(reloaded.getSnapshot().profile.slots.slot_2.ngPlus).toBe(true);
  });

  it('evaluates and unlocks all 12 achievements cleanly and persists them in SaveProfileMeta', () => {
    expect(ACHIEVEMENTS.length).toBe(12);

    const maxFlags = {
      ...createDefaultWorldFlags(),
      fixableHelped: 4,
      uvChecksCount: 12,
      spoofedCallsBlocked: 3,
      doorKnocksSurvived: 2,
      motherFundPaid: 1200
    };
    const fullSave = {
      ...createDefaultSaveData(),
      completedNights: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      discoveredAnomalies: ANOMALIES.map((a) => a.id),
      unlockedEndings: [...ALL_ENDING_IDS]
    };

    const newlyUnlocked = evaluateAchievements({
      save: fullSave,
      worldFlags: maxFlags,
      unlockedEndings: [...ALL_ENDING_IDS],
      unlockedAchievements: [],
      investigationProgress: 90,
      lastNightCompleted: 14,
      lastNightMistakes: 0,
      totalAnomalyTypes: ANOMALIES.length,
      maxStoryNight: NIGHTS.length
    });
    expect(newlyUnlocked.length).toBe(12);

    // Verify persistence via GameState & SaveManager after Night 1 clean clear
    const backend = createMemoryStorage();
    const game = new GameState({ saveManager: new SaveManager(backend) });
    game.startNight(1, 3333);
    while (game.getSnapshot().screen === 'playing') {
      solveCarCleanly(game, game.getSnapshot().currentCar!, () => 'allow');
    }
    const afterN1 = game.getSnapshot();
    expect(afterN1.unlockedAchievements).toContain('first_shift');
    expect(afterN1.unlockedAchievements).toContain('clean_shift');

    const reloaded = new GameState({ saveManager: new SaveManager(backend) });
    expect(reloaded.getSnapshot().unlockedAchievements).toContain('first_shift');
    expect(reloaded.getSnapshot().unlockedAchievements).toContain('clean_shift');
  });

  it('renders EndingView, ArchiveModal (both tabs), and CorkboardModal Act filters cleanly', () => {
    const game = playFullCampaign({
      seedBase: 4100,
      dilemmaPolicy: () => 'deny'
    });
    const snap = game.getSnapshot();

    const endingHtml = renderEndingViewMarkup(snap);
    expect(endingHtml).toContain('ending-art-img');
    expect(endingHtml).toContain('start-ng-plus');
    expect(endingHtml).toContain('npc-fate-card');
    expect(endingHtml).not.toContain('undefined');

    const archiveEndingsHtml = renderArchiveMarkup({
      activeTab: 'endings',
      selectedEndingId: 'perfect_protocol',
      unlockedEndings: ['perfect_protocol'],
      unlockedAchievements: ['first_shift']
    });
    expect(archiveEndingsHtml).toContain('Концовки (1/7)');
    expect(archiveEndingsHtml).toContain('Идеальный винтик');

    const archiveAchHtml = renderArchiveMarkup({
      activeTab: 'achievements',
      selectedEndingId: null,
      unlockedEndings: ['perfect_protocol'],
      unlockedAchievements: ['first_shift', 'clean_shift']
    });
    expect(archiveAchHtml).toContain('Достижения (2/12)');
    expect(archiveAchHtml).toContain('Первая вахта');

    const act1Html = renderCorkboardMarkup({
      completedNight: 14,
      worldFlags: snap.worldFlags,
      activeTab: 'board',
      actFilter: 'act1',
      selectedClueId: null,
      activeTapeId: null,
      investigationProgress: snap.investigationProgress
    });
    expect(act1Html).toContain('cork-act-bar');
    expect((act1Html.match(/class="cork-pin /g) ?? []).length).toBe(6);

    const allHtml = renderCorkboardMarkup({
      completedNight: 14,
      worldFlags: snap.worldFlags,
      activeTab: 'board',
      actFilter: 'all',
      selectedClueId: null,
      activeTapeId: null,
      investigationProgress: snap.investigationProgress
    });
    expect((allHtml.match(/class="cork-pin /g) ?? []).length).toBe(18);
  });
});

describe('Post-Phase-6 Polish: Shift Toasts, Reserve Continue Limit & Cross-Slot Almanac', () => {
  it('accumulates recentAchievements during a shift, shows them in BarracksView, and clears on next shift or menu', () => {
    const saveManager = new SaveManager(createMemoryStorage());
    const game = new GameState({ saveManager });

    game.startNight(1, 5151);
    expect(game.getSnapshot().recentAchievements).toEqual([]);

    while (game.getSnapshot().screen === 'playing') {
      solveCarCleanly(game, game.getSnapshot().currentCar!, () => 'allow');
    }

    const afterN1 = game.getSnapshot();
    expect(afterN1.screen).toBe('night_complete');
    expect(afterN1.recentAchievements).toContain('first_shift');
    expect(afterN1.recentAchievements).toContain('clean_shift');

    game.enterBarracks();
    const barracksHtml = renderBarracksMarkup(game.getSnapshot());
    expect(barracksHtml).toContain('barracks-ach-toast');
    expect(barracksHtml).toContain('Первая вахта');
    expect(barracksHtml).toContain('Без единого промаха');

    // Starting the next shift clears the previous shift's achievement toast
    game.startNight(2, 5252);
    expect(game.getSnapshot().recentAchievements).toEqual([]);

    // Returning to menu also clears recentAchievements
    game.goToMenu();
    expect(game.getSnapshot().recentAchievements).toEqual([]);
  });

  it('caps reserve recovery (continueAfterReward) to once per shift, persists across checkpoint reload, and resets on the next shift', () => {
    const backend = createMemoryStorage();
    const saveManager = new SaveManager(backend);
    const game = new GameState({ saveManager });
    game.startNight(1, 6161);

    const failCurrentShift = (instance: GameState) => {
      while (instance.getSnapshot().screen === 'playing') {
        const car = instance.getSnapshot().currentCar!;
        const wrong: PlayerDecision = car.anomalyId || car.fixableIssue ? 'allow' : 'deny';
        instance.submitDecision(wrong);
        instance.advanceAfterFeedback();
      }
    };

    failCurrentShift(game);
    expect(game.getSnapshot().screen).toBe('game_over');
    expect(game.getSnapshot().canContinueAfterFail).toBe(true);

    // First reserve recovery succeeds and persists continueUsedThisShift into the checkpoint
    expect(game.continueAfterReward()).toBe(true);
    expect(game.getSnapshot().screen).toBe('playing');
    expect(game.getSnapshot().canContinueAfterFail).toBe(false);

    // Reloading the page and resuming the mid-shift checkpoint keeps the limit enforced
    const reloaded = new GameState({ saveManager: new SaveManager(backend) });
    expect(reloaded.resumeCheckpoint()).toBe(true);
    expect(reloaded.getSnapshot().canContinueAfterFail).toBe(false);

    failCurrentShift(reloaded);
    expect(reloaded.getSnapshot().screen).toBe('game_over');
    expect(reloaded.getSnapshot().canContinueAfterFail).toBe(false);
    expect(reloaded.continueAfterReward()).toBe(false);

    // Starting a new shift restores the 1-per-shift reserve recovery
    reloaded.startNight(1, 6262);
    expect(reloaded.getSnapshot().canContinueAfterFail).toBe(true);
  });

  it('exposes merged Almanac in GameSnapshot and BarracksView across save slots', () => {
    const saveManager = new SaveManager(createMemoryStorage());
    const game = new GameState({ saveManager });

    // Initialize slot_2 while profile has 0 discovered anomalies
    game.startNewGameInSlot('slot_2', 'standard', undefined, false, {
      showBriefing: false,
      manualStart: false,
      includePrologue: false
    });

    // Switch to slot_1 and discover anomalies
    game.selectSaveSlot('slot_1');
    game.startNight(1, 7171);
    while (game.getSnapshot().screen === 'playing') {
      solveCarCleanly(game, game.getSnapshot().currentCar!, () => 'allow');
    }
    const metaCount = game.getSnapshot().profile.meta.discoveredAnomalies.length;
    expect(metaCount).toBeGreaterThan(0);

    // Switch back to older slot_2 (whose own save.discoveredAnomalies is still empty)
    game.selectSaveSlot('slot_2');
    const slot2Snap = game.getSnapshot();
    expect(slot2Snap.save.discoveredAnomalies.length).toBe(0);
    expect(slot2Snap.almanacAnomalies.length).toBe(metaCount);
    expect(Object.keys(slot2Snap.almanacCatchCounts).length).toBeGreaterThan(0);

    const barracksHtml = renderBarracksMarkup(slot2Snap);
    expect(barracksHtml).toContain(`Открыто записей: ${metaCount}/${ANOMALIES.length}`);
  });
});

