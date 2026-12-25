import {
  ANOMALIES,
  CONSUMABLES,
  DIRECTIVES,
  ENDLESS_NIGHT_CONFIG,
  NIGHTS,
  STORY,
  UPGRADES,
  buildDailyShift,
  createAnomalyMap,
  formatVehicleLabel,
  generateEndlessCar,
  generateNightEncounters,
  getNightConfig
} from './NightGenerator';
import { evaluateDecision, getRadioHintForCar } from './RuleEngine';
import { GameStorage } from './Storage';
import type {
  ActiveDirective,
  ActiveHallucination,
  ActiveHint,
  AnomalyConfig,
  AnomalyId,
  BriefingConfig,
  CameraId,
  CarEncounter,
  ConsumableId,
  DailyShiftMeta,
  DecisionResult,
  DifficultyMode,
  DirectiveConfig,
  DispatchCall,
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
  ShiftPhase,
  TensionLevel,
  UpgradeId,
  WorkspaceView,
  XRayPhase
} from './types';

export const MAX_LIVES = 2;

const SPOTLIGHT_HEAT_RATE: Record<DifficultyMode, number> = {
  standard: 34,
  paranoia: 44
};
const SPOTLIGHT_COOL_RATE = 22;
const SPOTLIGHT_RECOVERY_THRESHOLD = 25;

const PATIENCE_DURATION: Record<DifficultyMode, number> = {
  standard: 42,
  paranoia: 28
};

const ARRIVAL_DURATION_SEC = 0.95;
const XRAY_DURATION_SEC = 1.0;

export const XRAY_GRID_COST_BASE = 38;
export const XRAY_GRID_COST_STABILIZED = 26;
const GRID_COOL_RATE_BASE = 5.5;
const GRID_COOL_RATE_STABILIZED = 8.0;

export const REWARD_PER_CAR: Record<DifficultyMode, number> = {
  standard: 50,
  paranoia: 75
};
export const DISPATCH_BONUS = 15;
export const PENALTY_PER_MISTAKE = 40;
export const PERFECT_NIGHT_BONUS = 150;
export const DAILY_COMPLETION_BONUS = 150;

const DISPATCH_LINES: string[] = [
  'КПП-9, приём. На 4-м километре пропала связь с патрулём. Проверяй каждую кабину.',
  'Дежурный, отзовись. По трассе идёт туман, возможны скачки напряжения на щитке.',
  'Пост-9, база. Если на стекле изнутри чёрная сажа — немедленный разворот по карантину.',
  'Слышишь меня, смена? У сетки на втором столбе кто-то ходит. Из будки не выходи.',
  'КПП-9, проверка связи. Не задерживай чистые машины, но двойников из журнала не пускай.',
  'Дежурный, напоминаю: рентген-сканер в будке просвечивает салон, багажник и днище.'
];

export const PARANORMAL_ANOMALIES: ReadonlySet<AnomalyId> = new Set([
  'distorted_driver',
  'empty_driver_seat',
  'forest_eyes',
  'extra_passenger',
  'handprint_glass',
  'bone_anomaly',
  'trunk_entity'
]);

const XRAY_EXCLUSIVE_ANOMALIES: ReadonlySet<AnomalyId> = new Set([
  'bone_anomaly',
  'trunk_entity',
  'undercarriage_device'
]);

export type TickEvent =
  | 'overheat'
  | 'tension_impatient'
  | 'tension_critical'
  | 'timeout'
  | 'lightning'
  | 'car_arrived'
  | 'hallucination'
  | 'xray_ready'
  | 'fuse_trip'
  | 'fuse_saved'
  | 'dispatch_ring'
  | 'dispatch_missed'
  | 'directive_active'
  | 'breach_scratch';

export interface GameSnapshot {
  screen: GameScreen;
  mode: GameMode;
  difficulty: DifficultyMode;
  workspaceView: WorkspaceView;
  shiftPhase: ShiftPhase;
  xrayPhase: XRayPhase;
  fuseTripped: boolean;
  gridLoad: number;
  dispatchCall: DispatchCall | null;
  activeDirective: ActiveDirective | null;
  breachCount: number;
  breachedAnomalies: AnomalyId[];
  coolantActive: boolean;
  dailyMeta: DailyShiftMeta | null;
  nightNumber: number;
  nightConfig: NightConfig;
  briefing: BriefingConfig | null;
  activeEnding: EndingConfig | null;
  cars: CarEncounter[];
  upcomingCars: CarEncounter[];
  currentCarIndex: number;
  currentCar: CarEncounter | null;
  remainingQueueCount: number;
  activeCamera: CameraId;
  activeHallucination: ActiveHallucination | null;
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
  shopOpen: boolean;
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
  private workspaceView: WorkspaceView = 'monitor';
  private shiftPhase: ShiftPhase = 'inspecting';
  private arrivalTimer = 0;
  private animatedTransitions = false;
  private xrayPhase: XRayPhase = 'idle';
  private xrayTimer = 0;
  private fuseTripped = false;
  private fuseCooldown = 36;
  private gridLoad = 0;
  private dispatchCall: DispatchCall | null = null;
  private dispatchCooldown = 16;
  private dispatchIndex = 0;
  private pendingShiftDirective: DirectiveConfig | null = null;
  private activeDirective: ActiveDirective | null = null;
  private breachCount = 0;
  private breachedAnomalies: AnomalyId[] = [];
  private coolantActive = false;
  private dailyMeta: DailyShiftMeta | null = null;
  private nightNumber = 1;
  private nightConfig: NightConfig;
  private briefing: BriefingConfig | null = null;
  private activeEnding: EndingConfig | null = null;
  private cars: CarEncounter[] = [];
  private currentCarIndex = 0;
  private activeCamera: CameraId = 'cam1';
  private activeHallucination: ActiveHallucination | null = null;
  private hallucinationCooldown = 14;
  private hallucinationCounter = 0;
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
  private shopOpen = false;
  private pauseReasons = new Set<PauseReason>();
  private passedLog: PassedLogEntry[] = [];
  private activeHint: ActiveHint | null = null;
  private feedback: FeedbackState | null = null;
  private nightStats: NightStats = {
    checked: 0,
    correct: 0,
    mistakes: 0,
    earnedCredits: 0,
    perfectBonus: 0
  };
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

