export type AnomalyId =
  | 'plate_mismatch'
  | 'missing_stamp'
  | 'expired_date'
  | 'car_mismatch'
  | 'headlights_off'
  | 'handprint_glass'
  | 'duplicate_car'
  | 'forest_eyes'
  | 'extra_passenger'
  | 'empty_driver_seat'
  | 'distorted_driver'
  | 'radio_static'
  | 'bone_anomaly'
  | 'trunk_entity'
  | 'undercarriage_device'
  | 'uv_forged_stamp'
  | 'voice_loop_echo'
  | 'interrogation_lie_route'
  | 'interrogation_lie_cargo'
  | 'blinkless_stare'
  | 'heartbeat_zero'
  | 'photo_mismatch'
  | 'clock_desync_pass'
  | 'wrong_reflection_mirror'
  | 'queue_ghost_skip'
  | 'wrong_weather_car'
  | 'mimic_known_npc'
  | 'camera_feed_loop'
  | 'booth_knock_mimic'
  | 'self_pass_doppelganger';

export type AnomalyCategory =
  | 'document'
  | 'vehicle'
  | 'log'
  | 'environment'
  | 'cabin'
  | 'equipment'
  | 'xray'
  | 'uv'
  | 'interrogation'
  | 'camera'
  | 'door';

export type VisualFlag =
  | 'headlights_off'
  | 'handprint_glass'
  | 'forest_eyes'
  | 'extra_passenger'
  | 'empty_driver_seat'
  | 'distorted_driver'
  | 'radio_static'
  | 'bone_anomaly'
  | 'trunk_entity'
  | 'undercarriage_device'
  | 'uv_forged_stamp'
  | 'voice_loop_echo'
  | 'interrogation_lie_route'
  | 'interrogation_lie_cargo'
  | 'blinkless_stare'
  | 'heartbeat_zero'
  | 'photo_mismatch'
  | 'clock_desync_pass'
  | 'wrong_reflection_mirror'
  | 'queue_ghost_skip'
  | 'wrong_weather_car'
  | 'mimic_known_npc'
  | 'camera_feed_loop'
  | 'booth_knock_mimic'
  | 'self_pass_doppelganger';

export type HighlightZone =
  | 'pass'
  | 'uv'
  | 'scene'
  | 'windshield'
  | 'journal'
  | 'forest'
  | 'spotlight'
  | 'radio'
  | 'interrogate'
  | 'xray'
  | 'queue'
  | 'door';

export type CameraId = 'cam1' | 'cam2' | 'cam3' | 'cam4' | 'cam00';
export type GameMode = 'prologue' | 'story' | 'endless' | 'daily';
export type DifficultyMode = 'story' | 'standard' | 'paranoia' | 'custom';
export type TensionLevel = 'calm' | 'impatient' | 'critical';
export type UpgradeId =
  | 'cooler'
  | 'thermos'
  | 'scanner'
  | 'stabilizer'
  | 'uv_booster'
  | 'osc_digital'
  | 'heavy_bolt';
export type ConsumableId =
  | 'spare_fuse'
  | 'coolant_cartridge'
  | 'clarity_pills'
  | 'reserve_battery';
export type ShiftPhase = 'idle_empty' | 'arriving' | 'inspecting' | 'departing_allow' | 'departing_deny';
export type WorkspaceView = 'monitor' | 'desk' | 'xray';
export type XRayPhase = 'idle' | 'scanning' | 'ready';
export type EndingId =
  | 'perfect_protocol'
  | 'witness'
  | 'last_barrier'
  | 'escape_fog'
  | 'cold_observer'
  | 'paranoia_master'
  | 'narrow_escape';

export type AchievementId =
  | 'first_shift'
  | 'clean_shift'
  | 'good_samaritan'
  | 'uv_inspector'
  | 'echo_hunter'
  | 'iron_door'
  | 'mother_saved'
  | 'detective_full'
  | 'almanac_master'
  | 'full_campaign'
  | 'paranoia_survivor'
  | 'all_endings';

export interface AchievementConfig {
  id: AchievementId;
  badge: string;
  title: string;
  description: string;
  secret?: boolean;
}

export type HallucinationKind = 'cam4_watcher' | 'cam2_stare' | 'cam1_booth_shadow';

export interface ActiveHallucination {
  kind: HallucinationKind;
  camera: CameraId;
  remainingSec: number;
  caption: string;
}

