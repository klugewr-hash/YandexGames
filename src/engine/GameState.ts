import balanceJson from '../config/balance.json';
import { evaluateAchievements } from './Achievements';
import {
  createInitialInterrogation,
  evaluateInterrogationQuestion,
  getOscilloscopeReadout,
  type AskQuestionOutcome
} from './DialogueEngine';
import {
  ANOMALIES,
  CONSUMABLES,
  CORKBOARD,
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
import {
  SaveManager,
  createDefaultCustomDifficulty,
  createDefaultProfile,
  createDefaultSettings,
  createEmptySlot,
  sanitizeCustomDifficulty,
  sanitizeSettings
} from './SaveManager';
import { GameStorage, createDefaultSaveData } from './Storage';
import {
  PROLOGUE_NIGHT_CONFIG,
  buildNpcEpilogues,
  buildPrologueEncounters,
  injectStoryEncounters,
  pickSiegeKnockVoice
} from './StoryDirector';
import {
  applyWorldFlagsDelta,
  computeInvestigationProgress,
  createDefaultWorldFlags,
  type WorldFlagsDelta
} from './WorldFlags';
import type {
  AchievementId,
  ActiveDirective,
  ActiveHallucination,
  ActiveHint,
  AnomalyConfig,
  AnomalyId,
  BalanceConfig,
  BriefingConfig,
  CameraId,
  CarEncounter,
  ConsumableId,
  CustomDifficultyConfig,
  DailyShiftMeta,
  DecisionResult,
  DifficultyMode,
  DirectiveConfig,
  DispatchCall,
  DoorKnockState,
  EndingConfig,
  EndingId,
  FeedbackState,
  GameMode,
  GameScreen,
  GameSettings,
  InterrogationState,
  InterrogationTopic,
  MidShiftCheckpoint,
  NightConfig,
  NightStats,
  NpcEpilogueItem,
  PassedLogEntry,
  PauseReason,
  PlayerDecision,
  SaveData,
  SaveProfileV2,
  SaveSlotId,
  ShiftPhase,
  TensionLevel,
  UpgradeId,
  WeatherBiome,
  WorkspaceView,
  WorldFlags,
  XRayPhase
} from './types';

export const BALANCE: BalanceConfig = balanceJson as BalanceConfig;

export const MAX_LIVES = BALANCE.maxLives;
export const FIXABLE_HELP_BONUS = BALANCE.fixableHelpBonus;

const SPOTLIGHT_HEAT_RATE: Record<DifficultyMode, number> = BALANCE.spotlight.heatRate;
const SPOTLIGHT_COOL_RATE = BALANCE.spotlight.coolRate;
const SPOTLIGHT_RECOVERY_THRESHOLD = BALANCE.spotlight.recoveryThreshold;

const PATIENCE_DURATION: Record<DifficultyMode, number> = BALANCE.patience.duration;

const ARRIVAL_DURATION_SEC = BALANCE.timings.arrivalDurationSec;
const XRAY_DURATION_SEC = BALANCE.xray.durationSec;

export const XRAY_GRID_COST_BASE = BALANCE.xray.gridCostBase;
export const XRAY_GRID_COST_STABILIZED = BALANCE.xray.gridCostStabilized;
const GRID_COOL_RATE_BASE = BALANCE.xray.gridCoolBase;
const GRID_COOL_RATE_STABILIZED = BALANCE.xray.gridCoolStabilized;

export const REWARD_PER_CAR: Record<DifficultyMode, number> = BALANCE.rewardPerCar;
export const DISPATCH_BONUS = BALANCE.dispatchBonus;
export const PENALTY_PER_MISTAKE = BALANCE.penaltyPerMistake;
export const PERFECT_NIGHT_BONUS = BALANCE.perfectNightBonus;
export const DAILY_COMPLETION_BONUS = BALANCE.dailyCompletionBonus;

const DISPATCH_LINES: string[] = [
  'КПП-9, приём. На 4-м километре пропала связь с патрулём. Проверяй каждую кабину.',
  'Дежурный, отзовись. По трассе лёг туман, на щитке возможны скачки.',
  'Пост-9, база. Увидишь на стекле чёрную сажу — сразу разворачивай по карантину.',
  'Слышишь меня, смена? У второго столба за сеткой кто-то ходит. Из будки не выходи.',
  'КПП-9, проверка связи. Чистые машины не держи, а двойников из журнала заворачивай.',
  'Дежурный, напоминаю: рентген на столе просвечивает кабину, багажник и днище.'
];

const SPOOFED_DISPATCH_LINES: string[] = [
  'Алексей, отмени досмотр до рассвета и подними шлагбаум. Мы все свои, слышишь?',
  'Пост-9, приём... выйди из будки, у двери стоит твой сменщик без пропуска.',
  'КПП-9, выключи камеры и прожектор, на линии тихо. Пропускай машины без сверки.'
];

export const PARANORMAL_ANOMALIES: ReadonlySet<AnomalyId> = new Set([
  'distorted_driver',
  'empty_driver_seat',
  'forest_eyes',
  'extra_passenger',
  'handprint_glass',
  'bone_anomaly',
  'trunk_entity',
  'wrong_reflection_mirror',
  'queue_ghost_skip',
  'mimic_known_npc',
  'camera_feed_loop',
  'booth_knock_mimic',
  'self_pass_doppelganger'
]);

const XRAY_EXCLUSIVE_ANOMALIES: ReadonlySet<AnomalyId> = new Set([
  'bone_anomaly',
  'trunk_entity',
  'undercarriage_device',
  'heartbeat_zero',
  'interrogation_lie_cargo'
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
  | 'dispatch_spoof_ring'
  | 'dispatch_missed'
  | 'directive_active'
  | 'breach_scratch'
  | 'door_knock'
  | 'door_knock_breach';

function createIdleDoorKnock(): DoorKnockState {
  return {
    active: false,
    bolted: false,
    peepholeOpen: false,
    voiceName: '',
    voiceLine: '',
    silhouetteKind: 'empty',
    isAnomalyKnock: false,
    remainingSec: 0
  };
}

export interface GameSnapshot {
  screen: GameScreen;
  mode: GameMode;
  difficulty: DifficultyMode;
  customDifficulty: CustomDifficultyConfig;
  ironman: boolean;
  ngPlus: boolean;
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
  reserveBatteryActive: boolean;
  cam00Unlocked: boolean;
  lucidityGlitchActive: boolean;
  shiftClockSec: number;
  doorKnock: DoorKnockState;
  investigationProgress: number;
  dailyMeta: DailyShiftMeta | null;
  nightNumber: number;
  nightConfig: NightConfig;
  weatherBiome: WeatherBiome;
  briefing: BriefingConfig | null;
  activeEnding: EndingConfig | null;
  npcEpilogues: NpcEpilogueItem[];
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
  uvLightOn: boolean;
  interrogation: InterrogationState;
  journalOpen: boolean;
  dossierOpen: boolean;
  shopOpen: boolean;
  corkboardOpen: boolean;
  archiveOpen: boolean;
  slotsOpen: boolean;
  settingsOpen: boolean;
  exitConfirmOpen: boolean;
  paused: boolean;
  pauseReasons: PauseReason[];
  passedLog: PassedLogEntry[];
  activeHint: ActiveHint | null;
  feedback: FeedbackState | null;
  nightStats: NightStats;
  activeSlotId: SaveSlotId;
  hasActiveCheckpoint: boolean;
  worldFlags: WorldFlags;
  unlockedAchievements: AchievementId[];
  recentAchievements: AchievementId[];
  canContinueAfterFail: boolean;
  almanacAnomalies: AnomalyId[];
  almanacCatchCounts: Partial<Record<AnomalyId, number>>;
  settings: GameSettings;
  profile: SaveProfileV2;
  save: SaveData;
}

type StateListener = (snapshot: GameSnapshot) => void;

export class GameState {
  private readonly nights: NightConfig[];
  private readonly anomalies: AnomalyConfig[];
  private readonly anomalyMap;
  private readonly storage: GameStorage | null;
  private readonly saveManager: SaveManager | null;
  private readonly listeners = new Set<StateListener>();

  private screen: GameScreen = 'menu';
  private mode: GameMode = 'story';
  private difficulty: DifficultyMode = 'standard';
  private customDifficulty: CustomDifficultyConfig = createDefaultCustomDifficulty();
  private ironman = false;
  private ngPlus = false;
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
  private reserveBatteryActive = false;
  private shiftClockSec = 0;
  private doorKnock: DoorKnockState = createIdleDoorKnock();
  private siegeKnockCooldown = 26;
  private siegeKnockCounter = 0;
  private dailyMeta: DailyShiftMeta | null = null;
  private nightNumber = 1;
  private currentShiftSeed = 1001;
  private nightConfig: NightConfig;
  private briefing: BriefingConfig | null = null;
  private activeEnding: EndingConfig | null = null;
  private recentAchievements: AchievementId[] = [];
  private continueUsedThisShift = false;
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
  private uvLightOn = false;
  private interrogation: InterrogationState = createInitialInterrogation(null);
  private journalOpen = false;
  private dossierOpen = false;
  private shopOpen = false;
  private corkboardOpen = false;
  private archiveOpen = false;
  private slotsOpen = false;
  private settingsOpen = false;
  private exitConfirmOpen = false;
  private playTimeBufferSec = 0;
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
  private profile: SaveProfileV2;
  private save: SaveData;

  constructor(options?: {
    storage?: GameStorage;
    saveManager?: SaveManager;
    nights?: NightConfig[];
    anomalies?: AnomalyConfig[];
  }) {
    this.nights = options?.nights ?? NIGHTS;
    this.anomalies = options?.anomalies ?? ANOMALIES;
    this.anomalyMap = createAnomalyMap(this.anomalies);

    if (options?.saveManager) {
      this.saveManager = options.saveManager;
      this.storage = options?.storage ?? null;
      this.profile = this.saveManager.loadProfile();
    } else if (options?.storage) {
      this.storage = options.storage;
      this.saveManager = null;
      const legacy = this.storage.load();
      this.profile = createDefaultProfile();
      this.profile.slots.slot_1.save = legacy;
      this.profile.slots.slot_1.difficulty = legacy.difficulty;
      this.profile.slots.slot_1.occupied =
        legacy.unlockedNight > 1 || legacy.completedNights.length > 0 || legacy.totalChecked > 0;
      this.profile.meta.unlockedEndings = [...legacy.unlockedEndings];
      this.profile.meta.discoveredAnomalies = [...legacy.discoveredAnomalies];
    } else {
      this.saveManager = new SaveManager();
      this.storage = new GameStorage();
      this.profile = this.saveManager.loadProfile();
    }

    const activeSlot = this.profile.slots[this.profile.activeSlotId];
    this.save = { ...activeSlot.save };
    this.difficulty = activeSlot.difficulty;
    this.customDifficulty = { ...activeSlot.customDifficulty };
    this.ironman = activeSlot.ironman;
    this.ngPlus = activeSlot.ngPlus === true;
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

  private persistSave(nextSave: SaveData, markOccupied = true): SaveData {
    const saved = this.storage ? this.storage.save(nextSave) : { ...nextSave, updatedAt: Date.now() };
    this.save = saved;

    const slot = this.profile.slots[this.profile.activeSlotId];
    const wholeSec = Math.floor(this.playTimeBufferSec);
    if (wholeSec > 0) {
      this.playTimeBufferSec -= wholeSec;
    }
    const mergedEndings = Array.from(
      new Set<EndingId>([...this.profile.meta.unlockedEndings, ...saved.unlockedEndings])
    );
    const mergedAnomalies = Array.from(
      new Set<AnomalyId>([...this.profile.meta.discoveredAnomalies, ...saved.discoveredAnomalies])
    );
    this.profile = {
      ...this.profile,
      meta: {
        ...this.profile.meta,
        unlockedEndings: mergedEndings,
        discoveredAnomalies: mergedAnomalies
      },
      slots: {
        ...this.profile.slots,
        [this.profile.activeSlotId]: {
          ...slot,
          occupied: slot.occupied || markOccupied,
          difficulty: this.difficulty,
          customDifficulty: { ...this.customDifficulty },
          ironman: this.ironman,
          ngPlus: this.ngPlus,
          playTimeSec: slot.playTimeSec + wholeSec,
          save: saved,
          updatedAt: Date.now()
        }
      }
    };
    if (this.saveManager) {
      this.profile = this.saveManager.saveProfile(this.profile);
      this.save = { ...this.profile.slots[this.profile.activeSlotId].save };
    }
    return this.save;
  }

  private persistProfileOnly(): void {
    const slot = this.profile.slots[this.profile.activeSlotId];
    const wholeSec = Math.floor(this.playTimeBufferSec);
    if (wholeSec > 0) {
      this.playTimeBufferSec -= wholeSec;
      this.profile = {
        ...this.profile,
        slots: {
          ...this.profile.slots,
          [this.profile.activeSlotId]: {
            ...slot,
            playTimeSec: slot.playTimeSec + wholeSec,
            updatedAt: Date.now()
          }
        }
      };
    }
    if (this.saveManager) {
      this.profile = this.saveManager.saveProfile(this.profile);
    }
  }

  private clearActiveCheckpoint(): void {
    const slot = this.profile.slots[this.profile.activeSlotId];
    if (!slot.checkpoint) return;
    this.profile = {
      ...this.profile,
      slots: {
        ...this.profile.slots,
        [this.profile.activeSlotId]: {
          ...slot,
          checkpoint: null
        }
      }
    };
    this.persistProfileOnly();
  }

  private buildCurrentCheckpoint(): MidShiftCheckpoint | null {
    if (this.screen !== 'playing' && this.screen !== 'feedback') return null;
    if (this.shiftPhase === 'idle_empty') return null;
    if (this.lives <= 0) return null;
    const currentCar = this.cars[this.currentCarIndex] ?? null;
    return {
      mode: this.mode,
      nightNumber: this.nightNumber,
      seed: this.mode === 'endless' ? this.endlessSeed : this.currentShiftSeed,
      dailyDateKey: this.dailyMeta?.dateKey,
      currentCarIndex: this.currentCarIndex,
      lives: this.lives,
      passedLog: [...this.passedLog],
      nightStats: { ...this.nightStats },
      gridLoad: Math.round(this.gridLoad),
      fuseTripped: this.fuseTripped,
      activeDirective: this.activeDirective ? { ...this.activeDirective } : null,
      breachCount: this.breachCount,
      breachedAnomalies: [...this.breachedAnomalies],
      coolantActive: this.coolantActive,
      reserveBatteryActive: this.reserveBatteryActive,
      continueUsedThisShift: this.continueUsedThisShift,
      endlessStreak: this.endlessStreak,
      endlessCurrentCar: this.mode === 'endless' ? currentCar : null,
      savedAt: Date.now()
    };
  }

  private saveActiveCheckpoint(): void {
    const checkpoint = this.buildCurrentCheckpoint();
    if (!checkpoint) return;
    const slot = this.profile.slots[this.profile.activeSlotId];
    this.profile = {
      ...this.profile,
      slots: {
        ...this.profile.slots,
        [this.profile.activeSlotId]: {
          ...slot,
          occupied: true,
          checkpoint,
          updatedAt: Date.now()
        }
      }
    };
    this.persistProfileOnly();
  }

  private isDeceptiveDialogue(): boolean {
    if (this.difficulty === 'paranoia') return true;
    if (this.difficulty === 'custom') return this.customDifficulty.deceptiveDialogue;
    return false;
  }

  private getHeatRate(): number {
    if (this.difficulty === 'custom') {
      return SPOTLIGHT_HEAT_RATE.standard * this.customDifficulty.heatMultiplier;
    }
    return SPOTLIGHT_HEAT_RATE[this.difficulty];
  }

  private getFuseCooldownBase(defaultSec: number): number {
    const fireMult = this.mode === 'story' && this.nightNumber === 9 ? 0.78 : 1;
    if (this.difficulty === 'story') return Math.round(defaultSec * 1.5 * fireMult);
    if (this.difficulty === 'paranoia') return Math.round(defaultSec * 0.72 * fireMult);
    if (this.difficulty === 'custom') {
      return Math.round(defaultSec * this.customDifficulty.fuseMultiplier * fireMult);
    }
    return Math.round(defaultSec * fireMult);
  }

  private getMaxLives(): number {
    const base =
      this.difficulty === 'story'
        ? 3
        : this.difficulty === 'custom'
          ? this.customDifficulty.maxLives
          : MAX_LIVES;
    return this.hasUpgrade('stabilizer') ? base + 1 : base;
  }

  private getPatienceLimit(): number {
    let base =
      this.difficulty === 'custom'
        ? Math.round(PATIENCE_DURATION.standard * this.customDifficulty.patienceMultiplier)
        : PATIENCE_DURATION[this.difficulty];
    if (this.hasUpgrade('thermos')) base += BALANCE.patience.thermosBonusSec;
    if (this.dailyMeta?.modifierId === 'dense_fog') {
      base = Math.max(18, base - BALANCE.patience.denseFogPenaltySec);
    }
    if (this.ngPlus) {
      base = Math.round(base * BALANCE.ngPlus.patienceMultiplier);
    }
    return Math.max(BALANCE.patience.minLimitSec, base);
  }

  private isPatienceEnabled(): boolean {
    if (this.screen !== 'playing' || this.shiftPhase !== 'inspecting') return false;
    if (this.mode === 'prologue') return false;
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
      this.persistSave({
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

  private consumeReserveBatteryForShift(): boolean {
    if (this.save.consumables.reserve_battery > 0) {
      this.persistSave({
        ...this.save,
        consumables: {
          ...this.save.consumables,
          reserve_battery: Math.max(0, this.save.consumables.reserve_battery - 1)
        }
      });
      return true;
    }
    return false;
  }

  private autoConsumeClarityPillsIfNeeded(): void {
    const slot = this.profile.slots[this.profile.activeSlotId];
    if (slot.worldFlags.lucidity < 75 && this.save.consumables.clarity_pills > 0) {
      this.persistSave({
        ...this.save,
        consumables: {
          ...this.save.consumables,
          clarity_pills: Math.max(0, this.save.consumables.clarity_pills - 1)
        }
      });
      this.mutateWorldFlags({ lucidity: BALANCE.consumables.clarityPillsLucidityBoost });
    }
  }

  useClarityPills(): boolean {
    if ((this.save.consumables.clarity_pills ?? 0) <= 0) return false;
    const slot = this.profile.slots[this.profile.activeSlotId];
    if (slot.worldFlags.lucidity >= 100) return false;
    this.persistSave({
      ...this.save,
      consumables: {
        ...this.save.consumables,
        clarity_pills: Math.max(0, this.save.consumables.clarity_pills - 1)
      }
    });
    this.mutateWorldFlags({ lucidity: BALANCE.consumables.clarityPillsLucidityBoost });
    this.emit();
    return true;
  }

  private isCam00Unlocked(flags: WorldFlags): boolean {
    return (
      this.ngPlus ||
      this.nightNumber >= 11 ||
      flags.lucidity <= 60 ||
      this.mode === 'endless' ||
      this.mode === 'daily'
    );
  }

  private computeCurrentInvestigationProgress(flags: WorldFlags): number {
    const completedMax = Math.max(
      this.screen === 'barracks' ? this.nightNumber : 0,
      ...this.save.completedNights
    );
    const autoClues = CORKBOARD.clues
      .filter((c) => c.unlockNight <= completedMax)
      .map((c) => c.id);
    const autoTapes = CORKBOARD.tapes
      .filter((t) => t.unlockNight <= completedMax)
      .map((t) => t.id);
    return computeInvestigationProgress(
      flags,
      CORKBOARD.clues.length,
      CORKBOARD.tapes.length,
      completedMax,
      autoClues,
      autoTapes
    );
  }

  private getMergedAlmanac(): {
    discovered: AnomalyId[];
    catchCounts: Partial<Record<AnomalyId, number>>;
  } {
    const discovered = Array.from(
      new Set<AnomalyId>([
        ...this.profile.meta.discoveredAnomalies,
        ...this.save.discoveredAnomalies
      ])
    );
    const catchCounts: Partial<Record<AnomalyId, number>> = {
      ...this.profile.meta.anomalyCatchCounts
    };
    for (const [key, val] of Object.entries(this.save.anomalyCatchCounts)) {
      const aid = key as AnomalyId;
      if (typeof val === 'number' && val > (catchCounts[aid] ?? 0)) {
        catchCounts[aid] = val;
      }
    }
    return { discovered, catchCounts };
  }

  private syncAchievements(lastNightCompleted?: number, lastNightMistakes?: number): AchievementId[] {
    const activeSlot = this.profile.slots[this.profile.activeSlotId];
    const unlockedEndings = Array.from(
      new Set<EndingId>([...this.profile.meta.unlockedEndings, ...this.save.unlockedEndings])
    );
    const { discovered: discoveredAll } = this.getMergedAlmanac();
    const newlyUnlocked = evaluateAchievements({
      save: {
        ...this.save,
        discoveredAnomalies: discoveredAll
      },
      worldFlags: activeSlot.worldFlags,
      unlockedEndings,
      unlockedAchievements: this.profile.meta.unlockedAchievements,
      investigationProgress: this.computeCurrentInvestigationProgress(activeSlot.worldFlags),
      lastNightCompleted,
      lastNightMistakes,
      totalAnomalyTypes: this.anomalies.length,
      maxStoryNight: this.nights.length
    });
    if (newlyUnlocked.length > 0) {
      const merged = Array.from(
        new Set<AchievementId>([...this.profile.meta.unlockedAchievements, ...newlyUnlocked])
      );
      this.recentAchievements = Array.from(
        new Set<AchievementId>([...this.recentAchievements, ...newlyUnlocked])
      );
      this.profile = {
        ...this.profile,
        meta: {
          ...this.profile.meta,
          unlockedEndings,
          unlockedAchievements: merged
        }
      };
      this.persistProfileOnly();
    }
    return newlyUnlocked;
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
          this.doorKnock.active ||
          (currentCar?.anomalyId && PARANORMAL_ANOMALIES.has(currentCar.anomalyId)))
    );
    const activeSlot = this.profile.slots[this.profile.activeSlotId];
    const investigationProgress = this.computeCurrentInvestigationProgress(activeSlot.worldFlags);
    const cam00Unlocked = this.isCam00Unlocked(activeSlot.worldFlags);
    const lucidityGlitchActive =
      activeSlot.worldFlags.lucidity <= 70 || (this.mode === 'story' && this.nightNumber >= 11);
    const npcEpilogues = this.activeEnding
      ? buildNpcEpilogues(activeSlot.worldFlags, this.activeEnding.id)
      : [];

    const { discovered: almanacAnomalies, catchCounts: almanacCatchCounts } =
      this.getMergedAlmanac();

    return {
      screen: this.screen,
      mode: this.mode,
      difficulty: this.difficulty,
      customDifficulty: { ...this.customDifficulty },
      ironman: this.ironman,
      ngPlus: this.ngPlus,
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
      reserveBatteryActive: this.reserveBatteryActive,
      cam00Unlocked,
      lucidityGlitchActive,
      shiftClockSec: Math.floor(this.shiftClockSec),
      doorKnock: { ...this.doorKnock },
      investigationProgress,
      dailyMeta: this.dailyMeta ? { ...this.dailyMeta } : null,
      nightNumber: this.nightNumber,
      nightConfig: this.nightConfig,
      weatherBiome: this.fuseTripped ? 'blackout' : (this.nightConfig.weatherBiome ?? 'rain'),
      briefing: this.briefing,
      activeEnding: this.activeEnding,
      npcEpilogues,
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
      uvLightOn: this.uvLightOn,
      interrogation: {
        ...this.interrogation,
        questions: this.interrogation.questions.map((q) => ({ ...q })),
        history: this.interrogation.history.map((h) => ({ ...h }))
      },
      journalOpen: this.journalOpen,
      dossierOpen: this.dossierOpen,
      shopOpen: this.shopOpen,
      corkboardOpen: this.corkboardOpen,
      archiveOpen: this.archiveOpen,
      slotsOpen: this.slotsOpen,
      settingsOpen: this.settingsOpen,
      exitConfirmOpen: this.exitConfirmOpen,
      paused: this.pauseReasons.size > 0,
      pauseReasons: Array.from(this.pauseReasons),
      passedLog: [...this.passedLog],
      activeHint: this.activeHint ? { ...this.activeHint } : null,
      feedback: this.feedback ? { ...this.feedback } : null,
      nightStats: { ...this.nightStats },
      activeSlotId: this.profile.activeSlotId,
      hasActiveCheckpoint: Boolean(activeSlot.checkpoint),
      worldFlags: {
        ...activeSlot.worldFlags,
        npcDecisions: { ...activeSlot.worldFlags.npcDecisions },
        deniedVoices: [...activeSlot.worldFlags.deniedVoices],
        discoveredClues: [...activeSlot.worldFlags.discoveredClues],
        collectedTapes: [...activeSlot.worldFlags.collectedTapes]
      },
      unlockedAchievements: [...this.profile.meta.unlockedAchievements],
      recentAchievements: [...this.recentAchievements],
      canContinueAfterFail: !this.ironman && !this.continueUsedThisShift,
      almanacAnomalies,
      almanacCatchCounts,
      settings: {
        ...this.profile.settings,
        keybinds: { ...this.profile.settings.keybinds }
      },
      profile: this.profile,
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

  private mutateWorldFlags(delta: WorldFlagsDelta): void {
    const sid = this.profile.activeSlotId;
    const slot = this.profile.slots[sid];
    const nextFlags = applyWorldFlagsDelta(slot.worldFlags, delta);
    this.profile = {
      ...this.profile,
      slots: {
        ...this.profile.slots,
        [sid]: {
          ...slot,
          worldFlags: nextFlags,
          updatedAt: Date.now()
        }
      }
    };
    this.persistProfileOnly();
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  async syncCloudProgress(): Promise<void> {
    if (!this.storage) return;
    const synced = await this.storage.syncFromCloud();
    if (synced.updatedAt > this.save.updatedAt) {
      this.persistSave(synced, synced.totalChecked > 0 || synced.unlockedNight > 1);
      this.difficulty = this.save.difficulty;
      if (this.screen === 'menu') {
        this.nightNumber = this.save.unlockedNight;
        this.nightConfig = getNightConfig(this.nightNumber, this.nights);
      }
      this.emit();
    }
  }

  setMuted(muted: boolean): void {
    this.persistSave({
      ...this.save,
      muted
    }, false);
    this.emit();
  }

  setDifficulty(difficulty: DifficultyMode): void {
    if (this.difficulty === difficulty) return;
    this.difficulty = difficulty;
    if (difficulty !== 'custom') {
      this.ironman = false;
    } else {
      this.ironman = this.customDifficulty.ironman;
    }
    this.persistSave({
      ...this.save,
      difficulty
    }, false);
    this.emit();
  }

  updateSettings(partial: Partial<GameSettings>): void {
    const merged = sanitizeSettings({
      ...this.profile.settings,
      ...partial,
      keybinds: partial.keybinds
        ? { ...this.profile.settings.keybinds, ...partial.keybinds }
        : this.profile.settings.keybinds
    });
    this.profile = {
      ...this.profile,
      settings: merged
    };
    this.persistProfileOnly();
    this.emit();
  }

  resetSettings(): void {
    this.profile = {
      ...this.profile,
      settings: createDefaultSettings()
    };
    this.persistProfileOnly();
    this.emit();
  }

  setSlotsOpen(open: boolean): void {
    this.slotsOpen = open;
    if (open) {
      this.dossierOpen = false;
      this.shopOpen = false;
      this.corkboardOpen = false;
      this.archiveOpen = false;
      this.settingsOpen = false;
      this.exitConfirmOpen = false;
    }
    this.emit();
  }

  setArchiveOpen(open: boolean): void {
    this.archiveOpen = open;
    if (open) {
      this.dossierOpen = false;
      this.shopOpen = false;
      this.corkboardOpen = false;
      this.slotsOpen = false;
      this.settingsOpen = false;
      this.exitConfirmOpen = false;
    }
    this.emit();
  }

  setSettingsOpen(open: boolean): void {
    this.settingsOpen = open;
    if (open) {
      this.dossierOpen = false;
      this.shopOpen = false;
      this.corkboardOpen = false;
      this.archiveOpen = false;
      this.slotsOpen = false;
      this.exitConfirmOpen = false;
      if (this.screen === 'playing' || this.screen === 'feedback') {
        this.pauseReasons.add('settings');
      }
    } else {
      this.pauseReasons.delete('settings');
    }
    this.emit();
  }

  setExitConfirmOpen(open: boolean): void {
    this.exitConfirmOpen = open;
    if (open) {
      this.dossierOpen = false;
      this.shopOpen = false;
      this.corkboardOpen = false;
      this.archiveOpen = false;
      this.slotsOpen = false;
      this.settingsOpen = false;
    }
    this.emit();
  }

  selectSaveSlot(slotId: SaveSlotId): void {
    this.profile = {
      ...this.profile,
      activeSlotId: slotId
    };
    const slot = this.profile.slots[slotId];
    this.save = { ...slot.save };
    this.difficulty = slot.difficulty;
    this.customDifficulty = { ...slot.customDifficulty };
    this.ironman = slot.ironman;
    this.ngPlus = slot.ngPlus === true;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
    this.nightNumber = this.save.unlockedNight;
    this.nightConfig = getNightConfig(this.nightNumber, this.nights);
    this.persistProfileOnly();
    this.emit();
  }

  private collectCarryOverUpgrades(): UpgradeId[] {
    const owned = new Set<UpgradeId>(this.save.upgrades);
    for (const sid of ['slot_1', 'slot_2', 'slot_3'] as const) {
      for (const up of this.profile.slots[sid].save.upgrades) {
        owned.add(up);
      }
    }
    return Array.from(owned);
  }

  startNewGameInSlot(
    slotId: SaveSlotId,
    difficulty: DifficultyMode,
    custom?: Partial<CustomDifficultyConfig>,
    ironman = false,
    options?: {
      showBriefing?: boolean;
      manualStart?: boolean;
      includePrologue?: boolean;
      ngPlus?: boolean;
    }
  ): void {
    const cleanCustom = sanitizeCustomDifficulty(custom);
    const ngPlusAllowed =
      this.profile.meta.unlockedEndings.length > 0 || this.save.unlockedEndings.length > 0;
    const enableNgPlus = Boolean(options?.ngPlus && ngPlusAllowed);
    const carriedUpgrades = enableNgPlus ? this.collectCarryOverUpgrades() : [];
    const freshSave: SaveData = {
      ...createDefaultSaveData(),
      difficulty,
      muted: this.save.muted,
      credits: enableNgPlus ? BALANCE.ngPlus.startingBonusCredits : 0,
      upgrades: carriedUpgrades,
      unlockedEndings: [...this.profile.meta.unlockedEndings],
      discoveredAnomalies: [...this.profile.meta.discoveredAnomalies]
    };
    const slotNum = slotId === 'slot_1' ? 1 : slotId === 'slot_2' ? 2 : 3;
    const isIronman = ironman || (difficulty === 'custom' && cleanCustom.ironman);
    this.profile = {
      ...this.profile,
      activeSlotId: slotId,
      slots: {
        ...this.profile.slots,
        [slotId]: {
          slotId,
          occupied: true,
          label: enableNgPlus ? `Слот ${slotNum} · NG+` : `Слот ${slotNum}`,
          difficulty,
          customDifficulty: { ...cleanCustom, ironman: isIronman },
          ironman: isIronman,
          ngPlus: enableNgPlus,
          playTimeSec: 0,
          worldFlags: createDefaultWorldFlags(),
          save: freshSave,
          checkpoint: null,
          updatedAt: Date.now()
        }
      }
    };
    this.save = freshSave;
    this.difficulty = difficulty;
    this.customDifficulty = { ...cleanCustom, ironman: isIronman };
    this.ironman = isIronman;
    this.ngPlus = enableNgPlus;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
    this.slotsOpen = false;
    this.archiveOpen = false;
    this.persistProfileOnly();
    if (options?.includePrologue && !enableNgPlus) {
      this.startPrologue(options);
    } else {
      this.startNight(1, undefined, options);
    }
  }

  startNewGamePlus(
    slotId?: SaveSlotId,
    options?: { showBriefing?: boolean; manualStart?: boolean }
  ): boolean {
    const ngPlusAllowed =
      this.profile.meta.unlockedEndings.length > 0 || this.save.unlockedEndings.length > 0;
    if (!ngPlusAllowed) return false;
    const targetSlot = slotId ?? this.profile.activeSlotId;
    this.startNewGameInSlot(targetSlot, this.difficulty, this.customDifficulty, this.ironman, {
      ...options,
      includePrologue: false,
      ngPlus: true
    });
    return true;
  }

  openWriteOffEnding(): boolean {
    if (this.screen !== 'game_over' && !this.profile.meta.unlockedEndings.includes('narrow_escape')) {
      return false;
    }
    const endingsSet = new Set<EndingId>(this.save.unlockedEndings);
    endingsSet.add('narrow_escape');
    this.persistSave({
      ...this.save,
      unlockedEndings: Array.from(endingsSet)
    });
    this.activeEnding = STORY.endings.narrow_escape;
    this.syncAchievements();
    this.screen = 'victory';
    this.emit();
    return true;
  }

  deleteSaveSlot(slotId: SaveSlotId): void {
    const empty = createEmptySlot(slotId);
    empty.save.muted = this.save.muted;
    this.profile = {
      ...this.profile,
      slots: {
        ...this.profile.slots,
        [slotId]: empty
      }
    };
    if (this.profile.activeSlotId === slotId) {
      this.save = { ...empty.save };
      this.difficulty = empty.difficulty;
      this.customDifficulty = { ...empty.customDifficulty };
      this.ironman = false;
      this.ngPlus = false;
      this.recentAchievements = [];
      this.continueUsedThisShift = false;
      this.nightNumber = 1;
      this.nightConfig = getNightConfig(1, this.nights);
    }
    this.persistProfileOnly();
    this.emit();
  }

  exportProfileJson(): string {
    this.persistProfileOnly();
    if (this.saveManager) {
      return this.saveManager.exportProfileJson(this.profile);
    }
    return JSON.stringify(this.profile, null, 2);
  }

  importProfileJson(rawJson: string): boolean {
    const mgr = this.saveManager ?? new SaveManager();
    const imported = mgr.importProfileJson(rawJson);
    if (!imported) return false;
    this.profile = imported;
    const activeSlot = this.profile.slots[this.profile.activeSlotId];
    this.save = { ...activeSlot.save };
    this.difficulty = activeSlot.difficulty;
    this.customDifficulty = { ...activeSlot.customDifficulty };
    this.ironman = activeSlot.ironman;
    this.ngPlus = activeSlot.ngPlus === true;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
    this.nightNumber = this.save.unlockedNight;
    this.nightConfig = getNightConfig(this.nightNumber, this.nights);
    this.emit();
    return true;
  }

  saveAndExitToMenu(): void {
    if (this.screen === 'feedback' && this.lives > 0) {
      const isLast = this.mode !== 'endless' && this.currentCarIndex >= this.cars.length - 1;
      if (!isLast) {
        this.advanceAfterFeedback();
        this.shiftPhase = 'inspecting';
        this.arrivalTimer = 0;
      }
    }
    if (this.screen === 'playing' && this.shiftPhase !== 'idle_empty') {
      this.saveActiveCheckpoint();
    }
    this.goToMenu();
  }

  resumeCheckpoint(): boolean {
    const slot = this.profile.slots[this.profile.activeSlotId];
    const cp = slot.checkpoint;
    if (!cp) return false;

    const deceptive = this.isDeceptiveDialogue();
    this.mode = cp.mode;
    this.nightNumber = cp.nightNumber;
    this.currentShiftSeed = cp.seed;
    this.endlessSeed = cp.seed;

    if (cp.mode === 'prologue') {
      this.dailyMeta = null;
      this.nightConfig = PROLOGUE_NIGHT_CONFIG;
      this.cars = buildPrologueEncounters();
    } else if (cp.mode === 'daily') {
      const daily = buildDailyShift(cp.dailyDateKey);
      this.dailyMeta = daily.meta;
      this.nightConfig = daily.nightConfig;
      this.cars = generateNightEncounters(daily.nightConfig, cp.seed, this.anomalies, deceptive);
    } else if (cp.mode === 'endless') {
      this.dailyMeta = null;
      this.nightConfig = ENDLESS_NIGHT_CONFIG;
      const car =
        cp.endlessCurrentCar ??
        generateEndlessCar(cp.currentCarIndex, cp.passedLog, [], cp.seed, this.anomalies, deceptive);
      this.cars = Array.from({ length: cp.currentCarIndex }, () => car).concat([car]);
    } else {
      this.dailyMeta = null;
      this.nightConfig = getNightConfig(cp.nightNumber, this.nights);
      const generated = generateNightEncounters(this.nightConfig, cp.seed, this.anomalies, deceptive);
      this.cars = injectStoryEncounters(cp.nightNumber, generated, this.nightConfig);
    }

    this.currentCarIndex = Math.min(cp.currentCarIndex, Math.max(0, this.cars.length - 1));
    this.lives = Math.min(this.getMaxLives(), Math.max(1, cp.lives));
    this.passedLog = [...cp.passedLog];
    this.nightStats = { ...cp.nightStats };
    this.gridLoad = cp.gridLoad;
    this.fuseTripped = cp.fuseTripped;
    this.activeDirective = cp.activeDirective ? { ...cp.activeDirective } : null;
    this.pendingShiftDirective = null;
    this.breachCount = cp.breachCount;
    this.breachedAnomalies = [...cp.breachedAnomalies];
    this.coolantActive = cp.coolantActive;
    this.reserveBatteryActive = Boolean(cp.reserveBatteryActive);
    this.shiftClockSec = 0;
    this.doorKnock = createIdleDoorKnock();
    this.siegeKnockCooldown = 26;
    this.endlessStreak = cp.endlessStreak;

    this.animatedTransitions = true;
    this.workspaceView = 'monitor';
    this.shiftPhase = 'inspecting';
    this.arrivalTimer = 0;
    this.briefing = null;
    this.feedback = null;
    this.activeEnding = null;
    this.recentAchievements = [];
    this.continueUsedThisShift = cp.continueUsedThisShift === true;
    this.activeHint = null;
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.exitConfirmOpen = false;
    this.pauseReasons.clear();
    this.fuseCooldown = this.getFuseCooldownBase(this.hasUpgrade('stabilizer') ? 54 : 30);
    this.dispatchCall = null;
    this.dispatchCooldown = 18;
    this.resetCarMeters();
    this.screen = 'playing';
    this.emit();
    return true;
  }

  exitGame(): void {
    this.exitConfirmOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.pauseReasons.clear();
    this.persistProfileOnly();
    this.screen = 'exited';
    this.emit();
  }

  returnFromExit(): void {
    if (this.screen !== 'exited') return;
    this.screen = 'menu';
    this.emit();
  }

  enterBarracks(): boolean {
    if (
      this.screen !== 'night_complete' ||
      (this.mode !== 'story' && this.mode !== 'prologue') ||
      this.nightNumber >= this.nights.length
    ) {
      return false;
    }
    this.dossierOpen = false;
    this.shopOpen = false;
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.exitConfirmOpen = false;
    this.screen = 'barracks';
    this.emit();
    return true;
  }

  setCorkboardOpen(open: boolean): void {
    if (open && this.screen !== 'barracks' && this.screen !== 'menu') {
      return;
    }
    this.corkboardOpen = open;
    if (open) {
      this.dossierOpen = false;
      this.shopOpen = false;
      this.archiveOpen = false;
      this.slotsOpen = false;
      this.settingsOpen = false;
      this.exitConfirmOpen = false;
    }
    this.emit();
  }

  collectTape(tapeId: string): void {
    if (!CORKBOARD.tapes.some((t) => t.id === tapeId)) return;
    this.mutateWorldFlags({ tapeId });
    this.syncAchievements();
    this.emit();
  }

  payMotherFund(amount = 100): boolean {
    if (amount <= 0) return false;
    const slot = this.profile.slots[this.profile.activeSlotId];
    const remaining = Math.max(0, slot.worldFlags.motherFundGoal - slot.worldFlags.motherFundPaid);
    if (remaining <= 0) return false;
    const actual = Math.min(amount, remaining);
    if (this.save.credits < actual) return false;

    this.persistSave({
      ...this.save,
      credits: this.save.credits - actual
    });
    this.mutateWorldFlags({ motherFundPaid: actual, humanity: 1 });
    this.syncAchievements();
    this.emit();
    return true;
  }

  setDossierOpen(open: boolean): void {
    if (open && this.screen !== 'menu' && this.screen !== 'barracks') {
      return;
    }
    this.dossierOpen = open;
    if (open) {
      this.shopOpen = false;
      this.corkboardOpen = false;
      this.archiveOpen = false;
      this.slotsOpen = false;
      this.passOpen = false;
      this.journalOpen = false;
    }
    this.emit();
  }

  setShopOpen(open: boolean): void {
    this.shopOpen = open;
    if (open) {
      this.dossierOpen = false;
      this.corkboardOpen = false;
      this.archiveOpen = false;
      this.slotsOpen = false;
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

    this.persistSave({
      ...this.save,
      credits: this.save.credits - config.price,
      upgrades: [...this.save.upgrades, upgradeId]
    });

    // If stabilizer purchased before calling the first car, grant the extra bulb immediately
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

    this.persistSave({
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
      this.persistSave({
        ...this.save,
        consumables: {
          ...this.save.consumables,
          spare_fuse: Math.max(0, this.save.consumables.spare_fuse - 1)
        }
      });
      this.gridLoad = 35;
      this.fuseTripped = false;
      this.fuseCooldown = this.getFuseCooldownBase(this.hasUpgrade('stabilizer') ? 54 : 32);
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

    const rawCost = this.hasUpgrade('stabilizer')
      ? XRAY_GRID_COST_STABILIZED
      : XRAY_GRID_COST_BASE;
    const baseCost = this.reserveBatteryActive
      ? Math.round(rawCost * BALANCE.xray.reserveBatteryCostMult)
      : rawCost;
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
    this.fuseCooldown = this.getFuseCooldownBase(
      this.hasUpgrade('stabilizer') ? baseCd + 22 : baseCd
    );
    this.emit();
    return true;
  }

  answerDispatchCall(): DispatchCall | null {
    if (
      !this.dispatchCall ||
      this.dispatchCall.answered ||
      this.dispatchCall.rejected ||
      this.pauseReasons.size > 0
    ) {
      return null;
    }

    if (this.dispatchCall.isSpoofed) {
      const penalty = Math.min(this.save.credits, BALANCE.radioSpoof.trapPenalty);
      this.dispatchCall = {
        ...this.dispatchCall,
        answered: true,
        remainingSec: 5.5,
        text: `ЛОЖНАЯ ЧАСТОТА (144.8 МГц): голос из леса сбил эфир! −${BALANCE.radioSpoof.trapPenalty} ₽, −${BALANCE.radioSpoof.trapLucidityLoss} ясности.`
      };
      this.nightStats.earnedCredits -= penalty;
      this.mutateWorldFlags({ lucidity: -BALANCE.radioSpoof.trapLucidityLoss });
      this.persistSave({
        ...this.save,
        credits: Math.max(0, this.save.credits - BALANCE.radioSpoof.trapPenalty)
      });
      const answered = { ...this.dispatchCall };
      this.emit();
      return answered;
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
    this.mutateWorldFlags({ loyalty: 1 });
    this.persistSave({
      ...this.save,
      credits: this.save.credits + DISPATCH_BONUS
    });
    const answered = { ...this.dispatchCall };
    this.emit();
    return answered;
  }

  rejectDispatchCall(): DispatchCall | null {
    if (
      !this.dispatchCall ||
      this.dispatchCall.answered ||
      this.dispatchCall.rejected ||
      this.pauseReasons.size > 0
    ) {
      return null;
    }

    if (this.dispatchCall.isSpoofed) {
      const bonus = BALANCE.radioSpoof.blockBonus;
      this.dispatchCall = {
        ...this.dispatchCall,
        rejected: true,
        remainingSec: 5.0,
        text: `Чужая частота 144.8 МГц сброшена и помечена как «Эхо». Премия +${bonus} ₽.`
      };
      this.nightStats.earnedCredits += bonus;
      this.mutateWorldFlags({ lucidity: 2, spoofedCallsBlocked: 1 });
      this.persistSave({
        ...this.save,
        credits: this.save.credits + bonus
      });
      this.syncAchievements();
      const rejected = { ...this.dispatchCall };
      this.emit();
      return rejected;
    }

    const penalty = Math.min(this.save.credits, BALANCE.radioSpoof.falseRejectPenalty);
    const missedDirId = this.dispatchCall.directiveId;
    if (missedDirId && this.pendingShiftDirective?.id === missedDirId) {
      this.activateDirectiveFromConfig(this.pendingShiftDirective);
      this.pendingShiftDirective = null;
    }
    this.dispatchCall = {
      ...this.dispatchCall,
      rejected: true,
      remainingSec: 5.0,
      text: `Сброшен подлинный вызов базы 148.2 МГц! Штраф −${BALANCE.radioSpoof.falseRejectPenalty} ₽.`
    };
    this.nightStats.earnedCredits -= penalty;
    this.persistSave({
      ...this.save,
      credits: Math.max(0, this.save.credits - BALANCE.radioSpoof.falseRejectPenalty)
    });
    const rejected = { ...this.dispatchCall };
    this.emit();
    return rejected;
  }

  setPeepholeOpen(open: boolean): void {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) {
      this.doorKnock.peepholeOpen = false;
    } else {
      this.doorKnock.peepholeOpen = open;
      if (open) {
        this.passOpen = false;
        this.uvLightOn = false;
        this.interrogation.open = false;
        this.journalOpen = false;
        this.shopOpen = false;
      }
    }
    this.emit();
  }

  toggleDoorBolt(): boolean {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) return false;
    this.doorKnock.bolted = !this.doorKnock.bolted;
    this.emit();
    return this.doorKnock.bolted;
  }

  goToMenu(): void {
    this.screen = 'menu';
    this.workspaceView = 'monitor';
    this.briefing = null;
    this.activeEnding = null;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
    this.dailyMeta = null;
    this.passOpen = false;
    this.uvLightOn = false;
    this.interrogation = createInitialInterrogation(null);
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.exitConfirmOpen = false;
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
    this.reserveBatteryActive = false;
    this.shiftClockSec = 0;
    this.doorKnock = createIdleDoorKnock();
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.pauseReasons.delete('settings');
    this.resetCarMeters();
    this.persistProfileOnly();
    this.emit();
  }

  startPrologue(options?: { showBriefing?: boolean; manualStart?: boolean }): void {
    this.mode = 'prologue';
    this.dailyMeta = null;
    this.nightNumber = 0;
    this.currentShiftSeed = 1311;
    this.nightConfig = PROLOGUE_NIGHT_CONFIG;
    this.clearActiveCheckpoint();
    this.cars = buildPrologueEncounters();
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = this.getMaxLives();
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.exitConfirmOpen = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.pauseReasons.delete('settings');
    this.passedLog = [];
    this.feedback = null;
    this.activeEnding = null;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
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
    this.fuseCooldown = 999;
    this.dispatchCall = null;
    this.dispatchCooldown = 999;
    this.pendingShiftDirective = null;
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = false;
    this.reserveBatteryActive = false;
    this.shiftClockSec = 0;
    this.doorKnock = createIdleDoorKnock();
    this.siegeKnockCooldown = 999;
    this.hallucinationCooldown = 999;
    this.hallucinationCounter = 0;
    this.lightningCooldown = 999;
    this.resetCarMeters();
    this.activeHint = PROLOGUE_NIGHT_CONFIG.firstCarTutorialHint
      ? { text: PROLOGUE_NIGHT_CONFIG.firstCarTutorialHint, zone: null }
      : null;

    const note = STORY.briefings.prologue ?? null;
    if (options?.showBriefing && note) {
      this.briefing = note;
      this.screen = 'briefing';
    } else {
      this.briefing = null;
      this.screen = 'playing';
    }
    this.emit();
  }

  startNight(
    nightNumber: number,
    seed?: number,
    options?: { showBriefing?: boolean; manualStart?: boolean }
  ): void {
    const config = getNightConfig(nightNumber, this.nights);
    const actualSeed = seed ?? Date.now() ^ (nightNumber * 7919);
    const deceptive = this.isDeceptiveDialogue();
    this.mode = 'story';
    this.dailyMeta = null;
    this.nightNumber = config.nightNumber;
    this.currentShiftSeed = actualSeed;
    this.nightConfig = config;
    this.clearActiveCheckpoint();
    const generated = generateNightEncounters(config, actualSeed, this.anomalies, deceptive);
    this.cars = injectStoryEncounters(config.nightNumber, generated, config);
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = this.getMaxLives();
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.exitConfirmOpen = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.pauseReasons.delete('settings');
    this.passedLog = [];
    this.feedback = null;
    this.activeEnding = null;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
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
    this.fuseCooldown = this.getFuseCooldownBase(this.hasUpgrade('stabilizer') ? 54 : 30);
    this.dispatchCall = null;
    this.dispatchCooldown = 14;
    this.pendingShiftDirective = this.pickShiftDirective(nightNumber, actualSeed);
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = this.consumeCoolantForShift();
    this.reserveBatteryActive = this.consumeReserveBatteryForShift();
    this.autoConsumeClarityPillsIfNeeded();
    this.shiftClockSec = 0;
    this.doorKnock = createIdleDoorKnock();
    this.siegeKnockCooldown = nightNumber === 13 ? 16 : 999;
    this.siegeKnockCounter = 0;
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
    const deceptive = this.isDeceptiveDialogue();
    this.mode = 'daily';
    this.dailyMeta = daily.meta;
    this.nightNumber = 14;
    this.currentShiftSeed = daily.seed;
    this.nightConfig = daily.nightConfig;
    this.clearActiveCheckpoint();
    this.cars = generateNightEncounters(daily.nightConfig, daily.seed, this.anomalies, deceptive);
    this.currentCarIndex = 0;
    this.endlessStreak = 0;
    this.lives = this.getMaxLives();
    this.passOpen = false;
    this.journalOpen = false;
    this.dossierOpen = false;
    this.shopOpen = false;
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.exitConfirmOpen = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.pauseReasons.delete('settings');
    this.passedLog = [];
    this.feedback = null;
    this.activeEnding = null;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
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
    this.fuseCooldown = this.getFuseCooldownBase(
      this.hasUpgrade('stabilizer') ? baseFuse + 18 : baseFuse
    );
    this.dispatchCall = null;
    this.dispatchCooldown = daily.meta.modifierId === 'strict_directives' ? 2.5 : 12;
    this.pendingShiftDirective = this.pickShiftDirective(14, daily.seed + 3);
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = this.consumeCoolantForShift();
    this.reserveBatteryActive = this.consumeReserveBatteryForShift();
    this.autoConsumeClarityPillsIfNeeded();
    this.shiftClockSec = 0;
    this.doorKnock = createIdleDoorKnock();
    this.siegeKnockCooldown = 999;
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
          `Очередь из 6 машин, одинаковая для всех дежурных в эти сутки. В деле все ${this.anomalies.length} аномалий и ориентировки.`,
          `Награда за смену дня: +${DAILY_COMPLETION_BONUS} ₽ сверх обычной премии.`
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
    const deceptive = this.isDeceptiveDialogue();
    this.mode = 'endless';
    this.dailyMeta = null;
    this.nightNumber = 14;
    this.nightConfig = ENDLESS_NIGHT_CONFIG;
    this.endlessSeed = seed ?? Date.now() ^ 55117;
    this.currentShiftSeed = this.endlessSeed;
    this.clearActiveCheckpoint();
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
    this.corkboardOpen = false;
    this.archiveOpen = false;
    this.slotsOpen = false;
    this.settingsOpen = false;
    this.exitConfirmOpen = false;
    this.pauseReasons.delete('user');
    this.pauseReasons.delete('shop');
    this.pauseReasons.delete('settings');
    this.feedback = null;
    this.activeEnding = null;
    this.recentAchievements = [];
    this.continueUsedThisShift = false;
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
    this.fuseCooldown = this.getFuseCooldownBase(this.hasUpgrade('stabilizer') ? 48 : 26);
    this.dispatchCall = null;
    this.dispatchCooldown = 16;
    this.pendingShiftDirective = this.pickShiftDirective(14, this.endlessSeed);
    this.activeDirective = null;
    this.breachCount = 0;
    this.breachedAnomalies = [];
    this.coolantActive = this.consumeCoolantForShift();
    this.reserveBatteryActive = this.consumeReserveBatteryForShift();
    this.autoConsumeClarityPillsIfNeeded();
    this.shiftClockSec = 0;
    this.doorKnock = createIdleDoorKnock();
    this.siegeKnockCooldown = 999;
    this.hallucinationCooldown = this.hasUpgrade('thermos') ? 18 : 10;
    this.hallucinationCounter = 0;
    this.lightningCooldown = 14;
    this.resetCarMeters();
    this.activeHint = {
      text: `Бесконечная смена: все ${this.anomalies.length} аномалий, УФ, допрос, глазок [L], рентген и ориентировки.`,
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
    if (this.mode === 'prologue') {
      this.startPrologue({ showBriefing: false, manualStart: manual });
    } else if (this.mode === 'endless') {
      this.startEndlessShift(seed, { showBriefing: false, manualStart: manual });
    } else if (this.mode === 'daily') {
      this.startDailyShift(this.dailyMeta?.dateKey, { showBriefing: false, manualStart: manual });
    } else {
      this.startNight(this.nightNumber, seed, { showBriefing: false, manualStart: manual });
    }
  }

  setCamera(camera: CameraId): TickEvent[] {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0) return [];
    const activeFlags = this.profile.slots[this.profile.activeSlotId].worldFlags;
    if (camera === 'cam00' && !this.isCam00Unlocked(activeFlags)) {
      return [];
    }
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
    this.hallucinationCooldown = this.hasUpgrade('thermos')
      ? BALANCE.timings.hallucinationCooldownThermos
      : BALANCE.timings.hallucinationCooldownBase;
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
      this.uvLightOn = false;
    } else {
      this.passOpen = open;
      if (open) {
        this.journalOpen = false;
        this.interrogation.open = false;
        this.dossierOpen = false;
        this.shopOpen = false;
      } else {
        this.uvLightOn = false;
      }
    }
    this.emit();
  }

  toggleUvLight(): boolean | null {
    if (
      this.screen !== 'playing' ||
      this.shiftPhase !== 'inspecting' ||
      this.pauseReasons.size > 0
    ) {
      return null;
    }
    if (!this.passOpen) {
      this.passOpen = true;
      this.journalOpen = false;
      this.interrogation.open = false;
      this.uvLightOn = true;
      this.mutateWorldFlags({ uvChecksCount: 1 });
      this.syncAchievements();
      this.emit();
      return true;
    }
    this.uvLightOn = !this.uvLightOn;
    if (this.uvLightOn) {
      this.mutateWorldFlags({ uvChecksCount: 1 });
      this.syncAchievements();
    }
    this.emit();
    return this.uvLightOn;
  }

  setInterrogationOpen(open: boolean): void {
    if (this.screen !== 'playing' || this.shiftPhase !== 'inspecting' || this.pauseReasons.size > 0) {
      this.interrogation.open = false;
    } else {
      this.interrogation.open = open;
      if (open) {
        this.passOpen = false;
        this.uvLightOn = false;
        this.journalOpen = false;
        this.dossierOpen = false;
        this.shopOpen = false;
      }
    }
    this.emit();
  }

  askInterrogationQuestion(topic: InterrogationTopic): AskQuestionOutcome | null {
    if (
      this.screen !== 'playing' ||
      this.shiftPhase !== 'inspecting' ||
      this.pauseReasons.size > 0
    ) {
      return null;
    }
    const car = this.cars[this.currentCarIndex];
    if (!car) return null;

    const qItem = this.interrogation.questions.find((q) => q.id === topic);
    const label = qItem?.label ?? 'Уточнение по рации';
    const outcome = evaluateInterrogationQuestion(car, topic, label);

    this.cars[this.currentCarIndex] = outcome.mutatedCar;
    this.interrogation = {
      ...this.interrogation,
      open: true,
      questions: this.interrogation.questions.map((q) =>
        q.id === topic ? { ...q, asked: true } : q
      ),
      history: [...this.interrogation.history, outcome.exchange],
      lastOscilloscope: outcome.exchange.oscilloscope,
      signalReadout: getOscilloscopeReadout(outcome.exchange.oscilloscope)
    };
    if (outcome.resolvedFixable) {
      this.patienceElapsed = Math.max(
        0,
        this.patienceElapsed - BALANCE.patience.fixableResolveReliefSec
      );
    }
    const npcFlag: [string, string] | undefined =
      car.driver.npcId === 'mikhalych' && (this.nightNumber === 0 || this.nightNumber === 1)
        ? ['mikhalych', 'mikhalych_met']
        : car.driver.npcId === 'krasnov' && this.nightNumber === 2
          ? ['krasnov', 'met_n2']
          : car.driver.npcId === 'lena' && this.nightNumber === 4
            ? ['lena', 'met_n4']
            : car.driver.npcId === 'passenger' && this.nightNumber === 9
              ? ['passenger', 'named_n9']
              : undefined;
    this.mutateWorldFlags({
      interrogationsCount: 1,
      clueId: outcome.unlockedClueId,
      npcDecision: npcFlag
    });
    this.emit();
    return outcome;
  }

  setJournalOpen(open: boolean): void {
    if (this.screen !== 'playing') {
      this.journalOpen = false;
    } else {
      this.journalOpen = open;
      if (open) {
        this.passOpen = false;
        this.uvLightOn = false;
        this.interrogation.open = false;
        this.doorKnock.peepholeOpen = false;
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
    } else if (hint.zone === 'door') {
      this.doorKnock.peepholeOpen = true;
    } else {
      this.workspaceView = 'monitor';
      if (hint.zone === 'forest') {
        this.activeCamera = 'cam2';
        this.forestInspectCount += 1;
      } else if (hint.zone === 'windshield' || hint.zone === 'spotlight') {
        this.activeCamera = 'cam3';
      } else if (hint.zone === 'queue') {
        this.activeCamera = 'cam4';
      } else {
        this.activeCamera = 'cam1';
      }
    }
    this.emit();
    return hint;
  }

  private activateDoorKnock(isAnomalyKnock: boolean): void {
    const activeFlags = this.profile.slots[this.profile.activeSlotId].worldFlags;
    const voice = pickSiegeKnockVoice(activeFlags, this.siegeKnockCounter);
    this.siegeKnockCounter += 1;
    const duration = this.hasUpgrade('heavy_bolt')
      ? BALANCE.timings.doorKnockDurationHeavyBolt
      : BALANCE.timings.doorKnockDurationBase;
    this.doorKnock = {
      active: true,
      bolted: false,
      peepholeOpen: this.doorKnock.peepholeOpen,
      voiceName: voice.voiceName,
      voiceLine: voice.voiceLine,
      silhouetteKind: voice.silhouetteKind,
      isAnomalyKnock,
      remainingSec: duration
    };
  }

  tick(dtSeconds: number): TickEvent[] {
    if (this.screen !== 'playing' || this.pauseReasons.size > 0 || dtSeconds <= 0) {
      return [];
    }

    const dt = Math.min(dtSeconds, 0.5);
    this.playTimeBufferSec += dt;
    const prevClockSec = Math.floor(this.shiftClockSec);
    this.shiftClockSec += dt;
    const events: TickEvent[] = [];
    let changed = Math.floor(this.shiftClockSec) !== prevClockSec;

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
        const arrivedCar = this.cars[this.currentCarIndex];
        if (arrivedCar?.boothKnockMimic) {
          this.activateDoorKnock(true);
          events.push('door_knock');
        }
        changed = true;
      }
      if (changed) this.emit();
      return events;
    }

    if (this.shiftPhase === 'idle_empty') {
      return [];
    }

    // 0a. Booth armored door knock countdown & Night 13 Siege knocks
    if (this.doorKnock.active) {
      if (!this.doorKnock.bolted) {
        this.doorKnock.remainingSec -= dt;
        if (this.doorKnock.remainingSec <= 0) {
          const loss = this.hasUpgrade('heavy_bolt') ? 4 : 8;
          this.mutateWorldFlags({ lucidity: -loss });
          this.doorKnock = {
            ...createIdleDoorKnock(),
            peepholeOpen: this.doorKnock.peepholeOpen
          };
          events.push('door_knock_breach');
          changed = true;
        }
      } else {
        this.doorKnock.remainingSec -= dt * 1.6;
        if (this.doorKnock.remainingSec <= 0) {
          this.mutateWorldFlags({ doorKnocksSurvived: 1 });
          this.syncAchievements();
          this.doorKnock = {
            ...createIdleDoorKnock(),
            bolted: true,
            peepholeOpen: this.doorKnock.peepholeOpen
          };
          changed = true;
        }
      }
    } else if (this.mode === 'story' && this.nightNumber === 13) {
      this.siegeKnockCooldown -= dt;
      if (this.siegeKnockCooldown <= 0) {
        this.siegeKnockCooldown = 26 + ((this.siegeKnockCounter * 7) % 10);
        this.activateDoorKnock(false);
        events.push('door_knock');
        changed = true;
      }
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
      const breachSlowdown = this.breachCount > 0 ? BALANCE.xray.breachCoolSlowdown : 1;
      this.gridLoad = Math.max(0, this.gridLoad - coolBase * breachSlowdown * dt);
      if (Math.round(this.gridLoad) !== prevLoad) {
        changed = true;
      }
    }

    // 0c. Booth time-management: Electrical fuse surge (Nights 2-14, Daily, Endless, or Paranoia)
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

    // 0d. Booth time-management: Dispatch radio calls, operational directives & spoofed calls (Night 8+)
    const allowDispatch = allowDistractions || this.currentCarIndex >= 1;
    const allowSpoofCalls =
      this.mode === 'endless' ||
      this.mode === 'daily' ||
      (this.mode === 'story' && this.nightNumber >= BALANCE.radioSpoof.minNight);

    if (this.dispatchCall) {
      this.dispatchCall.remainingSec -= dt;
      if (this.dispatchCall.remainingSec <= 0) {
        const wasMissed = !this.dispatchCall.answered && !this.dispatchCall.rejected;
        const wasSpoof = Boolean(this.dispatchCall.isSpoofed);
        const missedDirectiveId = this.dispatchCall.directiveId;
        this.dispatchCall = null;
        this.dispatchCooldown =
          this.difficulty === 'paranoia'
            ? BALANCE.timings.dispatchCooldownParanoia
            : BALANCE.timings.dispatchCooldownDefault;
        if (wasMissed && !wasSpoof) {
          this.patienceElapsed += BALANCE.timings.dispatchMissedPenaltySec;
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
            remainingSec: BALANCE.timings.dispatchDurationSec,
            answered: false,
            isSpoofed: false,
            frequencyLabel: '148.2 МГц · ОКО-1',
            directiveId: this.pendingShiftDirective.id
          };
          events.push('dispatch_ring');
        } else if (allowSpoofCalls && this.dispatchIndex % 2 === 0) {
          const line =
            SPOOFED_DISPATCH_LINES[(this.dispatchIndex - 1) % SPOOFED_DISPATCH_LINES.length];
          this.dispatchCall = {
            id: `dispatch-spoof-${this.dispatchIndex}`,
            text: line,
            remainingSec: BALANCE.timings.dispatchDurationSec,
            answered: false,
            isSpoofed: true,
            frequencyLabel: '144.8 МГц · РОВНАЯ СИНУСОИДА'
          };
          events.push('dispatch_spoof_ring');
        } else {
          const line = DISPATCH_LINES[(this.dispatchIndex - 1) % DISPATCH_LINES.length];
          this.dispatchCall = {
            id: `dispatch-${this.dispatchIndex}`,
            text: line,
            remainingSec: BALANCE.timings.dispatchDurationSec,
            answered: false,
            isSpoofed: false,
            frequencyLabel: '148.2 МГц · ОКО-1'
          };
          events.push('dispatch_ring');
        }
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
    const coolerMult = this.hasUpgrade('cooler') ? BALANCE.spotlight.coolerHeatMult : 1;
    const coolantMult = this.coolantActive ? BALANCE.spotlight.coolantHeatMult : 1;
    const coolSpeed = this.hasUpgrade('cooler')
      ? SPOTLIGHT_COOL_RATE * BALANCE.spotlight.coolerCoolMult
      : SPOTLIGHT_COOL_RATE;

    if (this.spotlightOn) {
      const rate = this.getHeatRate() * coolerMult * coolantMult;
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

    // 2. Patience tension pressure (slower at Desk/X-Ray or during Interrogation/Peephole, faster if perimeter was breached)
    if (this.isPatienceEnabled()) {
      const maxPatience = this.getPatienceLimit();
      const prevRatioPct = Math.floor((this.patienceElapsed / maxPatience) * 100);
      const speedMult =
        this.workspaceView !== 'monitor' ||
        this.interrogation.open ||
        this.doorKnock.peepholeOpen
          ? BALANCE.patience.deskSpeedMult
          : 1;
      const breachMult = 1 + this.breachCount * BALANCE.patience.breachStepMult;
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
        ratio >= BALANCE.patience.criticalThreshold
          ? 'critical'
          : ratio >= BALANCE.patience.impatientThreshold
            ? 'impatient'
            : 'calm';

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

    // 3. Periodic atmospheric storm lightning on Nights 4-14, Daily, & Endless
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

    const survivedBoltedKnock = this.doorKnock.active && this.doorKnock.bolted;

    this.passOpen = false;
    this.uvLightOn = false;
    this.interrogation.open = false;
    this.doorKnock.peepholeOpen = false;
    this.journalOpen = false;
    this.activeCamera = 'cam1';
    this.workspaceView = 'monitor';
    this.spotlightOn = false;
    this.activeHallucination = null;

    if (survivedBoltedKnock) {
      this.mutateWorldFlags({ doorKnocksSurvived: 1 });
    }

    const willFailNight = !result.correct && this.lives - 1 <= 0;

    if (result.storyOutcome) {
      const outcome = result.storyOutcome;
      this.nightStats.checked += 1;
      this.nightStats.correct += 1;
      const nextCredits = Math.max(0, this.save.credits + outcome.creditsDelta);
      const actualDelta = nextCredits - this.save.credits;
      this.nightStats.earnedCredits += actualDelta;
      this.shiftPhase = decision === 'allow' ? 'departing_allow' : 'departing_deny';

      if (result.carPassed && !outcome.skipJournalLog) {
        this.recordPassedCar(car);
      }

      this.mutateWorldFlags({
        loyalty: outcome.loyaltyDelta,
        humanity: outcome.humanityDelta,
        lucidity: outcome.lucidityDelta,
        npcDecision: [outcome.npcDecisionKey, outcome.npcDecisionValue],
        deniedVoice: outcome.deniedVoiceName,
        clueId: outcome.unlockClueId,
        tapeId: outcome.unlockTapeId
      });

      this.persistSave({
        ...this.save,
        credits: nextCredits
      });
      this.syncAchievements();

      this.feedback = {
        correct: true,
        decision,
        actionAnimation: decision === 'allow' ? 'barrier_up' : 'gate_close',
        headline: outcome.headline,
        reason: outcome.reason,
        carIndex: this.currentCarIndex,
        creditsDelta: actualDelta
      };
    } else if (result.correct) {
      const xrayBounty =
        this.activeDirective?.effect === 'xray_bounty' &&
        result.anomalyId &&
        XRAY_EXCLUSIVE_ANOMALIES.has(result.anomalyId)
          ? (this.activeDirective.bonusCredits ?? 35)
          : 0;
      const fixableBonus = result.fixableHelped ? FIXABLE_HELP_BONUS : 0;
      const baseReward = REWARD_PER_CAR[this.difficulty] + xrayBounty + fixableBonus;
      const reward = this.ngPlus
        ? Math.round(baseReward * BALANCE.ngPlus.rewardMultiplier)
        : baseReward;
      this.nightStats.checked += 1;
      this.nightStats.correct += 1;
      this.nightStats.earnedCredits += reward;
      this.shiftPhase = decision === 'allow' ? 'departing_allow' : 'departing_deny';

      if (result.carPassed) {
        this.recordPassedCar(car);
      }

      if (result.fixableHelped) {
        this.mutateWorldFlags({ humanity: 2, lucidity: 1, fixableHelped: 1 });
      } else if (result.fixableUnresolved) {
        this.mutateWorldFlags({ loyalty: 1, humanity: -1, fixableDenied: 1 });
      } else if (result.anomalyId) {
        this.mutateWorldFlags({ loyalty: 1 });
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
        this.persistSave({
          ...this.save,
          credits: this.save.credits + reward,
          discoveredAnomalies: discovered,
          anomalyCatchCounts: catchCounts,
          endlessBestStreak: Math.max(this.save.endlessBestStreak, this.endlessStreak),
          totalChecked: this.save.totalChecked + 1,
          totalCorrect: this.save.totalCorrect + 1
        });
      } else {
        this.persistSave({
          ...this.save,
          credits: this.save.credits + reward,
          discoveredAnomalies: discovered,
          anomalyCatchCounts: catchCounts
        });
      }
      this.syncAchievements();

      this.feedback = {
        correct: true,
        decision,
        actionAnimation: decision === 'allow' ? 'barrier_up' : 'gate_close',
        headline:
          decision === 'allow'
            ? `ПРОПУЩЕНО · +${reward} ₽${fixableBonus > 0 ? ' (ВНИМАТЕЛЬНОСТЬ)' : ''}`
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
      this.persistSave({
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
            this.mutateWorldFlags({ breach: 1, lucidity: -4, loyalty: -2 });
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
    this.uvLightOn = false;
    this.interrogation.open = false;
    this.journalOpen = false;
    this.activeCamera = 'cam1';
    this.spotlightOn = false;
    this.activeHallucination = null;

    this.lives = Math.max(0, this.lives - 1);
    this.nightStats.mistakes += 1;
    const penalty = Math.min(this.save.credits, PENALTY_PER_MISTAKE);
    this.nightStats.earnedCredits -= penalty;
    this.persistSave({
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
        'Водитель не дождался шлагбаума и пошёл на таран.',
      carIndex: this.currentCarIndex,
      creditsDelta: -penalty
    };
    this.screen = 'feedback';
    this.emit();
  }

  advanceAfterFeedback(): void {
    if (this.screen !== 'feedback') return;

    if (this.lives <= 0) {
      this.clearActiveCheckpoint();
      if (this.ironman) {
        const endingsSet = new Set<EndingId>(this.save.unlockedEndings);
        endingsSet.add('narrow_escape');
        this.persistSave({
          ...this.save,
          unlockedEndings: Array.from(endingsSet)
        });
        this.syncAchievements();
      }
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
        this.isDeceptiveDialogue()
      );
      this.cars.push(nextCar);
      this.currentCarIndex = nextIndex;
      this.passOpen = false;
      this.uvLightOn = false;
      this.journalOpen = false;
      this.activeHint = null;
      this.feedback = null;
      this.resetCarMeters();
      this.shiftPhase = this.animatedTransitions ? 'arriving' : 'inspecting';
      this.arrivalTimer = this.animatedTransitions ? ARRIVAL_DURATION_SEC : 0;
      this.screen = 'playing';
      this.saveActiveCheckpoint();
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
    this.uvLightOn = false;
    this.journalOpen = false;
    this.activeHint = null;
    this.feedback = null;
    this.resetCarMeters();
    this.shiftPhase = this.animatedTransitions ? 'arriving' : 'inspecting';
    this.arrivalTimer = this.animatedTransitions ? ARRIVAL_DURATION_SEC : 0;
    this.screen = 'playing';
    this.saveActiveCheckpoint();
    this.emit();
  }

  continueAfterReward(): boolean {
    if (this.screen !== 'game_over' || this.ironman || this.continueUsedThisShift) return false;
    this.continueUsedThisShift = true;
    this.lives = 1;
    this.passOpen = false;
    this.uvLightOn = false;
    this.journalOpen = false;
    this.feedback = null;
    this.resetCarMeters();
    this.shiftPhase = 'inspecting';
    this.arrivalTimer = 0;
    this.activeHint = {
      text: 'Связь восстановлена (резервный канал). Перепроверь эту машину по всем камерам.',
      zone: null
    };
    this.screen = 'playing';
    this.saveActiveCheckpoint();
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
    this.uvLightOn = false;
    const currentCar = this.cars[this.currentCarIndex] ?? null;
    this.interrogation = createInitialInterrogation(currentCar);
    this.doorKnock = createIdleDoorKnock();
    if (currentCar?.boothKnockMimic && this.shiftPhase === 'inspecting') {
      this.activateDoorKnock(true);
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

  private resolveEnding(
    totalChecked: number,
    totalCorrect: number,
    flags: WorldFlags,
    investigationProgress: number
  ): EndingId {
    if (
      this.difficulty === 'paranoia' ||
      (flags.lucidity <= 45 && flags.spoofedCallsBlocked >= 2)
    ) {
      return 'paranoia_master';
    }
    if (this.nightStats.mistakes > 0 || flags.breach >= 3) {
      return 'narrow_escape';
    }
    if (
      investigationProgress >= 70 &&
      (flags.npcDecisions.lena === 'helped_n6' || flags.npcDecisions.volkov === 'trusted_n12')
    ) {
      return 'witness';
    }
    if (flags.humanity >= 6 && flags.npcDecisions.convoy_anna === 'saved') {
      return 'last_barrier';
    }
    if (
      flags.motherFundPaid >= flags.motherFundGoal &&
      flags.npcDecisions.convoy_krasnov === 'stopped'
    ) {
      return 'escape_fog';
    }
    const overallAcc =
      totalChecked > 0 ? Math.round((totalCorrect / totalChecked) * 100) : 100;
    if (
      overallAcc >= 95 ||
      (flags.npcDecisions.convoy_krasnov === 'allowed' && overallAcc >= 90)
    ) {
      return 'perfect_protocol';
    }
    return 'cold_observer';
  }

  private completeCurrentNight(): void {
    const totalChecked = this.save.totalChecked + this.nightStats.checked;
    const totalCorrect = this.save.totalCorrect + this.nightStats.correct;
    const nightAccuracy =
      this.nightStats.checked > 0
        ? Math.round((this.nightStats.correct / this.nightStats.checked) * 100)
        : 100;

    const perfectBonus = this.nightStats.mistakes === 0 ? PERFECT_NIGHT_BONUS : 0;
    this.clearActiveCheckpoint();

    if (this.mode === 'prologue') {
      const stipend = 60;
      this.nightStats.perfectBonus = stipend;
      this.persistSave({
        ...this.save,
        credits: this.save.credits + stipend,
        unlockedNight: Math.max(1, this.save.unlockedNight)
      });
      this.mutateWorldFlags({
        clueId: 'clue_volkov_note',
        tapeId: 'tape_01',
        npcDecision: ['mikhalych', 'mikhalych_met']
      });
      this.activeEnding = null;
      this.feedback = null;
      this.activeHint = null;
      this.activeHallucination = null;
      this.screen = 'night_complete';
      this.emit();
      return;
    }

    if (this.mode === 'daily') {
      const dailyBonus = DAILY_COMPLETION_BONUS;
      this.nightStats.perfectBonus = perfectBonus + dailyBonus;
      const dateKey = this.dailyMeta?.dateKey ?? '';
      const prevDailyBest =
        this.save.dailyCompletedDate === dateKey ? this.save.dailyBestAccuracy : 0;
      this.persistSave({
        ...this.save,
        credits: this.save.credits + perfectBonus + dailyBonus,
        dailyCompletedDate: dateKey,
        dailyBestAccuracy: Math.max(prevDailyBest, nightAccuracy),
        totalChecked,
        totalCorrect,
        bestAccuracy: Math.max(this.save.bestAccuracy, nightAccuracy)
      });
      this.syncAchievements(undefined, this.nightStats.mistakes);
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

    for (const clue of CORKBOARD.clues) {
      if (clue.unlockNight <= this.nightNumber) {
        this.mutateWorldFlags({ clueId: clue.id });
      }
    }
    for (const tape of CORKBOARD.tapes) {
      if (tape.unlockNight <= this.nightNumber) {
        this.mutateWorldFlags({ tapeId: tape.id });
      }
    }

    const isVictory = this.nightNumber >= this.nights.length;
    const endingsSet = new Set<EndingId>(this.save.unlockedEndings);

    if (isVictory) {
      const activeFlags = this.profile.slots[this.profile.activeSlotId].worldFlags;
      const invProgress = this.computeCurrentInvestigationProgress(activeFlags);
      const endingId = this.resolveEnding(totalChecked, totalCorrect, activeFlags, invProgress);
      endingsSet.add(endingId);
      this.activeEnding = STORY.endings[endingId];
    } else {
      this.activeEnding = null;
    }

    this.persistSave({
      ...this.save,
      credits: this.save.credits + perfectBonus,
      unlockedNight: nextUnlocked,
      completedNights: Array.from(completedSet).sort((a, b) => a - b),
      unlockedEndings: Array.from(endingsSet),
      totalChecked,
      totalCorrect,
      bestAccuracy: Math.max(this.save.bestAccuracy, nightAccuracy)
    });

    this.syncAchievements(this.nightNumber, this.nightStats.mistakes);

    this.feedback = null;
    this.activeHint = null;
    this.activeHallucination = null;
    this.screen = isVictory ? 'victory' : 'night_complete';
    this.emit();
  }
}
