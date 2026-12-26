import {
  createDefaultSaveData,
  sanitizeSaveData,
  STORAGE_KEY_V1,
  type CloudSyncAdapter,
  type StorageLike
} from './Storage';
import { createDefaultWorldFlags, sanitizeWorldFlags } from './WorldFlags';
import type {
  AchievementId,
  ActiveDirective,
  AnomalyId,
  CustomDifficultyConfig,
  DifficultyMode,
  GameSettings,
  KeybindAction,
  KeybindMap,
  MidShiftCheckpoint,
  PassedLogEntry,
  SaveData,
  SaveProfileMeta,
  SaveProfileV2,
  SaveSlotData,
  SaveSlotId
} from './types';

export const PROFILE_STORAGE_KEY_V2 = 'kpp9_save_profile_v2';

export const SAVE_SLOT_IDS: SaveSlotId[] = ['slot_1', 'slot_2', 'slot_3'];

const VALID_ACHIEVEMENTS: ReadonlySet<string> = new Set([
  'first_shift',
  'clean_shift',
  'good_samaritan',
  'uv_inspector',
  'echo_hunter',
  'iron_door',
  'mother_saved',
  'detective_full',
  'almanac_master',
  'full_campaign',
  'paranoia_survivor',
  'all_endings'
]);

export const DEFAULT_KEYBINDS: KeybindMap = {
  cam1: 'Digit1',
  cam2: 'Digit2',
  cam3: 'Digit3',
  cam4: 'Digit4',
  cam00: 'Digit0',
  desk: 'KeyE',
  spotlight: 'Space',
  pass: 'KeyP',
  journal: 'KeyJ',
  xray: 'KeyR',
  interrogate: 'KeyQ',
  uv: 'KeyU',
  peephole: 'KeyL'
};

export const KEYBIND_LABELS: Record<KeybindAction, string> = {
  cam1: 'Камера CAM-1 (Въезд)',
  cam2: 'Камера CAM-2 (Лес)',
  cam3: 'Камера CAM-3 (Салон)',
  cam4: 'Камера CAM-4 (Очередь)',
  cam00: 'Секретный канал CAM-00',
  desk: 'К столу / К монитору',
  spotlight: 'Прожектор салона',
  pass: 'Открыть пропуск',
  journal: 'Журнал проехавших',
  xray: 'Рентген-сканер',
  interrogate: 'Допрос / Осциллограф',
  uv: 'УФ-лампа (в пропуске)',
  peephole: 'Глазок двери / Засов'
};

export function createDefaultSettings(): GameSettings {
  return {
    masterVolume: 80,
    ambienceVolume: 75,
    sfxVolume: 85,
    voiceVolume: 85,
    radioVoiceEnabled: true,
    crtMode: 'full',
    reducedFlashes: false,
    screenShake: true,
    textSize: 'normal',
    typingSpeed: 'normal',
    keybinds: { ...DEFAULT_KEYBINDS }
  };
}

export function createDefaultCustomDifficulty(): CustomDifficultyConfig {
  return {
    maxLives: 2,
    patienceMultiplier: 1.0,
    heatMultiplier: 1.0,
    fuseMultiplier: 1.0,
    deceptiveDialogue: false,
    ironman: false
  };
}

export function createEmptySlot(slotId: SaveSlotId): SaveSlotData {
  const num = slotId === 'slot_1' ? 1 : slotId === 'slot_2' ? 2 : 3;
  return {
    slotId,
    occupied: false,
    label: `Слот ${num}`,
    difficulty: 'standard',
    customDifficulty: createDefaultCustomDifficulty(),
    ironman: false,
    ngPlus: false,
    playTimeSec: 0,
    worldFlags: createDefaultWorldFlags(),
    save: createDefaultSaveData(),
    checkpoint: null,
    updatedAt: 0
  };
}

export function createDefaultMeta(): SaveProfileMeta {
  return {
    unlockedEndings: [],
    unlockedAchievements: [],
    discoveredAnomalies: [],
    anomalyCatchCounts: {},
    dailyCompletedDate: '',
    dailyBestAccuracy: 0,
    endlessBestStreak: 0
  };
}

