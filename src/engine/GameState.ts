import {
  ANOMALIES,
  ENDLESS_NIGHT_CONFIG,
  NIGHTS,
  STORY,
  createAnomalyMap,
  formatVehicleLabel,
  generateEndlessCar,
  generateNightEncounters,
  getNightConfig
} from './NightGenerator';
import { evaluateDecision, getRadioHintForCar } from './RuleEngine';
import { GameStorage } from './Storage';
import type {
  ActiveHint,
  AnomalyConfig,
  AnomalyId,
  BriefingConfig,
  CameraId,
  CarEncounter,
  DecisionResult,
  DifficultyMode,
  EndingConfig,
  EndingId,
  FeedbackState,
  GameMode,
  GameScreen,
  NightConfig,
  NightStats,
  PassedLogEntry,
  PauseReason,
  PlayerDecision,
  SaveData,
  TensionLevel
} from './types';

export const MAX_LIVES = 2;

const SPOTLIGHT_HEAT_RATE: Record<DifficultyMode, number> = {
  standard: 22,
  paranoia: 30
};
const SPOTLIGHT_COOL_RATE = 26;
const SPOTLIGHT_RECOVERY_THRESHOLD = 25;

const PATIENCE_DURATION: Record<DifficultyMode, number> = {
  standard: 42,
  paranoia: 28
};

export const PARANORMAL_ANOMALIES: ReadonlySet<AnomalyId> = new Set([
  'distorted_driver',
  'empty_driver_seat',
  'forest_eyes',
  'extra_passenger',
  'handprint_glass'
]);

export type TickEvent =
  | 'overheat'
  | 'tension_impatient'
  | 'tension_critical'
  | 'timeout'
  | 'lightning';

export interface GameSnapshot {
  screen: GameScreen;
  mode: GameMode;
  difficulty: DifficultyMode;
  nightNumber: number;
  nightConfig: NightConfig;
  briefing: BriefingConfig | null;
  activeEnding: EndingConfig | null;
  cars: CarEncounter[];
  currentCarIndex: number;
  currentCar: CarEncounter | null;
  activeCamera: CameraId;
  forestInspectCount: number;
  endlessStreak: number;
  lives: number;
  maxLives: number;
  spotlightOn: boolean;
  spotlightHeat: number;
  spotlightOverheated: boolean;
  patienceRatio: number;
  patienceActive: boolean;
  tensionLevel: TensionLevel;
  dreadActive: boolean;
  passOpen: boolean;
  journalOpen: boolean;
  dossierOpen: boolean;
  paused: boolean;
  pauseReasons: PauseReason[];
  passedLog: PassedLogEntry[];
  activeHint: ActiveHint | null;
  feedback: FeedbackState | null;
  nightStats: NightStats;
  save: SaveData;
}

type StateListener = (snapshot: GameSnapshot) => void;

export class GameState {
  private readonly nights: NightConfig[];
  private readonly anomalies: AnomalyConfig[];
  private readonly anomalyMap;
  private readonly storage: GameStorage;
  private readonly listeners = new Set<StateListener>();

  private screen: GameScreen = 'menu';
  private mode: GameMode = 'story';
  private difficulty: DifficultyMode = 'standard';
  private nightNumber = 1;
  private nightConfig: NightConfig;
  private briefing: BriefingConfig | null = null;
  private activeEnding: EndingConfig | null = null;
  private cars: CarEncounter[] = [];
  private currentCarIndex = 0;
  private activeCamera: CameraId = 'cam1';
  private forestInspectCount = 0;
  private endlessSeed = 9001;
  private endlessStreak = 0;
  private lives = MAX_LIVES;
  private spotlightOn = false;
  private spotlightHeat = 0;
  private spotlightOverheated = false;
  private patienceElapsed = 0;
  private tensionLevel: TensionLevel = 'calm';
  private lightningCooldown = 14;
  private passOpen = false;
  private journalOpen = false;
  private dossierOpen = false;
  private pauseReasons = new Set<PauseReason>();
  private passedLog: PassedLogEntry[] = [];
  private activeHint: ActiveHint | null = null;
  private feedback: FeedbackState | null = null;
  private nightStats: NightStats = { checked: 0, correct: 0, mistakes: 0 };
  private save: SaveData;

