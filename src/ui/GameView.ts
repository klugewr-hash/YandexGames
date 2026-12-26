import barracksBgUrl from '../assets/biomes/barracks_morning.webp?inline';
import biomeAshUrl from '../assets/biomes/biome_ash.webp?inline';
import biomeBlackoutUrl from '../assets/biomes/biome_blackout.webp?inline';
import biomeFogUrl from '../assets/biomes/biome_fog.webp?inline';
import biomeSnowUrl from '../assets/biomes/biome_snow.webp?inline';
import biomeStormUrl from '../assets/biomes/biome_storm.webp?inline';
import forestBgUrl from '../assets/kpp9_pixel_forest_bg.webp?inline';
import menuBgUrl from '../assets/kpp9_pixel_menu_bg.webp?inline';
import windowBgUrl from '../assets/kpp9_pixel_cam_bg.webp?inline';
import { ACHIEVEMENTS } from '../engine/Achievements';
import { CORKBOARD, NIGHTS, computeShiftClockTime, getBiomeConfig } from '../engine/NightGenerator';
import { SAVE_SLOT_IDS, createDefaultCustomDifficulty } from '../engine/SaveManager';
import type { GameSnapshot } from '../engine/GameState';
import type {
  AnomalyId,
  CameraId,
  ConsumableId,
  CrtMode,
  CustomDifficultyConfig,
  DifficultyMode,
  EndingId,
  GameSettings,
  InterrogationTopic,
  KeybindAction,
  SaveSlotId,
  TextSizeMode,
  TypingSpeedMode,
  UpgradeId,
  WeatherBiome,
  WorkspaceView
} from '../engine/types';
import { renderArchiveMarkup, type ArchiveTab } from './ArchiveModal';
import { renderBarracksMarkup } from './BarracksView';
import {
  renderCorkboardMarkup,
  type CorkboardActFilter,
  type CorkboardTab
} from './CorkboardModal';
import { renderGuardDeskMarkup, renderXRayWorkspaceMarkup } from './DeskRenderer';
import { renderInterrogationMarkup } from './DialoguePanel';
import { renderDossierMarkup } from './DossierModal';
import { renderEndingViewMarkup } from './EndingView';
import { renderJournalMarkup } from './JournalModal';
import {
  renderExitConfirmMarkup,
  renderExitedScreenMarkup,
  renderMainMenuMarkup
} from './MainMenuView';
import { attachLightDismissFallback, renderPassDocumentMarkup } from './PassModal';
import { renderPeepholeMarkup } from './PeepholeModal';
import { renderSaveSlotsMarkup } from './SaveSlotsModal';
import { renderCheckpointScene } from './SceneRenderer';
import { renderSettingsMarkup, type SettingsTab } from './SettingsModal';
import { renderShopMarkup } from './ShopModal';

const BIOME_BG_MAP: Record<WeatherBiome, string> = {
  rain: windowBgUrl,
  fog: biomeFogUrl,
  storm: biomeStormUrl,
  snow: biomeSnowUrl,
  ash: biomeAshUrl,
  blackout: biomeBlackoutUrl
};

export interface GameViewCallbacks {
  onStartNight(nightNumber: number): void;
  onResumeCheckpoint(): void;
  onStartDaily(): void;
  onStartEndless(): void;
  onConfirmBriefing(): void;
  onCallNextCar(): void;
  onSetWorkspaceView(view: WorkspaceView): void;
  onTriggerXRay(): void;
  onResetFuse(): void;
  onAnswerDispatch(): void;
  onRejectDispatch(): void;
  onTogglePeephole(open: boolean): void;
  onToggleDoorBolt(): void;
  onUseClarityPills(): void;
  onSwitchCamera(camera: CameraId): void;
  onToggleSpotlight(): void;
  onTogglePass(open: boolean): void;
  onToggleUv(): void;
  onToggleInterrogation(open: boolean): void;
  onAskInterrogation(topic: InterrogationTopic): void;
  onToggleJournal(open: boolean): void;
  onToggleDossier(open: boolean): void;
  onToggleShop(open: boolean): void;
  onEnterBarracks(): void;
  onToggleCorkboard(open: boolean): void;
  onToggleArchive(open: boolean): void;
  onStartNewGamePlus(): void;
  onOpenWriteOffEnding(): void;
  onPlayTape(tapeId: string, transcript: string): void;
  onPayMotherFund(): void;
  onToggleSlots(open: boolean): void;
  onSelectSlot(slotId: SaveSlotId): void;
  onStartNewInSlot(
    slotId: SaveSlotId,
    difficulty: DifficultyMode,
    custom: CustomDifficultyConfig,
    ironman: boolean,
    includePrologue: boolean,
    ngPlus: boolean
  ): void;
  onDeleteSlot(slotId: SaveSlotId): void;
  onExportSave(): string;
  onImportSave(rawJson: string): boolean;
  onToggleSettings(open: boolean): void;
  onUpdateSettings(partial: Partial<GameSettings>): void;
  onResetSettings(): void;
  onTestAudio(channel: 'sfx' | 'voice'): void;
  onToggleExitConfirm(open: boolean): void;
  onConfirmExitGame(): void;
  onReturnFromExit(): void;
  onBuyUpgrade(id: UpgradeId): void;
  onBuyConsumable(id: ConsumableId): void;
  onSetDifficulty(difficulty: DifficultyMode): void;
  onDecision(decision: 'allow' | 'deny'): void;
  onAdvanceFeedback(): void;
  onRequestHint(): void;
  onToggleMute(): void;
  onToggleRadioVoice(): void;
  onPauseToggle(open: boolean): void;
  onSaveAndExitToMenu(): void;
  onRestartNight(): void;
  onRewardContinue(): void;
  onNextNight(): void;
  onGoToMenu(): void;
}

const CAMERA_TITLES: Record<CameraId, string> = {
  cam1: 'CAM-01 · ВЪЕЗД КПП-9 [REC]',
  cam2: 'CAM-02 · ОБОЧИНА / ЛЕС [REC]',
  cam3: 'CAM-03 · ЗУМ САЛОНА [REC]',
  cam4: 'CAM-04 · ОЧЕРЕДЬ ШОССЕ [REC]',
  cam00: 'CAM-00 · ВНЕШНИЙ ОБЗОР БУДКИ [REC]'
};

const CAMERA_OSD_LABELS: Record<CameraId, string> = {
  cam1: 'REC · CAM-01',
  cam2: 'REC · CAM-02',
  cam3: 'REC · CAM-03',
  cam4: 'REC · CAM-04',
  cam00: 'REC · CAM-00'
};

export class GameView {
  private readonly root: HTMLElement;
  private readonly callbacks: GameViewCallbacks;
  private passDialog!: HTMLDialogElement;
  private peepholeDialog!: HTMLDialogElement;
  private interrogateDialog!: HTMLDialogElement;
  private journalDialog!: HTMLDialogElement;
  private pauseDialog!: HTMLDialogElement;
  private dossierDialog!: HTMLDialogElement;
  private shopDialog!: HTMLDialogElement;
  private corkboardDialog!: HTMLDialogElement;
  private archiveDialog!: HTMLDialogElement;
  private slotsDialog!: HTMLDialogElement;
  private settingsDialog!: HTMLDialogElement;
  private exitDialog!: HTMLDialogElement;
  private importInput!: HTMLInputElement;
  private lastScreen: string | null = null;
  private lastSceneKey: string | null = null;
  private lastDeskKey: string | null = null;
  private lastSubtitleKey: string | null = null;
  private lastSettingsKey: string | null = null;
  private lastSlotsKey: string | null = null;
  private lastCorkboardKey: string | null = null;
  private lastArchiveKey: string | null = null;
  private lastInterrogateKey: string | null = null;
  private lastPeepholeKey: string | null = null;
  private subtitleTimer: number | null = null;
  private rulesCollapsed = false;
  private settingsTab: SettingsTab = 'audio';
  private listeningKeybind: KeybindAction | null = null;
  private corkboardTab: CorkboardTab = 'board';
  private corkboardActFilter: CorkboardActFilter = 'all';
  private archiveTab: ArchiveTab = 'endings';
  private selectedArchiveEndingId: EndingId | null = null;
  private selectedClueId: string | null = null;
  private activeTapeId: string | null = null;
  private newGameSlot: SaveSlotId | null = null;
  private draftDifficulty: DifficultyMode = 'standard';
  private draftCustom: CustomDifficultyConfig = createDefaultCustomDifficulty();
  private draftIronman = false;
  private draftIncludePrologue = true;
  private draftNgPlus = false;
  private confirmDeleteSlot: SaveSlotId | null = null;
  private slotsIoStatus: string | null = null;
  private currentSnapshot: GameSnapshot | null = null;
  private lightningTimer: number | null = null;

  constructor(root: HTMLElement, callbacks: GameViewCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.mountShell();
  }

  isListeningForKeybind(): boolean {
    return this.listeningKeybind !== null;
  }