export function createDefaultProfile(): SaveProfileV2 {
  return {
    version: 2,
    activeSlotId: 'slot_1',
    slots: {
      slot_1: createEmptySlot('slot_1'),
      slot_2: createEmptySlot('slot_2'),
      slot_3: createEmptySlot('slot_3')
    },
    settings: createDefaultSettings(),
    meta: createDefaultMeta(),
    updatedAt: 0
  };
}

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  return Math.round(clamp(val, min, max, fallback));
}

export function sanitizeSettings(raw: Partial<GameSettings> | null | undefined): GameSettings {
  const base = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return base;

  const keybinds: KeybindMap = { ...DEFAULT_KEYBINDS };
  if (raw.keybinds && typeof raw.keybinds === 'object') {
    for (const action of Object.keys(DEFAULT_KEYBINDS) as KeybindAction[]) {
      const candidate = (raw.keybinds as Partial<Record<KeybindAction, unknown>>)[action];
      if (typeof candidate === 'string' && /^[A-Za-z0-9]{1,20}$/.test(candidate)) {
        keybinds[action] = candidate;
      }
    }
  }

  return {
    masterVolume: clampInt(raw.masterVolume, 0, 100, base.masterVolume),
    ambienceVolume: clampInt(raw.ambienceVolume, 0, 100, base.ambienceVolume),
    sfxVolume: clampInt(raw.sfxVolume, 0, 100, base.sfxVolume),
    voiceVolume: clampInt(raw.voiceVolume, 0, 100, base.voiceVolume),
    radioVoiceEnabled:
      typeof raw.radioVoiceEnabled === 'boolean' ? raw.radioVoiceEnabled : base.radioVoiceEnabled,
    crtMode:
      raw.crtMode === 'off' || raw.crtMode === 'soft' || raw.crtMode === 'full'
        ? raw.crtMode
        : base.crtMode,
    reducedFlashes: raw.reducedFlashes === true,
    screenShake: typeof raw.screenShake === 'boolean' ? raw.screenShake : base.screenShake,
    textSize: raw.textSize === 'large' ? 'large' : 'normal',
    typingSpeed:
      raw.typingSpeed === 'fast' || raw.typingSpeed === 'instant' ? raw.typingSpeed : 'normal',
    keybinds
  };
}

export function sanitizeCustomDifficulty(
  raw: Partial<CustomDifficultyConfig> | null | undefined
): CustomDifficultyConfig {
  const base = createDefaultCustomDifficulty();
  if (!raw || typeof raw !== 'object') return base;
  const livesRaw = clampInt(raw.maxLives, 1, 3, base.maxLives);
  const maxLives = (livesRaw === 1 ? 1 : livesRaw === 3 ? 3 : 2) as 1 | 2 | 3;
  return {
    maxLives,
    patienceMultiplier: Number(clamp(raw.patienceMultiplier, 0.65, 1.5, base.patienceMultiplier).toFixed(2)),
    heatMultiplier: Number(clamp(raw.heatMultiplier, 0.65, 1.4, base.heatMultiplier).toFixed(2)),
    fuseMultiplier: Number(clamp(raw.fuseMultiplier, 0.65, 1.5, base.fuseMultiplier).toFixed(2)),
    deceptiveDialogue: raw.deceptiveDialogue === true,
    ironman: raw.ironman === true
  };
}

function sanitizeDifficultyMode(raw: unknown): DifficultyMode {
  if (raw === 'story' || raw === 'standard' || raw === 'paranoia' || raw === 'custom') {
    return raw;
  }
  return 'standard';
}