  constructor(options?: {
    storage?: GameStorage;
    nights?: NightConfig[];
    anomalies?: AnomalyConfig[];
  }) {
    this.nights = options?.nights ?? NIGHTS;
    this.anomalies = options?.anomalies ?? ANOMALIES;
    this.anomalyMap = createAnomalyMap(this.anomalies);
    this.storage = options?.storage ?? new GameStorage();
    this.save = this.storage.load();
    this.difficulty = this.save.difficulty;
    this.nightNumber = this.save.unlockedNight;
    this.nightConfig = getNightConfig(this.nightNumber, this.nights);
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private isPatienceEnabled(): boolean {
    if (this.screen !== 'playing') return false;
    // Keep Night 1 Car 1 tutorial relaxed and untimed
    if (this.mode === 'story' && this.nightNumber === 1 && this.currentCarIndex === 0) {
      return false;
    }
    return true;
  }

  getSnapshot(): GameSnapshot {
    const currentCar = this.cars[this.currentCarIndex] ?? null;
    const maxPatience = PATIENCE_DURATION[this.difficulty];
    const patienceActive = this.isPatienceEnabled();
    const patienceRatio = patienceActive
      ? Math.min(1, Math.max(0, this.patienceElapsed / maxPatience))
      : 0;
    const dreadActive = Boolean(
      this.screen === 'playing' &&
        this.pauseReasons.size === 0 &&
        currentCar?.anomalyId &&
        PARANORMAL_ANOMALIES.has(currentCar.anomalyId)
    );

    return {
      screen: this.screen,
      mode: this.mode,
      difficulty: this.difficulty,
      nightNumber: this.nightNumber,
      nightConfig: this.nightConfig,
      briefing: this.briefing,
      activeEnding: this.activeEnding,
      cars: this.cars,
      currentCarIndex: this.currentCarIndex,
      currentCar,
      activeCamera: this.activeCamera,
      forestInspectCount: this.forestInspectCount,
      endlessStreak: this.endlessStreak,
      lives: this.lives,
      maxLives: MAX_LIVES,
      spotlightOn: this.spotlightOn,
      spotlightHeat: Math.round(this.spotlightHeat),
      spotlightOverheated: this.spotlightOverheated,
      patienceRatio,
      patienceActive,
      tensionLevel: this.tensionLevel,
      dreadActive,
      passOpen: this.passOpen,
      journalOpen: this.journalOpen,
      dossierOpen: this.dossierOpen,
      paused: this.pauseReasons.size > 0,
      pauseReasons: Array.from(this.pauseReasons),
      passedLog: [...this.passedLog],
      activeHint: this.activeHint ? { ...this.activeHint } : null,
      feedback: this.feedback ? { ...this.feedback } : null,
      nightStats: { ...this.nightStats },
      save: {
        ...this.save,
        completedNights: [...this.save.completedNights],
        unlockedEndings: [...this.save.unlockedEndings],
        discoveredAnomalies: [...this.save.discoveredAnomalies]
      }
    };
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  async syncCloudProgress(): Promise<void> {
    this.save = await this.storage.syncFromCloud();
    this.difficulty = this.save.difficulty;
    if (this.screen === 'menu') {
      this.nightNumber = this.save.unlockedNight;
      this.nightConfig = getNightConfig(this.nightNumber, this.nights);
    }
    this.emit();
  }

  setMuted(muted: boolean): void {
    this.save = this.storage.save({
      ...this.save,
      muted
    });
    this.emit();
  }

  setDifficulty(difficulty: DifficultyMode): void {
    if (this.difficulty === difficulty) return;
    this.difficulty = difficulty;
    this.save = this.storage.save({
      ...this.save,
      difficulty
    });
    this.emit();
  }

  setDossierOpen(open: boolean): void {
    this.dossierOpen = open;
    this.emit();
  }

  goToMenu(): void {
    this.screen = 'menu';
    this.briefing = null;
    this.activeEnding = null;
    this.passOpen = false;
    this.journalOpen = false;
    this.feedback = null;
    this.activeHint = null;
    this.pauseReasons.delete('user');
    this.resetCarMeters();
    this.emit();
  }

  startNight(
    nightNumber: number,
    seed?: number,
    options?: { showBriefing?: boolean }
  ): void {
    const config = getNightConfig(nightNumber, this.nights);
    const actualSeed = seed ?? Date.now() ^ (nightNumber * 7919);
    const deceptive = this.difficulty === 'paranoia';
    this.mode = 'story';
    this.nightNumber = config.nightNumber;
    this.nightConfig = config;
    this.cars = generateNightEncounters(config, actualSeed, this.anomalies, deceptive);
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = MAX_LIVES;
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.pauseReasons.delete('user');
    this.passedLog = [];
    this.feedback = null;
    this.activeEnding = null;
    this.nightStats = { checked: 0, correct: 0, mistakes: 0 };
    this.resetCarMeters();
    this.activeHint = config.firstCarTutorialHint
      ? { text: config.firstCarTutorialHint, zone: null }
      : null;

    const note = STORY.briefings[String(nightNumber)] ?? null;
    if (options?.showBriefing && note) {
      this.briefing = note;
      this.screen = 'briefing';
    } else {
      this.briefing = null;
      this.screen = 'playing';
    }
    this.emit();
  }

  startEndlessShift(seed?: number, options?: { showBriefing?: boolean }): void {
    const deceptive = this.difficulty === 'paranoia';
    this.mode = 'endless';
    this.nightNumber = 5;
    this.nightConfig = ENDLESS_NIGHT_CONFIG;
    this.endlessSeed = seed ?? Date.now() ^ 55117;
    this.passedLog = [];
    this.cars = [
      generateEndlessCar(0, [], [], this.endlessSeed, this.anomalies, deceptive)
    ];
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = MAX_LIVES;
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.pauseReasons.delete('user');
    this.feedback = null;
    this.activeEnding = null;
    this.nightStats = { checked: 0, correct: 0, mistakes: 0 };
    this.resetCarMeters();
    this.activeHint = {
      text: 'Бесконечная смена: активны все 12 аномалий и все 3 камеры.',
      zone: null
    };

    const note = STORY.briefings.endless ?? null;
    if (options?.showBriefing && note) {
      this.briefing = note;
      this.screen = 'briefing';
    } else {
      this.briefing = null;
      this.screen = 'playing';
    }
    this.emit();
  }

  confirmBriefing(): void {
    if (this.screen !== 'briefing') return;
    this.briefing = null;
    this.screen = 'playing';
    this.emit();
  }

  restartNight(seed?: number): void {
    if (this.mode === 'endless') {
      this.startEndlessShift(seed, { showBriefing: false });
    } else {
      this.startNight(this.nightNumber, seed, { showBriefing: false });
    }
  }

  setCamera(camera: CameraId): void {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) return;
    if (this.activeCamera === camera) return;
    this.activeCamera = camera;
    if (camera === 'cam2') {
      this.forestInspectCount += 1;
    }
    this.emit();
  }

  toggleSpotlight(): boolean {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) return false;
    if (!this.spotlightOn && this.spotlightOverheated) {
      return false;
    }
    this.spotlightOn = !this.spotlightOn;
    this.emit();
    return true;
  }

