import { describe, expect, it } from 'vitest';
import { GameState } from '../src/engine/GameState';
import {
  DEFAULT_KEYBINDS,
  PROFILE_STORAGE_KEY_V2,
  SaveManager,
  createDefaultCustomDifficulty,
  formatKeyCodeLabel,
  formatPlayTime
} from '../src/engine/SaveManager';
import { STORAGE_KEY_V1 } from '../src/engine/Storage';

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

describe('SaveManager v2 & v1 migration', () => {
  it('migrates legacy v1 save seamlessly into slot_1 and populates meta', () => {
    const mem = createMemoryStorage();
    mem.setItem(
      STORAGE_KEY_V1,
      JSON.stringify({
        unlockedNight: 3,
        completedNights: [1, 2],
        totalChecked: 11,
        totalCorrect: 10,
        muted: true,
        difficulty: 'paranoia',
        discoveredAnomalies: ['plate_mismatch', 'forest_eyes'],
        anomalyCatchCounts: { plate_mismatch: 2, forest_eyes: 1 },
        credits: 340,
        upgrades: ['cooler'],
        consumables: { spare_fuse: 1, coolant_cartridge: 2 },
        endlessBestStreak: 7,
        unlockedEndings: ['cold_observer'],
        dailyCompletedDate: '2026-12-25'
      })
    );

    const manager = new SaveManager(mem);
    const profile = manager.loadProfile();

    expect(profile.version).toBe(2);
    expect(profile.activeSlotId).toBe('slot_1');
    expect(profile.slots.slot_1.occupied).toBe(true);
    expect(profile.slots.slot_1.difficulty).toBe('paranoia');
    expect(profile.slots.slot_1.save.unlockedNight).toBe(3);
    expect(profile.slots.slot_1.save.credits).toBe(340);
    expect(profile.slots.slot_1.save.upgrades).toEqual(['cooler']);
    expect(profile.slots.slot_1.save.muted).toBe(true);
    expect(profile.slots.slot_2.occupied).toBe(false);
    expect(profile.slots.slot_3.occupied).toBe(false);
    expect(profile.meta.discoveredAnomalies).toContain('forest_eyes');
    expect(profile.meta.unlockedEndings).toContain('cold_observer');
    expect(profile.meta.endlessBestStreak).toBe(7);
    expect(mem.getItem(PROFILE_STORAGE_KEY_V2)).not.toBeNull();
  });

  it('exports valid JSON and rejects corrupt JSON without overwriting current state', () => {
    const mem = createMemoryStorage();
    const manager = new SaveManager(mem);
    const state = new GameState({ saveManager: manager });

    state.startNewGameInSlot('slot_2', 'story', createDefaultCustomDifficulty(), false);
    state.updateSettings({ masterVolume: 55, crtMode: 'soft', textSize: 'large' });

    const exported = state.exportProfileJson();
    expect(exported).toContain('"version": 2');

    // Corrupt import must fail and leave active state intact
    expect(state.importProfileJson('{broken json')).toBe(false);
    expect(state.importProfileJson(JSON.stringify({ version: 99, foo: 'bar' }))).toBe(false);
    expect(state.getSnapshot().activeSlotId).toBe('slot_2');
    expect(state.getSnapshot().settings.masterVolume).toBe(55);

    // Import into a brand new storage instance must restore slot_2 and settings
    const freshMem = createMemoryStorage();
    const freshState = new GameState({ saveManager: new SaveManager(freshMem) });
    expect(freshState.importProfileJson(exported)).toBe(true);
    expect(freshState.getSnapshot().activeSlotId).toBe('slot_2');
    expect(freshState.getSnapshot().difficulty).toBe('story');
    expect(freshState.getSnapshot().settings.masterVolume).toBe(55);
    expect(freshState.getSnapshot().settings.crtMode).toBe('soft');
    expect(freshState.getSnapshot().settings.textSize).toBe('large');
  });

  it('formats playtime and key labels cleanly', () => {
    expect(formatPlayTime(0)).toBe('0м 00с');
    expect(formatPlayTime(125)).toBe('2м 05с');
    expect(formatPlayTime(3720)).toBe('1ч 02м');
    expect(formatKeyCodeLabel('Digit1')).toBe('1');
    expect(formatKeyCodeLabel('Space')).toBe('ПРОБЕЛ');
    expect(formatKeyCodeLabel('KeyE')).toBe('E');
  });
});