function sanitizeCheckpoint(raw: unknown): MidShiftCheckpoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<MidShiftCheckpoint>;
  const mode =
    r.mode === 'prologue' || r.mode === 'daily' || r.mode === 'endless' ? r.mode : 'story';
  if (typeof r.seed !== 'number' || !Number.isFinite(r.seed)) return null;
  const nightNumber = clampInt(r.nightNumber, 0, 14, 1);
  const currentCarIndex = clampInt(r.currentCarIndex, 0, 500, 0);
  const lives = clampInt(r.lives, 1, 5, 2);

  const passedLog: PassedLogEntry[] = Array.isArray(r.passedLog)
    ? r.passedLog
        .filter(
          (item): item is PassedLogEntry =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.plate === 'string' &&
            typeof item.vehicleLabel === 'string' &&
            typeof item.timeLabel === 'string' &&
            typeof item.carIndex === 'number'
        )
        .map((item) => ({
          carIndex: Math.max(0, Math.floor(item.carIndex)),
          plate: item.plate.slice(0, 24),
          vehicleLabel: item.vehicleLabel.slice(0, 48),
          timeLabel: item.timeLabel.slice(0, 12)
        }))
    : [];

  const ns = (r.nightStats && typeof r.nightStats === 'object' ? r.nightStats : {}) as Partial<
    MidShiftCheckpoint['nightStats']
  >;
  const nightStats = {
    checked: clampInt(ns.checked, 0, 1000, 0),
    correct: clampInt(ns.correct, 0, 1000, 0),
    mistakes: clampInt(ns.mistakes, 0, 1000, 0),
    earnedCredits: clampInt(ns.earnedCredits, -10000, 100000, 0),
    perfectBonus: clampInt(ns.perfectBonus, 0, 10000, 0)
  };

  let activeDirective: ActiveDirective | null = null;
  if (r.activeDirective && typeof r.activeDirective === 'object') {
    const d = r.activeDirective;
    if (
      typeof d.id === 'string' &&
      (d.effect === 'headlights_exempt' || d.effect === 'ban_color' || d.effect === 'xray_bounty') &&
      typeof d.stickyTitle === 'string' &&
      typeof d.stickyText === 'string'
    ) {
      activeDirective = {
        id: d.id,
        effect: d.effect,
        targetColor: d.targetColor,
        bonusCredits: typeof d.bonusCredits === 'number' ? Math.max(0, Math.floor(d.bonusCredits)) : undefined,
        stickyTitle: d.stickyTitle.slice(0, 64),
        stickyText: d.stickyText.slice(0, 180),
        failReason: typeof d.failReason === 'string' ? d.failReason.slice(0, 220) : undefined
      };
    }
  }

  const breachedAnomalies = Array.isArray(r.breachedAnomalies)
    ? (r.breachedAnomalies.filter((id): id is AnomalyId => typeof id === 'string') as AnomalyId[])
    : [];

  return {
    mode,
    nightNumber,
    seed: Math.floor(r.seed),
    dailyDateKey:
      typeof r.dailyDateKey === 'string' && /^\d{8}$/.test(r.dailyDateKey)
        ? r.dailyDateKey
        : undefined,
    currentCarIndex,
    lives,
    passedLog,
    nightStats,
    gridLoad: clampInt(r.gridLoad, 0, 100, 0),
    fuseTripped: r.fuseTripped === true,
    activeDirective,
    breachCount: clampInt(r.breachCount, 0, 50, 0),
    breachedAnomalies,
    coolantActive: r.coolantActive === true,
    reserveBatteryActive: r.reserveBatteryActive === true,
    continueUsedThisShift: r.continueUsedThisShift === true,
    endlessStreak: clampInt(r.endlessStreak, 0, 10000, 0),
    endlessCurrentCar: r.endlessCurrentCar && typeof r.endlessCurrentCar === 'object' ? r.endlessCurrentCar : null,
    savedAt: clampInt(r.savedAt, 0, Number.MAX_SAFE_INTEGER, Date.now())
  };
}

function sanitizeSlot(slotId: SaveSlotId, raw: Partial<SaveSlotData> | null | undefined): SaveSlotData {
  const empty = createEmptySlot(slotId);
  if (!raw || typeof raw !== 'object') return empty;
  const save = sanitizeSaveData(raw.save);
  const difficulty = sanitizeDifficultyMode(raw.difficulty ?? save.difficulty);
  const customDifficulty = sanitizeCustomDifficulty(raw.customDifficulty);
  const checkpoint = sanitizeCheckpoint(raw.checkpoint);
  const hasProgress =
    raw.occupied === true ||
    save.unlockedNight > 1 ||
    save.completedNights.length > 0 ||
    save.totalChecked > 0 ||
    save.credits > 0 ||
    checkpoint !== null;

  return {
    slotId,
    occupied: hasProgress,
    label: typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim().slice(0, 28) : empty.label,
    difficulty,
    customDifficulty,
    ironman: raw.ironman === true || (difficulty === 'custom' && customDifficulty.ironman),
    ngPlus: raw.ngPlus === true,
    playTimeSec: clampInt(raw.playTimeSec, 0, 3600000, 0),
    worldFlags: sanitizeWorldFlags(raw.worldFlags),
    save: { ...save, difficulty },
    checkpoint,
    updatedAt: clampInt(raw.updatedAt, 0, Number.MAX_SAFE_INTEGER, save.updatedAt)
  };
}