export type DirectiveEffect = 'headlights_exempt' | 'ban_color' | 'xray_bounty';

export interface DirectiveConfig {
  id: string;
  minNight: number;
  effect: DirectiveEffect;
  targetColor?: VehicleColorId;
  bonusCredits?: number;
  stickyTitle: string;
  stickyText: string;
  radioText: string;
  failReason?: string;
}

export interface ActiveDirective {
  id: string;
  effect: DirectiveEffect;
  targetColor?: VehicleColorId;
  bonusCredits?: number;
  stickyTitle: string;
  stickyText: string;
  failReason?: string;
}

export type DailyModifierId = 'storm_grid' | 'dense_fog' | 'strict_directives';

export interface DailyShiftMeta {
  dateKey: string;
  dateLabel: string;
  modifierId: DailyModifierId;
  modifierTitle: string;
  modifierDesc: string;
}

export interface DispatchCall {
  id: string;
  text: string;
  remainingSec: number;
  answered: boolean;
  rejected?: boolean;
  isSpoofed?: boolean;
  frequencyLabel?: string;
  directiveId?: string;
}

export interface DoorKnockState {
  active: boolean;
  bolted: boolean;
  peepholeOpen: boolean;
  voiceName: string;
  voiceLine: string;
  silhouetteKind: 'shadow' | 'familiar_mimic' | 'volkov_echo' | 'empty';
  isAnomalyKnock: boolean;
  remainingSec: number;
}

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  price: number;
  shortTag: string;
  description: string;
}

export interface ConsumableConfig {
  id: ConsumableId;
  name: string;
  price: number;
  maxStack: number;
  shortTag: string;
  description: string;
}

export interface PassOverride {
  plateMismatch?: boolean;
  hasStamp?: boolean;
  expiredDate?: boolean;
  carMismatch?: boolean;
  duplicateOfPassed?: boolean;
  uvForgedStamp?: boolean;
  photoMismatch?: boolean;
  clockDesync?: boolean;
  selfPass?: boolean;
}

export interface AnomalyConfig {
  id: AnomalyId;
  name: string;
  category: AnomalyCategory;
  minNight: number;
  requiresSpotlight: boolean;
  requiresXRay?: boolean;
  requiresUV?: boolean;
  requiresInterrogation?: boolean;
  requiresOscilloscope?: boolean;
  requiresPeephole?: boolean;
  visualFlags: VisualFlag[];
  passOverride: PassOverride;
  highlightZone: HighlightZone;
  radioHint: string;
  failReason: string;
}

export interface NightConfig {
  nightNumber: number;
  title: string;
  shiftDate: string;
  expiredDate: string;
  weatherBiome?: WeatherBiome;
  carCount: number;
  anomalyCount: number;
  firstCarSafe: boolean;
  firstCarTutorialHint?: string;
  rules: string[];
  allowedAnomalies: AnomalyId[];
  featuredAnomalies: AnomalyId[];
}

export interface BriefingConfig {
  fileName: string;
  author: string;
  heading: string;
  lines: string[];
}

export interface EndingConfig {
  id: EndingId;
  badge: string;
  title: string;
  subtitle?: string;
  description: string;
  epilogueLines?: string[];
  unlockHint?: string;
}

export interface NpcEpilogueItem {
  npcId: NpcId;
  name: string;
  role: string;
  fate: string;
  tone: 'good' | 'neutral' | 'grim';
}

export interface StoryConfig {
  briefings: Record<string, BriefingConfig>;
  endings: Record<EndingId, EndingConfig>;
}

export interface DialogueConfig {
  clean: string[];
  impatientClean: string[];
  impatientAnomaly: string[];
  byAnomaly: Record<AnomalyId, string[]>;
}

export type WeatherBiome = 'rain' | 'fog' | 'storm' | 'snow' | 'ash' | 'blackout';

export interface BiomeConfig {
  id: WeatherBiome;
  label: string;
  osdTag: string;
  audioMode: 'rain' | 'storm' | 'blizzard' | 'ash' | 'blackout';
  particleMode: 'rain' | 'fog' | 'storm' | 'snow' | 'ash' | 'blackout';
  roofOverlay: 'wet' | 'snow' | 'ash' | 'none';
  description: string;
}

export type NpcId = 'mikhalych' | 'anna' | 'krasnov' | 'lena' | 'volkov' | 'passenger';
export type NpcExpression = 'calm' | 'nervous' | 'distorted';

