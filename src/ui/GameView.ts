import forestBgUrl from '../assets/kpp9_pixel_forest_bg.webp?inline';
import menuBgUrl from '../assets/kpp9_pixel_menu_bg.webp?inline';
import windowBgUrl from '../assets/kpp9_pixel_cam_bg.webp?inline';
import { ANOMALIES, buildDailyShift, getTodayDateKey, NIGHTS } from '../engine/NightGenerator';
import type { GameSnapshot } from '../engine/GameState';
import type { CameraId, ConsumableId, DifficultyMode, UpgradeId, WorkspaceView } from '../engine/types';
import { renderGuardDeskMarkup, renderXRayWorkspaceMarkup } from './DeskRenderer';
import { renderDossierMarkup } from './DossierModal';
import { renderJournalMarkup } from './JournalModal';
import { attachLightDismissFallback, renderPassDocumentMarkup } from './PassModal';
import { renderCheckpointScene } from './SceneRenderer';
import { renderShopMarkup } from './ShopModal';

export interface GameViewCallbacks {
  onStartNight(nightNumber: number): void;
  onStartDaily(): void;
  onStartEndless(): void;
  onConfirmBriefing(): void;
  onCallNextCar(): void;
  onSetWorkspaceView(view: WorkspaceView): void;
  onTriggerXRay(): void;
  onResetFuse(): void;
  onAnswerDispatch(): void;
  onSwitchCamera(camera: CameraId): void;
  onToggleSpotlight(): void;
  onTogglePass(open: boolean): void;
  onToggleJournal(open: boolean): void;
  onToggleDossier(open: boolean): void;
  onToggleShop(open: boolean): void;
  onBuyUpgrade(id: UpgradeId): void;
  onBuyConsumable(id: ConsumableId): void;
  onSetDifficulty(difficulty: DifficultyMode): void;
  onDecision(decision: 'allow' | 'deny'): void;
  onAdvanceFeedback(): void;
  onRequestHint(): void;
  onToggleMute(): void;
  onToggleRadioVoice(): void;
  onPauseToggle(open: boolean): void;
  onRestartNight(): void;
  onRewardContinue(): void;
  onNextNight(): void;
  onGoToMenu(): void;
}

const CAMERA_TITLES: Record<CameraId, string> = {
  cam1: 'CAM-01 · ВЪЕЗД КПП-9 [REC]',
  cam2: 'CAM-02 · ОБОЧИНА / ЛЕС [REC]',
  cam3: 'CAM-03 · ЗУМ САЛОНА [REC]',
  cam4: 'CAM-04 · ОЧЕРЕДЬ ШОССЕ [REC]'
};

const CAMERA_OSD_LABELS: Record<CameraId, string> = {
  cam1: 'REC · CAM-01',
  cam2: 'REC · CAM-02',
  cam3: 'REC · CAM-03',
  cam4: 'REC · CAM-04'
};

export class GameView {
  private readonly root: HTMLElement;
  private readonly callbacks: GameViewCallbacks;
  private passDialog!: HTMLDialogElement;
  private journalDialog!: HTMLDialogElement;
  private pauseDialog!: HTMLDialogElement;
  private dossierDialog!: HTMLDialogElement;
  private shopDialog!: HTMLDialogElement;
  private lastScreen: string | null = null;
  private lastSceneKey: string | null = null;
  private lastDeskKey: string | null = null;
  private lastSubtitleKey: string | null = null;
  private subtitleTimer: number | null = null;
  private rulesCollapsed = false;
  private pauseSettingsOpen = false;
  private radioVoiceEnabled = true;
  private currentSnapshot: GameSnapshot | null = null;
  private lightningTimer: number | null = null;

  constructor(root: HTMLElement, callbacks: GameViewCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.mountShell();
  }

  setRadioVoiceEnabled(enabled: boolean): void {
    this.radioVoiceEnabled = enabled;
    if (this.currentSnapshot) {
      this.syncDialogs(this.currentSnapshot);
    }
  }