describe('3-Slot Saves, Mid-Shift Checkpoint, Difficulty & Settings', () => {
  it('keeps 3 save slots isolated and deletes a slot cleanly', () => {
    const mem = createMemoryStorage();
    const state = new GameState({ saveManager: new SaveManager(mem) });

    state.startNewGameInSlot('slot_1', 'story', createDefaultCustomDifficulty(), false);
    expect(state.getSnapshot().activeSlotId).toBe('slot_1');
    expect(state.getSnapshot().maxLives).toBe(3);

    state.startNewGameInSlot('slot_2', 'paranoia', createDefaultCustomDifficulty(), true);
    expect(state.getSnapshot().activeSlotId).toBe('slot_2');
    expect(state.getSnapshot().difficulty).toBe('paranoia');
    expect(state.getSnapshot().ironman).toBe(true);
    expect(state.getSnapshot().maxLives).toBe(2);

    state.selectSaveSlot('slot_1');
    expect(state.getSnapshot().activeSlotId).toBe('slot_1');
    expect(state.getSnapshot().difficulty).toBe('story');
    expect(state.getSnapshot().ironman).toBe(false);

    state.deleteSaveSlot('slot_2');
    expect(state.getSnapshot().profile.slots.slot_2.occupied).toBe(false);
    expect(state.getSnapshot().profile.slots.slot_2.checkpoint).toBeNull();
  });

  it('saves mid-shift checkpoint on Save & Exit and resumes on exact car and lives', () => {
    const mem = createMemoryStorage();
    const state = new GameState({ saveManager: new SaveManager(mem) });

    state.startNight(1, 777);
    const car0 = state.getSnapshot().currentCar!;
    const decision0 = car0.anomalyId ? 'deny' : 'allow';
    const res = state.submitDecision(decision0);
    expect(res?.correct).toBe(true);
    state.advanceAfterFeedback();

    // Advance past arrival animation into inspecting Car 2
    state.tick(1.5);
    const beforeExit = state.getSnapshot();
    expect(beforeExit.currentCarIndex).toBe(1);
    const car1Id = beforeExit.currentCar!.id;
    const passedBefore = beforeExit.passedLog.length;

    state.saveAndExitToMenu();
    const onMenu = state.getSnapshot();
    expect(onMenu.screen).toBe('menu');
    expect(onMenu.profile.slots[onMenu.activeSlotId].checkpoint).not.toBeNull();
    expect(onMenu.profile.slots[onMenu.activeSlotId].checkpoint?.currentCarIndex).toBe(1);

    // Reload from storage into a new GameState instance and resume checkpoint
    const reloaded = new GameState({ saveManager: new SaveManager(mem) });
    expect(reloaded.resumeCheckpoint()).toBe(true);
    const resumed = reloaded.getSnapshot();
    expect(resumed.screen).toBe('playing');
    expect(resumed.nightNumber).toBe(1);
    expect(resumed.currentCarIndex).toBe(1);
    expect(resumed.currentCar?.id).toBe(car1Id);
    expect(resumed.passedLog.length).toBe(passedBefore);
  });

  it('applies Story, Custom, and Ironman difficulty rules correctly', () => {
    const mem = createMemoryStorage();
    const state = new GameState({ saveManager: new SaveManager(mem) });

    // Story mode: 3 lives
    state.startNewGameInSlot('slot_1', 'story', createDefaultCustomDifficulty(), false);
    state.confirmBriefing();
    state.callNextCar();
    state.tick(1.5);
    expect(state.getSnapshot().lives).toBe(3);
    expect(state.getSnapshot().maxLives).toBe(3);

    // Custom 1 life + Ironman: blocks continueAfterReward()
    state.startNewGameInSlot(
      'slot_3',
      'custom',
      {
        maxLives: 1,
        patienceMultiplier: 0.8,
        heatMultiplier: 1.2,
        fuseMultiplier: 0.9,
        deceptiveDialogue: true,
        ironman: true
      },
      true
    );
    state.confirmBriefing();
    state.callNextCar();
    state.tick(1.5);
    expect(state.getSnapshot().lives).toBe(1);
    expect(state.getSnapshot().ironman).toBe(true);

    // Make a deliberate mistake on Car 1 (safe car -> deny)
    const car = state.getSnapshot().currentCar!;
    state.submitDecision(car.anomalyId ? 'allow' : 'deny');
    state.advanceAfterFeedback();
    expect(state.getSnapshot().screen).toBe('game_over');
    expect(state.getSnapshot().lives).toBe(0);

    // Ironman forbids rewarded continue
    state.continueAfterReward();
    expect(state.getSnapshot().screen).toBe('game_over');
    expect(state.getSnapshot().lives).toBe(0);
  });

  it('persists settings, custom keybinds, resetSettings, and exit/return screen flow', () => {
    const mem = createMemoryStorage();
    const state = new GameState({ saveManager: new SaveManager(mem) });

    state.updateSettings({
      masterVolume: 40,
      ambienceVolume: 30,
      sfxVolume: 90,
      voiceVolume: 65,
      radioVoiceEnabled: false,
      crtMode: 'off',
      reducedFlashes: true,
      screenShake: false,
      textSize: 'large',
      typingSpeed: 'instant',
      keybinds: { ...DEFAULT_KEYBINDS, spotlight: 'KeyF', pass: 'KeyQ' }
    });

    const reloaded = new GameState({ saveManager: new SaveManager(mem) });
    const s = reloaded.getSnapshot().settings;
    expect(s.masterVolume).toBe(40);
    expect(s.radioVoiceEnabled).toBe(false);
    expect(s.crtMode).toBe('off');
    expect(s.reducedFlashes).toBe(true);
    expect(s.screenShake).toBe(false);
    expect(s.textSize).toBe('large');
    expect(s.typingSpeed).toBe('instant');
    expect(s.keybinds.spotlight).toBe('KeyF');
    expect(s.keybinds.pass).toBe('KeyQ');

    reloaded.resetSettings();
    const reset = reloaded.getSnapshot().settings;
    expect(reset.masterVolume).toBe(80);
    expect(reset.crtMode).toBe('full');
    expect(reset.keybinds.spotlight).toBe('Space');

    reloaded.setExitConfirmOpen(true);
    expect(reloaded.getSnapshot().exitConfirmOpen).toBe(true);
    reloaded.exitGame();
    expect(reloaded.getSnapshot().screen).toBe('exited');
    expect(reloaded.getSnapshot().exitConfirmOpen).toBe(false);

    reloaded.returnFromExit();
    expect(reloaded.getSnapshot().screen).toBe('menu');
  });
});