  setPassOpen(open: boolean): void {
    if (this.screen !== 'playing') {
      this.passOpen = false;
    } else {
      this.passOpen = open;
      if (open) this.journalOpen = false;
    }
    this.emit();
  }

  setJournalOpen(open: boolean): void {
    if (this.screen !== 'playing') {
      this.journalOpen = false;
    } else {
      this.journalOpen = open;
      if (open) this.passOpen = false;
    }
    this.emit();
  }

  requestRadioHint(): ActiveHint | null {
    if (this.screen !== 'playing') return null;
    const car = this.cars[this.currentCarIndex];
    if (!car) return null;
    const hint = getRadioHintForCar(
      car,
      this.nightConfig,
      this.passedLog,
      this.anomalyMap
    );
    this.activeHint = hint;
    if (hint.zone === 'forest') {
      this.activeCamera = 'cam2';
      this.forestInspectCount += 1;
    } else if (hint.zone === 'windshield' || hint.zone === 'spotlight') {
      this.activeCamera = 'cam3';
    } else {
      this.activeCamera = 'cam1';
    }
    this.emit();
    return hint;
  }

  /**
   * Advances real-time tension, spotlight heat/cooling, and late-night storm lightning.
   * Returns discrete events so the audio/UI layer can fire crisp feedback once per transition.
   */
  tick(dtSeconds: number): TickEvent[] {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0 || dtSeconds <= 0) {
      return [];
    }