  private mountShell(): void {
    this.root.innerHTML = `
      <div class="kpp-shell" data-screen="menu">
        <!-- Gameplay Surveillance OS Desktop -->
        <div class="game-layout" id="game-layout">
          <header class="hud-bar">
            <div class="hud-group">
              <span class="os-brand">ОКО-КПП</span>
              <span class="hud-pill hud-night" id="hud-night">НОЧЬ 1/14</span>
              <span class="hud-pill hud-date" id="hud-date">14.11</span>
              <span class="hud-pill hud-clock" id="hud-clock">23:00</span>
              <span class="hud-pill hud-car" id="hud-car">МАШИНА 1/5</span>
              <span class="hud-pill hud-credits" id="hud-credits">0 ₽</span>
              <span class="hud-pill hud-ngplus" id="hud-ngplus" hidden>NG+</span>
              <span class="hud-pill hud-paranoia" id="hud-paranoia" hidden>ПАРАНОЙЯ</span>
            </div>

            <div class="hud-lives" id="hud-lives" aria-label="Жизни смены"></div>

            <div class="hud-actions">
              <button
                type="button"
                class="hud-btn hud-btn-desk"
                id="btn-desk"
                aria-label="Отойти от монитора к столу будки"
              >К столу</button>
              <button
                type="button"
                class="hud-btn"
                id="btn-mute"
                aria-label="Переключить звук"
              >Звук</button>
              <button
                type="button"
                class="hud-btn"
                id="btn-pause"
                aria-label="Пауза"
              >Пауза</button>
            </div>
          </header>

          <!-- Monitor Mode: 3-Column Surveillance OS (Left column collapses to expand camera!) -->
          <main class="booth-grid" id="monitor-workspace">
            <!-- Left Window: Collapsible РЕГЛАМЕНТ -->
            <aside class="os-window rules-tablet" id="rules-tablet" aria-label="Правила ночи">
              <div class="os-titlebar os-titlebar-amber">
                <span class="os-title-text">РЕГЛАМЕНТ</span>
                <button
                  type="button"
                  class="os-collapse-btn"
                  id="btn-rules-collapse"
                  title="Свернуть регламент и расширить камеру"
                  aria-label="Свернуть регламент"
                >‹</button>
              </div>
              <div class="tablet-paper">
                <div class="tablet-header">
                  <span class="tablet-kicker">ДИРЕКТИВА ПОСТА</span>
                  <h2 class="tablet-title" id="rules-title">Правила ночи</h2>
                </div>
                <ul class="rules-list" id="rules-list"></ul>
                <div class="directive-sticky" id="directive-sticky" hidden></div>
              </div>
            </aside>

            <!-- Collapsed Left Edge Arrow Strip -->
            <button
              type="button"
              class="rules-expand-strip"
              id="btn-rules-expand"
              title="Развернуть регламент"
              aria-label="Развернуть регламент"
              hidden
            >
              <span class="rules-expand-arrow">›</span>
              <span class="rules-expand-label">РЕГЛАМЕНТ</span>
            </button>

            <!-- Center Window: Camera Feed + Bottom Task Dock -->
            <section class="window-column" aria-label="Окно камер наблюдения КПП">
              <div class="os-window cam-window-frame">
                <div class="os-titlebar">
                  <span class="os-title-text" id="cam-window-title">CAM-01 · ВЪЕЗД КПП-9 [REC]</span>
                  <div class="cam-tabs" role="tablist" aria-label="Выбор камеры наблюдения">
                    <button
                      type="button"
                      class="cam-tab is-active"
                      id="btn-cam1"
                      data-cam="cam1"
                      role="tab"
                      aria-selected="true"
                    >CAM-1</button>
                    <button
                      type="button"
                      class="cam-tab"
                      id="btn-cam2"
                      data-cam="cam2"
                      role="tab"
                      aria-selected="false"
                    >CAM-2 Лес</button>
                    <button
                      type="button"
                      class="cam-tab"
                      id="btn-cam3"
                      data-cam="cam3"
                      role="tab"
                      aria-selected="false"
                    >CAM-3 Салон</button>
                    <button
                      type="button"
                      class="cam-tab"
                      id="btn-cam4"
                      data-cam="cam4"
                      role="tab"
                      aria-selected="false"
                    >CAM-4 Очередь</button>
                    <button
                      type="button"
                      class="cam-tab is-cam00"
                      id="btn-cam00"
                      data-cam="cam00"
                      role="tab"
                      aria-selected="false"
                      hidden
                    >CAM-00</button>
                  </div>
                </div>
                <div
                  class="kpp-window"
                  id="kpp-window"
                  data-camera="cam1"
                  style="--window-bg: url('${windowBgUrl}'); --forest-bg: url('${forestBgUrl}')"
                >
                  <div class="rain-overlay" aria-hidden="true"></div>
                  <div class="lightning-flash" id="lightning-flash" aria-hidden="true"></div>
                  <div class="scene-host" id="scene-host"></div>
                  <div class="breach-crack-overlay" id="breach-crack-overlay" hidden aria-hidden="true">
                    <svg viewBox="0 0 180 120" fill="none" preserveAspectRatio="none">
                      <path d="M180 4 L148 22 L126 16 L108 38 M148 22 L156 54 L134 72 M156 54 L176 76 M148 22 L176 32" stroke="rgba(255,210,196,0.52)" stroke-width="1.6" />
                      <path d="M180 5 L149 23 L127 17 L109 39 M149 23 L157 55 L135 73" stroke="rgba(166,34,28,0.45)" stroke-width="1" />
                    </svg>
                  </div>
                  <div class="crt-scanlines" aria-hidden="true"></div>
                  <div class="tension-track" id="tension-track" aria-hidden="true">
                    <div class="tension-fill" id="tension-fill"></div>
                  </div>
                  <div class="cam-osd" aria-hidden="true">
                    <span class="cam-osd-left">
                      <span class="rec-square"></span>
                      <span id="cam-osd-left">REC · CAM-01</span>
                    </span>
                    <span class="cam-osd-right" id="cam-osd-right">14.11 · НОЧНОЙ РЕЖИМ</span>
                  </div>
                  <div class="shift-start-overlay" id="shift-start-overlay" hidden></div>
                  <div class="radio-toast" id="radio-toast" hidden></div>
                  <div class="feedback-overlay" id="feedback-overlay" hidden></div>
                </div>
              </div>

              <div class="doc-tray">
                <button
                  type="button"
                  class="pass-preview-btn"
                  id="btn-pass"
                  aria-label="Открыть пропуск"
                >
                  <span class="pass-preview-badge">ПРОПУСК</span>
                  <span class="pass-preview-plate" id="pass-preview-plate">— — —</span>
                  <span class="pass-preview-hint">[ОТКРЫТЬ]</span>
                </button>

                <button
                  type="button"
                  class="interrogate-tray-btn"
                  id="btn-interrogate"
                  aria-label="Уточнить по рации и проверить осциллограф"
                >
                  <span class="interrogate-btn-title">УТОЧНИТЬ</span>
                  <span class="interrogate-btn-key" id="interrogate-badge">Q</span>
                </button>

                <button
                  type="button"
                  class="journal-btn"
                  id="btn-journal"
                  aria-label="Открыть журнал проехавших"
                >
                  <span class="journal-btn-title">ЖУРНАЛ</span>
                  <span class="journal-btn-count" id="journal-count">0</span>
                </button>
              </div>
            </section>

            <!-- Right Window: ПУЛЬТ КПП-9 -->
            <aside class="os-window control-window" aria-label="Пульт дежурного">
              <div class="os-titlebar">
                <span class="os-title-text">ПУЛЬТ КПП-9</span>
              </div>
              <div class="control-console">
                <button
                  type="button"
                  class="console-btn btn-spotlight"
                  id="btn-spotlight"
                  aria-pressed="false"
                >
                  <div class="spotlight-top-row">
                    <span class="spotlight-led" aria-hidden="true"></span>
                    <span class="btn-label-stack">
                      <span class="btn-main-text">ПРОЖЕКТОР</span>
                      <span class="btn-sub-text" id="spotlight-state">ВЫКЛ</span>
                    </span>
                  </div>
                  <div class="heat-track" aria-hidden="true">
                    <div class="heat-fill" id="spotlight-heat-fill"></div>
                  </div>
                </button>

                <button type="button" class="console-btn btn-allow" id="btn-allow">
                  <span class="btn-main-text">ПРОПУСТИТЬ</span>
                  <span class="btn-sub-text">Поднять шлагбаум</span>
                </button>

                <button type="button" class="console-btn btn-deny" id="btn-deny">
                  <span class="btn-main-text">ОТКАЗАТЬ</span>
                  <span class="btn-sub-text">Красный · разворот</span>
                </button>

                <button type="button" class="console-btn btn-hint" id="btn-hint">
                  <span class="btn-main-text">Подсказка по рации</span>
                  <span class="btn-sub-text">Запрос базе</span>
                </button>
              </div>
            </aside>
          </main>

          <!-- Guard Booth Desk / X-Ray View (stepped away from CRT monitor) -->
          <section
            class="desk-workspace"
            id="desk-workspace"
            style="--menu-bg: url('${menuBgUrl}')"
            aria-label="Рабочий стол будки КПП-9"
            hidden
          ></section>
        </div>

        <!-- Full-screen Retro Desk Overlay (Menu / Briefing / Barracks / Night Complete / Game Over / Victory) -->
        <div
          class="screen-overlay"
          id="screen-overlay"
          style="--menu-bg: url('${menuBgUrl}'); --barracks-bg: url('${barracksBgUrl}')"
          hidden
        ></div>

        <!-- Native Modal Dialogs -->
        <dialog id="pass-dialog" class="kpp-dialog pass-dialog" closedby="any" aria-labelledby="pass-dialog-title"></dialog>
        <dialog id="peephole-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="peephole-dialog-title"></dialog>
        <dialog id="interrogate-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="interrogate-dialog-title"></dialog>
        <dialog id="journal-dialog" class="kpp-dialog" closedby="any" aria-labelledby="journal-dialog-title"></dialog>
        <dialog id="pause-dialog" class="kpp-dialog" closedby="any" aria-labelledby="pause-dialog-title"></dialog>
        <dialog id="dossier-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="dossier-dialog-title"></dialog>
        <dialog id="shop-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="shop-dialog-title"></dialog>
        <dialog id="corkboard-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="corkboard-dialog-title"></dialog>
        <dialog id="archive-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="archive-dialog-title"></dialog>
        <dialog id="slots-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="slots-dialog-title"></dialog>
        <dialog id="settings-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="settings-dialog-title"></dialog>
        <dialog id="exit-dialog" class="kpp-dialog" closedby="any" aria-labelledby="exit-dialog-title"></dialog>
        <input type="file" id="import-save-input" accept="application/json,.json" hidden />
      </div>
    `;

    this.passDialog = this.root.querySelector('#pass-dialog') as HTMLDialogElement;
    this.peepholeDialog = this.root.querySelector('#peephole-dialog') as HTMLDialogElement;
    this.interrogateDialog = this.root.querySelector('#interrogate-dialog') as HTMLDialogElement;
    this.journalDialog = this.root.querySelector('#journal-dialog') as HTMLDialogElement;
    this.pauseDialog = this.root.querySelector('#pause-dialog') as HTMLDialogElement;
    this.dossierDialog = this.root.querySelector('#dossier-dialog') as HTMLDialogElement;
    this.shopDialog = this.root.querySelector('#shop-dialog') as HTMLDialogElement;
    this.corkboardDialog = this.root.querySelector('#corkboard-dialog') as HTMLDialogElement;
    this.archiveDialog = this.root.querySelector('#archive-dialog') as HTMLDialogElement;
    this.slotsDialog = this.root.querySelector('#slots-dialog') as HTMLDialogElement;
    this.settingsDialog = this.root.querySelector('#settings-dialog') as HTMLDialogElement;
    this.exitDialog = this.root.querySelector('#exit-dialog') as HTMLDialogElement;
    this.importInput = this.root.querySelector('#import-save-input') as HTMLInputElement;

    attachLightDismissFallback(this.passDialog);
    attachLightDismissFallback(this.peepholeDialog);
    attachLightDismissFallback(this.interrogateDialog);
    attachLightDismissFallback(this.journalDialog);
    attachLightDismissFallback(this.pauseDialog);
    attachLightDismissFallback(this.dossierDialog);
    attachLightDismissFallback(this.shopDialog);
    attachLightDismissFallback(this.corkboardDialog);
    attachLightDismissFallback(this.archiveDialog);
    attachLightDismissFallback(this.slotsDialog);
    attachLightDismissFallback(this.settingsDialog);
    attachLightDismissFallback(this.exitDialog);

    this.bindEvents();
  }

  private toggleRulesCollapsed(collapsed: boolean): void {
    this.rulesCollapsed = collapsed;
    const monitorEl = this.root.querySelector('#monitor-workspace') as HTMLElement | null;
    const tabletEl = this.root.querySelector('#rules-tablet') as HTMLElement | null;
    const expandBtn = this.root.querySelector('#btn-rules-expand') as HTMLElement | null;
    if (monitorEl) {
      monitorEl.classList.toggle('is-rules-collapsed', collapsed);
    }
    if (tabletEl) {
      tabletEl.hidden = collapsed;
    }
    if (expandBtn) {
      expandBtn.hidden = !collapsed;
    }
  }