function mergeMetaFromSlots(
  rawMeta: Partial<SaveProfileMeta> | null | undefined,
  slots: Record<SaveSlotId, SaveSlotData>
): SaveProfileMeta {
  const dummySave = sanitizeSaveData({
    unlockedEndings: rawMeta?.unlockedEndings,
    discoveredAnomalies: rawMeta?.discoveredAnomalies,
    anomalyCatchCounts: rawMeta?.anomalyCatchCounts,
    dailyCompletedDate: rawMeta?.dailyCompletedDate,
    dailyBestAccuracy: rawMeta?.dailyBestAccuracy,
    endlessBestStreak: rawMeta?.endlessBestStreak
  });

  const endings = new Set(dummySave.unlockedEndings);
  const anomalies = new Set(dummySave.discoveredAnomalies);
  const achievements = new Set<AchievementId>(
    Array.isArray(rawMeta?.unlockedAchievements)
      ? rawMeta.unlockedAchievements.filter(
          (a): a is AchievementId => typeof a === 'string' && VALID_ACHIEVEMENTS.has(a as AchievementId)
        )
      : []
  );
  const counts: Partial<Record<AnomalyId, number>> = { ...dummySave.anomalyCatchCounts };
  let dailyCompletedDate = dummySave.dailyCompletedDate;
  let dailyBestAccuracy = dummySave.dailyBestAccuracy;
  let endlessBestStreak = dummySave.endlessBestStreak;

  for (const sid of SAVE_SLOT_IDS) {
    const s = slots[sid].save;
    s.unlockedEndings.forEach((e) => endings.add(e));
    s.discoveredAnomalies.forEach((a) => anomalies.add(a));
    for (const [k, v] of Object.entries(s.anomalyCatchCounts)) {
      const aid = k as AnomalyId;
      if (typeof v === 'number' && v > (counts[aid] ?? 0)) {
        counts[aid] = v;
      }
    }
    if (s.dailyCompletedDate > dailyCompletedDate) {
      dailyCompletedDate = s.dailyCompletedDate;
      dailyBestAccuracy = s.dailyBestAccuracy;
    } else if (s.dailyCompletedDate === dailyCompletedDate && s.dailyBestAccuracy > dailyBestAccuracy) {
      dailyBestAccuracy = s.dailyBestAccuracy;
    }
    if (s.endlessBestStreak > endlessBestStreak) {
      endlessBestStreak = s.endlessBestStreak;
    }
  }

  return {
    unlockedEndings: Array.from(endings),
    unlockedAchievements: Array.from(achievements),
    discoveredAnomalies: Array.from(anomalies),
    anomalyCatchCounts: counts,
    dailyCompletedDate,
    dailyBestAccuracy,
    endlessBestStreak
  };
}

export function sanitizeProfile(raw: Partial<SaveProfileV2> | null | undefined): SaveProfileV2 {
  const base = createDefaultProfile();
  if (!raw || typeof raw !== 'object') return base;

  const activeSlotId: SaveSlotId =
    raw.activeSlotId === 'slot_2' || raw.activeSlotId === 'slot_3' ? raw.activeSlotId : 'slot_1';
  const rawSlots = (raw.slots && typeof raw.slots === 'object' ? raw.slots : {}) as Partial<
    Record<SaveSlotId, Partial<SaveSlotData>>
  >;
  const slots: Record<SaveSlotId, SaveSlotData> = {
    slot_1: sanitizeSlot('slot_1', rawSlots.slot_1),
    slot_2: sanitizeSlot('slot_2', rawSlots.slot_2),
    slot_3: sanitizeSlot('slot_3', rawSlots.slot_3)
  };
  const settings = sanitizeSettings(raw.settings);
  const meta = mergeMetaFromSlots(raw.meta, slots);

  return {
    version: 2,
    activeSlotId,
    slots,
    settings,
    meta,
    updatedAt: clampInt(raw.updatedAt, 0, Number.MAX_SAFE_INTEGER, 0)
  };
}

function getBrowserLocalStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch (error) {
    console.warn('[KPP9:SaveManager] localStorage unavailable:', error);
    return null;
  }
  return null;
}

export function formatPlayTime(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (hours > 0) {
    return `${hours}ч ${String(minutes).padStart(2, '0')}м`;
  }
  const secs = safe % 60;
  return `${minutes}м ${String(secs).padStart(2, '0')}с`;
}

