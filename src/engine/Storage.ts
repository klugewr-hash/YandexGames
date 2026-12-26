import type { AnomalyId, ConsumableId, DifficultyMode, EndingId, SaveData, UpgradeId } from './types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface CloudSyncAdapter {
  saveCloudData(data: SaveData): Promise<void>;
  loadCloudData(): Promise<Partial<SaveData> | null>;
}

export const STORAGE_KEY_V1 = 'kpp9_night_shift_save_v1';
const STORAGE_KEY = STORAGE_KEY_V1;

const VALID_ENDINGS: ReadonlySet<string> = new Set([
  'perfect_protocol',
  'witness',
  'last_barrier',
  'escape_fog',
  'cold_observer',
  'paranoia_master',
  'narrow_escape'
]);

const VALID_ANOMALIES: ReadonlySet<string> = new Set([
  'plate_mismatch',
  'missing_stamp',
  'expired_date',
  'car_mismatch',
  'headlights_off',
  'handprint_glass',
  'duplicate_car',
  'forest_eyes',
  'extra_passenger',
  'empty_driver_seat',
  'distorted_driver',
  'radio_static',
  'bone_anomaly',
  'trunk_entity',
  'undercarriage_device',
  'uv_forged_stamp',
  'voice_loop_echo',
  'interrogation_lie_route',
  'interrogation_lie_cargo',
  'blinkless_stare',
  'heartbeat_zero',
  'photo_mismatch',
  'clock_desync_pass',
  'wrong_reflection_mirror',
  'queue_ghost_skip',
  'wrong_weather_car',
  'mimic_known_npc',
  'camera_feed_loop',
  'booth_knock_mimic',
  'self_pass_doppelganger'
]);

const VALID_UPGRADES: ReadonlySet<string> = new Set([
  'cooler',
  'thermos',
  'scanner',
  'stabilizer',
  'uv_booster',
  'osc_digital',
  'heavy_bolt'
]);

const VALID_CONSUMABLES: ConsumableId[] = [
  'spare_fuse',
  'coolant_cartridge',
  'clarity_pills',
  'reserve_battery'
];

export const MAX_STORY_NIGHT = 14;

export function createDefaultSaveData(): SaveData {
  return {
    unlockedNight: 1,
    completedNights: [],
    unlockedEndings: [],
    discoveredAnomalies: [],
    anomalyCatchCounts: {},
    credits: 0,
    upgrades: [],
    consumables: {
      spare_fuse: 0,
      coolant_cartridge: 0,
      clarity_pills: 0,
      reserve_battery: 0
    },
    dailyCompletedDate: '',
    dailyBestAccuracy: 0,
    endlessBestStreak: 0,
    totalChecked: 0,
    totalCorrect: 0,
    bestAccuracy: 0,
    muted: false,
    difficulty: 'standard',
    updatedAt: 0
  };
}

function getBrowserLocalStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch (error) {
    console.warn('[KPP9:Storage] localStorage unavailable:', error);
    return null;
  }
  return null;
}