export interface CorkboardClue {
  id: string;
  title: string;
  unlockNight: number;
  x: number;
  y: number;
  category: 'document' | 'forensic' | 'audio' | 'dossier' | 'anomaly';
  summary: string;
  linksTo: string[];
}

export interface VolkovTape {
  id: string;
  code: string;
  title: string;
  unlockNight: number;
  durationLabel: string;
  transcript: string;
}

export interface CorkboardConfig {
  clues: CorkboardClue[];
  tapes: VolkovTape[];
}

export type VehicleType =
  | 'sedan'
  | 'suv'
  | 'van'
  | 'pickup'
  | 'ambulance'
  | 'truck'
  | 'volga'
  | 'utility';
export type VehicleColorId = 'slate' | 'forest' | 'rust' | 'sand' | 'white';

export interface VehicleInfo {
  type: VehicleType;
  typeLabel: string;
  colorId: VehicleColorId;
  colorLabel: string;
  hex: string;
  accentHex: string;
}

export type DriverPersonaId =
  | 'trucker'
  | 'engineer'
  | 'medic'
  | 'courier'
  | 'veteran'
  | 'inspector';

export interface DriverAppearance {
  personaId: DriverPersonaId;
  npcId?: NpcId;
  roleLabel: string;
  skinHex: string;
  coatHex: string;
  collarHex: string;
  hatStyle: 'ushanka' | 'helmet' | 'scarf' | 'hood' | 'cap' | 'beanie';
  hatHex: string;
  hasGlasses: boolean;
  facialHair: 'none' | 'beard' | 'mustache';
}

export type FixableIssueKind = 'forgot_headlights' | 'missing_waybill';

export interface FixableIssue {
  kind: FixableIssueKind;
  resolved: boolean;
  resolutionNote: string;
}

export type OscilloscopeProfile = 'natural' | 'nervous' | 'loop' | 'static';

export type InterrogationTopic = 'route' | 'cargo' | 'headlights' | 'cabin' | 'check' | 'dilemma';

export interface InterrogationQuestion {
  id: InterrogationTopic;
  label: string;
  asked: boolean;
}

export interface InterrogationExchange {
  topic: InterrogationTopic;
  question: string;
  answer: string;
  oscilloscope: OscilloscopeProfile;
  resolvedFixable?: boolean;
  suspiciousTag?: string;
}

export interface InterrogationState {
  open: boolean;
  questions: InterrogationQuestion[];
  history: InterrogationExchange[];
  lastOscilloscope: OscilloscopeProfile;
  signalReadout: string;
}

export interface StoryDilemmaOutcome {
  headline: string;
  reason: string;
  creditsDelta: number;
  loyaltyDelta: number;
  humanityDelta: number;
  lucidityDelta?: number;
  npcDecisionKey: string;
  npcDecisionValue: string;
  unlockClueId?: string;
  unlockTapeId?: string;
  skipJournalLog?: boolean;
  deniedVoiceName?: string;
}

export interface StoryDilemmaMeta {
  id: string;
  title: string;
  npcId: NpcId;
  questionLabel: string;
  questionAnswer: string;
  suspiciousTag?: string;
  allowOutcome: StoryDilemmaOutcome;
  denyOutcome: StoryDilemmaOutcome;
}

export interface CharacterProfile {
  id: NpcId;
  name: string;
  role: string;
  vehicleNote: string;
  defaultStatus: string;
  statusByDecision: Partial<Record<string, string>>;
}

export interface MorningReportData {
  dateLabel: string;
  headline: string;
  dispatchNote: string;
  personalLetters: string[];
}

export interface PassDocument {
  plate: string;
  vehicleLabel: string;
  vehicleType: VehicleType;
  vehicleColor: VehicleColorId;
  shiftDate: string;
  issuedTime?: string;
  holderName?: string;
  hasStamp: boolean;
  uvWatermarkValid: boolean;
  routeSector: string;
  cargoLabel: string;
  waybillVerified: boolean;
  authorizedOccupants: number;
  driverCode: string;
  driverRole: string;
  photoNpcId?: NpcId;
}

export type DriverVisualState = 'normal' | 'empty' | 'distorted';