    const dt = Math.min(dtSeconds, 0.5);
    const events: TickEvent[] = [];
    let changed = false;

    // 1. Spotlight heat & overheat recovery
    const prevHeatRounded = Math.round(this.spotlightHeat);
    if (this.spotlightOn) {
      const rate = SPOTLIGHT_HEAT_RATE[this.difficulty];
      this.spotlightHeat = Math.min(100, this.spotlightHeat + rate * dt);
      if (this.spotlightHeat >= 100) {
        this.spotlightOn = false;
        this.spotlightOverheated = true;
        events.push('overheat');
        changed = true;
      }
    } else if (this.spotlightHeat > 0) {
      this.spotlightHeat = Math.max(0, this.spotlightHeat - SPOTLIGHT_COOL_RATE * dt);
      if (this.spotlightOverheated && this.spotlightHeat <= SPOTLIGHT_RECOVERY_THRESHOLD) {
        this.spotlightOverheated = false;
        changed = true;
      }
    }
    if (Math.round(this.spotlightHeat) !== prevHeatRounded) {
      changed = true;
    }

    // 2. Patience tension pressure (disabled on Night 1 Car 1 tutorial)
    if (this.isPatienceEnabled()) {
      const maxPatience = PATIENCE_DURATION[this.difficulty];
      const prevRatioPct = Math.floor((this.patienceElapsed / maxPatience) * 100);
      this.patienceElapsed += dt;
      const ratio = this.patienceElapsed / maxPatience;
      const nextRatioPct = Math.floor(ratio * 100);
      if (nextRatioPct !== prevRatioPct) {
        changed = true;
      }

      if (ratio >= 1) {
        events.push('timeout');
        this.triggerTimeoutFailure();
        return events;
      }

      const nextLevel: TensionLevel =
        ratio >= 0.8 ? 'critical' : ratio >= 0.55 ? 'impatient' : 'calm';

      if (nextLevel !== this.tensionLevel) {
        this.tensionLevel = nextLevel;
        changed = true;
        if (nextLevel === 'impatient') {
          events.push('tension_impatient');
        } else if (nextLevel === 'critical') {
          events.push('tension_critical');
        }
      }
    }