export function sanitizeSaveData(raw: Partial<SaveData> | null | undefined): SaveData {
  const base = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const unlockedNight =
    typeof raw.unlockedNight === 'number' && Number.isFinite(raw.unlockedNight)
      ? Math.min(MAX_STORY_NIGHT, Math.max(1, Math.floor(raw.unlockedNight)))
      : 1;

  const completedNights = Array.isArray(raw.completedNights)
    ? Array.from(
        new Set(
          raw.completedNights.filter(
            (n): n is number =>
              typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_STORY_NIGHT
          )
        )
      ).sort((a, b) => a - b)
    : [];

  const unlockedEndings = Array.isArray(raw.unlockedEndings)
    ? (Array.from(
        new Set(
          raw.unlockedEndings.filter(
            (id): id is EndingId => typeof id === 'string' && VALID_ENDINGS.has(id)
          )
        )
      ) as EndingId[])
    : [];

  const discoveredAnomalies = Array.isArray(raw.discoveredAnomalies)
    ? (Array.from(
        new Set(
          raw.discoveredAnomalies.filter(
            (id): id is AnomalyId => typeof id === 'string' && VALID_ANOMALIES.has(id)
          )
        )
      ) as AnomalyId[])
    : [];

  const anomalyCatchCounts: Partial<Record<AnomalyId, number>> = {};
  if (raw.anomalyCatchCounts && typeof raw.anomalyCatchCounts === 'object') {
    for (const [key, val] of Object.entries(raw.anomalyCatchCounts)) {
      if (VALID_ANOMALIES.has(key) && typeof val === 'number' && Number.isFinite(val) && val > 0) {
        anomalyCatchCounts[key as AnomalyId] = Math.floor(val);
      }
    }
  }

  const credits =
    typeof raw.credits === 'number' && Number.isFinite(raw.credits)
      ? Math.max(0, Math.floor(raw.credits))
      : 0;

  const upgrades = Array.isArray(raw.upgrades)
    ? (Array.from(
        new Set(
          raw.upgrades.filter(
            (id): id is UpgradeId => typeof id === 'string' && VALID_UPGRADES.has(id)
          )
        )
      ) as UpgradeId[])
    : [];

  const consumables: Record<ConsumableId, number> = {
    spare_fuse: 0,
    coolant_cartridge: 0,
    clarity_pills: 0,
    reserve_battery: 0
  };
  if (raw.consumables && typeof raw.consumables === 'object') {
    for (const cid of VALID_CONSUMABLES) {
      const v = (raw.consumables as Partial<Record<ConsumableId, unknown>>)[cid];
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        consumables[cid] = Math.min(3, Math.floor(v));
      }
    }
  }

  const dailyCompletedDate =
    typeof raw.dailyCompletedDate === 'string' && /^\d{8}$/.test(raw.dailyCompletedDate)
      ? raw.dailyCompletedDate
      : '';

  const dailyBestAccuracy =
    typeof raw.dailyBestAccuracy === 'number' &&
    Number.isFinite(raw.dailyBestAccuracy) &&
    raw.dailyBestAccuracy >= 0
      ? Math.min(100, Math.round(raw.dailyBestAccuracy))
      : 0;

  const endlessBestStreak =
    typeof raw.endlessBestStreak === 'number' && Number.isFinite(raw.endlessBestStreak)
      ? Math.max(0, Math.floor(raw.endlessBestStreak))
      : 0;

  const totalChecked =
    typeof raw.totalChecked === 'number' && Number.isFinite(raw.totalChecked) && raw.totalChecked >= 0
      ? Math.floor(raw.totalChecked)
      : 0;

  const totalCorrect =
    typeof raw.totalCorrect === 'number' && Number.isFinite(raw.totalCorrect) && raw.totalCorrect >= 0
      ? Math.min(totalChecked, Math.floor(raw.totalCorrect))
      : 0;

  const bestAccuracy =
    typeof raw.bestAccuracy === 'number' && Number.isFinite(raw.bestAccuracy) && raw.bestAccuracy >= 0
      ? Math.min(100, Math.round(raw.bestAccuracy))
      : 0;

  const difficulty: DifficultyMode =
    raw.difficulty === 'story' ||
    raw.difficulty === 'standard' ||
    raw.difficulty === 'paranoia' ||
    raw.difficulty === 'custom'
      ? raw.difficulty
      : 'standard';

  const updatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt >= 0
      ? Math.floor(raw.updatedAt)
      : 0;

  return {
    unlockedNight,
    completedNights,
    unlockedEndings,
    discoveredAnomalies,
    anomalyCatchCounts,
    credits,
    upgrades,
    consumables,
    dailyCompletedDate,
    dailyBestAccuracy,
    endlessBestStreak,
    totalChecked,
    totalCorrect,
    bestAccuracy,
    muted: raw.muted === true,
    difficulty,
    updatedAt
  };
}

export class GameStorage {
  private readonly backend: StorageLike | null;
  private readonly cloud: CloudSyncAdapter | null;

  constructor(backend?: StorageLike | null, cloud?: CloudSyncAdapter | null) {
    this.backend = backend === undefined ? getBrowserLocalStorage() : backend;
    this.cloud = cloud ?? null;
  }

  load(): SaveData {
    if (!this.backend) {
      return createDefaultSaveData();
    }
    try {
      const raw = this.backend.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSaveData();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return sanitizeSaveData(parsed);
    } catch (error) {
      console.warn('[KPP9:Storage] Failed to parse local save, using defaults:', error);
      return createDefaultSaveData();
    }
  }

  save(data: SaveData): SaveData {
    const clean = sanitizeSaveData({ ...data, updatedAt: Date.now() });
    if (this.backend) {
      try {
        this.backend.setItem(STORAGE_KEY, JSON.stringify(clean));
      } catch (error) {
        console.warn('[KPP9:Storage] Failed to persist local save:', error);
      }
    }
    if (this.cloud) {
      void this.cloud.saveCloudData(clean).catch((error: unknown) => {
        console.warn('[KPP9:Storage] Cloud save failed:', error);
      });
    }
    return clean;
  }

  async syncFromCloud(): Promise<SaveData> {
    const local = this.load();
    if (!this.cloud) return local;
    try {
      const remoteRaw = await this.cloud.loadCloudData();
      if (!remoteRaw) return local;
      const remote = sanitizeSaveData(remoteRaw);
      // Newest whole save wins so spending credits on one device cannot be duplicated by another.
      if (remote.updatedAt > local.updatedAt) {
        if (this.backend) {
          try {
            this.backend.setItem(STORAGE_KEY, JSON.stringify(remote));
          } catch (error) {
            console.warn('[KPP9:Storage] Failed to cache remote save locally:', error);
          }
        }
        return remote;
      }
      if (local.updatedAt > remote.updatedAt) {
        void this.cloud.saveCloudData(local).catch((error: unknown) => {
          console.warn('[KPP9:Storage] Failed to push newer local save to cloud:', error);
        });
        return local;
      }
      return local;
    } catch (error) {
      console.warn('[KPP9:Storage] Cloud sync failed, keeping local save:', error);
      return local;
    }
  }
}
