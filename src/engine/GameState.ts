import {
  ANOMALIES,
  NIGHTS,
  createAnomalyMap,
  formatVehicleLabel,
  generateNightEncounters,
  getNightConfig
} from './NightGenerator';
import { evaluateDecision, getRadioHintForCar } from './RuleEngine';
import { GameStorage } from './Storage';
import type {
  ActiveHint,
  AnomalyConfig,
  CarEncounter,
  DecisionResult,
  FeedbackState,
  GameScreen,
  NightConfig,
  NightStats,
  PassedLogEntry,
  PauseReason,
  PlayerDecision,
  SaveData
} from './types';

export const MAX_LIVES = 2;

export interface GameSnapshot {
  screen: GameScreen;
  nightNumber: number;
  nightConfig: NightConfig;
  cars: CarEncounter[];
  currentCarIndex: number;
  currentCar: CarEncounter | null;
  lives: number;
  maxLives: number;
  spotlightOn: boolean;
  passOpen: boolean;
  journalOpen: boolean;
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
  private nightNumber = 1;
  private nightConfig: NightConfig;
  private cars: CarEncounter[] = [];
  private currentCarIndex = 0;
  private lives = MAX_LIVES;
  private spotlightOn = false;
  private passOpen = false;
  private journalOpen = false;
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

  getSnapshot(): GameSnapshot {
    const currentCar = this.cars[this.currentCarIndex] ?? null;
    return {
      screen: this.screen,
      nightNumber: this.nightNumber,
      nightConfig: this.nightConfig,
      cars: this.cars,
      currentCarIndex: this.currentCarIndex,
      currentCar,
      lives: this.lives,
      maxLives: MAX_LIVES,
      spotlightOn: this.spotlightOn,
      passOpen: this.passOpen,
      journalOpen: this.journalOpen,
      paused: this.pauseReasons.size > 0,
      pauseReasons: Array.from(this.pauseReasons),
      passedLog: [...this.passedLog],
      activeHint: this.activeHint ? { ...this.activeHint } : null,
      feedback: this.feedback ? { ...this.feedback } : null,
      nightStats: { ...this.nightStats },
      save: { ...this.save, completedNights: [...this.save.completedNights] }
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

  goToMenu(): void {
    this.screen = 'menu';
    this.passOpen = false;
    this.journalOpen = false;
    this.feedback = null;
    this.activeHint = null;
    this.pauseReasons.delete('user');
    this.emit();
  }

  startNight(nightNumber: number, seed?: number): void {
    const config = getNightConfig(nightNumber, this.nights);
    const actualSeed = seed ?? Date.now() ^ (nightNumber * 7919);
    this.nightNumber = config.nightNumber;
    this.nightConfig = config;
    this.cars = generateNightEncounters(config, actualSeed, this.anomalies);
    this.currentCarIndex = 0;
    this.lives = MAX_LIVES;
    this.spotlightOn = false;
    this.passOpen = false;
    this.journalOpen = false;
    this.pauseReasons.delete('user');
    this.passedLog = [];
    this.feedback = null;
    this.nightStats = { checked: 0, correct: 0, mistakes: 0 };
    this.activeHint = config.firstCarTutorialHint
      ? { text: config.firstCarTutorialHint, zone: null }
      : null;
    this.screen = 'playing';
    this.emit();
  }

  restartNight(seed?: number): void {
    this.startNight(this.nightNumber, seed);
  }

  toggleSpotlight(): void {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) return;
    this.spotlightOn = !this.spotlightOn;
    this.emit();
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
    this.emit();
    return hint;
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

    const willFailNight = !result.correct && this.lives - 1 <= 0;

    if (result.correct) {
      this.nightStats.checked += 1;
      this.nightStats.correct += 1;
      if (result.carPassed) {
        this.recordPassedCar(car);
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
      // Only log/count checked when the player survives the hit; on 0 lives
      // rewarded continue lets the player retry this exact car cleanly.
      if (!willFailNight) {
        this.nightStats.checked += 1;
        if (result.carPassed) {
          this.recordPassedCar(car);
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

  advanceAfterFeedback(): void {
    if (this.screen !== 'feedback') return;

    if (this.lives <= 0) {
      this.screen = 'game_over';
      this.emit();
      return;
    }

    const isLastCar = this.currentCarIndex >= this.cars.length - 1;
    if (isLastCar) {
      this.completeCurrentNight();
      return;
    }

    this.currentCarIndex += 1;
    this.spotlightOn = false;
    this.passOpen = false;
    this.journalOpen = false;
    this.activeHint = null;
    this.feedback = null;
    this.screen = 'playing';
    this.emit();
  }

  continueAfterReward(): boolean {
    if (this.screen !== 'game_over') return false;
    this.lives = 1;
    this.spotlightOn = false;
    this.passOpen = false;
    this.journalOpen = false;
    this.feedback = null;
    this.activeHint = {
      text: 'Связь восстановлена. Перепроверь эту машину внимательно.',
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

  private completeCurrentNight(): void {
    const nextUnlocked = Math.min(this.nights.length, Math.max(this.save.unlockedNight, this.nightNumber + 1));
    const completedSet = new Set(this.save.completedNights);
    completedSet.add(this.nightNumber);

    const totalChecked = this.save.totalChecked + this.nightStats.checked;
    const totalCorrect = this.save.totalCorrect + this.nightStats.correct;
    const nightAccuracy =
      this.nightStats.checked > 0
        ? Math.round((this.nightStats.correct / this.nightStats.checked) * 100)
        : 100;

    this.save = this.storage.save({
      ...this.save,
      unlockedNight: nextUnlocked,
      completedNights: Array.from(completedSet).sort((a, b) => a - b),
      totalChecked,
      totalCorrect,
      bestAccuracy: Math.max(this.save.bestAccuracy, nightAccuracy)
    });

    this.feedback = null;
    this.activeHint = null;
    this.screen = this.nightNumber >= this.nights.length ? 'victory' : 'night_complete';
    this.emit();
  }
}
