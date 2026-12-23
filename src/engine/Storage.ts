import type { AnomalyId, DifficultyMode, EndingId, SaveData } from './types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface CloudSyncAdapter {
  saveCloudData(data: SaveData): Promise<void>;
  loadCloudData(): Promise<Partial<SaveData> | null>;
}

const STORAGE_KEY = 'kpp9_night_shift_save_v1';

const VALID_ENDINGS: ReadonlySet<string> = new Set([
  'perfect_protocol',
  'cold_observer',
  'narrow_escape',
  'paranoia_master'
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
  'radio_static'
]);

export function createDefaultSaveData(): SaveData {
  return {
    unlockedNight: 1,
    completedNights: [],
    unlockedEndings: [],
    discoveredAnomalies: [],
    endlessBestStreak: 0,
    totalChecked: 0,
    totalCorrect: 0,
    bestAccuracy: 0,
    muted: false,
    difficulty: 'standard'
  };
}

function getBrowserLocalStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeSaveData(raw: Partial<SaveData> | null | undefined): SaveData {
  const base = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const unlockedNight =
    typeof raw.unlockedNight === 'number' && Number.isFinite(raw.unlockedNight)
      ? Math.min(5, Math.max(1, Math.floor(raw.unlockedNight)))
      : 1;

  const completedNights = Array.isArray(raw.completedNights)
    ? Array.from(
        new Set(
          raw.completedNights.filter(
            (n): n is number =>
              typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5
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

  const endlessBestStreak =
    typeof raw.endlessBestStreak === 'number' && Number.isFinite(raw.endlessBestStreak)
      ? Math.max(0, Math.floor(raw.endlessBestStreak))
      : 0;

  const totalChecked =
    typeof raw.totalChecked === 'number' && raw.totalChecked >= 0
      ? Math.floor(raw.totalChecked)
      : 0;

  const totalCorrect =
    typeof raw.totalCorrect === 'number' && raw.totalCorrect >= 0
      ? Math.min(totalChecked, Math.floor(raw.totalCorrect))
      : 0;

  const bestAccuracy =
    typeof raw.bestAccuracy === 'number' && raw.bestAccuracy >= 0
      ? Math.min(100, Math.round(raw.bestAccuracy))
      : 0;

  const difficulty: DifficultyMode = raw.difficulty === 'paranoia' ? 'paranoia' : 'standard';

  return {
    unlockedNight,
    completedNights,
    unlockedEndings,
    discoveredAnomalies,
    endlessBestStreak,
    totalChecked,
    totalCorrect,
    bestAccuracy,
    muted: Boolean(raw.muted),
    difficulty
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
    } catch {
      return createDefaultSaveData();
    }
  }

  save(data: SaveData): SaveData {
    const clean = sanitizeSaveData(data);
    if (this.backend) {
      try {
        this.backend.setItem(STORAGE_KEY, JSON.stringify(clean));
      } catch {
        // Ignore storage quota or sandbox restrictions gracefully
      }
    }
    if (this.cloud) {
      void this.cloud.saveCloudData(clean).catch(() => {});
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
      const merged: SaveData = {
        unlockedNight: Math.max(local.unlockedNight, remote.unlockedNight),
        completedNights: Array.from(
          new Set([...local.completedNights, ...remote.completedNights])
        ).sort((a, b) => a - b),
        unlockedEndings: Array.from(
          new Set([...local.unlockedEndings, ...remote.unlockedEndings])
        ),
        discoveredAnomalies: Array.from(
          new Set([...local.discoveredAnomalies, ...remote.discoveredAnomalies])
        ),
        endlessBestStreak: Math.max(local.endlessBestStreak, remote.endlessBestStreak),
        totalChecked: Math.max(local.totalChecked, remote.totalChecked),
        totalCorrect: Math.max(local.totalCorrect, remote.totalCorrect),
        bestAccuracy: Math.max(local.bestAccuracy, remote.bestAccuracy),
        muted: local.muted,
        difficulty: local.difficulty
      };
      return this.save(merged);
    } catch {
      return local;
    }
  }
}