  hasUpgrade(id: UpgradeId): boolean {
    return this.save.upgrades.includes(id);
  }

  private getMaxLives(): number {
    return this.hasUpgrade('stabilizer') ? MAX_LIVES + 1 : MAX_LIVES;
  }

  private getPatienceLimit(): number {
    let base = PATIENCE_DURATION[this.difficulty];
    if (this.hasUpgrade('thermos')) base += 10;
    if (this.dailyMeta?.modifierId === 'dense_fog') base = Math.max(18, base - 5);
    return base;
  }

  private isPatienceEnabled(): boolean {
    if (this.screen !== 'playing' || this.shiftPhase !== 'inspecting') return false;
    if (this.mode === 'story' && this.nightNumber === 1 && this.currentCarIndex === 0) {
      return false;
    }
    return true;
  }

  private computeRemainingQueue(): number {
    if (this.mode === 'endless') {
      return 5;
    }
    if (this.shiftPhase === 'idle_empty') {
      return this.cars.length;
    }
    return Math.max(0, this.cars.length - this.currentCarIndex - 1);
  }

  private computeUpcomingCars(): CarEncounter[] {
    if (this.mode === 'endless') {
      return [];
    }
    if (this.shiftPhase === 'idle_empty') {
      return this.cars.slice(0, 5);
    }
    return this.cars.slice(this.currentCarIndex + 1, this.currentCarIndex + 6);
  }

  private pickShiftDirective(nightNumber: number, seed: number): DirectiveConfig | null {
    if (this.mode === 'story' && nightNumber < 2) {
      return null;
    }
    const eligible = DIRECTIVES.filter((d) => d.minNight <= nightNumber);
    if (eligible.length === 0) return null;
    return eligible[Math.abs(seed) % eligible.length];
  }

  private activateDirectiveFromConfig(cfg: DirectiveConfig): void {
    this.activeDirective = {
      id: cfg.id,
      effect: cfg.effect,
      targetColor: cfg.targetColor,
      bonusCredits: cfg.bonusCredits,
      stickyTitle: cfg.stickyTitle,
      stickyText: cfg.stickyText,
      failReason: cfg.failReason
    };
  }

  private consumeCoolantForShift(): boolean {
    if (this.save.consumables.coolant_cartridge > 0) {
      this.save = this.storage.save({
        ...this.save,
        consumables: {
          ...this.save.consumables,
          coolant_cartridge: Math.max(0, this.save.consumables.coolant_cartridge - 1)
        }
      });
      return true;
    }
    return false;
  }