  private bindEvents(): void {
    this.root.querySelector('#btn-rules-collapse')?.addEventListener('click', () => {
      this.toggleRulesCollapsed(true);
    });
    this.root.querySelector('#btn-rules-expand')?.addEventListener('click', () => {
      this.toggleRulesCollapsed(false);
    });
    this.root.querySelector('#btn-desk')?.addEventListener('click', () => {
      const nextView =
        this.currentSnapshot?.workspaceView === 'monitor' ? 'desk' : 'monitor';
      this.callbacks.onSetWorkspaceView(nextView);
    });
    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.callbacks.onToggleMute();
    });
    this.root.querySelector('#btn-pause')?.addEventListener('click', () => {
      this.callbacks.onPauseToggle(true);
    });
    this.root.querySelectorAll<HTMLButtonElement>('.cam-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cam = btn.dataset.cam as CameraId | undefined;
        if (cam) this.callbacks.onSwitchCamera(cam);
      });
    });
    this.root.querySelector('#btn-spotlight')?.addEventListener('click', () => {
      this.callbacks.onToggleSpotlight();
    });
    this.root.querySelector('#btn-pass')?.addEventListener('click', () => {
      const open = !(this.currentSnapshot?.passOpen ?? false);
      this.callbacks.onTogglePass(open);
    });
    this.root.querySelector('#btn-interrogate')?.addEventListener('click', () => {
      const open = !(this.currentSnapshot?.interrogation.open ?? false);
      this.callbacks.onToggleInterrogation(open);
    });
    this.root.querySelector('#btn-journal')?.addEventListener('click', () => {
      const open = !(this.currentSnapshot?.journalOpen ?? false);
      this.callbacks.onToggleJournal(open);
    });
    this.root.querySelector('#btn-allow')?.addEventListener('click', () => {
      this.callbacks.onDecision('allow');
    });
    this.root.querySelector('#btn-deny')?.addEventListener('click', () => {
      this.callbacks.onDecision('deny');
    });
    this.root.querySelector('#btn-hint')?.addEventListener('click', () => {
      this.callbacks.onRequestHint();
    });

    this.root.querySelector('#shift-start-overlay')?.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest<HTMLElement>('[data-action]')?.dataset.action;
      if (action === 'call-next-car') {
        this.callbacks.onCallNextCar();
      } else if (action === 'switch-cam4') {
        this.callbacks.onSwitchCamera('cam4');
      } else if (action === 'go-desk') {
        this.callbacks.onSetWorkspaceView('desk');
      }
    });

    this.root.querySelector('#desk-workspace')?.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest<HTMLElement>('[data-action]')?.dataset.action;
      if (action === 'return-monitor') {
        this.callbacks.onSetWorkspaceView('monitor');
      } else if (action === 'go-desk') {
        this.callbacks.onSetWorkspaceView('desk');
      } else if (action === 'open-xray') {
        this.callbacks.onSetWorkspaceView('xray');
      } else if (action === 'trigger-xray') {
        this.callbacks.onTriggerXRay();
      } else if (action === 'reset-fuse') {
        this.callbacks.onResetFuse();
      } else if (action === 'answer-dispatch') {
        this.callbacks.onAnswerDispatch();
      } else if (action === 'reject-dispatch') {
        this.callbacks.onRejectDispatch();
      } else if (action === 'open-peephole') {
        this.callbacks.onTogglePeephole(true);
      } else if (action === 'call-next-car') {
        this.callbacks.onCallNextCar();
      } else if (action === 'open-shop') {
        this.callbacks.onToggleShop(true);
      }
    });

    this.peepholeDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest<HTMLElement>('[data-action]')?.dataset.action;
      if (action === 'close-peephole') {
        this.callbacks.onTogglePeephole(false);
      } else if (action === 'toggle-door-bolt') {
        this.callbacks.onToggleDoorBolt();
      }
    });
    this.peepholeDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.doorKnock.peepholeOpen) {
        this.callbacks.onTogglePeephole(false);
      }
    });

    this.passDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'toggle-uv') {
        this.callbacks.onToggleUv();
      } else if (btn.dataset.action === 'close-pass') {
        this.callbacks.onTogglePass(false);
      }
    });
    this.passDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.passOpen) {
        this.callbacks.onTogglePass(false);
      }
    });

    this.interrogateDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'close-interrogate') {
        this.callbacks.onToggleInterrogation(false);
      } else if (btn.dataset.action === 'ask-question') {
        const topic = btn.dataset.topic as InterrogationTopic | undefined;
        if (topic) {
          this.callbacks.onAskInterrogation(topic);
        }
      }
    });
    this.interrogateDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.interrogation.open) {
        this.callbacks.onToggleInterrogation(false);
      }
    });

    this.journalDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-action="close-journal"]')) {
        this.callbacks.onToggleJournal(false);
      }
    });
    this.journalDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.journalOpen) {
        this.callbacks.onToggleJournal(false);
      }
    });

    this.dossierDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-action="close-dossier"]')) {
        this.callbacks.onToggleDossier(false);
      }
    });
    this.dossierDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.dossierOpen) {
        this.callbacks.onToggleDossier(false);
      }
    });

    this.shopDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'close-shop') {
        this.callbacks.onToggleShop(false);
      } else if (btn.dataset.action === 'buy-upgrade') {
        const upgradeId = btn.dataset.upgrade as UpgradeId | undefined;
        if (upgradeId) this.callbacks.onBuyUpgrade(upgradeId);
      } else if (btn.dataset.action === 'buy-consumable') {
        const consumableId = btn.dataset.consumable as ConsumableId | undefined;
        if (consumableId) this.callbacks.onBuyConsumable(consumableId);
      }
    });
    this.shopDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.shopOpen) {
        this.callbacks.onToggleShop(false);
      }
    });

    this.corkboardDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'close-corkboard') {
        this.callbacks.onToggleCorkboard(false);
      } else if (action === 'cork-tab') {
        const tab = btn.dataset.tab as CorkboardTab | undefined;
        if (tab === 'board' || tab === 'tapes' || tab === 'roster') {
          this.corkboardTab = tab;
          this.lastCorkboardKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      } else if (action === 'cork-act-filter') {
        const act = btn.dataset.act as CorkboardActFilter | undefined;
        if (act === 'all' || act === 'act1' || act === 'act2' || act === 'act3') {
          this.corkboardActFilter = act;
          this.lastCorkboardKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      } else if (action === 'cork-select-clue') {
        const clueId = btn.dataset.clueId;
        if (clueId) {
          this.selectedClueId = clueId;
          this.lastCorkboardKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      } else if (action === 'cork-play-tape') {
        const tapeId = btn.dataset.tapeId;
        if (tapeId) {
          const tape = CORKBOARD.tapes.find((t) => t.id === tapeId);
          if (tape) {
            this.activeTapeId = tape.id;
            this.lastCorkboardKey = null;
            this.callbacks.onPlayTape(tape.id, tape.transcript);
            if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
          }
        }
      }
    });
    this.corkboardDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.corkboardOpen) {
        this.callbacks.onToggleCorkboard(false);
      }
    });

    this.archiveDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'close-archive') {
        this.callbacks.onToggleArchive(false);
      } else if (action === 'archive-tab') {
        const tab = btn.dataset.tab as ArchiveTab | undefined;
        if (tab === 'endings' || tab === 'achievements') {
          this.archiveTab = tab;
          this.lastArchiveKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      } else if (action === 'archive-select-ending') {
        const endingId = btn.dataset.endingId as EndingId | undefined;
        if (endingId) {
          this.selectedArchiveEndingId = endingId;
          this.lastArchiveKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      }
    });
    this.archiveDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.archiveOpen) {
        this.callbacks.onToggleArchive(false);
      }
    });

    this.pauseDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest<HTMLElement>('[data-action]')?.dataset.action;
      if (action === 'resume-pause') {
        this.callbacks.onPauseToggle(false);
      } else if (action === 'open-settings-modal') {
        this.settingsTab = 'audio';
        this.listeningKeybind = null;
        this.callbacks.onToggleSettings(true);
      } else if (action === 'save-and-exit') {
        this.callbacks.onPauseToggle(false);
        this.callbacks.onSaveAndExitToMenu();
      }
    });
    this.pauseDialog.addEventListener('close', () => {
      if (
        this.currentSnapshot?.paused &&
        this.currentSnapshot.pauseReasons.includes('user') &&
        !this.currentSnapshot.settingsOpen
      ) {
        this.callbacks.onPauseToggle(false);
      }
    });

    // Save Slots & New Game Difficulty Modal
    this.slotsDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const slotId = btn.dataset.slot as SaveSlotId | undefined;

      if (action === 'close-slots') {
        this.newGameSlot = null;
        this.confirmDeleteSlot = null;
        this.slotsIoStatus = null;
        this.callbacks.onToggleSlots(false);
      } else if (action === 'slots-load' && slotId) {
        this.newGameSlot = null;
        this.confirmDeleteSlot = null;
        this.slotsIoStatus = null;
        const targetSlot = this.currentSnapshot?.profile.slots[slotId];
        this.callbacks.onSelectSlot(slotId);
        this.callbacks.onToggleSlots(false);
        if (targetSlot?.checkpoint) {
          this.callbacks.onResumeCheckpoint();
        } else if (targetSlot) {
          this.callbacks.onStartNight(targetSlot.save.unlockedNight);
        }
      } else if (action === 'slots-pick-new-slot' && slotId) {
        this.newGameSlot = slotId;
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'slots-open-new' && slotId) {
        this.newGameSlot = slotId;
        this.confirmDeleteSlot = null;
        this.slotsIoStatus = null;
        this.draftDifficulty = 'standard';
        this.draftCustom = createDefaultCustomDifficulty();
        this.draftIronman = false;
        this.draftNgPlus = false;
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'slots-cancel-new') {
        this.newGameSlot = null;
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'slots-set-diff') {
        const diff = btn.dataset.difficulty as DifficultyMode | undefined;
        if (diff === 'story' || diff === 'standard' || diff === 'paranoia' || diff === 'custom') {
          this.draftDifficulty = diff;
          this.lastSlotsKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      } else if (action === 'slots-confirm-new' && slotId) {
        this.newGameSlot = null;
        this.confirmDeleteSlot = null;
        this.slotsIoStatus = null;
        this.callbacks.onStartNewInSlot(
          slotId,
          this.draftDifficulty,
          { ...this.draftCustom, ironman: this.draftIronman },
          this.draftIronman,
          this.draftIncludePrologue,
          this.draftNgPlus
        );
      } else if (action === 'slots-delete-ask' && slotId) {
        this.confirmDeleteSlot = slotId;
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'slots-delete-cancel') {
        this.confirmDeleteSlot = null;
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'slots-delete-confirm' && slotId) {
        this.confirmDeleteSlot = null;
        this.slotsIoStatus = 'Слот очищен.';
        this.lastSlotsKey = null;
        this.callbacks.onDeleteSlot(slotId);
      } else if (action === 'slots-export') {
        const json = this.callbacks.onExportSave();
        try {
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'kpp9_save_backup.json';
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          this.slotsIoStatus = 'Файл сохранения экспортирован (kpp9_save_backup.json).';
        } catch (error) {
          console.warn('[KPP9:GameView] Save export failed:', error);
          this.slotsIoStatus = 'Не удалось скачать файл в этом браузере.';
        }
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'slots-import') {
        this.importInput.value = '';
        this.importInput.click();
      } else if (action === 'start-daily') {
        this.newGameSlot = null;
        this.callbacks.onToggleSlots(false);
        this.callbacks.onStartDaily();
      } else if (action === 'start-endless') {
        this.newGameSlot = null;
        this.callbacks.onToggleSlots(false);
        this.callbacks.onStartEndless();
      } else if (action === 'open-archive') {
        this.newGameSlot = null;
        this.archiveTab = 'endings';
        this.lastArchiveKey = null;
        this.callbacks.onToggleArchive(true);
      } else if (action === 'open-dossier') {
        this.newGameSlot = null;
        this.callbacks.onToggleDossier(true);
      } else if (action === 'open-shop') {
        this.newGameSlot = null;
        this.callbacks.onToggleShop(true);
      }
    });

    this.slotsDialog.addEventListener('input', (event) => {
      const input = event.target as HTMLInputElement | null;
      if (!input) return;
      const field = input.dataset.customField;
      if (field === 'maxLives') {
        const val = Number(input.value);
        this.draftCustom.maxLives = (val === 1 ? 1 : val === 3 ? 3 : 2) as 1 | 2 | 3;
        const strong = input.closest('label')?.querySelector('strong');
        if (strong) strong.textContent = String(this.draftCustom.maxLives);
      } else if (field === 'patienceMultiplier' || field === 'heatMultiplier' || field === 'fuseMultiplier') {
        const pct = Number(input.value);
        this.draftCustom[field] = Number((pct / 100).toFixed(2));
        const strong = input.closest('label')?.querySelector('strong');
        if (strong) strong.textContent = `${pct}%`;
      }
    });

    this.slotsDialog.addEventListener('change', (event) => {
      const input = event.target as HTMLInputElement | null;
      if (!input) return;
      if (input.dataset.customField === 'deceptiveDialogue') {
        this.draftCustom.deceptiveDialogue = input.checked;
      } else if (input.dataset.action === 'slots-toggle-ironman') {
        this.draftIronman = input.checked;
      } else if (input.dataset.action === 'slots-toggle-prologue') {
        this.draftIncludePrologue = input.checked;
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (input.dataset.action === 'slots-toggle-ngplus') {
        this.draftNgPlus = input.checked;
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      }
    });

    this.slotsDialog.addEventListener('close', () => {
      this.newGameSlot = null;
      this.confirmDeleteSlot = null;
      this.slotsIoStatus = null;
      if (this.currentSnapshot?.slotsOpen) {
        this.callbacks.onToggleSlots(false);
      }
    });

    this.importInput.addEventListener('change', () => {
      const file = this.importInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const ok = this.callbacks.onImportSave(text);
        this.slotsIoStatus = ok
          ? 'Сохранение загружено из файла.'
          : 'Ошибка: файл повреждён или не подходит для КПП-9.';
        this.lastSlotsKey = null;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      };
      reader.readAsText(file);
    });

    // Tabbed Settings Modal
    this.settingsDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === 'close-settings-modal') {
        this.listeningKeybind = null;
        this.callbacks.onToggleSettings(false);
      } else if (action === 'settings-tab') {
        const tab = btn.dataset.tab as SettingsTab | undefined;
        if (tab === 'audio' || tab === 'visual' || tab === 'controls') {
          this.settingsTab = tab;
          this.listeningKeybind = null;
          this.lastSettingsKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      } else if (action === 'settings-crt') {
        const val = btn.dataset.value as CrtMode | undefined;
        if (val === 'off' || val === 'soft' || val === 'full') {
          this.callbacks.onUpdateSettings({ crtMode: val });
        }
      } else if (action === 'settings-text-size') {
        const val = btn.dataset.value as TextSizeMode | undefined;
        if (val === 'normal' || val === 'large') {
          this.callbacks.onUpdateSettings({ textSize: val });
        }
      } else if (action === 'settings-typing') {
        const val = btn.dataset.value as TypingSpeedMode | undefined;
        if (val === 'normal' || val === 'fast' || val === 'instant') {
          this.callbacks.onUpdateSettings({ typingSpeed: val });
        }
      } else if (action === 'settings-test-sfx') {
        this.callbacks.onTestAudio('sfx');
      } else if (action === 'settings-test-voice') {
        this.callbacks.onTestAudio('voice');
      } else if (action === 'settings-rebind') {
        const kb = btn.dataset.keybind as KeybindAction | undefined;
        if (kb) {
          this.listeningKeybind = this.listeningKeybind === kb ? null : kb;
          this.lastSettingsKey = null;
          if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
        }
      } else if (action === 'settings-reset') {
        this.listeningKeybind = null;
        this.lastSettingsKey = null;
        this.callbacks.onResetSettings();
      }
    });

    this.settingsDialog.addEventListener('input', (event) => {
      const input = event.target as HTMLInputElement | null;
      if (!input) return;
      const key = input.dataset.settingRange as
        | 'masterVolume'
        | 'ambienceVolume'
        | 'sfxVolume'
        | 'voiceVolume'
        | undefined;
      if (key) {
        const val = Number(input.value);
        const strong = input.closest('label')?.querySelector('strong');
        if (strong) strong.textContent = `${val}%`;
        this.callbacks.onUpdateSettings({ [key]: val });
      }
    });

    this.settingsDialog.addEventListener('change', (event) => {
      const input = event.target as HTMLInputElement | null;
      if (!input) return;
      const toggle = input.dataset.settingToggle;
      if (toggle === 'soundOn') {
        const shouldMute = !input.checked;
        if (shouldMute !== (this.currentSnapshot?.save.muted ?? false)) {
          this.callbacks.onToggleMute();
        }
      } else if (toggle === 'radioVoiceEnabled') {
        this.callbacks.onUpdateSettings({ radioVoiceEnabled: input.checked });
      } else if (toggle === 'reducedFlashes') {
        this.callbacks.onUpdateSettings({ reducedFlashes: input.checked });
      } else if (toggle === 'screenShake') {
        this.callbacks.onUpdateSettings({ screenShake: input.checked });
      }
    });

    this.settingsDialog.addEventListener('close', () => {
      this.listeningKeybind = null;
      if (this.currentSnapshot?.settingsOpen) {
        this.callbacks.onToggleSettings(false);
      }
    });

    window.addEventListener('keydown', (event) => {
      if (!this.listeningKeybind || !this.currentSnapshot?.settingsOpen) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') {
        this.listeningKeybind = null;
        this.lastSettingsKey = null;
        this.syncDialogs(this.currentSnapshot);
        return;
      }
      if (
        event.code === 'ShiftLeft' ||
        event.code === 'ShiftRight' ||
        event.code === 'ControlLeft' ||
        event.code === 'ControlRight' ||
        event.code === 'AltLeft' ||
        event.code === 'AltRight' ||
        event.code === 'MetaLeft' ||
        event.code === 'MetaRight'
      ) {
        return;
      }
      const action = this.listeningKeybind;
      this.listeningKeybind = null;
      this.lastSettingsKey = null;
      this.callbacks.onUpdateSettings({
        keybinds: {
          ...this.currentSnapshot.settings.keybinds,
          [action]: event.code
        }
      });
    }, true);

    // Exit Confirmation Dialog
    this.exitDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest<HTMLElement>('[data-action]')?.dataset.action;
      if (action === 'confirm-exit') {
        this.callbacks.onConfirmExitGame();
      } else if (action === 'cancel-exit') {
        this.callbacks.onToggleExitConfirm(false);
      }
    });
    this.exitDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.exitConfirmOpen) {
        this.callbacks.onToggleExitConfirm(false);
      }
    });

    this.root.querySelector('#feedback-overlay')?.addEventListener('click', () => {
      this.callbacks.onAdvanceFeedback();
    });

    this.root.querySelector('#screen-overlay')?.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'menu-new-game') {
        const snap = this.currentSnapshot;
        const firstEmpty = snap
          ? SAVE_SLOT_IDS.find((id) => !snap.profile.slots[id].occupied)
          : undefined;
        this.newGameSlot = firstEmpty ?? snap?.activeSlotId ?? 'slot_1';
        this.confirmDeleteSlot = null;
        this.slotsIoStatus = null;
        this.draftDifficulty = 'standard';
        this.draftCustom = createDefaultCustomDifficulty();
        this.draftIronman = false;
        this.lastSlotsKey = null;
        this.callbacks.onToggleSlots(true);
      } else if (action === 'menu-load-game' || action === 'open-slots') {
        this.newGameSlot = null;
        this.confirmDeleteSlot = null;
        this.slotsIoStatus = null;
        this.lastSlotsKey = null;
        this.callbacks.onToggleSlots(true);
      } else if (action === 'start-night') {
        const night = Number(btn.dataset.night ?? '1');
        this.callbacks.onStartNight(night);
      } else if (action === 'resume-checkpoint') {
        this.callbacks.onResumeCheckpoint();
      } else if (action === 'start-daily') {
        this.callbacks.onStartDaily();
      } else if (action === 'start-endless') {
        this.callbacks.onStartEndless();
      } else if (action === 'enter-barracks') {
        this.callbacks.onEnterBarracks();
      } else if (action === 'open-corkboard') {
        this.corkboardTab = 'board';
        this.lastCorkboardKey = null;
        this.callbacks.onToggleCorkboard(true);
      } else if (action === 'open-archive') {
        this.archiveTab = 'endings';
        this.lastArchiveKey = null;
        this.callbacks.onToggleArchive(true);
      } else if (action === 'start-ng-plus') {
        this.callbacks.onStartNewGamePlus();
      } else if (action === 'open-writeoff-ending') {
        this.callbacks.onOpenWriteOffEnding();
      } else if (action === 'pay-mother-fund') {
        this.callbacks.onPayMotherFund();
      } else if (action === 'use-clarity-pills') {
        this.callbacks.onUseClarityPills();
      } else if (action === 'open-settings-modal') {
        this.settingsTab = 'audio';
        this.listeningKeybind = null;
        this.callbacks.onToggleSettings(true);
      } else if (action === 'ask-exit') {
        this.callbacks.onToggleExitConfirm(true);
      } else if (action === 'return-from-exit') {
        this.callbacks.onReturnFromExit();
      } else if (action === 'open-dossier') {
        this.callbacks.onToggleDossier(true);
      } else if (action === 'open-shop') {
        this.callbacks.onToggleShop(true);
      } else if (action === 'set-difficulty') {
        const diff = btn.dataset.difficulty as DifficultyMode | undefined;
        if (diff === 'story' || diff === 'standard' || diff === 'paranoia' || diff === 'custom') {
          this.callbacks.onSetDifficulty(diff);
        }
      } else if (action === 'confirm-briefing') {
        this.callbacks.onConfirmBriefing();
      } else if (action === 'restart-night') {
        this.callbacks.onRestartNight();
      } else if (action === 'reward-continue') {
        this.callbacks.onRewardContinue();
      } else if (action === 'next-night') {
        this.callbacks.onNextNight();
      } else if (action === 'go-menu') {
        this.callbacks.onGoToMenu();
      }
    });
  }

  triggerLightningFlash(): void {
    const el = this.root.querySelector('#lightning-flash');
    if (!el) return;
    el.classList.remove('is-flashing');
    void (el as HTMLElement).offsetWidth;
    el.classList.add('is-flashing');
    if (this.lightningTimer !== null) {
      window.clearTimeout(this.lightningTimer);
    }
    this.lightningTimer = window.setTimeout(() => {
      el.classList.remove('is-flashing');
      this.lightningTimer = null;
    }, 360);
  }

  render(snapshot: GameSnapshot): void {
    this.currentSnapshot = snapshot;
    const shell = this.root.querySelector('.kpp-shell') as HTMLElement;
    shell.dataset.screen = snapshot.screen;
    shell.dataset.crt = snapshot.settings.crtMode;
    shell.dataset.reducedFlashes = String(snapshot.settings.reducedFlashes);
    shell.dataset.shake = String(snapshot.settings.screenShake);
    shell.dataset.textSize = snapshot.settings.textSize;
    shell.classList.toggle(
      'is-error-flash',
      snapshot.screen === 'feedback' && snapshot.feedback?.correct === false
    );

    const isGameplay = snapshot.screen === 'playing' || snapshot.screen === 'feedback';
    const overlay = this.root.querySelector('#screen-overlay') as HTMLElement;
    const layout = this.root.querySelector('#game-layout') as HTMLElement;

    layout.toggleAttribute('hidden', !isGameplay);
    overlay.toggleAttribute('hidden', isGameplay);

    if (isGameplay) {
      this.renderGameplay(snapshot);
    } else {
      this.lastSceneKey = null;
      this.lastDeskKey = null;
      this.clearSubtitleTimer();
      this.lastSubtitleKey = null;
      this.closeGameplayDialogs();
      this.renderOverlay(snapshot, overlay);
    }

    this.syncDialogs(snapshot);
    this.lastScreen = snapshot.screen;
  }

  private clearSubtitleTimer(): void {
    if (this.subtitleTimer !== null) {
      window.clearInterval(this.subtitleTimer);
      this.subtitleTimer = null;
    }
  }

  private updateRadioSubtitle(
    el: HTMLElement,
    key: string,
    toastClass: string,
    tagClass: string,
    tagText: string,
    fullText: string,
    animateTypewriter: boolean
  ): void {
    el.hidden = false;
    el.className = toastClass;

    if (key === this.lastSubtitleKey) {
      return;
    }
    this.lastSubtitleKey = key;
    this.clearSubtitleTimer();

    el.innerHTML = `<span class="radio-tag ${tagClass}">${tagText}</span><span class="radio-msg-text"></span>`;
    const msgSpan = el.querySelector('.radio-msg-text') as HTMLElement | null;
    if (!msgSpan) return;

    const speed = this.currentSnapshot?.settings.typingSpeed ?? 'normal';
    if (!animateTypewriter || speed === 'instant') {
      msgSpan.textContent = fullText;
      return;
    }

    const delayMs = speed === 'fast' ? 10 : 24;
    let idx = 0;
    msgSpan.textContent = '';
    msgSpan.classList.add('is-typing');
    this.subtitleTimer = window.setInterval(() => {
      idx += 1;
      msgSpan.textContent = fullText.slice(0, idx);
      if (idx >= fullText.length) {
        this.clearSubtitleTimer();
        msgSpan.classList.remove('is-typing');
      }
    }, delayMs);
  }

  private renderGameplay(snapshot: GameSnapshot): void {
    const hudNight = this.root.querySelector('#hud-night')!;
    const hudDate = this.root.querySelector('#hud-date')!;
    const hudClock = this.root.querySelector('#hud-clock') as HTMLElement;
    const hudCar = this.root.querySelector('#hud-car')!;
    const hudCredits = this.root.querySelector('#hud-credits')!;
    const hudNgPlus = this.root.querySelector('#hud-ngplus') as HTMLElement;
    const hudParanoia = this.root.querySelector('#hud-paranoia') as HTMLElement;
    const hudLives = this.root.querySelector('#hud-lives')!;
    const btnDesk = this.root.querySelector('#btn-desk') as HTMLButtonElement;
    const btnMute = this.root.querySelector('#btn-mute') as HTMLButtonElement;
    const monitorEl = this.root.querySelector('#monitor-workspace') as HTMLElement;
    const deskEl = this.root.querySelector('#desk-workspace') as HTMLElement;
    const rulesTitle = this.root.querySelector('#rules-title')!;
    const rulesList = this.root.querySelector('#rules-list')!;
    const directiveSticky = this.root.querySelector('#directive-sticky') as HTMLElement;
    const rulesExpandBtn = this.root.querySelector('#btn-rules-expand') as HTMLElement;
    const camWindowTitle = this.root.querySelector('#cam-window-title')!;
    const kppWindow = this.root.querySelector('#kpp-window') as HTMLElement;
    const breachCrackOverlay = this.root.querySelector('#breach-crack-overlay') as HTMLElement;
    const sceneHost = this.root.querySelector('#scene-host')!;
    const tensionTrack = this.root.querySelector('#tension-track') as HTMLElement;
    const tensionFill = this.root.querySelector('#tension-fill') as HTMLElement;
    const camOsdLeft = this.root.querySelector('#cam-osd-left') as HTMLElement;
    const camOsdRight = this.root.querySelector('#cam-osd-right') as HTMLElement;
    const shiftStartEl = this.root.querySelector('#shift-start-overlay') as HTMLElement;
    const radioToast = this.root.querySelector('#radio-toast') as HTMLElement;
    const feedbackEl = this.root.querySelector('#feedback-overlay') as HTMLElement;
    const passBtn = this.root.querySelector('#btn-pass') as HTMLButtonElement;
    const passPlate = this.root.querySelector('#pass-preview-plate')!;
    const journalBtn = this.root.querySelector('#btn-journal') as HTMLButtonElement;
    const journalCount = this.root.querySelector('#journal-count')!;
    const spotlightBtn = this.root.querySelector('#btn-spotlight') as HTMLButtonElement;
    const spotlightState = this.root.querySelector('#spotlight-state')!;
    const heatFill = this.root.querySelector('#spotlight-heat-fill') as HTMLElement;
    const allowBtn = this.root.querySelector('#btn-allow') as HTMLButtonElement;
    const denyBtn = this.root.querySelector('#btn-deny') as HTMLButtonElement;
    const hintBtn = this.root.querySelector('#btn-hint') as HTMLButtonElement;

    if (snapshot.mode === 'prologue') {
      hudNight.textContent = 'ПРОЛОГ';
      hudCar.textContent =
        snapshot.shiftPhase === 'idle_empty'
          ? `ОЧЕРЕДЬ: ${snapshot.cars.length}`
          : `АВТО ${Math.min(snapshot.currentCarIndex + 1, snapshot.cars.length)}/${snapshot.cars.length}`;
    } else if (snapshot.mode === 'endless') {
      hudNight.textContent = 'СМЕНА ∞';
      hudCar.textContent = `СЕРИЯ: ${snapshot.endlessStreak}`;
    } else if (snapshot.mode === 'daily') {
      hudNight.textContent = 'СМЕНА ДНЯ';
      hudCar.textContent =
        snapshot.shiftPhase === 'idle_empty'
          ? `ОЧЕРЕДЬ: ${snapshot.cars.length}`
          : `АВТО ${Math.min(snapshot.currentCarIndex + 1, snapshot.cars.length)}/${snapshot.cars.length}`;
    } else {
      hudNight.textContent = `НОЧЬ ${snapshot.nightNumber}/${NIGHTS.length}`;
      hudCar.textContent =
        snapshot.shiftPhase === 'idle_empty'
          ? `ОЧЕРЕДЬ: ${snapshot.cars.length}`
          : `АВТО ${Math.min(snapshot.currentCarIndex + 1, snapshot.cars.length)}/${snapshot.cars.length}`;
    }
    hudDate.textContent = snapshot.nightConfig.shiftDate;
    const boothClock = computeShiftClockTime(snapshot.currentCarIndex);
    const clockSec = String(snapshot.shiftClockSec % 60).padStart(2, '0');
    const isClockGlitch = snapshot.lucidityGlitchActive && snapshot.shiftClockSec % 19 === 0 && snapshot.shiftClockSec > 0;
    hudClock.textContent = isClockGlitch ? '03:33' : `${boothClock}:${clockSec}`;
    hudClock.classList.toggle('is-glitch', isClockGlitch);
    hudCredits.textContent = `${snapshot.save.credits} ₽`;
    hudNgPlus.hidden = !snapshot.ngPlus;
    hudParanoia.hidden = snapshot.difficulty !== 'paranoia';

    hudLives.innerHTML = Array.from({ length: snapshot.maxLives }, (_, i) => {
      const alive = i < snapshot.lives;
      return `<span class="life-bulb ${alive ? 'is-on' : 'is-dead'}" title="${alive ? 'Допуск активен' : 'Нарушение'}" aria-hidden="true"></span>`;
    }).join('');
    hudLives.setAttribute('aria-label', `Жизни: ${snapshot.lives} из ${snapshot.maxLives}`);

    const awayFromMonitor = snapshot.workspaceView !== 'monitor';
    const hasDoorEmergency = snapshot.doorKnock.active && !snapshot.doorKnock.bolted;
    const hasPendingDispatch = Boolean(
      snapshot.dispatchCall && !snapshot.dispatchCall.answered && !snapshot.dispatchCall.rejected
    );
    const hasBoothEmergency = snapshot.fuseTripped || hasDoorEmergency || hasPendingDispatch;

    if (awayFromMonitor) {
      btnDesk.textContent = 'К монитору';
    } else if (hasDoorEmergency) {
      btnDesk.textContent = 'Стук в дверь';
    } else if (snapshot.fuseTripped) {
      btnDesk.textContent = 'Щиток: сбой';
    } else if (hasPendingDispatch && snapshot.dispatchCall) {
      btnDesk.textContent = snapshot.dispatchCall.directiveId
        ? 'Ориентировка'
        : snapshot.dispatchCall.isSpoofed
          ? 'Эфир: вызов'
          : 'Рация: вызов';
    } else {
      btnDesk.textContent = 'К столу';
    }
    btnDesk.classList.toggle('is-active-desk', awayFromMonitor);
    btnDesk.classList.toggle('is-alert-desk', !awayFromMonitor && hasBoothEmergency);
    btnDesk.disabled = snapshot.screen === 'feedback';

    btnMute.textContent = snapshot.save.muted ? 'Звук: ВЫКЛ' : 'Звук: ВКЛ';
    btnMute.classList.toggle('is-muted', snapshot.save.muted);

    monitorEl.toggleAttribute('hidden', awayFromMonitor);
    deskEl.toggleAttribute('hidden', !awayFromMonitor);
    monitorEl.classList.toggle('is-rules-collapsed', this.rulesCollapsed);

    if (awayFromMonitor) {
      const deskKey = [
        snapshot.workspaceView,
        snapshot.shiftPhase,
        snapshot.currentCar?.id ?? 'none',
        snapshot.xrayPhase,
        snapshot.fuseTripped ? '1' : '0',
        snapshot.gridLoad,
        snapshot.breachCount,
        snapshot.activeDirective?.id ?? 'none',
        snapshot.dispatchCall
          ? `${snapshot.dispatchCall.id}:${snapshot.dispatchCall.answered ? '1' : '0'}:${snapshot.dispatchCall.rejected ? '1' : '0'}`
          : 'none',
        snapshot.doorKnock.active ? `k:${snapshot.doorKnock.bolted ? '1' : '0'}:${Math.ceil(snapshot.doorKnock.remainingSec)}` : 'k0',
        snapshot.reserveBatteryActive ? '1' : '0',
        snapshot.remainingQueueCount,
        snapshot.save.credits,
        snapshot.save.upgrades.length,
        snapshot.save.consumables.spare_fuse
      ].join('|');

      if (deskKey !== this.lastDeskKey) {
        this.lastDeskKey = deskKey;
        deskEl.innerHTML =
          snapshot.workspaceView === 'xray'
            ? renderXRayWorkspaceMarkup(snapshot)
            : renderGuardDeskMarkup(snapshot);
      }
      return;
    }

    this.lastDeskKey = null;

    rulesTitle.textContent =
      snapshot.mode === 'prologue'
        ? 'Пролог · Приёмка'
        : snapshot.mode === 'endless'
          ? 'Бесконечная смена'
          : snapshot.mode === 'daily'
            ? `Смена дня · ${snapshot.dailyMeta?.dateLabel ?? ''}`
            : `Ночь ${snapshot.nightNumber}`;
    rulesList.innerHTML = snapshot.nightConfig.rules
      .map((rule) => `<li>${rule}</li>`)
      .join('');

    if (snapshot.activeDirective) {
      directiveSticky.hidden = false;
      directiveSticky.innerHTML = `
        <span class="directive-sticky-tag">${snapshot.activeDirective.stickyTitle}</span>
        <p class="directive-sticky-text">${snapshot.activeDirective.stickyText}</p>
      `;
    } else {
      directiveSticky.hidden = true;
      directiveSticky.innerHTML = '';
    }
    rulesExpandBtn.classList.toggle('is-has-directive', Boolean(snapshot.activeDirective));

    camWindowTitle.textContent = CAMERA_TITLES[snapshot.activeCamera];
    kppWindow.dataset.camera = snapshot.activeCamera;
    kppWindow.dataset.biome = snapshot.weatherBiome;
    kppWindow.style.setProperty('--window-bg', `url('${BIOME_BG_MAP[snapshot.weatherBiome]}')`);
    kppWindow.dataset.tension = snapshot.tensionLevel;
    kppWindow.classList.toggle('is-dread', snapshot.dreadActive);
    kppWindow.classList.toggle('is-fuse-out', snapshot.fuseTripped);
    kppWindow.classList.toggle('is-breach', snapshot.breachCount > 0);
    breachCrackOverlay.hidden = snapshot.breachCount <= 0;
    camOsdLeft.textContent = CAMERA_OSD_LABELS[snapshot.activeCamera];

    tensionTrack.hidden = !snapshot.patienceActive;
    tensionFill.style.width = `${Math.round(snapshot.patienceRatio * 100)}%`;
    tensionFill.dataset.level = snapshot.tensionLevel;

    const inInspect = snapshot.screen === 'playing' && snapshot.shiftPhase === 'inspecting';
    const disableCams = snapshot.screen !== 'playing' || snapshot.paused;
    const disableActions = !inInspect || snapshot.paused;

    const btnCam00 = this.root.querySelector('#btn-cam00') as HTMLButtonElement | null;
    if (btnCam00) {
      btnCam00.hidden = !snapshot.cam00Unlocked;
    }

    this.root.querySelectorAll<HTMLButtonElement>('.cam-tab').forEach((tab) => {
      const isCurrent = tab.dataset.cam === snapshot.activeCamera;
      tab.classList.toggle('is-active', isCurrent);
      tab.setAttribute('aria-selected', String(isCurrent));
      tab.disabled = disableCams;
    });

    const forestClose =
      snapshot.forestInspectCount >= 2 || snapshot.tensionLevel !== 'calm';
    const criticalTension = snapshot.tensionLevel === 'critical';
    const hallKey = snapshot.activeHallucination
      ? `${snapshot.activeHallucination.kind}:${snapshot.activeHallucination.camera}`
      : '';
    const upcomingKey = snapshot.upcomingCars.map((c) => c.id).join(',');
    const sceneKey = [
      snapshot.currentCar?.id ?? 'empty',
      snapshot.currentCar?.headlightsOn ? '1' : '0',
      snapshot.currentCar?.cameraFeedLoop ? '1' : '0',
      snapshot.currentCar?.wrongMirrorReflection ? '1' : '0',
      snapshot.currentCar?.queueGhostSkip ? '1' : '0',
      snapshot.currentCar?.wrongWeatherCar ? '1' : '0',
      upcomingKey,
      snapshot.activeCamera,
      snapshot.weatherBiome,
      snapshot.shiftPhase,
      snapshot.remainingQueueCount,
      snapshot.spotlightOn ? '1' : '0',
      snapshot.fuseTripped ? '1' : '0',
      snapshot.feedback?.actionAnimation ?? '',
      snapshot.activeHint?.zone ?? '',
      forestClose ? '1' : '0',
      criticalTension ? '1' : '0',
      snapshot.worldFlags.lucidity <= 70 ? 'low' : 'hi',
      hallKey
    ].join('|');

    if (sceneKey !== this.lastSceneKey) {
      this.lastSceneKey = sceneKey;
      sceneHost.innerHTML = renderCheckpointScene({
        car: snapshot.currentCar,
        upcomingCars: snapshot.upcomingCars,
        camera: snapshot.activeCamera,
        mode: snapshot.mode,
        shiftPhase: snapshot.shiftPhase,
        remainingQueueCount: snapshot.remainingQueueCount,
        spotlightOn: snapshot.spotlightOn,
        fuseTripped: snapshot.fuseTripped,
        feedback: snapshot.feedback,
        highlightZone: snapshot.activeHint?.zone ?? null,
        forestClose,
        criticalTension,
        hallucination: snapshot.activeHallucination,
        weatherBiome: snapshot.weatherBiome,
        lucidity: snapshot.worldFlags.lucidity
      });
    }

    passPlate.textContent =
      snapshot.shiftPhase === 'inspecting' && snapshot.currentCar
        ? snapshot.currentCar.pass.plate
        : snapshot.shiftPhase === 'arriving'
          ? 'ПОДЪЕЗД...'
          : 'ОЖИДАНИЕ';

    const biomeTag = getBiomeConfig(snapshot.weatherBiome).osdTag;
    const osdStatus = snapshot.fuseTripped
      ? 'СБОЙ ЩИТКА'
      : snapshot.spotlightOverheated
        ? 'ИК ПЕРЕГРЕВ'
        : snapshot.spotlightOn
          ? 'ИК-СВЕТ ВКЛ'
          : snapshot.breachCount > 0
            ? `ПРОРЫВ · СЕТЬ ${snapshot.gridLoad}%`
            : snapshot.activeDirective
              ? `ОРИЕНТИРОВКА · СЕТЬ ${snapshot.gridLoad}%`
              : snapshot.gridLoad > 0
                ? `${biomeTag} · СЕТЬ ${snapshot.gridLoad}%`
                : biomeTag;

    const isLoopFeed =
      snapshot.activeCamera === 'cam1' && Boolean(snapshot.currentCar?.cameraFeedLoop);
    camOsdRight.textContent = isLoopFeed
      ? `00:00:0${snapshot.shiftClockSec % 3} · ПОВТОР · ${osdStatus}`
      : `${snapshot.nightConfig.shiftDate} · ${boothClock}:${clockSec} · ${osdStatus}`;
    camOsdRight.classList.toggle('is-ir', snapshot.spotlightOn);
    camOsdRight.classList.toggle(
      'is-overheat',
      snapshot.spotlightOverheated || snapshot.fuseTripped || snapshot.breachCount > 0 || isLoopFeed
    );

    // Start-of-shift empty road overlay
    if (snapshot.screen === 'playing' && snapshot.shiftPhase === 'idle_empty' && snapshot.activeCamera === 'cam1') {
      shiftStartEl.hidden = false;
      shiftStartEl.innerHTML = `
        <div class="os-window shift-start-card">
          <div class="os-titlebar os-titlebar-amber">
            <span class="os-title-text">ПОСТ КПП-9 · СМЕНА ОТКРЫТА</span>
          </div>
          <div class="shift-start-body">
            <p class="shift-start-meta">
              Дорога перед шлагбаумом пуста. В очереди: <strong>${
                snapshot.mode === 'endless' ? '∞' : `${snapshot.remainingQueueCount} авто`
              }</strong>.
            </p>
            <div class="shift-start-actions">
              <button type="button" class="btn-primary" data-action="call-next-car">
                Вызвать первую машину
              </button>
              <button type="button" class="btn-secondary" data-action="switch-cam4">
                Глянуть CAM-4 Очередь
              </button>
              <button type="button" class="btn-ghost" data-action="go-desk">
                За стол будки
              </button>
            </div>
          </div>
        </div>
      `;
    } else {
      shiftStartEl.hidden = true;
    }

    // Pixel typewriter radio/intercom subtitle bar (visual-only typing, subtle radio jitter!)
    if (snapshot.screen === 'playing') {
      if (snapshot.activeHallucination && snapshot.activeHallucination.camera === snapshot.activeCamera) {
        this.updateRadioSubtitle(
          radioToast,
          `hall:${snapshot.activeHallucination.kind}`,
          'radio-toast is-hallucination is-radio-tremor',
          'is-urgent-tag',
          'СБОЙ',
          snapshot.activeHallucination.caption,
          true
        );
      } else if (hasDoorEmergency && !snapshot.doorKnock.peepholeOpen) {
        this.updateRadioSubtitle(
          radioToast,
          `door:${snapshot.doorKnock.voiceName}`,
          'radio-toast is-intercom is-urgent is-radio-tremor',
          'is-urgent-tag',
          'ДВЕРЬ',
          `Стук в бронедверь (${snapshot.doorKnock.voiceName}) — нажми [L], чтобы проверить глазок и запереть засов.`,
          false
        );
      } else if (snapshot.dispatchCall?.answered || snapshot.dispatchCall?.rejected) {
        this.updateRadioSubtitle(
          radioToast,
          `dispatch:${snapshot.dispatchCall.id}:${snapshot.dispatchCall.rejected ? 'rej' : 'ans'}`,
          'radio-toast is-radio is-radio-tremor',
          snapshot.dispatchCall.isSpoofed && snapshot.dispatchCall.answered ? 'is-urgent-tag' : '',
          snapshot.dispatchCall.rejected ? 'ЭФИР' : 'ДИСПЕТЧЕР',
          `«${snapshot.dispatchCall.text}»`,
          true
        );
      } else if (snapshot.shiftPhase === 'arriving') {
        this.updateRadioSubtitle(
          radioToast,
          `arriving:${snapshot.currentCar?.id ?? ''}`,
          'radio-toast is-intercom',
          'is-intercom-tag',
          'КПП-9',
          'К шлагбауму подъезжает автомобиль...',
          false
        );
      } else if (snapshot.shiftPhase === 'idle_empty') {
        this.updateRadioSubtitle(
          radioToast,
          'idle_empty',
          'radio-toast is-intercom',
          'is-intercom-tag',
          'ПОСТ',
          'Нажми «Вызвать первую машину» на CAM-1 или со стола будки.',
          false
        );
      } else if (snapshot.activeHint) {
        this.updateRadioSubtitle(
          radioToast,
          `hint:${snapshot.activeHint.text}`,
          'radio-toast is-radio is-radio-tremor',
          '',
          'РАЦИЯ',
          snapshot.activeHint.text,
          true
        );
      } else if (snapshot.currentCar) {
        const isImpatient = snapshot.tensionLevel !== 'calm';
        const line = isImpatient
          ? snapshot.currentCar.impatientLine
          : snapshot.currentCar.intercomLine;
        this.updateRadioSubtitle(
          radioToast,
          `car:${snapshot.currentCar.id}:${isImpatient ? 'imp' : 'norm'}`,
          isImpatient
            ? 'radio-toast is-intercom is-urgent is-radio-tremor'
            : 'radio-toast is-intercom is-radio-tremor',
          isImpatient ? 'is-urgent-tag' : 'is-intercom-tag',
          isImpatient ? 'ДАВЛЕНИЕ' : 'РАЦИЯ',
          `«${line}»`,
          true
        );
      } else {
        radioToast.hidden = true;
      }
    } else {
      radioToast.hidden = true;
    }

    if (snapshot.screen === 'feedback' && snapshot.feedback) {
      feedbackEl.hidden = false;
      feedbackEl.className = `feedback-overlay ${snapshot.feedback.correct ? 'is-ok' : 'is-bad'}`;
      feedbackEl.innerHTML = `
        <div class="os-window feedback-card">
          <div class="os-titlebar ${snapshot.feedback.correct ? '' : 'os-titlebar-danger'}">
            <span class="os-title-text">${snapshot.feedback.correct ? 'ПРОВЕРКА ПРОЙДЕНА' : 'НАРУШЕНИЕ · КПП-9'}</span>
          </div>
          <div class="feedback-body">
            <p class="feedback-headline">${snapshot.feedback.headline}</p>
            <p class="feedback-reason">${snapshot.feedback.reason}</p>
            <button type="button" class="btn-primary feedback-next-btn">
              ${snapshot.lives <= 0 ? 'К итогам ошибки' : 'Следующая машина'}
            </button>
          </div>
        </div>
      `;
    } else {
      feedbackEl.hidden = true;
    }

    const interrogateBtn = this.root.querySelector('#btn-interrogate') as HTMLButtonElement;
    const interrogateBadge = this.root.querySelector('#interrogate-badge') as HTMLElement;

    journalCount.textContent = String(snapshot.passedLog.length);

    spotlightBtn.disabled = disableActions || snapshot.spotlightOverheated || snapshot.fuseTripped;
    allowBtn.disabled = disableActions;
    denyBtn.disabled = disableActions;
    hintBtn.disabled = disableActions;
    passBtn.disabled = disableActions;
    interrogateBtn.disabled = disableActions;
    journalBtn.disabled = disableCams;

    const askedCount = snapshot.interrogation.history.length;
    interrogateBadge.textContent = askedCount > 0 ? `${askedCount}/3` : 'Q';
    interrogateBtn.classList.toggle('is-active', snapshot.interrogation.open);

    spotlightBtn.setAttribute('aria-pressed', String(snapshot.spotlightOn));
    spotlightBtn.classList.toggle('is-active', snapshot.spotlightOn);
    spotlightBtn.classList.toggle('is-overheated', snapshot.spotlightOverheated || snapshot.fuseTripped);

    if (snapshot.fuseTripped) {
      spotlightState.textContent = 'НЕТ ПИТАНИЯ';
    } else if (snapshot.spotlightOverheated) {
      spotlightState.textContent = `ПЕРЕГРЕВ · ${snapshot.spotlightHeat}%`;
    } else if (snapshot.spotlightOn) {
      spotlightState.textContent = `ВКЛ · ${snapshot.spotlightHeat}%`;
    } else if (snapshot.spotlightHeat > 0) {
      spotlightState.textContent = `ОСТЫВАЕТ · ${snapshot.spotlightHeat}%`;
    } else {
      spotlightState.textContent = snapshot.coolantActive ? 'ВЫКЛ · ОХЛАЖД.' : 'ВЫКЛ';
    }

    heatFill.style.width = `${snapshot.spotlightHeat}%`;
    heatFill.classList.toggle('is-hot', snapshot.spotlightHeat >= 72 || snapshot.spotlightOverheated);

    const zone = snapshot.activeHint?.zone ?? null;
    passBtn.classList.toggle('is-hint-pulse', (zone === 'pass' || zone === 'uv') && inInspect);
    interrogateBtn.classList.toggle('is-hint-pulse', zone === 'interrogate' && inInspect);
    journalBtn.classList.toggle('is-hint-pulse', zone === 'journal' && inInspect);
    spotlightBtn.classList.toggle('is-hint-pulse', zone === 'spotlight' && inInspect);
    btnDesk.classList.toggle('is-hint-pulse', (zone === 'xray' || zone === 'door') && inInspect);
  }

  private renderOverlay(snapshot: GameSnapshot, overlay: HTMLElement): void {
    overlay.classList.toggle('is-title-screen', snapshot.screen === 'menu');
    overlay.classList.toggle('is-barracks-screen', snapshot.screen === 'barracks');
    overlay.classList.toggle('is-ending-screen', snapshot.screen === 'victory');

    if (snapshot.screen === 'menu') {
      overlay.innerHTML = renderMainMenuMarkup(snapshot);
      return;
    }

    if (snapshot.screen === 'barracks') {
      overlay.innerHTML = renderBarracksMarkup(snapshot);
      return;
    }

    if (snapshot.screen === 'exited') {
      overlay.innerHTML = renderExitedScreenMarkup();
      return;
    }

    if (snapshot.screen === 'briefing' && snapshot.briefing) {
      const b = snapshot.briefing;
      overlay.innerHTML = `
        <div class="paper-card overlay-card briefing-card">
          <div class="overlay-body briefing-body">
            <div class="paper-head">
              <span>Служебная записка</span>
              <span>${b.fileName}</span>
            </div>
            <p class="briefing-author">От: ${b.author}</p>
            <h1 class="overlay-title">${b.heading}</h1>
            <div class="briefing-lines">
              ${b.lines.map((line) => `<p>${line}</p>`).join('')}
            </div>
            <div class="overlay-actions">
              <button type="button" class="btn-primary btn-large" data-action="confirm-briefing">
                Войти в будку КПП-9
              </button>
              <button type="button" class="btn-ghost" data-action="go-menu">
                В главное меню
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (snapshot.screen === 'game_over') {
      const lastReason = snapshot.feedback?.reason ?? 'Исчерпан лимит ошибок на смене.';
      const endlessRow =
        snapshot.mode === 'endless'
          ? `<p class="menu-stats">Проверено подряд: <strong>${snapshot.endlessStreak}</strong>, личный рекорд: <strong>${snapshot.save.endlessBestStreak}</strong></p>`
          : '';
      const failTitle =
        snapshot.mode === 'endless'
          ? 'Бесконечная смена окончена'
          : snapshot.mode === 'daily'
            ? 'Смена дня провалена'
            : 'Смена провалена';
      const restartLabel =
        snapshot.mode === 'endless'
          ? 'Начать смену заново'
          : snapshot.mode === 'daily'
            ? 'Повторить смену дня'
            : 'Начать ночь заново';
      overlay.innerHTML = `
        <div class="paper-card overlay-card gameover-card">
          <div class="overlay-body">
            <div class="paper-head">
              <span>КПП-9</span>
              <span>Допуск закрыт</span>
            </div>
            <div class="paper-stamp is-danger">${snapshot.ironman ? '0 жизней · Железная смена' : '0 жизней'}</div>
            <h1 class="overlay-title">${failTitle}</h1>
            <p class="overlay-reason">${lastReason}</p>
            ${endlessRow}
            <div class="overlay-actions">
              <button type="button" class="btn-primary btn-large" data-action="restart-night">
                ${restartLabel}
              </button>
              ${
                snapshot.ironman
                  ? `<button type="button" class="btn-secondary" data-action="open-writeoff-ending">
                      Акт о списании (Эпилог)
                    </button>`
                  : snapshot.canContinueAfterFail
                    ? `<button type="button" class="btn-secondary" data-action="reward-continue">
                        Восстановить связь (1 попытка)
                      </button>`
                    : ''
              }
              <button type="button" class="btn-ghost" data-action="go-menu">
                В главное меню
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (snapshot.screen === 'night_complete') {
      const isDaily = snapshot.mode === 'daily';
      const isPrologue = snapshot.mode === 'prologue';
      const accuracy =
        snapshot.nightStats.checked > 0
          ? Math.round((snapshot.nightStats.correct / snapshot.nightStats.checked) * 100)
          : 100;
      const shiftTotalEarned =
        Math.max(0, snapshot.nightStats.earnedCredits) + snapshot.nightStats.perfectBonus;
      const bonusLine = isPrologue
        ? `<p class="menu-stats">Приёмка завершена: выдано <strong>+${snapshot.nightStats.perfectBonus} ₽</strong> аванса, открыты записка и кассета Волкова №1.</p>`
        : isDaily
          ? snapshot.nightStats.mistakes === 0
            ? `<p class="menu-stats">Смена дня без ошибок: бонус <strong>+${snapshot.nightStats.perfectBonus} ₽</strong> (${snapshot.dailyMeta?.modifierTitle ?? ''}).</p>`
            : `<p class="menu-stats">Награда за смену дня: <strong>+${snapshot.nightStats.perfectBonus} ₽</strong> (${snapshot.dailyMeta?.modifierTitle ?? ''}).</p>`
          : snapshot.nightStats.perfectBonus > 0
            ? `<p class="menu-stats">Смена без единой ошибки: доплата <strong>+${snapshot.nightStats.perfectBonus} ₽</strong>.</p>`
            : '';
      const recentAchNames = snapshot.recentAchievements
        .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title)
        .filter((t): t is string => Boolean(t));
      const achToastHtml =
        recentAchNames.length > 0
          ? `<div class="ending-ach-toast">
              <span>Новые достижения:</span>
              <strong>${recentAchNames.join(' · ')}</strong>
            </div>`
          : '';
      overlay.innerHTML = `
        <div class="paper-card overlay-card complete-card">
          <div class="overlay-body">
            <div class="paper-head">
              <span>КПП-9</span>
              <span>${isPrologue ? 'Приёмка поста · 13.11' : isDaily ? `Смена дня · ${snapshot.dailyMeta?.dateLabel ?? ''}` : 'Отчёт за смену'}</span>
            </div>
            <div class="paper-stamp is-ok">Смена сдана · +${shiftTotalEarned} ₽</div>
            <h1 class="overlay-title">${isPrologue ? 'Пролог пройден' : isDaily ? 'Смена дня пройдена' : `Ночь ${snapshot.nightNumber} пройдена`}</h1>
            <div class="stats-grid">
              <div class="stat-box">
                <span class="stat-label">Точность</span>
                <strong class="stat-value">${accuracy}%</strong>
              </div>
              <div class="stat-box">
                <span class="stat-label">Премия за смену</span>
                <strong class="stat-value">+${shiftTotalEarned} ₽</strong>
              </div>
              <div class="stat-box">
                <span class="stat-label">Баланс поста</span>
                <strong class="stat-value">${snapshot.save.credits} ₽</strong>
              </div>
            </div>
            ${bonusLine}
            ${achToastHtml}
            <div class="overlay-actions">
              ${
                isDaily
                  ? `<button type="button" class="btn-primary btn-large" data-action="restart-night">
                      Повторить смену дня
                    </button>`
                  : `<button type="button" class="btn-primary btn-large" data-action="enter-barracks" autofocus>
                      Утро в казарме
                    </button>
                    <button type="button" class="btn-secondary" data-action="next-night">
                      Сразу в Ночь ${Math.max(1, snapshot.nightNumber + 1)}/${NIGHTS.length}
                    </button>`
              }
              <button type="button" class="btn-secondary" data-action="open-shop">
                Снабжение (${snapshot.save.credits} ₽)
              </button>
              <button type="button" class="btn-ghost" data-action="go-menu">
                В меню
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (snapshot.screen === 'victory') {
      overlay.innerHTML = renderEndingViewMarkup(snapshot);
    }
  }

  private syncDialogs(snapshot: GameSnapshot): void {
    if (snapshot.passOpen && snapshot.currentCar && snapshot.screen === 'playing') {
      const hasScanner = snapshot.save.upgrades.includes('scanner');
      const hasUvBooster = snapshot.save.upgrades.includes('uv_booster');
      const duplicateFound = snapshot.passedLog.some(
        (e) => e.plate === snapshot.currentCar!.plate
      );
      const dateMismatch =
        snapshot.currentCar.pass.shiftDate !== snapshot.nightConfig.shiftDate;
      this.passDialog.innerHTML = renderPassDocumentMarkup(
        snapshot.currentCar.pass,
        snapshot.nightConfig.shiftDate,
        {
          enabled: hasScanner,
          duplicateFound,
          dateMismatch,
          clockDesync: Boolean(snapshot.currentCar.clockDesync),
          uvBooster: hasUvBooster,
          shiftClockTime: computeShiftClockTime(snapshot.currentCarIndex)
        },
        {
          uvLightOn: snapshot.uvLightOn,
          hasSootTrace: snapshot.currentCar.handprintOnGlass
        }
      );
      if (!this.passDialog.open) {
        this.passDialog.showModal();
      }
    } else if (this.passDialog.open) {
      this.passDialog.close();
    }

    if (snapshot.doorKnock.peepholeOpen && snapshot.screen === 'playing') {
      const hasHeavyBolt = snapshot.save.upgrades.includes('heavy_bolt');
      const pKey = [
        snapshot.doorKnock.active ? '1' : '0',
        snapshot.doorKnock.bolted ? '1' : '0',
        snapshot.doorKnock.voiceName,
        snapshot.doorKnock.silhouetteKind,
        snapshot.doorKnock.isAnomalyKnock ? '1' : '0',
        Math.ceil(snapshot.doorKnock.remainingSec),
        hasHeavyBolt ? '1' : '0'
      ].join('|');
      if (!this.peepholeDialog.open || this.lastPeepholeKey !== pKey) {
        this.lastPeepholeKey = pKey;
        this.peepholeDialog.innerHTML = renderPeepholeMarkup(snapshot.doorKnock, hasHeavyBolt);
      }
      if (!this.peepholeDialog.open) {
        this.peepholeDialog.showModal();
      }
    } else {
      this.lastPeepholeKey = null;
      if (this.peepholeDialog.open) {
        this.peepholeDialog.close();
      }
    }

    if (snapshot.interrogation.open && snapshot.currentCar && snapshot.screen === 'playing') {
      const iKey = [
        snapshot.currentCar.id,
        snapshot.currentCar.pass.waybillVerified ? '1' : '0',
        snapshot.currentCar.headlightsOn ? '1' : '0',
        snapshot.interrogation.history.length,
        snapshot.interrogation.lastOscilloscope
      ].join('|');
      if (!this.interrogateDialog.open || this.lastInterrogateKey !== iKey) {
        this.lastInterrogateKey = iKey;
        this.interrogateDialog.innerHTML = renderInterrogationMarkup(
          snapshot.currentCar,
          snapshot.interrogation
        );
        const logEl = this.interrogateDialog.querySelector('.interrogate-log');
        if (logEl) logEl.scrollTop = logEl.scrollHeight;
      }
      if (!this.interrogateDialog.open) {
        this.interrogateDialog.showModal();
      }
    } else {
      this.lastInterrogateKey = null;
      if (this.interrogateDialog.open) {
        this.interrogateDialog.close();
      }
    }

    if (snapshot.journalOpen && snapshot.screen === 'playing') {
      this.journalDialog.innerHTML = renderJournalMarkup(
        snapshot.passedLog,
        snapshot.lucidityGlitchActive
      );
      if (!this.journalDialog.open) {
        this.journalDialog.showModal();
      }
    } else if (this.journalDialog.open) {
      this.journalDialog.close();
    }

    if (snapshot.dossierOpen && (snapshot.screen === 'menu' || snapshot.screen === 'barracks')) {
      const mergedDiscovered = Array.from(
        new Set<AnomalyId>([
          ...snapshot.profile.meta.discoveredAnomalies,
          ...snapshot.save.discoveredAnomalies
        ])
      );
      const mergedCounts: Partial<Record<AnomalyId, number>> = {
        ...snapshot.profile.meta.anomalyCatchCounts
      };
      for (const [key, val] of Object.entries(snapshot.save.anomalyCatchCounts)) {
        const aid = key as AnomalyId;
        if (typeof val === 'number' && val > (mergedCounts[aid] ?? 0)) {
          mergedCounts[aid] = val;
        }
      }
      this.dossierDialog.innerHTML = renderDossierMarkup(mergedDiscovered, mergedCounts);
      if (!this.dossierDialog.open) {
        this.dossierDialog.showModal();
      }
    } else if (this.dossierDialog.open) {
      this.dossierDialog.close();
    }

    if (snapshot.shopOpen) {
      this.shopDialog.innerHTML = renderShopMarkup(
        snapshot.save.credits,
        snapshot.save.upgrades,
        snapshot.save.consumables
      );
      if (!this.shopDialog.open) {
        this.shopDialog.showModal();
      }
    } else if (this.shopDialog.open) {
      this.shopDialog.close();
    }

    if (snapshot.corkboardOpen && (snapshot.screen === 'barracks' || snapshot.screen === 'menu')) {
      const completedNight =
        snapshot.screen === 'barracks'
          ? snapshot.nightNumber
          : Math.max(0, ...snapshot.save.completedNights);
      const corkKey = [
        completedNight,
        this.corkboardTab,
        this.corkboardActFilter,
        this.selectedClueId ?? '-',
        this.activeTapeId ?? '-',
        snapshot.investigationProgress,
        snapshot.worldFlags.discoveredClues.join(','),
        snapshot.worldFlags.collectedTapes.join(',')
      ].join('|');

      if (!this.corkboardDialog.open || this.lastCorkboardKey !== corkKey) {
        this.lastCorkboardKey = corkKey;
        this.corkboardDialog.innerHTML = renderCorkboardMarkup({
          completedNight,
          worldFlags: snapshot.worldFlags,
          activeTab: this.corkboardTab,
          actFilter: this.corkboardActFilter,
          selectedClueId: this.selectedClueId,
          activeTapeId: this.activeTapeId,
          investigationProgress: snapshot.investigationProgress
        });
      }
      if (!this.corkboardDialog.open) {
        this.corkboardDialog.showModal();
      }
    } else {
      this.lastCorkboardKey = null;
      if (this.corkboardDialog.open) {
        this.corkboardDialog.close();
      }
    }

    if (snapshot.archiveOpen) {
      const unlockedEndings = Array.from(
        new Set<EndingId>([
          ...snapshot.profile.meta.unlockedEndings,
          ...snapshot.save.unlockedEndings
        ])
      );
      const archiveKey = [
        this.archiveTab,
        this.selectedArchiveEndingId ?? '-',
        unlockedEndings.join(','),
        snapshot.unlockedAchievements.join(',')
      ].join('|');

      if (!this.archiveDialog.open || this.lastArchiveKey !== archiveKey) {
        this.lastArchiveKey = archiveKey;
        this.archiveDialog.innerHTML = renderArchiveMarkup({
          activeTab: this.archiveTab,
          selectedEndingId: this.selectedArchiveEndingId,
          unlockedEndings,
          unlockedAchievements: snapshot.unlockedAchievements
        });
      }
      if (!this.archiveDialog.open) {
        this.archiveDialog.showModal();
      }
    } else {
      this.lastArchiveKey = null;
      if (this.archiveDialog.open) {
        this.archiveDialog.close();
      }
    }

    if (snapshot.slotsOpen && snapshot.screen === 'menu') {
      const slotMetaKey = (['slot_1', 'slot_2', 'slot_3'] as SaveSlotId[])
        .map((id) => {
          const s = snapshot.profile.slots[id];
          return [
            id,
            s.occupied,
            s.difficulty,
            s.ironman,
            s.ngPlus,
            s.playTimeSec,
            s.save.unlockedNight,
            s.save.credits,
            s.save.totalChecked,
            s.checkpoint?.nightNumber ?? '-',
            s.checkpoint?.currentCarIndex ?? '-'
          ].join(':');
        })
        .join('|');
      const slotsKey = [
        snapshot.profile.activeSlotId,
        slotMetaKey,
        snapshot.profile.meta.unlockedEndings.length,
        snapshot.profile.meta.unlockedAchievements.length,
        this.newGameSlot ?? '-',
        this.draftDifficulty,
        this.draftIncludePrologue ? '1' : '0',
        this.draftNgPlus ? '1' : '0',
        this.confirmDeleteSlot ?? '-',
        this.slotsIoStatus ?? '-'
      ].join('::');

      if (!this.slotsDialog.open || this.lastSlotsKey !== slotsKey) {
        this.lastSlotsKey = slotsKey;
        this.slotsDialog.innerHTML = renderSaveSlotsMarkup({
          profile: snapshot.profile,
          newGameSlot: this.newGameSlot,
          draftDifficulty: this.draftDifficulty,
          draftCustom: this.draftCustom,
          draftIronman: this.draftIronman,
          draftIncludePrologue: this.draftIncludePrologue,
          draftNgPlus: this.draftNgPlus,
          confirmDeleteSlot: this.confirmDeleteSlot,
          ioStatus: this.slotsIoStatus
        });
      }
      if (!this.slotsDialog.open) {
        this.slotsDialog.showModal();
      }
    } else {
      this.lastSlotsKey = null;
      if (this.slotsDialog.open) {
        this.slotsDialog.close();
      }
    }

    if (snapshot.settingsOpen) {
      const s = snapshot.settings;
      const settingsKey = [
        this.settingsTab,
        this.listeningKeybind ?? '-',
        snapshot.save.muted,
        s.radioVoiceEnabled,
        s.crtMode,
        s.reducedFlashes,
        s.screenShake,
        s.textSize,
        s.typingSpeed,
        JSON.stringify(s.keybinds)
      ].join('|');

      if (!this.settingsDialog.open || this.lastSettingsKey !== settingsKey) {
        this.lastSettingsKey = settingsKey;
        this.settingsDialog.innerHTML = renderSettingsMarkup({
          settings: s,
          muted: snapshot.save.muted,
          activeTab: this.settingsTab,
          listeningAction: this.listeningKeybind
        });
      }
      if (!this.settingsDialog.open) {
        this.settingsDialog.showModal();
      }
    } else {
      this.lastSettingsKey = null;
      if (this.settingsDialog.open) {
        this.settingsDialog.close();
      }
    }

    if (snapshot.exitConfirmOpen) {
      if (!this.exitDialog.open) {
        this.exitDialog.innerHTML = renderExitConfirmMarkup();
        this.exitDialog.showModal();
      }
    } else if (this.exitDialog.open) {
      this.exitDialog.close();
    }

    const showPauseModal =
      (snapshot.screen === 'playing' || snapshot.screen === 'feedback') &&
      (snapshot.pauseReasons.includes('user') || snapshot.pauseReasons.includes('blur')) &&
      !snapshot.pauseReasons.includes('ad') &&
      !snapshot.shopOpen &&
      !snapshot.settingsOpen;

    if (showPauseModal) {
      const autoReason = snapshot.pauseReasons.includes('blur')
        ? 'Смена поставлена на паузу: вкладка потеряла фокус.'
        : 'Смена на паузе. Прогресс сохранится при выходе в меню.';

      this.pauseDialog.innerHTML = `
        <div class="paper-card modal-card pause-card">
          <div class="modal-body">
            <div class="paper-head">
              <span>КПП-9</span>
              <span>Пауза</span>
            </div>
            <div class="modal-head">
              <h1 id="pause-dialog-title">Пауза</h1>
            </div>
            <p class="modal-subtitle">${autoReason}</p>
            <div class="pause-actions">
              <button type="button" class="btn-primary" data-action="resume-pause" autofocus>
                Вернуться в игру
              </button>
              <button type="button" class="btn-secondary" data-action="open-settings-modal">
                Настройки
              </button>
              <button type="button" class="btn-ghost" data-action="save-and-exit">
                Сохранить и выйти
              </button>
            </div>
          </div>
        </div>
      `;
      if (!this.pauseDialog.open) {
        this.pauseDialog.showModal();
      }
    } else if (this.pauseDialog.open) {
      this.pauseDialog.close();
    }

    if (this.lastScreen !== snapshot.screen && snapshot.screen === 'feedback') {
      const nextBtn = this.root.querySelector<HTMLButtonElement>('.feedback-next-btn');
      nextBtn?.focus();
    }
  }

  private closeGameplayDialogs(): void {
    if (this.passDialog.open) this.passDialog.close();
    if (this.peepholeDialog.open) this.peepholeDialog.close();
    if (this.interrogateDialog.open) this.interrogateDialog.close();
    if (this.journalDialog.open) this.journalDialog.close();
    if (this.pauseDialog.open) this.pauseDialog.close();
  }
}