    // 3. Periodic atmospheric storm lightning on Nights 4-5 & Endless
    if (this.mode === 'endless' || this.nightNumber >= 4) {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningCooldown = 14 + ((this.currentCarIndex * 5) % 9);
        events.push('lightning');
      }
    }

    if (changed) {
      this.emit();
    }
    return events;
  }

  submitDecision(decision: PlayerDecision): DecisionResult | null {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) return null;
    const car = this.cars[this.currentCarIndex];
    if (!car) return null;

    const result = evaluateDecision(
      decision,
      car,
      this.nightConfig,
      this.passedLog,
      this.anomalyMap
    );

    this.passOpen = false;
    this.journalOpen = false;
    this.activeCamera = 'cam1';
    this.spotlightOn = false;

    const willFailNight = !result.correct && this.lives - 1 <= 0;

    if (result.correct) {
      this.nightStats.checked += 1;
      this.nightStats.correct += 1;
      if (result.carPassed) {
        this.recordPassedCar(car);
      }

      // Record caught anomaly in permanent Dossier (12/12)
      let discovered = this.save.discoveredAnomalies;
      if (result.anomalyId && !discovered.includes(result.anomalyId)) {
        discovered = [...discovered, result.anomalyId];
      }

      if (this.mode === 'endless') {
        this.endlessStreak += 1;
        this.save = this.storage.save({
          ...this.save,
          discoveredAnomalies: discovered,
          endlessBestStreak: Math.max(this.save.endlessBestStreak, this.endlessStreak),
          totalChecked: this.save.totalChecked + 1,
          totalCorrect: this.save.totalCorrect + 1
        });
      } else if (discovered !== this.save.discoveredAnomalies) {
        this.save = this.storage.save({
          ...this.save,
          discoveredAnomalies: discovered
        });
      }

      this.feedback = {
        correct: true,
        decision,
        actionAnimation: decision === 'allow' ? 'barrier_up' : 'gate_close',
        headline:
          decision === 'allow'
            ? 'ПРОПУЩЕНО · ШЛАГБАУМ ПОДНЯТ'
            : 'ШЛЮЗ ЗАКРЫТ · УГРОЗА ОТСЕЧЕНА',
        reason: result.reason,
        carIndex: this.currentCarIndex
      };
    } else {
      this.lives = Math.max(0, this.lives - 1);
      this.nightStats.mistakes += 1;
      if (!willFailNight) {
        this.nightStats.checked += 1;
        if (result.carPassed) {
          this.recordPassedCar(car);
        }
        if (this.mode === 'endless') {
          this.save = this.storage.save({
            ...this.save,
            totalChecked: this.save.totalChecked + 1
          });
        }
      }
      this.feedback = {
        correct: false,
        decision,
        actionAnimation: 'error_flash',
        headline: willFailNight
          ? 'СМЕНА ПРОВАЛЕНА · 0 ЖИЗНЕЙ'
          : 'ОШИБКА ДЕЖУРНОГО · −1 ЖИЗНЬ',
        reason: result.reason,
        carIndex: this.currentCarIndex
      };
    }

    this.screen = 'feedback';
    this.emit();
    return result;
  }

  private triggerTimeoutFailure(): void {
    const car = this.cars[this.currentCarIndex];
    const willFailNight = this.lives - 1 <= 0;
    this.passOpen = false;
    this.journalOpen = false;
    this.activeCamera = 'cam1';
    this.spotlightOn = false;

    this.lives = Math.max(0, this.lives - 1);
    this.nightStats.mistakes += 1;
    if (!willFailNight && car) {
      this.nightStats.checked += 1;
      if (!car.anomalyId) {
        this.recordPassedCar(car);
      }
      if (this.mode === 'endless') {
        this.save = this.storage.save({
          ...this.save,
          totalChecked: this.save.totalChecked + 1
        });
      }
    }

    this.feedback = {
      correct: false,
      decision: 'allow',
      actionAnimation: 'error_flash',
      headline: willFailNight
        ? 'ВРЕМЯ ВЫШЛО · 0 ЖИЗНЕЙ'
        : 'МЕДЛЕННАЯ ПРОВЕРКА · −1 ЖИЗНЬ',
      reason:
        'Превышено время ожидания у шлагбаума — ситуация вышла из-под контроля.',
      carIndex: this.currentCarIndex
    };
    this.screen = 'feedback';
    this.emit();
  }

  advanceAfterFeedback(): void {
    if (this.screen !== 'feedback') return;

    if (this.lives <= 0) {
      this.screen = 'game_over';
      this.emit();
      return;
    }

    if (this.mode === 'endless') {
      const nextIndex = this.currentCarIndex + 1;
      const nextCar = generateEndlessCar(
        nextIndex,
        this.passedLog,
        this.cars,
        this.endlessSeed,
        this.anomalies,
        this.difficulty === 'paranoia'
      );
      this.cars.push(nextCar);
      this.currentCarIndex = nextIndex;
      this.passOpen = false;
      this.journalOpen = false;
      this.activeHint = null;
      this.feedback = null;
      this.resetCarMeters();
      this.screen = 'playing';
      this.emit();
      return;
    }

    const isLastCar = this.currentCarIndex >= this.cars.length - 1;
    if (isLastCar) {
      this.completeCurrentNight();
      return;
    }

    this.currentCarIndex += 1;
    this.passOpen = false;
    this.journalOpen = false;
    this.activeHint = null;
    this.feedback = null;
    this.resetCarMeters();
    this.screen = 'playing';
    this.emit();
  }

  continueAfterReward(): boolean {
    if (this.screen !== 'game_over') return false;
    this.lives = 1;
    this.passOpen = false;
    this.journalOpen = false;
    this.feedback = null;
    this.resetCarMeters();
    this.activeHint = {
      text: 'Связь восстановлена. Перепроверь эту машину по всем камерам.',
      zone: null
    };
    this.screen = 'playing';
    this.emit();
    return true;
  }

  pause(reason: PauseReason): void {
    const had = this.pauseReasons.has(reason);
    this.pauseReasons.add(reason);
    if (!had) {
      this.emit();
    }
  }

  resume(reason: PauseReason): void {
    const had = this.pauseReasons.delete(reason);
    if (had) {
      this.emit();
    }
  }

  private resetCarMeters(): void {
    this.activeCamera = 'cam1';
    this.forestInspectCount = 0;
    this.spotlightOn = false;
    this.spotlightHeat = 0;
    this.spotlightOverheated = false;
    this.patienceElapsed = 0;
    this.tensionLevel = 'calm';
  }

  private recordPassedCar(car: CarEncounter): void {
    const baseHour = 23;
    const totalMinutes = 12 + this.passedLog.length * 17;
    const hour = (baseHour + Math.floor(totalMinutes / 60)) % 24;
    const minute = totalMinutes % 60;
    const timeLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

    this.passedLog.push({
      carIndex: car.index,
      plate: car.plate,
      vehicleLabel: formatVehicleLabel(car.vehicle),
      timeLabel
    });
  }

  private resolveEnding(totalChecked: number, totalCorrect: number): EndingId {
    if (this.difficulty === 'paranoia') {
      return 'paranoia_master';
    }
    const overallAcc =
      totalChecked > 0 ? Math.round((totalCorrect / totalChecked) * 100) : 100;
    if (this.nightStats.mistakes === 0 && overallAcc >= 95) {
      return 'perfect_protocol';
    }
    if (this.nightStats.mistakes === 0) {
      return 'cold_observer';
    }
    return 'narrow_escape';
  }

  private completeCurrentNight(): void {
    const nextUnlocked = Math.min(
      this.nights.length,
      Math.max(this.save.unlockedNight, this.nightNumber + 1)
    );
    const completedSet = new Set(this.save.completedNights);
    completedSet.add(this.nightNumber);

    const totalChecked = this.save.totalChecked + this.nightStats.checked;
    const totalCorrect = this.save.totalCorrect + this.nightStats.correct;
    const nightAccuracy =
      this.nightStats.checked > 0
        ? Math.round((this.nightStats.correct / this.nightStats.checked) * 100)
        : 100;

    const isVictory = this.nightNumber >= this.nights.length;
    const endingsSet = new Set<EndingId>(this.save.unlockedEndings);

    if (isVictory) {
      const endingId = this.resolveEnding(totalChecked, totalCorrect);
      endingsSet.add(endingId);
      this.activeEnding = STORY.endings[endingId];
    } else {
      this.activeEnding = null;
    }

    this.save = this.storage.save({
      ...this.save,
      unlockedNight: nextUnlocked,
      completedNights: Array.from(completedSet).sort((a, b) => a - b),
      unlockedEndings: Array.from(endingsSet),
      totalChecked,
      totalCorrect,
      bestAccuracy: Math.max(this.save.bestAccuracy, nightAccuracy)
    });

    this.feedback = null;
    this.activeHint = null;
    this.screen = isVictory ? 'victory' : 'night_complete';
    this.emit();
  }
}