  getSnapshot(): GameSnapshot {
    const currentCar =
      this.shiftPhase === 'idle_empty' ? null : (this.cars[this.currentCarIndex] ?? null);
    const maxPatience = this.getPatienceLimit();
    const patienceActive = this.isPatienceEnabled();
    const patienceRatio = patienceActive
      ? Math.min(1, Math.max(0, this.patienceElapsed / maxPatience))
      : 0;
    const dreadActive = Boolean(
      this.screen === 'playing' &&
        this.shiftPhase === 'inspecting' &&
        this.workspaceView === 'monitor' &&
        this.pauseReasons.size === 0 &&
        (this.breachCount > 0 ||
          (currentCar?.anomalyId && PARANORMAL_ANOMALIES.has(currentCar.anomalyId)))
    );

    return {
      screen: this.screen,
      mode: this.mode,
      difficulty: this.difficulty,
      workspaceView: this.workspaceView,
      shiftPhase: this.shiftPhase,
      xrayPhase: this.xrayPhase,
      fuseTripped: this.fuseTripped,
      gridLoad: Math.round(this.gridLoad),
      dispatchCall: this.dispatchCall ? { ...this.dispatchCall } : null,
      activeDirective: this.activeDirective ? { ...this.activeDirective } : null,
      breachCount: this.breachCount,
      breachedAnomalies: [...this.breachedAnomalies],
      coolantActive: this.coolantActive,
      dailyMeta: this.dailyMeta ? { ...this.dailyMeta } : null,
      nightNumber: this.nightNumber,
      nightConfig: this.nightConfig,
      briefing: this.briefing,
      activeEnding: this.activeEnding,
      cars: this.cars,
      upcomingCars: this.computeUpcomingCars(),
      currentCarIndex: this.currentCarIndex,
      currentCar,
      remainingQueueCount: this.computeRemainingQueue(),
      activeCamera: this.activeCamera,
      activeHallucination: this.activeHallucination ? { ...this.activeHallucination } : null,
      forestInspectCount: this.forestInspectCount,
      endlessStreak: this.endlessStreak,
      lives: this.lives,
      maxLives: this.getMaxLives(),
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
      shopOpen: this.shopOpen,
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
        discoveredAnomalies: [...this.save.discoveredAnomalies],
        anomalyCatchCounts: { ...this.save.anomalyCatchCounts },
        upgrades: [...this.save.upgrades],
        consumables: { ...this.save.consumables }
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
    if (open) {
      this.shopOpen = false;
      this.passOpen = false;
      this.journalOpen = false;
    }
    this.emit();
  }

  setShopOpen(open: boolean): void {
    this.shopOpen = open;
    if (open) {
      this.dossierOpen = false;
      this.passOpen = false;
      this.journalOpen = false;
      if (this.screen === 'playing' || this.screen === 'feedback') {
        this.pauseReasons.add('shop');
      }
    } else {
      this.pauseReasons.delete('shop');
    }
    this.emit();
  }

  buyUpgrade(upgradeId: UpgradeId): boolean {
    const config = UPGRADES.find((u) => u.id === upgradeId);
    if (!config) return false;
    if (this.hasUpgrade(upgradeId)) return false;
    if (this.save.credits < config.price) return false;

    this.save = this.storage.save({
      ...this.save,
      credits: this.save.credits - config.price,
      upgrades: [...this.save.upgrades, upgradeId]
    });

    // If stabilizer purchased before calling the first car, grant the 3rd bulb immediately
    if (upgradeId === 'stabilizer' && this.shiftPhase === 'idle_empty') {
      this.lives = this.getMaxLives();
    }

    this.emit();
    return true;
  }

  buyConsumable(consumableId: ConsumableId): boolean {
    const config = CONSUMABLES.find((c) => c.id === consumableId);
    if (!config) return false;
    const currentCount = this.save.consumables[consumableId] ?? 0;
    if (currentCount >= config.maxStack) return false;
    if (this.save.credits < config.price) return false;

    this.save = this.storage.save({
      ...this.save,
      credits: this.save.credits - config.price,
      consumables: {
        ...this.save.consumables,
        [consumableId]: currentCount + 1
      }
    });
    this.emit();
    return true;
  }

  private tryAutoSaveFuse(): boolean {
    if (this.save.consumables.spare_fuse > 0) {
      this.save = this.storage.save({
        ...this.save,
        consumables: {
          ...this.save.consumables,
          spare_fuse: Math.max(0, this.save.consumables.spare_fuse - 1)
        }
      });
      this.gridLoad = 35;
      this.fuseTripped = false;
      this.fuseCooldown = this.hasUpgrade('stabilizer') ? 54 : 32;
      return true;
    }
    return false;
  }

  setWorkspaceView(view: WorkspaceView): void {
    if (this.screen !== 'playing' && this.screen !== 'feedback') return;
    if (this.workspaceView === view) return;
    this.workspaceView = view;
    if (view !== 'monitor') {
      this.spotlightOn = false;
      this.passOpen = false;
      this.journalOpen = false;
    }
    this.emit();
  }

  triggerXRayScan(): boolean {
    if (
      this.screen !== 'playing' ||
      this.shiftPhase !== 'inspecting' ||
      this.pauseReasons.size > 0 ||
      this.fuseTripped ||
      !this.cars[this.currentCarIndex]
    ) {
      return false;
    }
    if (this.xrayPhase !== 'idle') return false;

    const baseCost = this.hasUpgrade('stabilizer')
      ? XRAY_GRID_COST_STABILIZED
      : XRAY_GRID_COST_BASE;
    const stormExtra = this.dailyMeta?.modifierId === 'storm_grid' ? 10 : 0;
    const breachExtra = this.breachCount * 6;
    const nextLoad = this.gridLoad + baseCost + stormExtra + breachExtra;

    if (nextLoad >= 100) {
      if (!this.tryAutoSaveFuse()) {
        this.gridLoad = 100;
        this.fuseTripped = true;
        this.spotlightOn = false;
        this.emit();
        return false;
      }
    } else {
      this.gridLoad = nextLoad;
    }

    this.xrayPhase = 'scanning';
    this.xrayTimer = XRAY_DURATION_SEC;
    this.emit();
    return true;
  }

  resetFuse(): boolean {
    if (!this.fuseTripped || this.pauseReasons.size > 0) return false;
    this.fuseTripped = false;
    this.gridLoad = 0;
    const baseCd = this.dailyMeta?.modifierId === 'storm_grid' ? 22 : 34;
    this.fuseCooldown = this.hasUpgrade('stabilizer') ? baseCd + 22 : baseCd;
    this.emit();
    return true;
  }

  answerDispatchCall(): DispatchCall | null {
    if (!this.dispatchCall || this.dispatchCall.answered || this.pauseReasons.size > 0) {
      return null;
    }
    this.dispatchCall = {
      ...this.dispatchCall,
      answered: true,
      remainingSec: 6.5
    };
    if (this.dispatchCall.directiveId && this.pendingShiftDirective?.id === this.dispatchCall.directiveId) {
      this.activateDirectiveFromConfig(this.pendingShiftDirective);
      this.pendingShiftDirective = null;
    }
    this.nightStats.earnedCredits += DISPATCH_BONUS;
    this.save = this.storage.save({
      ...this.save,
      credits: this.save.credits + DISPATCH_BONUS
    });
    const answered = { ...this.dispatchCall };
    this.emit();
    return answered;
  }

  goToMenu(): void {
    this.screen = 'menu';
    this.workspaceView = 'monitor';
    this.briefing = null;
    this.activeEnding = null;
    this.dailyMeta = null;
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.feedback = null;
    this.activeHint = null;
    this.activeHallucination = null;
    this.fuseTripped = false;
    this.gridLoad = 0;
    this.dispatchCall = null;
    this.pendingShiftDirective = null;
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.resetCarMeters();
    this.emit();
  }

  startNight(
    nightNumber: number,
    seed?: number,
    options?: { showBriefing?: boolean; manualStart?: boolean }
  ): void {
    const config = getNightConfig(nightNumber, this.nights);
    const actualSeed = seed ?? Date.now() ^ (nightNumber * 7919);
    const deceptive = this.difficulty === 'paranoia';
    this.mode = 'story';
    this.dailyMeta = null;
    this.nightNumber = config.nightNumber;
    this.nightConfig = config;
    this.cars = generateNightEncounters(config, actualSeed, this.anomalies, deceptive);
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = this.getMaxLives();
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.passedLog = [];
    this.feedback = null;
    this.activeEnding = null;
    this.nightStats = {
      checked: 0,
      correct: 0,
      mistakes: 0,
      earnedCredits: 0,
      perfectBonus: 0
    };
    this.animatedTransitions = Boolean(options?.manualStart);
    this.workspaceView = options?.manualStart ? 'desk' : 'monitor';
    this.shiftPhase = options?.manualStart ? 'idle_empty' : 'inspecting';
    this.arrivalTimer = 0;
    this.fuseTripped = false;
    this.gridLoad = 0;
    this.fuseCooldown = this.hasUpgrade('stabilizer') ? 54 : 30;
    this.dispatchCall = null;
    this.dispatchCooldown = 14;
    this.pendingShiftDirective = this.pickShiftDirective(nightNumber, actualSeed);
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = this.consumeCoolantForShift();
    this.hallucinationCooldown = this.hasUpgrade('thermos') ? 20 : 12;
    this.hallucinationCounter = 0;
    this.lightningCooldown = 14;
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

  startDailyShift(
    dateKey?: string,
    options?: { showBriefing?: boolean; manualStart?: boolean }
  ): void {
    const daily = buildDailyShift(dateKey);
    const deceptive = this.difficulty === 'paranoia';
    this.mode = 'daily';
    this.dailyMeta = daily.meta;
    this.nightNumber = 5;
    this.nightConfig = daily.nightConfig;
    this.cars = generateNightEncounters(daily.nightConfig, daily.seed, this.anomalies, deceptive);
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = this.getMaxLives();
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.passedLog = [];
    this.feedback = null;
    this.activeEnding = null;
    this.nightStats = {
      checked: 0,
      correct: 0,
      mistakes: 0,
      earnedCredits: 0,
      perfectBonus: 0
    };
    this.animatedTransitions = Boolean(options?.manualStart);
    this.workspaceView = options?.manualStart ? 'desk' : 'monitor';
    this.shiftPhase = options?.manualStart ? 'idle_empty' : 'inspecting';
    this.arrivalTimer = 0;
    this.fuseTripped = false;
    this.gridLoad = 0;
    const baseFuse = daily.meta.modifierId === 'storm_grid' ? 18 : 30;
    this.fuseCooldown = this.hasUpgrade('stabilizer') ? baseFuse + 18 : baseFuse;
    this.dispatchCall = null;
    this.dispatchCooldown = daily.meta.modifierId === 'strict_directives' ? 2.5 : 12;
    this.pendingShiftDirective = this.pickShiftDirective(5, daily.seed + 3);
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = this.consumeCoolantForShift();
    this.hallucinationCooldown = this.hasUpgrade('thermos') ? 18 : 11;
    this.hallucinationCounter = 0;
    this.lightningCooldown = 12;
    this.resetCarMeters();
    this.activeHint = daily.nightConfig.firstCarTutorialHint
      ? { text: daily.nightConfig.firstCarTutorialHint, zone: null }
      : null;

    if (options?.showBriefing) {
      this.briefing = {
        fileName: `Смена дня · ${daily.meta.dateLabel}`,
        author: 'Центр наблюдения «ОКО-1»',
        heading: daily.meta.modifierTitle,
        lines: [
          daily.meta.modifierDesc,
          'Очередь из 6 машин, одинаковая для всех дежурных в эти сутки. Работают все 15 аномалий и ориентировки.',
          `Награда за успешную смену дня: +${DAILY_COMPLETION_BONUS} ₽ сверх обычной премии.`
        ]
      };
      this.screen = 'briefing';
    } else {
      this.briefing = null;
      this.screen = 'playing';
    }
    this.emit();
  }

  startEndlessShift(
    seed?: number,
    options?: { showBriefing?: boolean; manualStart?: boolean }
  ): void {
    const deceptive = this.difficulty === 'paranoia';
    this.mode = 'endless';
    this.dailyMeta = null;
    this.nightNumber = 5;
    this.nightConfig = ENDLESS_NIGHT_CONFIG;
    this.endlessSeed = seed ?? Date.now() ^ 55117;
    this.passedLog = [];
    this.cars = [
      generateEndlessCar(0, [], [], this.endlessSeed, this.anomalies, deceptive)
    ];
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = this.getMaxLives();
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.feedback = null;
    this.activeEnding = null;
    this.nightStats = {
      checked: 0,
      correct: 0,
      mistakes: 0,
      earnedCredits: 0,
      perfectBonus: 0
    };
    this.animatedTransitions = Boolean(options?.manualStart);
    this.workspaceView = options?.manualStart ? 'desk' : 'monitor';
    this.shiftPhase = options?.manualStart ? 'idle_empty' : 'inspecting';
    this.arrivalTimer = 0;
    this.fuseTripped = false;
    this.gridLoad = 0;
    this.fuseCooldown = this.hasUpgrade('stabilizer') ? 48 : 26;
    this.dispatchCall = null;
    this.dispatchCooldown = 16;
    this.pendingShiftDirective = this.pickShiftDirective(5, this.endlessSeed);
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = this.consumeCoolantForShift();
    this.hallucinationCooldown = this.hasUpgrade('thermos') ? 18 : 10;
    this.hallucinationCounter = 0;
    this.lightningCooldown = 14;
    this.resetCarMeters();
    this.activeHint = {
      text: 'Бесконечная смена: все 15 аномалий, рентген, щиток, рация и ориентировки.',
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

  callNextCar(): boolean {
    if (this.screen !== 'playing' || this.shiftPhase !== 'idle_empty') return false;
    this.workspaceView = 'monitor';
    this.activeCamera = 'cam1';
    this.shiftPhase = 'arriving';
    this.arrivalTimer = ARRIVAL_DURATION_SEC;
    this.emit();
    return true;
  }

  restartNight(seed?: number): void {
    const manual = this.animatedTransitions;
    if (this.mode === 'endless') {
      this.startEndlessShift(seed, { showBriefing: false, manualStart: manual });
    } else if (this.mode === 'daily') {
      this.startDailyShift(this.dailyMeta?.dateKey, { showBriefing: false, manualStart: manual });
    } else {
      this.startNight(this.nightNumber, seed, { showBriefing: false, manualStart: manual });
    }
  }

  setCamera(camera: CameraId): TickEvent[] {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) return [];
    if (this.activeCamera === camera) return [];
    this.activeCamera = camera;
    this.workspaceView = 'monitor';

    const events: TickEvent[] = [];
    if (camera === 'cam2' && this.shiftPhase === 'inspecting') {
      this.forestInspectCount += 1;
    }

    // Dismiss hallucination if switching away from its camera
    if (this.activeHallucination && this.activeHallucination.camera !== camera) {
      this.activeHallucination = null;
    }

    // Possibly spawn an eerie non-jumpscare hallucination watching directly into the camera!
    const spawned = this.maybeTriggerHallucination(camera);
    if (spawned) {
      events.push('hallucination');
    }

    this.emit();
    return events;
  }

  private maybeTriggerHallucination(camera: CameraId): boolean {
    if (this.shiftPhase !== 'inspecting' || this.activeHallucination) return false;
    if (this.hallucinationCooldown > 0) return false;
    // Keep Night 1 Standard gentle unless Paranoia mode is enabled
    if (this.mode === 'story' && this.nightNumber === 1 && this.difficulty !== 'paranoia') {
      return false;
    }
    const car = this.cars[this.currentCarIndex];
    if (!car) return false;

    // Never spawn a cam2 hallucination when real forest_eyes anomaly is active!
    if (camera === 'cam2' && car.forestEyes) return false;

    if (camera === 'cam4') {
      this.activeHallucination = {
        kind: 'cam4_watcher',
        camera: 'cam4',
        remainingSec: 2.6,
        caption: 'КТО-ТО СТОИТ ПРЯМО ПЕРЕД ОБЪЕКТИВОМ CAM-04...'
      };
    } else if (camera === 'cam2') {
      this.activeHallucination = {
        kind: 'cam2_stare',
        camera: 'cam2',
        remainingSec: 2.0,
        caption: 'СБОЙ КАНАЛА CAM-02 · СИЛУЭТ У ОБЪЕКТИВА'
      };
    } else if (camera === 'cam1' && this.hallucinationCounter % 2 === 1) {
      this.activeHallucination = {
        kind: 'cam1_booth_shadow',
        camera: 'cam1',
        remainingSec: 2.2,
        caption: 'В ОКНЕ СТАРОЙ БУДКИ СПРАВА КТО-ТО СМОТРИТ...'
      };
    } else {
      return false;
    }

    this.hallucinationCounter += 1;
    this.hallucinationCooldown = this.hasUpgrade('thermos') ? 26 : 14;
    return true;
  }

  toggleSpotlight(): boolean {
    if (
      this.screen !== 'playing' ||
      this.shiftPhase !== 'inspecting' ||
      this.workspaceView !== 'monitor' ||
      this.fuseTripped ||
      this.pauseReasons.size > 0
    ) {
      return false;
    }
    if (!this.spotlightOn && this.spotlightOverheated) {
      return false;
    }
    this.spotlightOn = !this.spotlightOn;
    this.emit();
    return true;
  }

  setPassOpen(open: boolean): void {
    if (this.screen !== 'playing' || this.shiftPhase !== 'inspecting') {
      this.passOpen = false;
    } else {
      this.passOpen = open;
      if (open) {
        this.journalOpen = false;
        this.dossierOpen = false;
        this.shopOpen = false;
      }
    }
    this.emit();
  }

  setJournalOpen(open: boolean): void {
    if (this.screen !== 'playing') {
      this.journalOpen = false;
    } else {
      this.journalOpen = open;
      if (open) {
        this.passOpen = false;
        this.dossierOpen = false;
        this.shopOpen = false;
      }
    }
    this.emit();
  }

  requestRadioHint(): ActiveHint | null {
    if (this.screen !== 'playing' || this.shiftPhase !== 'inspecting') return null;
    const car = this.cars[this.currentCarIndex];
    if (!car) return null;
    const hint = getRadioHintForCar(
      car,
      this.nightConfig,
      this.passedLog,
      this.anomalyMap,
      this.activeDirective
    );
    this.activeHint = hint;
    if (hint.zone === 'xray') {
      this.workspaceView = 'xray';
    } else {
      this.workspaceView = 'monitor';
      if (hint.zone === 'forest') {
        this.activeCamera = 'cam2';
        this.forestInspectCount += 1;
      } else if (hint.zone === 'windshield' || hint.zone === 'spotlight') {
        this.activeCamera = 'cam3';
      } else {
        this.activeCamera = 'cam1';
      }
    }
    this.emit();
    return hint;
  }

  tick(dtSeconds: number): TickEvent[] {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0 || dtSeconds <= 0) {
      return [];
    }

    const dt = Math.min(dtSeconds, 0.5);
    const events: TickEvent[] = [];
    let changed = false;

    // 0. Vehicle arrival animation phase
    if (this.shiftPhase === 'arriving') {
      this.arrivalTimer -= dt;
      if (this.arrivalTimer <= 0) {
        this.arrivalTimer = 0;
        this.shiftPhase = 'inspecting';
        events.push('car_arrived');
        if (this.breachCount > 0) {
          events.push('breach_scratch');
        }
        changed = true;
      }
      if (changed) this.emit();
      return events;
    }

    if (this.shiftPhase === 'idle_empty') {
      return [];
    }

    // 0b. X-Ray scan completion countdown & gradual grid load cooling
    if (this.xrayPhase === 'scanning') {
      this.xrayTimer -= dt;
      if (this.xrayTimer <= 0) {
        this.xrayTimer = 0;
        this.xrayPhase = 'ready';
        events.push('xray_ready');
        changed = true;
      }
    }

    if (!this.fuseTripped && this.gridLoad > 0) {
      const prevLoad = Math.round(this.gridLoad);
      const coolBase = this.hasUpgrade('stabilizer')
        ? GRID_COOL_RATE_STABILIZED
        : GRID_COOL_RATE_BASE;
      const breachSlowdown = this.breachCount > 0 ? 0.78 : 1;
      this.gridLoad = Math.max(0, this.gridLoad - coolBase * breachSlowdown * dt);
      if (Math.round(this.gridLoad) !== prevLoad) {
        changed = true;
      }
    }

    // 0c. Booth time-management: Electrical fuse surge (Nights 2-5, Daily, Endless, or Paranoia)
    const allowDistractions =
      this.mode === 'endless' ||
      this.mode === 'daily' ||
      this.nightNumber >= 2 ||
      this.difficulty === 'paranoia';

    if (allowDistractions && !this.fuseTripped) {
      const breachSurgeMult = 1 + this.breachCount * 0.15;
      this.fuseCooldown -= dt * breachSurgeMult;
      if (this.fuseCooldown <= 0) {
        if (this.tryAutoSaveFuse()) {
          events.push('fuse_saved');
        } else {
          this.fuseTripped = true;
          this.gridLoad = 100;
          this.spotlightOn = false;
          events.push('fuse_trip');
        }
        changed = true;
      }
    }

    // 0d. Booth time-management: Dispatch radio calls & operational directives
    const allowDispatch = allowDistractions || this.currentCarIndex >= 1;
    if (this.dispatchCall) {
      this.dispatchCall.remainingSec -= dt;
      if (this.dispatchCall.remainingSec <= 0) {
        const wasMissed = !this.dispatchCall.answered;
        const missedDirectiveId = this.dispatchCall.directiveId;
        this.dispatchCall = null;
        this.dispatchCooldown = this.difficulty === 'paranoia' ? 22 : 30;
        if (wasMissed) {
          this.patienceElapsed += 5;
          events.push('dispatch_missed');
          // Even if the call was missed, print the directive sticker via teletype so rules stay fair & visible
          if (missedDirectiveId && this.pendingShiftDirective?.id === missedDirectiveId) {
            this.activateDirectiveFromConfig(this.pendingShiftDirective);
            this.pendingShiftDirective = null;
            events.push('directive_active');
          }
        }
        changed = true;
      }
    } else if (allowDispatch) {
      this.dispatchCooldown -= dt;
      if (this.dispatchCooldown <= 0) {
        this.dispatchIndex += 1;
        if (this.pendingShiftDirective && !this.activeDirective) {
          this.dispatchCall = {
            id: `dispatch-${this.dispatchIndex}`,
            text: this.pendingShiftDirective.radioText,
            remainingSec: 18,
            answered: false,
            directiveId: this.pendingShiftDirective.id
          };
        } else {
          const line = DISPATCH_LINES[(this.dispatchIndex - 1) % DISPATCH_LINES.length];
          this.dispatchCall = {
            id: `dispatch-${this.dispatchIndex}`,
            text: line,
            remainingSec: 18,
            answered: false
          };
        }
        events.push('dispatch_ring');
        changed = true;
      }
    }

    // Hallucination countdown & cooldown
    if (this.hallucinationCooldown > 0) {
      this.hallucinationCooldown = Math.max(0, this.hallucinationCooldown - dt);
    }
    if (this.activeHallucination) {
      this.activeHallucination.remainingSec -= dt;
      if (this.activeHallucination.remainingSec <= 0) {
        this.activeHallucination = null;
        changed = true;
      }
    }

    // 1. Spotlight heat & overheat recovery
    const prevHeatRounded = Math.round(this.spotlightHeat);
    const coolerMult = this.hasUpgrade('cooler') ? 0.58 : 1;
    const coolantMult = this.coolantActive ? 0.7 : 1;
    const coolSpeed = this.hasUpgrade('cooler') ? SPOTLIGHT_COOL_RATE * 1.45 : SPOTLIGHT_COOL_RATE;

    if (this.spotlightOn) {
      const rate = SPOTLIGHT_HEAT_RATE[this.difficulty] * coolerMult * coolantMult;
      this.spotlightHeat = Math.min(100, this.spotlightHeat + rate * dt);
      if (this.spotlightHeat >= 100) {
        this.spotlightOn = false;
        this.spotlightOverheated = true;
        events.push('overheat');
        changed = true;
      }
    } else if (this.spotlightHeat > 0) {
      this.spotlightHeat = Math.max(0, this.spotlightHeat - coolSpeed * dt);
      if (this.spotlightOverheated && this.spotlightHeat <= SPOTLIGHT_RECOVERY_THRESHOLD) {
        this.spotlightOverheated = false;
        changed = true;
      }
    }
    if (Math.round(this.spotlightHeat) !== prevHeatRounded) {
      changed = true;
    }

    // 2. Patience tension pressure (slower at Desk/X-Ray, faster if perimeter was breached)
    if (this.isPatienceEnabled()) {
      const maxPatience = this.getPatienceLimit();
      const prevRatioPct = Math.floor((this.patienceElapsed / maxPatience) * 100);
      const speedMult = this.workspaceView === 'monitor' ? 1 : 0.35;
      const breachMult = 1 + this.breachCount * 0.18;
      this.patienceElapsed += dt * speedMult * breachMult;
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

    // 3. Periodic atmospheric storm lightning on Nights 4-5, Daily, & Endless
    if (this.mode === 'endless' || this.mode === 'daily' || this.nightNumber >= 4) {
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
    if (
      this.screen !== 'playing' ||
      this.shiftPhase !== 'inspecting' ||
      this.pauseReasons.size > 0
    ) {
      return null;
    }
    const car = this.cars[this.currentCarIndex];
    if (!car) return null;

    const result = evaluateDecision(
      decision,
      car,
      this.nightConfig,
      this.passedLog,
      this.anomalyMap,
      this.activeDirective
    );

    this.passOpen = false;
    this.journalOpen = false;
    this.activeCamera = 'cam1';
    this.workspaceView = 'monitor';
    this.spotlightOn = false;
    this.activeHallucination = null;

    const willFailNight = !result.correct && this.lives - 1 <= 0;

    if (result.correct) {
      const xrayBounty =
        this.activeDirective?.effect === 'xray_bounty' &&
        result.anomalyId &&
        XRAY_EXCLUSIVE_ANOMALIES.has(result.anomalyId)
          ? (this.activeDirective.bonusCredits ?? 35)
          : 0;
      const reward = REWARD_PER_CAR[this.difficulty] + xrayBounty;
      this.nightStats.checked += 1;
      this.nightStats.correct += 1;
      this.nightStats.earnedCredits += reward;
      this.shiftPhase = decision === 'allow' ? 'departing_allow' : 'departing_deny';

      if (result.carPassed) {
        this.recordPassedCar(car);
      }

      let discovered = this.save.discoveredAnomalies;
      const catchCounts = { ...this.save.anomalyCatchCounts };
      if (result.anomalyId) {
        if (!discovered.includes(result.anomalyId)) {
          discovered = [...discovered, result.anomalyId];
        }
        catchCounts[result.anomalyId] = (catchCounts[result.anomalyId] ?? 0) + 1;
      }

      if (this.mode === 'endless') {
        this.endlessStreak += 1;
        this.save = this.storage.save({
          ...this.save,
          credits: this.save.credits + reward,
          discoveredAnomalies: discovered,
          anomalyCatchCounts: catchCounts,
          endlessBestStreak: Math.max(this.save.endlessBestStreak, this.endlessStreak),
          totalChecked: this.save.totalChecked + 1,
          totalCorrect: this.save.totalCorrect + 1
        });
      } else {
        this.save = this.storage.save({
          ...this.save,
          credits: this.save.credits + reward,
          discoveredAnomalies: discovered,
          anomalyCatchCounts: catchCounts
        });
      }

      this.feedback = {
        correct: true,
        decision,
        actionAnimation: decision === 'allow' ? 'barrier_up' : 'gate_close',
        headline:
          decision === 'allow'
            ? `ПРОПУЩЕНО · +${reward} ₽`
            : `ОТКАЗ · РАЗВОРОТ · +${reward} ₽${xrayBounty > 0 ? ' (РЕНТГЕН)' : ''}`,
        reason: result.reason,
        carIndex: this.currentCarIndex,
        creditsDelta: reward
      };
    } else {
      this.lives = Math.max(0, this.lives - 1);
      this.nightStats.mistakes += 1;
      const penalty = Math.min(this.save.credits, PENALTY_PER_MISTAKE);
      this.nightStats.earnedCredits -= penalty;
      this.save = this.storage.save({
        ...this.save,
        credits: Math.max(0, this.save.credits - PENALTY_PER_MISTAKE),
        totalChecked:
          this.mode === 'endless' && !willFailNight
            ? this.save.totalChecked + 1
            : this.save.totalChecked
      });

      let breachNote = '';
      if (!willFailNight) {
        this.nightStats.checked += 1;
        if (result.carPassed) {
          this.recordPassedCar(car);
          if (result.anomalyId || result.directiveTriggered) {
            this.breachCount += 1;
            if (result.anomalyId) {
              this.breachedAnomalies.push(result.anomalyId);
            }
            breachNote = ' Периметр нарушен — остаток смены пройдёт в тревоге.';
          }
        }
      }
      this.feedback = {
        correct: false,
        decision,
        actionAnimation: 'error_flash',
        headline: willFailNight
          ? 'СМЕНА ПРОВАЛЕНА · 0 ЖИЗНЕЙ'
          : `ОШИБКА · −1 ЖИЗНЬ${penalty > 0 ? ` (−${penalty} ₽)` : ''}`,
        reason: `${result.reason}${breachNote}`,
        carIndex: this.currentCarIndex,
        creditsDelta: -penalty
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
    this.activeHallucination = null;

    this.lives = Math.max(0, this.lives - 1);
    this.nightStats.mistakes += 1;
    const penalty = Math.min(this.save.credits, PENALTY_PER_MISTAKE);
    this.nightStats.earnedCredits -= penalty;
    this.save = this.storage.save({
      ...this.save,
      credits: Math.max(0, this.save.credits - PENALTY_PER_MISTAKE),
      totalChecked:
        this.mode === 'endless' && !willFailNight
          ? this.save.totalChecked + 1
          : this.save.totalChecked
    });

    if (!willFailNight && car) {
      this.nightStats.checked += 1;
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
      carIndex: this.currentCarIndex,
      creditsDelta: -penalty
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
      this.shiftPhase = this.animatedTransitions ? 'arriving' : 'inspecting';
      this.arrivalTimer = this.animatedTransitions ? ARRIVAL_DURATION_SEC : 0;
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
    this.shiftPhase = this.animatedTransitions ? 'arriving' : 'inspecting';
    this.arrivalTimer = this.animatedTransitions ? ARRIVAL_DURATION_SEC : 0;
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
    this.shiftPhase = 'inspecting';
    this.arrivalTimer = 0;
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
    this.activeHallucination = null;
    this.forestInspectCount = 0;
    this.spotlightOn = false;
    this.spotlightHeat = 0;
    this.spotlightOverheated = false;
    this.xrayPhase = 'idle';
    this.xrayTimer = 0;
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
    const totalChecked = this.save.totalChecked + this.nightStats.checked;
    const totalCorrect = this.save.totalCorrect + this.nightStats.correct;
    const nightAccuracy =
      this.nightStats.checked > 0
        ? Math.round((this.nightStats.correct / this.nightStats.checked) * 100)
        : 100;

    const perfectBonus = this.nightStats.mistakes === 0 ? PERFECT_NIGHT_BONUS : 0;

    if (this.mode === 'daily') {
      const dailyBonus = DAILY_COMPLETION_BONUS;
      this.nightStats.perfectBonus = perfectBonus + dailyBonus;
      const dateKey = this.dailyMeta?.dateKey ?? '';
      const prevDailyBest =
        this.save.dailyCompletedDate === dateKey ? this.save.dailyBestAccuracy : 0;
      this.save = this.storage.save({
        ...this.save,
        credits: this.save.credits + perfectBonus + dailyBonus,
        dailyCompletedDate: dateKey,
        dailyBestAccuracy: Math.max(prevDailyBest, nightAccuracy),
        totalChecked,
        totalCorrect,
        bestAccuracy: Math.max(this.save.bestAccuracy, nightAccuracy)
      });
      this.activeEnding = null;
      this.feedback = null;
      this.activeHint = null;
      this.activeHallucination = null;
      this.screen = 'night_complete';
      this.emit();
      return;
    }

    const nextUnlocked = Math.min(
      this.nights.length,
      Math.max(this.save.unlockedNight, this.nightNumber + 1)
    );
    const completedSet = new Set(this.save.completedNights);
    completedSet.add(this.nightNumber);
    this.nightStats.perfectBonus = perfectBonus;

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
      credits: this.save.credits + perfectBonus,
      unlockedNight: nextUnlocked,
      completedNights: Array.from(completedSet).sort((a, b) => a - b),
      unlockedEndings: Array.from(endingsSet),
      totalChecked,
      totalCorrect,
      bestAccuracy: Math.max(this.save.bestAccuracy, nightAccuracy)
    });

    this.feedback = null;
    this.activeHint = null;
    this.activeHallucination = null;
    this.screen = isVictory ? 'victory' : 'night_complete';
    this.emit();
  }
}
