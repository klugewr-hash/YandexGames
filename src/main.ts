import './styles/main.css';
import { SoundSynth } from './audio/SoundSynth';
import { BALANCE, GameState } from './engine/GameState';
import { NIGHTS } from './engine/NightGenerator';
import { SaveManager } from './engine/SaveManager';
import { GameStorage } from './engine/Storage';
import { YandexSdkBridge } from './sdk/yandexSdk';
import { GameView } from './ui/GameView';

async function bootstrap(): Promise<void> {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  const sdk = new YandexSdkBridge();
  await sdk.init();

  const storage = new GameStorage(undefined, sdk);
  const saveManager = new SaveManager(undefined, sdk);
  const state = new GameState({ storage, saveManager });
  const initialSnap = state.getSnapshot();
  const sound = new SoundSynth(initialSnap.save.muted);
  sound.applySettings(initialSnap.settings);

  let autoAdvanceTimer: number | null = null;
  let adBusy = false;

  const clearAutoAdvance = (): void => {
    if (autoAdvanceTimer !== null) {
      window.clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
  };

  const speakCurrentCar = (impatient = false): void => {
    const snap = state.getSnapshot();
    if (!snap.settings.radioVoiceEnabled) return;
    const car = snap.currentCar;
    if (!car || snap.shiftPhase !== 'inspecting') return;
    const line = impatient ? car.impatientLine : car.intercomLine;
    const profile =
      car.driverState === 'distorted' || car.driverState === 'empty'
        ? 'eerie'
        : car.driver.personaId;
    sound.playRadioVoice(line, profile);
  };

  const view = new GameView(appRoot, {
    onStartNight(nightNumber) {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.startNight(nightNumber, undefined, { showBriefing: true, manualStart: true });
    },
    onResumeCheckpoint() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      if (state.resumeCheckpoint()) {
        sdk.gameplayStart();
      }
    },
    onStartEndless() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.startEndlessShift(undefined, { showBriefing: true, manualStart: true });
    },
    onStartDaily() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.startDailyShift(undefined, { showBriefing: true, manualStart: true });
    },
    onConfirmBriefing() {
      sound.unlock();
      sound.playClick();
      state.confirmBriefing();
      sdk.gameplayStart();
    },
    onCallNextCar() {
      sound.unlock();
      sound.playClick();
      if (state.callNextCar()) {
        sound.playEngineArrive();
      }
    },
    onSetWorkspaceView(viewMode) {
      sound.unlock();
      sound.playClick();
      state.setWorkspaceView(viewMode);
    },
    onTriggerXRay() {
      sound.unlock();
      const wasFuseTripped = state.getSnapshot().fuseTripped;
      if (state.triggerXRayScan()) {
        sound.playXRayScan();
      } else if (!wasFuseTripped && state.getSnapshot().fuseTripped) {
        sound.playFuseTrip();
      } else {
        sound.playError();
      }
    },
    onResetFuse() {
      sound.unlock();
      if (state.resetFuse()) {
        sound.playBreakerReset();
      } else {
        sound.playClick();
      }
    },
    onAnswerDispatch() {
      sound.unlock();
      const call = state.answerDispatchCall();
      if (call) {
        if (call.isSpoofed) {
          sound.playError();
          if (state.getSnapshot().settings.radioVoiceEnabled) {
            sound.playRadioVoice(call.text, 'eerie');
          }
        } else {
          sound.playCashChime();
          if (state.getSnapshot().settings.radioVoiceEnabled) {
            sound.playRadioVoice(call.text, 'dispatch');
          }
        }
      } else {
        sound.playClick();
      }
    },
    onRejectDispatch() {
      sound.unlock();
      const call = state.rejectDispatchCall();
      if (call) {
        if (call.isSpoofed) {
          sound.playCashChime();
        } else {
          sound.playError();
        }
      } else {
        sound.playClick();
      }
    },
    onTogglePeephole(open) {
      sound.unlock();
      sound.playClick();
      state.setPeepholeOpen(open);
    },
    onToggleDoorBolt() {
      sound.unlock();
      const bolted = state.toggleDoorBolt();
      sound.playDoorBolt(bolted);
    },
    onUseClarityPills() {
      sound.unlock();
      if (state.useClarityPills()) {
        sound.playCashChime();
      } else {
        sound.playError();
      }
    },
    onSwitchCamera(camera) {
      sound.unlock();
      sound.playCamSwitch();
      const events = state.setCamera(camera);
      if (events.includes('hallucination')) {
        sound.playHallucinationCue();
      }
    },
    onToggleSpotlight() {
      sound.unlock();
      const before = state.getSnapshot();
      const changed = state.toggleSpotlight();
      if (changed) {
        sound.playSpotlight(!before.spotlightOn);
      } else if (before.spotlightOverheated || before.fuseTripped) {
        sound.playOverheatTrip();
      }
    },
    onTogglePass(open) {
      sound.unlock();
      sound.playPaper();
      state.setPassOpen(open);
    },
    onToggleUv() {
      sound.unlock();
      const next = state.toggleUvLight();
      if (next !== null) {
        sound.playUvClick(next);
      }
    },
    onToggleInterrogation(open) {
      sound.unlock();
      sound.playClick();
      state.setInterrogationOpen(open);
    },
    onAskInterrogation(topic) {
      sound.unlock();
      const outcome = state.askInterrogationQuestion(topic);
      if (!outcome) return;
      const isLoop = outcome.exchange.oscilloscope === 'loop';
      sound.playOscilloscopePing(isLoop);
      if (outcome.headlightsTurnedOn) {
        sound.playHeadlightsSwitch();
      } else if (outcome.resolvedFixable) {
        sound.playCashChime();
      }
      if (state.getSnapshot().settings.radioVoiceEnabled) {
        const car = outcome.mutatedCar;
        const profile =
          car.driverState === 'distorted' || car.driverState === 'empty' || isLoop
            ? 'eerie'
            : car.driver.personaId;
        sound.playRadioVoice(outcome.exchange.answer, profile);
      }
    },
    onToggleJournal(open) {
      sound.unlock();
      sound.playPaper();
      state.setJournalOpen(open);
    },
    onToggleDossier(open) {
      sound.unlock();
      sound.playPaper();
      state.setDossierOpen(open);
    },
    onToggleShop(open) {
      sound.unlock();
      sound.playClick();
      state.setShopOpen(open);
      const snap = state.getSnapshot();
      if (open) {
        sdk.gameplayStop();
      } else if (snap.screen === 'playing' && !snap.paused) {
        sdk.gameplayStart();
      }
    },
    onEnterBarracks() {
      sound.unlock();
      sound.playPaper();
      state.enterBarracks();
      sdk.gameplayStop();
    },
    onToggleCorkboard(open) {
      sound.unlock();
      sound.playPaper();
      state.setCorkboardOpen(open);
    },
    onToggleArchive(open) {
      sound.unlock();
      sound.playPaper();
      state.setArchiveOpen(open);
    },
    onStartNewGamePlus() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.startNewGamePlus(undefined, { showBriefing: true, manualStart: true });
    },
    onOpenWriteOffEnding() {
      sound.unlock();
      sound.playPaper();
      clearAutoAdvance();
      state.openWriteOffEnding();
    },
    onPlayTape(tapeId, transcript) {
      sound.unlock();
      sound.playTapeClick();
      state.collectTape(tapeId);
      if (state.getSnapshot().settings.radioVoiceEnabled) {
        sound.playRadioVoice(transcript, 'courier');
      }
    },
    onPayMotherFund() {
      sound.unlock();
      if (state.payMotherFund(100)) {
        sound.playCashChime();
      } else {
        sound.playError();
      }
    },
    onToggleSlots(open) {
      sound.unlock();
      sound.playPaper();
      state.setSlotsOpen(open);
    },
    onSelectSlot(slotId) {
      sound.unlock();
      sound.playClick();
      state.selectSaveSlot(slotId);
    },
    onStartNewInSlot(slotId, difficulty, custom, ironman, includePrologue, ngPlus) {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.startNewGameInSlot(slotId, difficulty, custom, ironman, {
        showBriefing: true,
        manualStart: true,
        includePrologue,
        ngPlus
      });
    },
    onDeleteSlot(slotId) {
      sound.unlock();
      sound.playClick();
      state.deleteSaveSlot(slotId);
    },
    onExportSave() {
      sound.unlock();
      sound.playPaper();
      return state.exportProfileJson();
    },
    onImportSave(rawJson) {
      sound.unlock();
      const ok = state.importProfileJson(rawJson);
      if (ok) {
        sound.playCashChime();
      } else {
        sound.playError();
      }
      return ok;
    },
    onToggleSettings(open) {
      sound.unlock();
      sound.playClick();
      state.setSettingsOpen(open);
      const snap = state.getSnapshot();
      if (open) {
        sdk.gameplayStop();
      } else if (snap.screen === 'playing' && !snap.paused) {
        sdk.gameplayStart();
      }
    },
    onUpdateSettings(partial) {
      sound.unlock();
      state.updateSettings(partial);
    },
    onResetSettings() {
      sound.unlock();
      sound.playClick();
      state.resetSettings();
    },
    onTestAudio(channel) {
      sound.unlock();
      sound.playTestTone(channel);
    },
    onToggleExitConfirm(open) {
      sound.unlock();
      sound.playClick();
      state.setExitConfirmOpen(open);
    },
    onConfirmExitGame() {
      clearAutoAdvance();
      sound.setRadioStatic(false);
      sound.setDreadMode(false);
      sound.setSuspended(true);
      state.exitGame();
      sdk.gameplayStop();
      try {
        window.close();
      } catch (error) {
        console.warn('[KPP9:Main] window.close blocked by browser, fallback screen shown:', error);
      }
    },
    onReturnFromExit() {
      sound.setSuspended(document.hidden);
      sound.unlock();
      sound.playClick();
      state.returnFromExit();
    },
    onBuyUpgrade(id) {
      sound.unlock();
      if (state.buyUpgrade(id)) {
        sound.playCashChime();
      } else {
        sound.playError();
      }
    },
    onBuyConsumable(id) {
      sound.unlock();
      if (state.buyConsumable(id)) {
        sound.playCashChime();
      } else {
        sound.playError();
      }
    },
    onSetDifficulty(difficulty) {
      sound.unlock();
      sound.playClick();
      state.setDifficulty(difficulty);
    },
    onDecision(decision) {
      sound.unlock();
      const result = state.submitDecision(decision);
      if (!result) return;
      if (result.correct) {
        if (decision === 'allow') {
          sound.playBarrierUp();
        } else {
          sound.playRejectSignal();
        }
        window.setTimeout(() => sound.playEngineDepart(), 220);
        clearAutoAdvance();
        autoAdvanceTimer = window.setTimeout(() => {
          autoAdvanceTimer = null;
          if (state.getSnapshot().screen === 'feedback') {
            state.advanceAfterFeedback();
            if (state.getSnapshot().shiftPhase === 'arriving') {
              sound.playEngineArrive();
            }
          }
        }, BALANCE.timings.autoAdvanceMs);
      } else {
        sound.playError();
      }
    },
    onAdvanceFeedback() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.advanceAfterFeedback();
      if (state.getSnapshot().shiftPhase === 'arriving') {
        sound.playEngineArrive();
      }
    },
    async onRequestHint() {
      if (adBusy) return;
      adBusy = true;
      sound.unlock();
      sound.playClick();
      try {
        await sdk.showRewardedVideo({
          onOpen: () => {
            state.pause('ad');
            sound.setSuspended(true);
            sdk.gameplayStop();
          },
          onRewarded: () => {
            const hint = state.requestRadioHint();
            if (hint && state.getSnapshot().settings.radioVoiceEnabled) {
              sound.playRadioVoice(hint.text, 'dispatch');
            }
          },
          onClose: () => {
            state.resume('ad');
            sound.setSuspended(document.hidden);
            if (state.getSnapshot().screen === 'playing' && !state.getSnapshot().paused) {
              sdk.gameplayStart();
            }
          }
        });
      } finally {
        adBusy = false;
      }
    },
    onToggleMute() {
      sound.unlock();
      const nextMuted = !state.getSnapshot().save.muted;
      sound.setMuted(nextMuted);
      state.setMuted(nextMuted);
      if (!nextMuted) sound.playClick();
    },
    onToggleRadioVoice() {
      sound.unlock();
      const next = !state.getSnapshot().settings.radioVoiceEnabled;
      state.updateSettings({ radioVoiceEnabled: next });
      if (next) {
        sound.playRadioVoice('Связь КПП-9 в норме', 'dispatch');
      } else {
        sound.playClick();
      }
    },
    onPauseToggle(open) {
      sound.unlock();
      sound.playClick();
      if (open) {
        state.pause('user');
        sdk.gameplayStop();
      } else {
        state.resume('user');
        state.resume('blur');
        if (state.getSnapshot().screen === 'playing' && !state.getSnapshot().paused) {
          sdk.gameplayStart();
        }
      }
    },
    onSaveAndExitToMenu() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.saveAndExitToMenu();
      sdk.gameplayStop();
    },
    onRestartNight() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.restartNight();
      sdk.gameplayStart();
    },
    async onRewardContinue() {
      if (adBusy || state.getSnapshot().ironman) return;
      adBusy = true;
      sound.unlock();
      sound.playClick();
      try {
        await sdk.showRewardedVideo({
          onOpen: () => {
            state.pause('ad');
            sound.setSuspended(true);
            sdk.gameplayStop();
          },
          onRewarded: () => {
            state.continueAfterReward();
          },
          onClose: () => {
            state.resume('ad');
            sound.setSuspended(document.hidden);
            if (state.getSnapshot().screen === 'playing' && !state.getSnapshot().paused) {
              sdk.gameplayStart();
            }
          }
        });
      } finally {
        adBusy = false;
      }
    },
    async onNextNight() {
      if (adBusy) return;
      adBusy = true;
      sound.unlock();
      sound.playClick();
      const nextNight = Math.min(NIGHTS.length, state.getSnapshot().nightNumber + 1);
      try {
        await sdk.showFullscreenAdv({
          onOpen: () => {
            state.pause('ad');
            sound.setSuspended(true);
            sdk.gameplayStop();
          },
          onClose: () => {
            state.resume('ad');
            sound.setSuspended(document.hidden);
            state.startNight(nextNight, undefined, { showBriefing: true, manualStart: true });
          }
        });
      } finally {
        adBusy = false;
      }
    },
    onGoToMenu() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.goToMenu();
      sdk.gameplayStop();
    }
  });

  state.subscribe((snapshot) => {
    sound.setMuted(snapshot.save.muted);
    sound.applySettings(snapshot.settings);
    sound.setWeatherBiome(snapshot.weatherBiome);
    view.render(snapshot);
    const shouldPlayStatic =
      snapshot.screen === 'playing' &&
      snapshot.shiftPhase === 'inspecting' &&
      snapshot.workspaceView === 'monitor' &&
      !snapshot.paused &&
      Boolean(snapshot.currentCar?.radioStatic);
    sound.setRadioStatic(shouldPlayStatic);
    sound.setDreadMode(snapshot.dreadActive);

    if (
      snapshot.screen === 'menu' ||
      snapshot.screen === 'barracks' ||
      snapshot.screen === 'exited' ||
      snapshot.screen === 'briefing' ||
      snapshot.screen === 'game_over' ||
      snapshot.screen === 'night_complete' ||
      snapshot.screen === 'victory'
    ) {
      sdk.gameplayStop();
    }
  });

  window.setInterval(() => {
    const events = state.tick(0.1);
    if (events.length === 0) return;
    const snap = state.getSnapshot();
    for (const ev of events) {
      if (ev === 'car_arrived') {
        speakCurrentCar(false);
      } else if (ev === 'xray_ready') {
        sound.playClick();
      } else if (ev === 'fuse_trip') {
        sound.playFuseTrip();
      } else if (ev === 'fuse_saved') {
        sound.playBreakerReset();
      } else if (ev === 'dispatch_ring') {
        sound.playDispatchRing();
      } else if (ev === 'dispatch_spoof_ring') {
        sound.playSpoofRadioCue();
      } else if (ev === 'dispatch_missed') {
        sound.playError();
      } else if (ev === 'directive_active') {
        sound.playDispatchRing();
      } else if (ev === 'breach_scratch') {
        sound.playBreachScratch();
      } else if (ev === 'door_knock') {
        sound.playDoorKnock();
      } else if (ev === 'door_knock_breach') {
        sound.playError();
      } else if (ev === 'overheat') {
        sound.playOverheatTrip();
      } else if (ev === 'tension_impatient') {
        if (snap.currentCar?.anomalyId) {
          sound.playGlassKnock();
        } else {
          sound.playHorn();
        }
        speakCurrentCar(true);
      } else if (ev === 'tension_critical') {
        sound.playGlassKnock();
      } else if (ev === 'timeout') {
        sound.playError();
      } else if (ev === 'lightning') {
        view.triggerLightningFlash();
        window.setTimeout(() => sound.playThunder(), 320);
      } else if (ev === 'hallucination') {
        sound.playHallucinationCue();
      }
    }
  }, 100);

  const handleBackground = (): void => {
    sound.setSuspended(true);
    const snap = state.getSnapshot();
    if (snap.screen === 'playing' || snap.screen === 'feedback') {
      state.pause('blur');
      sdk.gameplayStop();
    }
  };

  const handleForeground = (): void => {
    const snap = state.getSnapshot();
    if (!document.hidden && !snap.pauseReasons.includes('ad') && snap.screen !== 'exited') {
      sound.setSuspended(false);
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      handleBackground();
    } else {
      handleForeground();
    }
  });

  window.addEventListener('blur', handleBackground);
  window.addEventListener('focus', handleForeground);

  window.addEventListener('keydown', (event) => {
    if (view.isListeningForKeybind()) return;
    const snap = state.getSnapshot();
    if (
      snap.slotsOpen ||
      snap.settingsOpen ||
      snap.exitConfirmOpen ||
      snap.corkboardOpen ||
      snap.archiveOpen
    ) {
      return;
    }

    if (
      event.code === 'Escape' &&
      (snap.screen === 'playing' || snap.screen === 'feedback') &&
      !snap.passOpen &&
      !snap.doorKnock.peepholeOpen &&
      !snap.interrogation.open &&
      !snap.journalOpen &&
      !snap.shopOpen &&
      !snap.pauseReasons.includes('ad')
    ) {
      event.preventDefault();
      sound.unlock();
      sound.playClick();
      if (snap.paused) {
        state.resume('user');
        state.resume('blur');
        if (state.getSnapshot().screen === 'playing' && !state.getSnapshot().paused) {
          sdk.gameplayStart();
        }
      } else {
        state.pause('user');
        sdk.gameplayStop();
      }
      return;
    }

    if (snap.screen !== 'playing' || snap.paused) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

    const kb = snap.settings.keybinds;

    // Allow opening peephole or toggling deadbolt with [L] directly
    if (event.code === kb.peephole && !snap.dossierOpen && !snap.shopOpen) {
      sound.unlock();
      if (snap.doorKnock.peepholeOpen) {
        const bolted = state.toggleDoorBolt();
        sound.playDoorBolt(bolted);
      } else {
        sound.playClick();
        state.setPeepholeOpen(true);
      }
      return;
    }

    // Allow toggling UV lamp with [U] directly inside or outside Pass modal
    if (
      event.code === kb.uv &&
      !snap.journalOpen &&
      !snap.dossierOpen &&
      !snap.shopOpen &&
      !snap.interrogation.open &&
      !snap.doorKnock.peepholeOpen
    ) {
      sound.unlock();
      const next = state.toggleUvLight();
      if (next !== null) sound.playUvClick(next);
      return;
    }

    // Allow toggling Interrogation with [Q] cleanly
    if (event.code === kb.interrogate && !snap.dossierOpen && !snap.shopOpen && !snap.doorKnock.peepholeOpen) {
      sound.unlock();
      sound.playClick();
      state.setInterrogationOpen(!snap.interrogation.open);
      return;
    }

    if (
      snap.passOpen ||
      snap.doorKnock.peepholeOpen ||
      snap.interrogation.open ||
      snap.journalOpen ||
      snap.dossierOpen ||
      snap.shopOpen
    ) {
      return;
    }
    if (event.code === 'Space' && target?.closest('button, a')) return;

    if (event.code === kb.cam1) {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam1').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === kb.cam2) {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam2').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === kb.cam3) {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam3').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === kb.cam4) {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam4').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === kb.cam00 && snap.cam00Unlocked) {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam00').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === kb.desk) {
      sound.unlock();
      sound.playClick();
      state.setWorkspaceView(snap.workspaceView === 'monitor' ? 'desk' : 'monitor');
    } else if (event.code === kb.xray) {
      sound.unlock();
      if (snap.workspaceView !== 'xray') {
        sound.playClick();
        state.setWorkspaceView('xray');
      } else if (state.triggerXRayScan()) {
        sound.playXRayScan();
      } else {
        sound.playError();
      }
    } else if (event.code === kb.spotlight && !snap.passOpen && !snap.journalOpen) {
      event.preventDefault();
      sound.unlock();
      if (snap.shiftPhase === 'idle_empty') {
        if (state.callNextCar()) sound.playEngineArrive();
        return;
      }
      if (snap.workspaceView === 'xray') {
        if (state.triggerXRayScan()) sound.playXRayScan();
        return;
      }
      const before = state.getSnapshot();
      const changed = state.toggleSpotlight();
      if (changed) {
        sound.playSpotlight(!before.spotlightOn);
      } else if (before.spotlightOverheated || before.fuseTripped) {
        sound.playOverheatTrip();
      }
    } else if (event.code === kb.pass) {
      sound.unlock();
      sound.playPaper();
      state.setPassOpen(!snap.passOpen);
    } else if (event.code === kb.journal) {
      sound.unlock();
      sound.playPaper();
      state.setJournalOpen(!snap.journalOpen);
    }
  });

  await state.syncCloudProgress();
  sdk.ready();
}

void bootstrap();