  private mountShell(): void {
    this.root.innerHTML = `
      <div class="kpp-shell" data-screen="menu">
        <!-- Gameplay Surveillance OS Desktop -->
        <div class="game-layout" id="game-layout">
          <header class="hud-bar">
            <div class="hud-group">
              <span class="os-brand">ОКО-КПП</span>
              <span class="hud-pill hud-night" id="hud-night">НОЧЬ 1/5</span>
              <span class="hud-pill hud-date" id="hud-date">14.11</span>
              <span class="hud-pill hud-car" id="hud-car">МАШИНА 1/5</span>
              <span class="hud-pill hud-credits" id="hud-credits">0 ₽</span>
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

            <!-- Center Window: 4-Camera Feed + Bottom Task Dock -->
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
                  <span class="btn-sub-text">Реклама</span>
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

        <!-- Full-screen Retro Desk Overlay (Menu / Briefing / Night Complete / Game Over / Victory) -->
        <div
          class="screen-overlay"
          id="screen-overlay"
          style="--menu-bg: url('${menuBgUrl}')"
          hidden
        ></div>

        <!-- Native Modal Dialogs -->
        <dialog id="pass-dialog" class="kpp-dialog pass-dialog" closedby="any" aria-labelledby="pass-dialog-title"></dialog>
        <dialog id="journal-dialog" class="kpp-dialog" closedby="any" aria-labelledby="journal-dialog-title"></dialog>
        <dialog id="pause-dialog" class="kpp-dialog" closedby="any" aria-labelledby="pause-dialog-title"></dialog>
        <dialog id="dossier-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="dossier-dialog-title"></dialog>
        <dialog id="shop-dialog" class="kpp-dialog dossier-dialog" closedby="any" aria-labelledby="shop-dialog-title"></dialog>
      </div>
    `;

    this.passDialog = this.root.querySelector('#pass-dialog') as HTMLDialogElement;
    this.journalDialog = this.root.querySelector('#journal-dialog') as HTMLDialogElement;
    this.pauseDialog = this.root.querySelector('#pause-dialog') as HTMLDialogElement;
    this.dossierDialog = this.root.querySelector('#dossier-dialog') as HTMLDialogElement;
    this.shopDialog = this.root.querySelector('#shop-dialog') as HTMLDialogElement;

    attachLightDismissFallback(this.passDialog);
    attachLightDismissFallback(this.journalDialog);
    attachLightDismissFallback(this.pauseDialog);
    attachLightDismissFallback(this.dossierDialog);
    attachLightDismissFallback(this.shopDialog);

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
      this.pauseSettingsOpen = false;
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
      } else if (action === 'call-next-car') {
        this.callbacks.onCallNextCar();
      } else if (action === 'open-shop') {
        this.callbacks.onToggleShop(true);
      }
    });

    this.passDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-action="close-pass"]')) {
        this.callbacks.onTogglePass(false);
      }
    });
    this.passDialog.addEventListener('close', () => {
      if (this.currentSnapshot?.passOpen) {
        this.callbacks.onTogglePass(false);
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

    this.pauseDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest<HTMLElement>('[data-action]')?.dataset.action;
      if (action === 'resume-pause') {
        this.pauseSettingsOpen = false;
        this.callbacks.onPauseToggle(false);
      } else if (action === 'open-settings') {
        this.pauseSettingsOpen = true;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'close-settings') {
        this.pauseSettingsOpen = false;
        if (this.currentSnapshot) this.syncDialogs(this.currentSnapshot);
      } else if (action === 'toggle-mute') {
        this.callbacks.onToggleMute();
      } else if (action === 'toggle-voice') {
        this.callbacks.onToggleRadioVoice();
      } else if (action === 'go-menu') {
        this.pauseSettingsOpen = false;
        this.callbacks.onPauseToggle(false);
        this.callbacks.onGoToMenu();
      }
    });
    this.pauseDialog.addEventListener('close', () => {
      this.pauseSettingsOpen = false;
      if (this.currentSnapshot?.paused && this.currentSnapshot.pauseReasons.includes('user')) {
        this.callbacks.onPauseToggle(false);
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
      if (action === 'start-night') {
        const night = Number(btn.dataset.night ?? '1');
        this.callbacks.onStartNight(night);
      } else if (action === 'start-daily') {
        this.callbacks.onStartDaily();
      } else if (action === 'start-endless') {
        this.callbacks.onStartEndless();
      } else if (action === 'open-dossier') {
        this.callbacks.onToggleDossier(true);
      } else if (action === 'open-shop') {
        this.callbacks.onToggleShop(true);
      } else if (action === 'set-difficulty') {
        const diff = btn.dataset.difficulty === 'paranoia' ? 'paranoia' : 'standard';
        this.callbacks.onSetDifficulty(diff);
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

    if (!animateTypewriter) {
      msgSpan.textContent = fullText;
      return;
    }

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
    }, 24);
  }

  private renderGameplay(snapshot: GameSnapshot): void {
    const hudNight = this.root.querySelector('#hud-night')!;
    const hudDate = this.root.querySelector('#hud-date')!;
    const hudCar = this.root.querySelector('#hud-car')!;
    const hudCredits = this.root.querySelector('#hud-credits')!;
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

    if (snapshot.mode === 'endless') {
      hudNight.textContent = 'СМЕНА ∞';
      hudCar.textContent = `СЕРИЯ: ${snapshot.endlessStreak}`;
    } else if (snapshot.mode === 'daily') {
      hudNight.textContent = 'СМЕНА ДНЯ';
      hudCar.textContent =
        snapshot.shiftPhase === 'idle_empty'
          ? `ОЧЕРЕДЬ: ${snapshot.cars.length}`
          : `АВТО ${Math.min(snapshot.currentCarIndex + 1, snapshot.cars.length)}/${snapshot.cars.length}`;
    } else {
      hudNight.textContent = `НОЧЬ ${snapshot.nightNumber}/5`;
      hudCar.textContent =
        snapshot.shiftPhase === 'idle_empty'
          ? `ОЧЕРЕДЬ: ${snapshot.cars.length}`
          : `АВТО ${Math.min(snapshot.currentCarIndex + 1, snapshot.cars.length)}/${snapshot.cars.length}`;
    }
    hudDate.textContent = snapshot.nightConfig.shiftDate;
    hudCredits.textContent = `${snapshot.save.credits} ₽`;
    hudParanoia.hidden = snapshot.difficulty !== 'paranoia';

    hudLives.innerHTML = Array.from({ length: snapshot.maxLives }, (_, i) => {
      const alive = i < snapshot.lives;
      return `<span class="life-bulb ${alive ? 'is-on' : 'is-dead'}" title="${alive ? 'Допуск активен' : 'Нарушение'}" aria-hidden="true"></span>`;
    }).join('');
    hudLives.setAttribute('aria-label', `Жизни: ${snapshot.lives} из ${snapshot.maxLives}`);

    const awayFromMonitor = snapshot.workspaceView !== 'monitor';
    const hasBoothEmergency =
      snapshot.fuseTripped || Boolean(snapshot.dispatchCall && !snapshot.dispatchCall.answered);

    if (awayFromMonitor) {
      btnDesk.textContent = 'К монитору';
    } else if (snapshot.fuseTripped) {
      btnDesk.textContent = 'Щиток: сбой';
    } else if (snapshot.dispatchCall && !snapshot.dispatchCall.answered) {
      btnDesk.textContent = snapshot.dispatchCall.directiveId ? 'Ориентировка' : 'Рация: вызов';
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
        snapshot.dispatchCall ? `${snapshot.dispatchCall.id}:${snapshot.dispatchCall.answered ? '1' : '0'}` : 'none',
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
      snapshot.mode === 'endless'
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
      upcomingKey,
      snapshot.activeCamera,
      snapshot.shiftPhase,
      snapshot.remainingQueueCount,
      snapshot.spotlightOn ? '1' : '0',
      snapshot.fuseTripped ? '1' : '0',
      snapshot.feedback?.actionAnimation ?? '',
      snapshot.activeHint?.zone ?? '',
      forestClose ? '1' : '0',
      criticalTension ? '1' : '0',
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
        hallucination: snapshot.activeHallucination
      });
    }

    passPlate.textContent =
      snapshot.shiftPhase === 'inspecting' && snapshot.currentCar
        ? snapshot.currentCar.pass.plate
        : snapshot.shiftPhase === 'arriving'
          ? 'ПОДЪЕЗД...'
          : 'ОЖИДАНИЕ';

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
                ? `СЕТЬ ${snapshot.gridLoad}%`
                : 'НОЧНОЙ РЕЖИМ';

    camOsdRight.textContent = `${snapshot.nightConfig.shiftDate} · ${osdStatus}`;
    camOsdRight.classList.toggle('is-ir', snapshot.spotlightOn);
    camOsdRight.classList.toggle(
      'is-overheat',
      snapshot.spotlightOverheated || snapshot.fuseTripped || snapshot.breachCount > 0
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
      } else if (snapshot.dispatchCall?.answered) {
        this.updateRadioSubtitle(
          radioToast,
          `dispatch:${snapshot.dispatchCall.id}`,
          'radio-toast is-radio is-radio-tremor',
          '',
          'ДИСПЕТЧЕР',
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
          'Нажмите «Вызвать первую машину» на CAM-1 или со стола будки.',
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

    journalCount.textContent = String(snapshot.passedLog.length);

    spotlightBtn.disabled = disableActions || snapshot.spotlightOverheated || snapshot.fuseTripped;
    allowBtn.disabled = disableActions;
    denyBtn.disabled = disableActions;
    hintBtn.disabled = disableActions;
    passBtn.disabled = disableActions;
    journalBtn.disabled = disableCams;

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
    passBtn.classList.toggle('is-hint-pulse', zone === 'pass' && inInspect);
    journalBtn.classList.toggle('is-hint-pulse', zone === 'journal' && inInspect);
    spotlightBtn.classList.toggle('is-hint-pulse', zone === 'spotlight' && inInspect);
    btnDesk.classList.toggle('is-hint-pulse', zone === 'xray' && inInspect);
  }

  private renderOverlay(snapshot: GameSnapshot, overlay: HTMLElement): void {
    if (snapshot.screen === 'menu') {
      const continueNight = snapshot.save.unlockedNight;
      const primaryLabel =
        continueNight > 1 ? `Продолжить: Ночь ${continueNight}` : 'Заступить на смену';
      const overallAccuracy =
        snapshot.save.totalChecked > 0
          ? Math.round((snapshot.save.totalCorrect / snapshot.save.totalChecked) * 100)
          : null;
      const endlessUnlocked = snapshot.save.completedNights.includes(5);
      const isParanoia = snapshot.difficulty === 'paranoia';
      const todayKey = getTodayDateKey();
      const todayShift = buildDailyShift(todayKey);
      const dailyDone = snapshot.save.dailyCompletedDate === todayKey;

      overlay.innerHTML = `
        <div class="paper-card overlay-card menu-card">
          <div class="overlay-body">
            <div class="paper-head">
              <span>Пост КПП-9</span>
              <span>Ночное дежурство</span>
            </div>
            <div class="paper-stamp ${isParanoia ? 'is-danger' : ''}">
              ${isParanoia ? 'Режим: Паранойя (+75 ₽ за авто)' : `Баланс поста: ${snapshot.save.credits} ₽`}
            </div>
            <h1 class="menu-title">Ночная смена: КПП-9</h1>
            <p class="menu-lead">
              Проверяй машины на въезде по камерам, пропускам и рентгену. Не пропускай то, чему здесь не место.
            </p>

            <div class="difficulty-row" role="group" aria-label="Режим сложности">
              <button
                type="button"
                class="diff-btn ${!isParanoia ? 'is-selected' : ''}"
                data-action="set-difficulty"
                data-difficulty="standard"
                aria-pressed="${!isParanoia}"
              >Стандарт</button>
              <button
                type="button"
                class="diff-btn diff-paranoia ${isParanoia ? 'is-selected' : ''}"
                data-action="set-difficulty"
                data-difficulty="paranoia"
                aria-pressed="${isParanoia}"
              >Паранойя</button>
            </div>

            <div class="menu-nav-row" role="navigation" aria-label="Справочник и снабжение">
              <button
                type="button"
                class="menu-link"
                data-action="open-dossier"
              >Альманах <span>${snapshot.save.discoveredAnomalies.length}/${ANOMALIES.length}</span></button>
              <button
                type="button"
                class="menu-link"
                data-action="open-shop"
              >Снабжение <span>${snapshot.save.credits} ₽</span></button>
            </div>

            <div class="menu-primary-row">
              <button
                type="button"
                class="btn-primary btn-large"
                data-action="start-night"
                data-night="${continueNight}"
              >${primaryLabel}</button>
              <button
                type="button"
                class="btn-secondary btn-large"
                data-action="start-daily"
              >Смена дня · ${todayShift.meta.dateLabel}${dailyDone ? ' (сдана)' : ''}</button>
              ${
                endlessUnlocked
                  ? `<button type="button" class="btn-secondary btn-large" data-action="start-endless">
                      Бесконечная смена (Рекорд: ${snapshot.save.endlessBestStreak})
                    </button>`
                  : ''
              }
            </div>

            <div class="night-picker" role="group" aria-label="Выбор открытой ночи">
              ${NIGHTS.map((night) => {
                const unlocked = night.nightNumber <= snapshot.save.unlockedNight;
                const completed = snapshot.save.completedNights.includes(night.nightNumber);
                return `
                  <button
                    type="button"
                    class="night-chip ${completed ? 'is-done' : ''}"
                    data-action="start-night"
                    data-night="${night.nightNumber}"
                    ${unlocked ? '' : 'disabled'}
                  >
                    <span class="night-chip-num">Ночь ${night.nightNumber}</span>
                    <span class="night-chip-meta">${
                      completed ? 'Пройдена' : unlocked ? `${night.carCount} авто` : 'Закрыта'
                    }</span>
                  </button>
                `;
              }).join('')}
            </div>

            ${
              overallAccuracy !== null
                ? `<p class="menu-stats">Проверено машин: <strong>${snapshot.save.totalChecked}</strong>, точность <strong>${overallAccuracy}%</strong>, концовок <strong>${snapshot.save.unlockedEndings.length}/4</strong></p>`
                : `<p class="menu-stats">Пять ночных смен, 4 камеры наблюдения, рентген-сканер и ${ANOMALIES.length} аномалий</p>`
            }
          </div>
        </div>
      `;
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
            <div class="paper-stamp is-danger">0 жизней</div>
            <h1 class="overlay-title">${failTitle}</h1>
            <p class="overlay-reason">${lastReason}</p>
            ${endlessRow}
            <div class="overlay-actions">
              <button type="button" class="btn-primary btn-large" data-action="restart-night">
                ${restartLabel}
              </button>
              <button type="button" class="btn-secondary" data-action="reward-continue">
                Продолжить с этой машины (Реклама)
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

    if (snapshot.screen === 'night_complete') {
      const isDaily = snapshot.mode === 'daily';
      const accuracy =
        snapshot.nightStats.checked > 0
          ? Math.round((snapshot.nightStats.correct / snapshot.nightStats.checked) * 100)
          : 100;
      const shiftTotalEarned =
        Math.max(0, snapshot.nightStats.earnedCredits) + snapshot.nightStats.perfectBonus;
      const bonusLine = isDaily
        ? snapshot.nightStats.mistakes === 0
          ? `<p class="menu-stats">Смена дня без ошибок: бонус <strong>+${snapshot.nightStats.perfectBonus} ₽</strong> (${snapshot.dailyMeta?.modifierTitle ?? ''}).</p>`
          : `<p class="menu-stats">Награда за смену дня: <strong>+${snapshot.nightStats.perfectBonus} ₽</strong> (${snapshot.dailyMeta?.modifierTitle ?? ''}).</p>`
        : snapshot.nightStats.perfectBonus > 0
          ? `<p class="menu-stats">Смена без единой ошибки: доплата <strong>+${snapshot.nightStats.perfectBonus} ₽</strong>.</p>`
          : '';
      overlay.innerHTML = `
        <div class="paper-card overlay-card complete-card">
          <div class="overlay-body">
            <div class="paper-head">
              <span>КПП-9</span>
              <span>${isDaily ? `Смена дня · ${snapshot.dailyMeta?.dateLabel ?? ''}` : 'Отчёт за смену'}</span>
            </div>
            <div class="paper-stamp is-ok">Смена сдана · +${shiftTotalEarned} ₽</div>
            <h1 class="overlay-title">${isDaily ? 'Смена дня пройдена' : `Ночь ${snapshot.nightNumber} пройдена`}</h1>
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
            <div class="overlay-actions">
              ${
                isDaily
                  ? `<button type="button" class="btn-primary btn-large" data-action="restart-night">
                      Повторить смену дня
                    </button>`
                  : `<button type="button" class="btn-primary btn-large" data-action="next-night">
                      Следующая ночь (${snapshot.nightNumber + 1}/5)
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
      const nightAcc =
        snapshot.nightStats.checked > 0
          ? Math.round((snapshot.nightStats.correct / snapshot.nightStats.checked) * 100)
          : 100;
      const totalAcc =
        snapshot.save.totalChecked > 0
          ? Math.round((snapshot.save.totalCorrect / snapshot.save.totalChecked) * 100)
          : 100;
      const ending = snapshot.activeEnding;
      overlay.innerHTML = `
        <div class="paper-card overlay-card victory-card">
          <div class="overlay-body">
            <div class="paper-head">
              <span>КПП-9</span>
              <span>Итог недели</span>
            </div>
            <div class="paper-stamp is-ok">${ending ? ending.badge : 'Периметр удержан'}</div>
            <h1 class="overlay-title">${ending ? ending.title : 'Все 5 ночей пройдены'}</h1>
            <p class="menu-lead">
              ${ending ? ending.description : 'Периметр КПП-9 удержан до конца недели.'}
            </p>
            <div class="stats-grid">
              <div class="stat-box">
                <span class="stat-label">Точность Ночи 5</span>
                <strong class="stat-value">${nightAcc}%</strong>
              </div>
              <div class="stat-box">
                <span class="stat-label">Альманах</span>
                <strong class="stat-value">${snapshot.save.discoveredAnomalies.length}/${ANOMALIES.length}</strong>
              </div>
              <div class="stat-box">
                <span class="stat-label">Концовки</span>
                <strong class="stat-value">${snapshot.save.unlockedEndings.length}/4</strong>
              </div>
            </div>
            <p class="menu-stats">Общая точность: <strong>${totalAcc}%</strong>, баланс: <strong>${snapshot.save.credits} ₽</strong></p>
            <div class="overlay-actions">
              <button type="button" class="btn-primary btn-large" data-action="start-endless">
                Бесконечная смена
              </button>
              <button type="button" class="btn-secondary" data-action="open-shop">
                Снабжение (${snapshot.save.credits} ₽)
              </button>
              <button type="button" class="btn-ghost" data-action="go-menu">
                В главное меню
              </button>
            </div>
          </div>
        </div>
      `;
    }
  }

  private syncDialogs(snapshot: GameSnapshot): void {
    if (snapshot.passOpen && snapshot.currentCar && snapshot.screen === 'playing') {
      const hasScanner = snapshot.save.upgrades.includes('scanner');
      const duplicateFound = snapshot.passedLog.some(
        (e) => e.plate === snapshot.currentCar!.plate
      );
      const dateMismatch =
        snapshot.currentCar.pass.shiftDate !== snapshot.nightConfig.shiftDate;
      this.passDialog.innerHTML = renderPassDocumentMarkup(
        snapshot.currentCar.pass,
        snapshot.nightConfig.shiftDate,
        { enabled: hasScanner, duplicateFound, dateMismatch }
      );
      if (!this.passDialog.open) {
        this.passDialog.showModal();
      }
    } else if (this.passDialog.open) {
      this.passDialog.close();
    }

    if (snapshot.journalOpen && snapshot.screen === 'playing') {
      this.journalDialog.innerHTML = renderJournalMarkup(snapshot.passedLog);
      if (!this.journalDialog.open) {
        this.journalDialog.showModal();
      }
    } else if (this.journalDialog.open) {
      this.journalDialog.close();
    }

    if (snapshot.dossierOpen && snapshot.screen === 'menu') {
      this.dossierDialog.innerHTML = renderDossierMarkup(
        snapshot.save.discoveredAnomalies,
        snapshot.save.anomalyCatchCounts
      );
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

    const showPauseModal =
      (snapshot.screen === 'playing' || snapshot.screen === 'feedback') &&
      (snapshot.pauseReasons.includes('user') || snapshot.pauseReasons.includes('blur')) &&
      !snapshot.pauseReasons.includes('ad') &&
      !snapshot.shopOpen;

    if (showPauseModal) {
      const autoReason = snapshot.pauseReasons.includes('blur')
        ? 'Смена поставлена на паузу: вкладка потеряла фокус.'
        : 'Смена на паузе.';

      if (this.pauseSettingsOpen) {
        this.pauseDialog.innerHTML = `
          <div class="paper-card modal-card pause-card">
            <div class="modal-body">
              <div class="paper-head">
                <span>КПП-9</span>
                <span>Настройки</span>
              </div>
              <div class="modal-head">
                <h1 id="pause-dialog-title">Настройки</h1>
              </div>
              <div class="pause-actions">
                <button type="button" class="btn-secondary" data-action="toggle-mute">
                  Общий звук: ${snapshot.save.muted ? 'ВЫКЛ' : 'ВКЛ'}
                </button>
                <button type="button" class="btn-secondary" data-action="toggle-voice">
                  Голос рации: ${this.radioVoiceEnabled ? 'ВКЛ' : 'ВЫКЛ'}
                </button>
                <button type="button" class="btn-primary" data-action="close-settings" autofocus>
                  Назад
                </button>
              </div>
            </div>
          </div>
        `;
      } else {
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
                <button type="button" class="btn-secondary" data-action="open-settings">
                  Настройки
                </button>
                <button type="button" class="btn-ghost" data-action="go-menu">
                  Выход
                </button>
              </div>
            </div>
          </div>
        `;
      }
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
    if (this.journalDialog.open) this.journalDialog.close();
    if (this.pauseDialog.open) this.pauseDialog.close();
  }
}
