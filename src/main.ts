import './styles/main.css';
import { SoundSynth } from './audio/SoundSynth';
import { GameState } from './engine/GameState';
import { GameStorage } from './engine/Storage';
import { YandexSdkBridge } from './sdk/yandexSdk';
import { GameView } from './ui/GameView';

async function bootstrap(): Promise<void> {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  const sdk = new YandexSdkBridge();
  await sdk.init();

  const storage = new GameStorage(undefined, sdk);
  const state = new GameState({ storage });
  const initialSave = state.getSnapshot().save;
  const sound = new SoundSynth(initialSave.muted);

  let autoAdvanceTimer: number | null = null;
  let radioVoiceEnabled = true;
  let adBusy = false;

  const clearAutoAdvance = (): void => {
    if (autoAdvanceTimer !== null) {
      window.clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
  };

  const speakCurrentCar = (impatient = false): void => {
    if (!radioVoiceEnabled) return;
    const snap = state.getSnapshot();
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
        sound.playCashChime();
        if (radioVoiceEnabled) {
          sound.playRadioVoice(call.text, 'dispatch');
        }
      } else {
        sound.playClick();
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
        }, 1450);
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
            if (hint && radioVoiceEnabled) {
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
      radioVoiceEnabled = !radioVoiceEnabled;
      view.setRadioVoiceEnabled(radioVoiceEnabled);
      if (radioVoiceEnabled) {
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
    onRestartNight() {
      sound.unlock();
      sound.playClick();
      clearAutoAdvance();
      state.restartNight();
      sdk.gameplayStart();
    },
    async onRewardContinue() {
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
      const nextNight = Math.min(5, state.getSnapshot().nightNumber + 1);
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
      } else if (ev === 'dispatch_missed') {
        sound.playError();
      } else if (ev === 'directive_active') {
        sound.playDispatchRing();
      } else if (ev === 'breach_scratch') {
        sound.playBreachScratch();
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
    if (!document.hidden && !state.getSnapshot().pauseReasons.includes('ad')) {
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
    const snap = state.getSnapshot();
    if (snap.screen !== 'playing' || snap.paused) return;
    if (snap.passOpen || snap.journalOpen || snap.dossierOpen || snap.shopOpen) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.code === 'Space' && target?.closest('button, a')) return;
    if (event.code === 'Digit1') {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam1').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === 'Digit2') {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam2').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === 'Digit3') {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam3').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === 'Digit4') {
      sound.unlock();
      sound.playCamSwitch();
      if (state.setCamera('cam4').includes('hallucination')) sound.playHallucinationCue();
    } else if (event.code === 'KeyE') {
      sound.unlock();
      sound.playClick();
      state.setWorkspaceView(snap.workspaceView === 'monitor' ? 'desk' : 'monitor');
    } else if (event.code === 'Space' && !snap.passOpen && !snap.journalOpen) {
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
    } else if (event.code === 'KeyP') {
      sound.unlock();
      sound.playPaper();
      state.setPassOpen(!snap.passOpen);
    } else if (event.code === 'KeyJ') {
      sound.unlock();
      sound.playPaper();
      state.setJournalOpen(!snap.journalOpen);
    }
  });

  await state.syncCloudProgress();
  sdk.ready();
}

void bootstrap();
