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
  | 'radio_static';

export type AnomalyCategory =
  | 'document'
  | 'vehicle'
  | 'log'
  | 'environment'
  | 'cabin'
  | 'equipment';

export type VisualFlag =
  | 'headlights_off'
  | 'handprint_glass'
  | 'forest_eyes'
  | 'extra_passenger'
  | 'empty_driver_seat'
  | 'distorted_driver'
  | 'radio_static';

export type HighlightZone =
  | 'pass'
  | 'scene'
  | 'windshield'
  | 'journal'
  | 'forest'
  | 'spotlight'
  | 'radio';

export type CameraId = 'cam1' | 'cam2' | 'cam3';
export type GameMode = 'story' | 'endless';
export type DifficultyMode = 'standard' | 'paranoia';
export type TensionLevel = 'calm' | 'impatient' | 'critical';
export type EndingId =
  | 'perfect_protocol'
  | 'cold_observer'
  | 'narrow_escape'
  | 'paranoia_master';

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

export interface PassDocument {
  plate: string;
  vehicleLabel: string;
  vehicleType: VehicleType;
  vehicleColor: VehicleColorId;
  shiftDate: string;
  hasStamp: boolean;
  authorizedOccupants: number;
  driverCode: string;
}

export type DriverVisualState = 'normal' | 'empty' | 'distorted';

export interface CarEncounter {
  index: number;
  id: string;
  plate: string;
  vehicle: VehicleInfo;
  pass: PassDocument;
  headlightsOn: boolean;
  handprintOnGlass: boolean;
  forestEyes: boolean;
  extraPassenger: boolean;
  driverState: DriverVisualState;
  radioStatic: boolean;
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
  | 'victory';

export type PauseReason = 'user' | 'blur' | 'ad';

export interface FeedbackState {
  correct: boolean;
  decision: PlayerDecision;
  actionAnimation: 'barrier_up' | 'gate_close' | 'error_flash';
  headline: string;
  reason: string;
  carIndex: number;
}

export interface ActiveHint {
  text: string;
  zone: HighlightZone | null;
}

export interface NightStats {
  checked: number;
  correct: number;
  mistakes: number;
}

export interface SaveData {
  unlockedNight: number;
  completedNights: number[];
  unlockedEndings: EndingId[];
  discoveredAnomalies: AnomalyId[];
  endlessBestStreak: number;
  totalChecked: number;
  totalCorrect: number;
  bestAccuracy: number;
  muted: boolean;
  difficulty: DifficultyMode;
}