export interface CarEncounter {
  index: number;
  id: string;
  plate: string;
  vehicle: VehicleInfo;
  driver: DriverAppearance;
  pass: PassDocument;
  headlightsOn: boolean;
  handprintOnGlass: boolean;
  forestEyes: boolean;
  extraPassenger: boolean;
  driverState: DriverVisualState;
  radioStatic: boolean;
  xrayBoneAnomaly: boolean;
  xrayTrunkEntity: boolean;
  xrayUndercarriageDevice: boolean;
  xrayHeartRateBpm: number;
  xrayCargoLabel: string;
  uvForgedStamp: boolean;
  blinklessStare: boolean;
  voiceLoopEcho: boolean;
  oscilloscopeProfile: OscilloscopeProfile;
  spokenRoute: string;
  spokenCargo: string;
  fixableIssue: FixableIssue | null;
  anomalyId: AnomalyId | null;
  duplicateOfIndex: number | null;
  intercomLine: string;
  impatientLine: string;
  shiftClockTime?: string;
  clockDesync?: boolean;
  wrongMirrorReflection?: boolean;
  queueGhostSkip?: boolean;
  wrongWeatherCar?: boolean;
  mimicKnownNpc?: boolean;
  mimicWrongMemory?: string;
  cameraFeedLoop?: boolean;
  boothKnockMimic?: boolean;
  selfPassDoppelganger?: boolean;
  storyDilemma?: StoryDilemmaMeta | null;
  storyQuestionLabel?: string;
  storyQuestionAnswer?: string;
  storyClueOnTalk?: string;
}

export interface PassedLogEntry {
  carIndex: number;
  plate: string;
  vehicleLabel: string;
  timeLabel: string;
}

export type PlayerDecision = 'allow' | 'deny';

export interface DecisionResult {
  correct: boolean;
  expectedDecision: PlayerDecision;
  anomalyId: AnomalyId | null;
  detectedAnomalies: AnomalyId[];
  directiveTriggered: boolean;
  fixableUnresolved?: boolean;
  fixableHelped?: boolean;
  storyOutcome?: StoryDilemmaOutcome;
  reason: string;
  carPassed: boolean;
}

export type GameScreen =
  | 'menu'
  | 'briefing'
  | 'playing'
  | 'feedback'
  | 'night_complete'
  | 'barracks'
  | 'game_over'
  | 'victory'
  | 'exited';

export type PauseReason = 'user' | 'blur' | 'ad' | 'shop' | 'settings';

export type CrtMode = 'off' | 'soft' | 'full';
export type TextSizeMode = 'normal' | 'large';
export type TypingSpeedMode = 'normal' | 'fast' | 'instant';

export type KeybindAction =
  | 'cam1'
  | 'cam2'
  | 'cam3'
  | 'cam4'
  | 'cam00'
  | 'desk'
  | 'spotlight'
  | 'pass'
  | 'journal'
  | 'xray'
  | 'interrogate'
  | 'uv'
  | 'peephole';

export type KeybindMap = Record<KeybindAction, string>;

export interface GameSettings {
  masterVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  radioVoiceEnabled: boolean;
  crtMode: CrtMode;
  reducedFlashes: boolean;
  screenShake: boolean;
  textSize: TextSizeMode;
  typingSpeed: TypingSpeedMode;
  keybinds: KeybindMap;
}

export interface CustomDifficultyConfig {
  maxLives: 1 | 2 | 3;
  patienceMultiplier: number;
  heatMultiplier: number;
  fuseMultiplier: number;
  deceptiveDialogue: boolean;
  ironman: boolean;
}

export interface WorldFlags {
  loyalty: number;
  humanity: number;
  breach: number;
  lucidity: number;
  fixableHelped: number;
  fixableDenied: number;
  interrogationsCount: number;
  uvChecksCount: number;
  spoofedCallsBlocked: number;
  doorKnocksSurvived: number;
  motherFundPaid: number;
  motherFundGoal: number;
  npcDecisions: Record<string, string>;
  deniedVoices: string[];
  discoveredClues: string[];
  collectedTapes: string[];
}

export interface MidShiftCheckpoint {
  mode: GameMode;
  nightNumber: number;
  seed: number;
  dailyDateKey?: string;
  currentCarIndex: number;
  lives: number;
  passedLog: PassedLogEntry[];
  nightStats: NightStats;
  gridLoad: number;
  fuseTripped: boolean;
  activeDirective: ActiveDirective | null;
  breachCount: number;
  breachedAnomalies: AnomalyId[];
  coolantActive: boolean;
  reserveBatteryActive?: boolean;
  continueUsedThisShift?: boolean;
  endlessStreak: number;
  endlessCurrentCar?: CarEncounter | null;
  savedAt: number;
}

