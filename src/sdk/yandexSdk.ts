import type { CloudSyncAdapter } from '../engine/Storage';
import type { SaveData } from '../engine/types';

interface YandexPlayer {
  getData(): Promise<Record<string, unknown>>;
  setData(data: Record<string, unknown>, flush?: boolean): Promise<void>;
}

interface YandexAdv {
  showFullscreenAdv(options: {
    callbacks: {
      onOpen?: () => void;
      onClose?: (wasShown: boolean) => void;
      onError?: (error: unknown) => void;
    };
  }): void;
  showRewardedVideo(options: {
    callbacks: {
      onOpen?: () => void;
      onRewarded?: () => void;
      onClose?: () => void;
      onError?: (error: unknown) => void;
    };
  }): void;
}

interface YandexSdkInstance {
  adv?: YandexAdv;
  features?: {
    LoadingAPI?: { ready(): void };
    GameplayAPI?: { start(): void; stop(): void };
  };
  getPlayer?(options?: { scopes?: boolean }): Promise<YandexPlayer>;
}

interface YandexGamesGlobal {
  init(): Promise<YandexSdkInstance>;
}

declare global {
  interface Window {
    YaGames?: YandexGamesGlobal;
  }
}

export interface AdCallbacks {
  onOpen?: () => void;
  onClose?: () => void;
  onRewarded?: () => void;
}

export class YandexSdkBridge implements CloudSyncAdapter {
  private ysdk: YandexSdkInstance | null = null;
  private player: YandexPlayer | null = null;
  private initialized = false;
  private gameplayActive = false;

  get isMock(): boolean {
    return this.ysdk === null;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (typeof window === 'undefined' || !window.YaGames) {
      return;
    }

    try {
      this.ysdk = await window.YaGames.init();
      if (this.ysdk.getPlayer) {
        try {
          this.player = await this.ysdk.getPlayer({ scopes: false });
        } catch {
          this.player = null;
        }
      }
    } catch {
      this.ysdk = null;
    }
  }

  ready(): void {
    try {
      this.ysdk?.features?.LoadingAPI?.ready();
    } catch {
      // Safe fallback
    }
  }

  gameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      this.ysdk?.features?.GameplayAPI?.start();
    } catch {
      // Safe fallback
    }
  }

  gameplayStop(): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      this.ysdk?.features?.GameplayAPI?.stop();
    } catch {
      // Safe fallback
    }
  }

  showFullscreenAdv(callbacks: AdCallbacks = {}): Promise<void> {
    return new Promise((resolve) => {
      if (!this.ysdk?.adv) {
        callbacks.onOpen?.();
        callbacks.onClose?.();
        resolve();
        return;
      }

      let finished = false;
      const done = (): void => {
        if (finished) return;
        finished = true;
        callbacks.onClose?.();
        resolve();
      };

      try {
        this.ysdk.adv.showFullscreenAdv({
          callbacks: {
            onOpen: () => callbacks.onOpen?.(),
            onClose: () => done(),
            onError: () => done()
          }
        });
      } catch {
        done();
      }
    });
  }

  showRewardedVideo(callbacks: AdCallbacks = {}): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.ysdk?.adv) {
        callbacks.onOpen?.();
        callbacks.onRewarded?.();
        callbacks.onClose?.();
        resolve(true);
        return;
      }

      let rewarded = false;
      let finished = false;
      const done = (): void => {
        if (finished) return;
        finished = true;
        callbacks.onClose?.();
        resolve(rewarded);
      };

      try {
        this.ysdk.adv.showRewardedVideo({
          callbacks: {
            onOpen: () => callbacks.onOpen?.(),
            onRewarded: () => {
              rewarded = true;
              callbacks.onRewarded?.();
            },
            onClose: () => done(),
            onError: () => done()
          }
        });
      } catch {
        done();
      }
    });
  }

  private cloudSaveChain: Promise<void> = Promise.resolve();

  saveCloudData(data: SaveData): Promise<void> {
    const snapshot = JSON.parse(JSON.stringify(data)) as Record<string, unknown>;
    this.cloudSaveChain = this.cloudSaveChain
      .catch(() => {})
      .then(async () => {
        if (!this.player) return;
        await this.player.setData(snapshot, true);
      });
    return this.cloudSaveChain;
  }

  async loadCloudData(): Promise<Partial<SaveData> | null> {
    if (!this.player) return null;
    const raw = await this.player.getData();
    return raw as Partial<SaveData>;
  }
}