export function formatKeyCodeLabel(code: string): string {
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Key')) return code.slice(3);
  if (code === 'Space') return 'ПРОБЕЛ';
  if (code === 'Escape') return 'ESC';
  if (code === 'Enter') return 'ENTER';
  return code.toUpperCase();
}

export class SaveManager {
  private readonly backend: StorageLike | null;
  private readonly cloud: CloudSyncAdapter | null;

  constructor(backend?: StorageLike | null, cloud?: CloudSyncAdapter | null) {
    this.backend = backend === undefined ? getBrowserLocalStorage() : backend;
    this.cloud = cloud ?? null;
  }

  loadProfile(): SaveProfileV2 {
    if (!this.backend) {
      return createDefaultProfile();
    }
    try {
      const rawV2 = this.backend.getItem(PROFILE_STORAGE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<SaveProfileV2>;
        return sanitizeProfile(parsed);
      }
      // Seamless migration from legacy v1 single save into slot_1
      const rawV1 = this.backend.getItem(STORAGE_KEY_V1);
      if (rawV1) {
        const legacy = sanitizeSaveData(JSON.parse(rawV1) as Partial<SaveData>);
        const profile = createDefaultProfile();
        const hasLegacyProgress =
          legacy.unlockedNight > 1 ||
          legacy.completedNights.length > 0 ||
          legacy.totalChecked > 0 ||
          legacy.credits > 0 ||
          legacy.discoveredAnomalies.length > 0;
        profile.slots.slot_1 = {
          ...profile.slots.slot_1,
          occupied: hasLegacyProgress,
          difficulty: legacy.difficulty,
          save: legacy,
          updatedAt: legacy.updatedAt || Date.now()
        };
        profile.meta = mergeMetaFromSlots(undefined, profile.slots);
        profile.updatedAt = Date.now();
        this.saveProfile(profile);
        return profile;
      }
    } catch (error) {
      console.warn('[KPP9:SaveManager] Failed to load profile, falling back to defaults:', error);
      return createDefaultProfile();
    }
    return createDefaultProfile();
  }

  saveProfile(profile: SaveProfileV2): SaveProfileV2 {
    const clean = sanitizeProfile({ ...profile, updatedAt: Date.now() });
    if (this.backend) {
      try {
        this.backend.setItem(PROFILE_STORAGE_KEY_V2, JSON.stringify(clean));
        // Mirror active slot's SaveData to v1 key for legacy Yandex cloud compatibility
        const activeSave = clean.slots[clean.activeSlotId].save;
        this.backend.setItem(STORAGE_KEY_V1, JSON.stringify(activeSave));
      } catch (error) {
        console.warn('[KPP9:SaveManager] Failed to persist profile to localStorage:', error);
      }
    }
    if (this.cloud) {
      const activeSave = clean.slots[clean.activeSlotId].save;
      void this.cloud.saveCloudData(activeSave).catch((error: unknown) => {
        console.warn('[KPP9:SaveManager] Cloud save failed:', error);
      });
    }
    return clean;
  }

  exportProfileJson(profile: SaveProfileV2): string {
    return JSON.stringify(sanitizeProfile(profile), null, 2);
  }

  importProfileJson(rawJson: string): SaveProfileV2 | null {
    try {
      const parsed = JSON.parse(rawJson) as Partial<SaveProfileV2>;
      if (!parsed || typeof parsed !== 'object') return null;
      // Accept either full v2 profile or legacy v1 SaveData object
      if (parsed.version === 2 && parsed.slots && typeof parsed.slots === 'object') {
        const clean = sanitizeProfile(parsed);
        return this.saveProfile(clean);
      }
      if ('unlockedNight' in parsed || 'completedNights' in parsed || 'credits' in parsed) {
        const current = this.loadProfile();
        const legacy = sanitizeSaveData(parsed as Partial<SaveData>);
        current.slots[current.activeSlotId] = {
          ...current.slots[current.activeSlotId],
          occupied: true,
          difficulty: legacy.difficulty,
          save: legacy,
          checkpoint: null,
          updatedAt: Date.now()
        };
        return this.saveProfile(current);
      }
      return null;
    } catch (error) {
      console.warn('[KPP9:SaveManager] Rejected invalid profile JSON import:', error);
      return null;
    }
  }
}