export type SaveSlotId = 'slot_1' | 'slot_2' | 'slot_3';

export interface SaveSlotData {
  slotId: SaveSlotId;
  occupied: boolean;
  label: string;
  difficulty: DifficultyMode;
  customDifficulty: CustomDifficultyConfig;
  ironman: boolean;
  ngPlus: boolean;
  playTimeSec: number;
  worldFlags: WorldFlags;
  save: SaveData;
  checkpoint: MidShiftCheckpoint | null;
  updatedAt: number;
}

export interface SaveProfileMeta {
  unlockedEndings: EndingId[];
  unlockedAchievements: AchievementId[];
  discoveredAnomalies: AnomalyId[];
  anomalyCatchCounts: Partial<Record<AnomalyId, number>>;
  dailyCompletedDate: string;
  dailyBestAccuracy: number;
  endlessBestStreak: number;
}

export interface SaveProfileV2 {
  version: 2;
  activeSlotId: SaveSlotId;
  slots: Record<SaveSlotId, SaveSlotData>;
  settings: GameSettings;
  meta: SaveProfileMeta;
  updatedAt: number;
}

export interface FeedbackState {
  correct: boolean;
  decision: PlayerDecision;
  actionAnimation: 'barrier_up' | 'gate_close' | 'error_flash';
  headline: string;
  reason: string;
  carIndex: number;
  creditsDelta: number;
}

export interface ActiveHint {
  text: string;
  zone: HighlightZone | null;
}

export interface NightStats {
  checked: number;
  correct: number;
  mistakes: number;
  earnedCredits: number;
  perfectBonus: number;
}

export interface SaveData {
  unlockedNight: number;
  completedNights: number[];
  unlockedEndings: EndingId[];
  discoveredAnomalies: AnomalyId[];
  anomalyCatchCounts: Partial<Record<AnomalyId, number>>;
  credits: number;
  upgrades: UpgradeId[];
  consumables: Record<ConsumableId, number>;
  dailyCompletedDate: string;
  dailyBestAccuracy: number;
  endlessBestStreak: number;
  totalChecked: number;
  totalCorrect: number;
  bestAccuracy: number;
  muted: boolean;
  difficulty: DifficultyMode;
  updatedAt: number;
}

export interface BalanceConfig {
  maxLives: number;
  fixableHelpBonus: number;
  dispatchBonus: number;
  penaltyPerMistake: number;
  perfectNightBonus: number;
  dailyCompletionBonus: number;
  rewardPerCar: Record<DifficultyMode, number>;
  spotlight: {
    heatRate: Record<DifficultyMode, number>;
    coolRate: number;
    recoveryThreshold: number;
    coolerHeatMult: number;
    coolerCoolMult: number;
    coolantHeatMult: number;
  };
  patience: {
    duration: Record<DifficultyMode, number>;
    thermosBonusSec: number;
    denseFogPenaltySec: number;
    minLimitSec: number;
    deskSpeedMult: number;
    breachStepMult: number;
    impatientThreshold: number;
    criticalThreshold: number;
    fixableResolveReliefSec: number;
  };
  xray: {
    durationSec: number;
    gridCostBase: number;
    gridCostStabilized: number;
    gridCoolBase: number;
    gridCoolStabilized: number;
    breachCoolSlowdown: number;
    reserveBatteryCostMult: number;
  };
  timings: {
    arrivalDurationSec: number;
    dispatchDurationSec: number;
    dispatchCooldownDefault: number;
    dispatchCooldownParanoia: number;
    dispatchMissedPenaltySec: number;
    hallucinationCooldownBase: number;
    hallucinationCooldownThermos: number;
    autoAdvanceMs: number;
    doorKnockDurationBase: number;
    doorKnockDurationHeavyBolt: number;
  };
  radioSpoof: {
    minNight: number;
    blockBonus: number;
    trapPenalty: number;
    trapLucidityLoss: number;
    falseRejectPenalty: number;
  };
  consumables: {
    clarityPillsLucidityBoost: number;
  };
  ngPlus: {
    startingBonusCredits: number;
    rewardMultiplier: number;
    patienceMultiplier: number;
  };
}

