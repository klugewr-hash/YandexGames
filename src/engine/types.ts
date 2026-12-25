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
  | 'undercarriage_device';

export type AnomalyCategory =
  | 'document'
  | 'vehicle'
  | 'log'
  | 'environment'
  | 'cabin'
  | 'equipment'
  | 'xray';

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
  | 'undercarriage_device';

export type HighlightZone =
  | 'pass'
  | 'scene'
  | 'windshield'
  | 'journal'
  | 'forest'
  | 'spotlight'
  | 'radio'
  | 'xray';

export type CameraId = 'cam1' | 'cam2' | 'cam3' | 'cam4';
export type GameMode = 'story' | 'endless' | 'daily';
export type DifficultyMode = 'story' | 'standard' | 'paranoia' | 'custom';
export type TensionLevel = 'calm' | 'impatient' | 'critical';
export type UpgradeId = 'cooler' | 'thermos' | 'scanner' | 'stabilizer';
export type ConsumableId = 'spare_fuse' | 'coolant_cartridge';
export type ShiftPhase = 'idle_empty' | 'arriving' | 'inspecting' | 'departing_allow' | 'departing_deny';
export type WorkspaceView = 'monitor' | 'desk' | 'xray';
export type XRayPhase = 'idle' | 'scanning' | 'ready';
export type EndingId =
  | 'perfect_protocol'
  | 'cold_observer'
  | 'narrow_escape'
  | 'paranoia_master';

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
  directiveId?: string;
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
}

export interface AnomalyConfig {
  id: AnomalyId;
  name: string;
  category: AnomalyCategory;
  minNight: number;
  requiresSpotlight: boolean;
  requiresXRay?: boolean;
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
  description: string;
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

export type VehicleType = 'sedan' | 'suv' | 'van' | 'pickup';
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
  roleLabel: string;
  skinHex: string;
  coatHex: string;
  collarHex: string;
  hatStyle: 'ushanka' | 'helmet' | 'scarf' | 'hood' | 'cap' | 'beanie';
  hatHex: string;
  hasGlasses: boolean;
  facialHair: 'none' | 'beard' | 'mustache';
}

export interface PassDocument {
  plate: string;
  vehicleLabel: string;
  vehicleType: VehicleType;
  vehicleColor: VehicleColorId;
  shiftDate: string;
  hasStamp: boolean;
  authorizedOccupants: number;
  driverCode: string;
  driverRole: string;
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
  anomalyId: AnomalyId | null;
  duplicateOfIndex: number | null;
  intercomLine: string;
  impatientLine: string;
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
  reason: string;
  carPassed: boolean;
}

export type GameScreen =
  | 'menu'
  | 'briefing'
  | 'playing'
  | 'feedback'
  | 'night_complete'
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
  | 'desk'
  | 'spotlight'
  | 'pass'
  | 'journal'
  | 'xray';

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
  playTimeSec: number;
  save: SaveData;
  checkpoint: MidShiftCheckpoint | null;
  updatedAt: number;
}

export interface SaveProfileMeta {
  unlockedEndings: EndingId[];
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
