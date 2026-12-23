import forestBgUrl from '../assets/kpp9_pixel_forest_bg.webp?inline';
import menuBgUrl from '../assets/kpp9_pixel_menu_bg.webp?inline';
import windowBgUrl from '../assets/kpp9_pixel_cam_bg.webp?inline';
import { NIGHTS } from '../engine/NightGenerator';
import type { GameSnapshot } from '../engine/GameState';
import type { CameraId, DifficultyMode, UpgradeId, WorkspaceView } from '../engine/types';
import { renderDossierMarkup } from './DossierModal';
import { renderJournalMarkup } from './JournalModal';
import { attachLightDismissFallback, renderPassDocumentMarkup } from './PassModal';
import { renderCheckpointScene } from './SceneRenderer';
import { renderShopMarkup } from './ShopModal';

export interface GameViewCallbacks {
  onStartNight(nightNumber: number): void;
  onStartEndless(): void;
  onConfirmBriefing(): void;
  onCallNextCar(): void;
  onSetWorkspaceView(view: WorkspaceView): void;
  onSwitchCamera(camera: CameraId): void;
  onToggleSpotlight(): void;
  onTogglePass(open: boolean): void;
  onToggleJournal(open: boolean): void;
  onToggleDossier(open: boolean): void;
  onToggleShop(open: boolean): void;
  onBuyUpgrade(id: UpgradeId): void;
  onSetDifficulty(difficulty: DifficultyMode): void;
  onDecision(decision: 'allow' | 'deny'): void;
  onAdvanceFeedback(): void;
  onRequestHint(): void;
  onToggleMute(): void;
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
  private currentSnapshot: GameSnapshot | null = null;
  private lightningTimer: number | null = null;

  constructor(root: HTMLElement, callbacks: GameViewCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.mountShell();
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
                aria-label="Пауза и правила"
              >Пауза</button>
            </div>
          </header>

          <!-- Monitor Mode: 3-Column Surveillance OS -->
          <main class="booth-grid" id="monitor-workspace">
            <!-- Left Window: РЕГЛАМЕНТ.TXT -->
            <aside class="os-window rules-tablet" aria-label="Правила ночи">
              <div class="os-titlebar os-titlebar-amber">
                <span class="os-title-text">РЕГЛАМЕНТ.TXT</span>
                <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
              </div>
              <div class="tablet-paper">
                <div class="tablet-header">
                  <span class="tablet-kicker">ДИРЕКТИВА ПОСТА</span>
                  <h2 class="tablet-title" id="rules-title">Правила ночи</h2>
                </div>
                <ul class="rules-list" id="rules-list"></ul>
              </div>
            </aside>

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
                  <div class="shutter-overlay" id="shutter-overlay" aria-hidden="true">
                    <div class="shutter-badge">ШЛЮЗ ЗАКРЫТ</div>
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
                  <span class="pass-preview-badge">ПРОПУСК.DOC</span>
                  <span class="pass-preview-plate" id="pass-preview-plate">— — —</span>
                  <span class="pass-preview-hint">[ОТКРЫТЬ]</span>
                </button>

                <button
                  type="button"
                  class="journal-btn"
                  id="btn-journal"
                  aria-label="Открыть журнал проехавших"
                >
                  <span class="journal-btn-title">ЖУРНАЛ.LOG</span>
                  <span class="journal-btn-count" id="journal-count">0</span>
                </button>
              </div>
            </section>

            <!-- Right Window: ПУЛЬТ_ШЛЮЗА.EXE -->
            <aside class="os-window control-window" aria-label="Пульт дежурного">
              <div class="os-titlebar">
                <span class="os-title-text">ПУЛЬТ_ШЛЮЗА.EXE</span>
                <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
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
                  <span class="btn-main-text">ЗАКРЫТЬ ШЛЮЗ</span>
                  <span class="btn-sub-text">Аномалия / отказ</span>
                </button>

                <button type="button" class="console-btn btn-hint" id="btn-hint">
                  <span class="btn-main-text">Подсказка по рации</span>
                  <span class="btn-sub-text">Реклама</span>
                </button>
              </div>
            </aside>
          </main>

          <!-- Guard Booth Desk View (stepped away from CRT monitor) -->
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

  private bindEvents(): void {
    this.root.querySelector('#btn-desk')?.addEventListener('click', () => {
      const nextView =
        this.currentSnapshot?.workspaceView === 'desk' ? 'monitor' : 'desk';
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
      } else if (action === 'call-next-car') {
        this.callbacks.onCallNextCar();
      } else if (action === 'open-dossier') {
        this.callbacks.onToggleDossier(true);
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
        this.callbacks.onPauseToggle(false);
      } else if (action === 'open-dossier') {
        this.callbacks.onPauseToggle(false);
        this.callbacks.onToggleDossier(true);
      } else if (action === 'restart-night') {
        this.callbacks.onPauseToggle(false);
        this.callbacks.onRestartNight();
      } else if (action === 'go-menu') {
        this.callbacks.onPauseToggle(false);
        this.callbacks.onGoToMenu();
      } else if (action === 'toggle-mute') {
        this.callbacks.onToggleMute();
      }
    });
    this.pauseDialog.addEventListener('close', () => {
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
      this.closeGameplayDialogs();
      this.renderOverlay(snapshot, overlay);
    }

    this.syncDialogs(snapshot);
    this.lastScreen = snapshot.screen;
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
    const camWindowTitle = this.root.querySelector('#cam-window-title')!;
    const kppWindow = this.root.querySelector('#kpp-window') as HTMLElement;
    const sceneHost = this.root.querySelector('#scene-host')!;
    const tensionTrack = this.root.querySelector('#tension-track') as HTMLElement;
    const tensionFill = this.root.querySelector('#tension-fill') as HTMLElement;
    const camOsdLeft = this.root.querySelector('#cam-osd-left') as HTMLElement;
    const camOsdRight = this.root.querySelector('#cam-osd-right') as HTMLElement;
    const shutterEl = this.root.querySelector('#shutter-overlay') as HTMLElement;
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

    const onDesk = snapshot.workspaceView === 'desk';
    btnDesk.textContent = onDesk ? 'К монитору' : 'К столу';
    btnDesk.classList.toggle('is-active-desk', onDesk);
    btnDesk.disabled = snapshot.screen === 'feedback';

    btnMute.textContent = snapshot.save.muted ? 'Звук: ВЫКЛ' : 'Звук: ВКЛ';
    btnMute.classList.toggle('is-muted', snapshot.save.muted);

    monitorEl.toggleAttribute('hidden', onDesk);
    deskEl.toggleAttribute('hidden', !onDesk);

    if (onDesk) {
      deskEl.innerHTML = `
        <div class="os-window desk-panel">
          <div class="os-titlebar os-titlebar-amber">
            <span class="os-title-text">БУДКА КПП-9 · РАБОЧИЙ СТОЛ ДЕЖУРНОГО</span>
            <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
          </div>
          <div class="desk-body">
            <p class="desk-lead">
              Ты отошёл от CRT-монитора «ОКО-КПП». За стеклом шумит дождь.
              ${
                snapshot.shiftPhase === 'idle_empty'
                  ? `В очереди на въезд стоит ${snapshot.mode === 'endless' ? 'поток машин' : `${snapshot.remainingQueueCount} авто`}.`
                  : 'Проверка у шлагбаума поставлена на удержание, пока ты за столом.'
              }
            </p>
            <div class="desk-stations">
              <button type="button" class="btn-primary desk-station-btn" data-action="return-monitor">
                <span class="desk-st-title">Вернуться к монитору</span>
                <span class="desk-st-sub">Камеры CAM-1..4 и пульт</span>
              </button>
              ${
                snapshot.shiftPhase === 'idle_empty'
                  ? `<button type="button" class="btn-primary desk-station-btn desk-call-btn" data-action="call-next-car">
                      <span class="desk-st-title">Открыть приём смены</span>
                      <span class="desk-st-sub">Вызвать первую машину к шлагбауму</span>
                    </button>`
                  : ''
              }
              <button type="button" class="btn-secondary desk-station-btn" data-action="open-dossier">
                <span class="desk-st-title">Альманах аномалий</span>
                <span class="desk-st-sub">Открыто записей: ${snapshot.save.discoveredAnomalies.length}/12</span>
              </button>
              <button type="button" class="btn-secondary desk-station-btn" data-action="open-shop">
                <span class="desk-st-title">Снабжение поста</span>
                <span class="desk-st-sub">Баланс: ${snapshot.save.credits} ₽ · Улучшения: ${snapshot.save.upgrades.length}/4</span>
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    rulesTitle.textContent =
      snapshot.mode === 'endless' ? 'Бесконечная смена' : `Ночь ${snapshot.nightNumber}`;
    rulesList.innerHTML = snapshot.nightConfig.rules
      .map((rule) => `<li>${rule}</li>`)
      .join('');

    camWindowTitle.textContent = CAMERA_TITLES[snapshot.activeCamera];
    kppWindow.dataset.camera = snapshot.activeCamera;
    kppWindow.dataset.tension = snapshot.tensionLevel;
    kppWindow.classList.toggle('is-dread', snapshot.dreadActive);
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
    const sceneKey = [
      snapshot.currentCar?.id ?? 'empty',
      snapshot.activeCamera,
      snapshot.shiftPhase,
      snapshot.remainingQueueCount,
      snapshot.spotlightOn ? '1' : '0',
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
        camera: snapshot.activeCamera,
        mode: snapshot.mode,
        shiftPhase: snapshot.shiftPhase,
        remainingQueueCount: snapshot.remainingQueueCount,
        spotlightOn: snapshot.spotlightOn,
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

    camOsdRight.textContent = `${snapshot.nightConfig.shiftDate} · ${
      snapshot.spotlightOverheated
        ? 'ИК ПЕРЕГРЕВ'
        : snapshot.spotlightOn
          ? 'ИК-СВЕТ ВКЛ'
          : 'НОЧНОЙ РЕЖИМ'
    }`;
    camOsdRight.classList.toggle('is-ir', snapshot.spotlightOn);
    camOsdRight.classList.toggle('is-overheat', snapshot.spotlightOverheated);

    shutterEl.classList.toggle(
      'is-closed',
      snapshot.screen === 'feedback' && snapshot.feedback?.actionAnimation === 'gate_close'
    );

    // Start-of-shift empty road overlay (like Papers, Please before calling the first visitor!)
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
                За стол / Снабжение
              </button>
            </div>
          </div>
        </div>
      `;
    } else {
      shiftStartEl.hidden = true;
    }

    // Top banner inside camera: Hallucination whisper > Arriving > Radio Hint > Driver Intercom
    if (snapshot.screen === 'playing') {
      if (snapshot.activeHallucination && snapshot.activeHallucination.camera === snapshot.activeCamera) {
        radioToast.hidden = false;
        radioToast.className = 'radio-toast is-hallucination';
        radioToast.innerHTML = `<span class="radio-tag is-urgent-tag">СБОЙ</span><span>${snapshot.activeHallucination.caption}</span>`;
      } else if (snapshot.shiftPhase === 'arriving') {
        radioToast.hidden = false;
        radioToast.className = 'radio-toast is-intercom';
        radioToast.innerHTML = `<span class="radio-tag is-intercom-tag">КПП-9</span><span>К шлагбауму подъезжает автомобиль...</span>`;
      } else if (snapshot.shiftPhase === 'idle_empty') {
        radioToast.hidden = false;
        radioToast.className = 'radio-toast is-intercom';
        radioToast.innerHTML = `<span class="radio-tag is-intercom-tag">ПОСТ</span><span>Нажмите «Вызвать первую машину» на CAM-1, чтобы начать приём.</span>`;
      } else if (snapshot.activeHint) {
        radioToast.hidden = false;
        radioToast.className = 'radio-toast is-radio';
        radioToast.innerHTML = `<span class="radio-tag">РАЦИЯ</span><span>${snapshot.activeHint.text}</span>`;
      } else if (snapshot.currentCar) {
        const isImpatient = snapshot.tensionLevel !== 'calm';
        const line = isImpatient
          ? snapshot.currentCar.impatientLine
          : snapshot.currentCar.intercomLine;
        radioToast.hidden = false;
        radioToast.className = isImpatient
          ? 'radio-toast is-intercom is-urgent'
          : 'radio-toast is-intercom';
        radioToast.innerHTML = `<span class="radio-tag ${
          isImpatient ? 'is-urgent-tag' : 'is-intercom-tag'
        }">${isImpatient ? 'ДАВЛЕНИЕ' : 'ИНТЕРКОМ'}</span><span>«${line}»</span>`;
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
            <span class="os-title-text">${snapshot.feedback.correct ? 'СИСТЕМА · ОК' : 'ТРЕВОГА · КПП-9'}</span>
            <span class="os-win-dots" aria-hidden="true"><span>!</span></span>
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

    spotlightBtn.disabled = disableActions || snapshot.spotlightOverheated;
    allowBtn.disabled = disableActions;
    denyBtn.disabled = disableActions;
    hintBtn.disabled = disableActions;
    passBtn.disabled = disableActions;
    journalBtn.disabled = disableCams;

    spotlightBtn.setAttribute('aria-pressed', String(snapshot.spotlightOn));
    spotlightBtn.classList.toggle('is-active', snapshot.spotlightOn);
    spotlightBtn.classList.toggle('is-overheated', snapshot.spotlightOverheated);

    if (snapshot.spotlightOverheated) {
      spotlightState.textContent = `ПЕРЕГРЕВ · ${snapshot.spotlightHeat}%`;
    } else if (snapshot.spotlightOn) {
      spotlightState.textContent = `ВКЛ · ${snapshot.spotlightHeat}%`;
    } else if (snapshot.spotlightHeat > 0) {
      spotlightState.textContent = `ОСТЫВАЕТ · ${snapshot.spotlightHeat}%`;
    } else {
      spotlightState.textContent = 'ВЫКЛ';
    }

    heatFill.style.width = `${snapshot.spotlightHeat}%`;
    heatFill.classList.toggle('is-hot', snapshot.spotlightHeat >= 72 || snapshot.spotlightOverheated);

    const zone = snapshot.activeHint?.zone ?? null;
    passBtn.classList.toggle('is-hint-pulse', zone === 'pass' && inInspect);
    journalBtn.classList.toggle('is-hint-pulse', zone === 'journal' && inInspect);
    spotlightBtn.classList.toggle('is-hint-pulse', zone === 'spotlight' && inInspect);
  }

  private renderOverlay(snapshot: GameSnapshot, overlay: HTMLElement): void {
    if (snapshot.screen === 'menu') {
      const continueNight = snapshot.save.unlockedNight;
      const primaryLabel =
        continueNight > 1 ? `Продолжить: Ночь ${continueNight}` : 'Начать смену';
      const overallAccuracy =
        snapshot.save.totalChecked > 0
          ? Math.round((snapshot.save.totalCorrect / snapshot.save.totalChecked) * 100)
          : null;
      const endlessUnlocked = snapshot.save.completedNights.includes(5);
      const isParanoia = snapshot.difficulty === 'paranoia';

      overlay.innerHTML = `
        <div class="os-window overlay-card menu-card">
          <div class="os-titlebar ${isParanoia ? 'os-titlebar-danger' : ''}">
            <span class="os-title-text">ОКО-КПП v2.1 — ТЕРМИНАЛ ДЕЖУРНОГО</span>
            <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
          </div>
          <div class="overlay-body">
            <div class="menu-badge ${isParanoia ? 'is-danger' : ''}">
              ${isParanoia ? 'РЕЖИМ ПАРАНОЙЯ · +75 ₽ ЗА АВТО' : `СЕКТОР 9 · БАЛАНС: ${snapshot.save.credits} ₽`}
            </div>
            <h1 class="menu-title">Ночная смена: КПП-9</h1>
            <p class="menu-lead">
              4 камеры наблюдения, разные водители, премии за смены, улучшения будки и 12 видов аномалий.
            </p>

            <div class="difficulty-row" role="group" aria-label="Сложность, Альманах и Снабжение">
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
              <button
                type="button"
                class="diff-btn diff-dossier"
                data-action="open-dossier"
              >Альманах: ${snapshot.save.discoveredAnomalies.length}/12</button>
              <button
                type="button"
                class="diff-btn diff-shop"
                data-action="open-shop"
              >Снабжение (${snapshot.save.credits} ₽)</button>
            </div>

            <div class="menu-primary-row">
              <button
                type="button"
                class="btn-primary btn-large"
                data-action="start-night"
                data-night="${continueNight}"
              >${primaryLabel}</button>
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
                ? `<p class="menu-stats">Проверено: <strong>${snapshot.save.totalChecked}</strong> · Точность: <strong>${overallAccuracy}%</strong> · Улучшения: <strong>${snapshot.save.upgrades.length}/4</strong> · Концовки: <strong>${snapshot.save.unlockedEndings.length}/4</strong></p>`
                : `<p class="menu-stats">5 ночей · 4 камеры · 12 аномалий · 4 улучшения · 4 концовки</p>`
            }
          </div>
        </div>
      `;
      return;
    }

    if (snapshot.screen === 'briefing' && snapshot.briefing) {
      const b = snapshot.briefing;
      overlay.innerHTML = `
        <div class="os-window overlay-card briefing-card">
          <div class="os-titlebar os-titlebar-amber">
            <span class="os-title-text">${b.fileName} — ВХОДЯЩАЯ ЗАПИСКА</span>
            <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
          </div>
          <div class="overlay-body briefing-body">
            <p class="briefing-author">ОТ: ${b.author}</p>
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
          ? `<p class="menu-stats">Проверено подряд: <strong>${snapshot.endlessStreak}</strong> · Личный рекорд: <strong>${snapshot.save.endlessBestStreak}</strong></p>`
          : '';
      overlay.innerHTML = `
        <div class="os-window overlay-card gameover-card">
          <div class="os-titlebar os-titlebar-danger">
            <span class="os-title-text">ОШИБКА ДОПУСКА · КПП-9</span>
            <span class="os-win-dots" aria-hidden="true"><span>!</span></span>
          </div>
          <div class="overlay-body">
            <div class="menu-badge is-danger">ТРЕВОГА · 0 ЖИЗНЕЙ</div>
            <h1 class="overlay-title">${snapshot.mode === 'endless' ? 'Бесконечная смена окончена' : 'Смена провалена'}</h1>
            <p class="overlay-reason">${lastReason}</p>
            ${endlessRow}
            <div class="overlay-actions">
              <button type="button" class="btn-primary btn-large" data-action="restart-night">
                ${snapshot.mode === 'endless' ? 'Начать смену заново' : 'Начать ночь заново'}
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
      const accuracy =
        snapshot.nightStats.checked > 0
          ? Math.round((snapshot.nightStats.correct / snapshot.nightStats.checked) * 100)
          : 100;
      const shiftTotalEarned =
        Math.max(0, snapshot.nightStats.earnedCredits) + snapshot.nightStats.perfectBonus;
      overlay.innerHTML = `
        <div class="os-window overlay-card complete-card">
          <div class="os-titlebar">
            <span class="os-title-text">ОТЧЁТ_СМЕНЫ.LOG</span>
            <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
          </div>
          <div class="overlay-body">
            <div class="menu-badge is-ok">СМЕНА ЗАВЕРШЕНА · +${shiftTotalEarned} ₽</div>
            <h1 class="overlay-title">Ночь ${snapshot.nightNumber} пройдена</h1>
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
            ${
              snapshot.nightStats.perfectBonus > 0
                ? `<p class="menu-stats">Идеальная смена без ошибок: бонус <strong>+${snapshot.nightStats.perfectBonus} ₽</strong>!</p>`
                : ''
            }
            <div class="overlay-actions">
              <button type="button" class="btn-primary btn-large" data-action="next-night">
                Следующая ночь (${snapshot.nightNumber + 1}/5)
              </button>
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
        <div class="os-window overlay-card victory-card">
          <div class="os-titlebar os-titlebar-amber">
            <span class="os-title-text">ИТОГ_НЕДЕЛИ.LOG</span>
            <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
          </div>
          <div class="overlay-body">
            <div class="menu-badge is-ok">${ending ? ending.badge : 'РАССВЕТ · КПП-9'}</div>
            <h1 class="overlay-title">${ending ? ending.title : 'Все 5 ночей пройдены!'}</h1>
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
                <strong class="stat-value">${snapshot.save.discoveredAnomalies.length}/12</strong>
              </div>
              <div class="stat-box">
                <span class="stat-label">Концовки</span>
                <strong class="stat-value">${snapshot.save.unlockedEndings.length}/4</strong>
              </div>
            </div>
            <p class="menu-stats">Общая точность: <strong>${totalAcc}%</strong> · Баланс: <strong>${snapshot.save.credits} ₽</strong></p>
            <div class="overlay-actions">
              <button type="button" class="btn-primary btn-large" data-action="start-endless">
                Бесконечная смена
              </button>
              <button type="button" class="btn-secondary" data-action="open-shop">
                Снабжение (${snapshot.save.credits} ₽)
              </button>
              <button type="button" class="btn-secondary" data-action="open-dossier">
                Альманах (${snapshot.save.discoveredAnomalies.length}/12)
              </button>
              <button type="button" class="btn-ghost" data-action="go-menu">
                В меню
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

    if (snapshot.dossierOpen) {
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
        snapshot.save.upgrades
      );
      if (!this.shopDialog.open) {
        this.shopDialog.showModal();
      }
    } else if (this.shopDialog.open) {
      this.shopDialog.close();
    }

    const showPauseModal =
      (snapshot.screen === 'playing' || snapshot.screen === 'feedback') &&
      snapshot.paused &&
      !snapshot.pauseReasons.includes('ad');

    if (showPauseModal) {
      const autoReason = snapshot.pauseReasons.includes('blur')
        ? 'Терминал автоматически приостановлен при потере фокуса вкладки.'
        : 'Смена приостановлена. Освежите правила текущей смены.';
      this.pauseDialog.innerHTML = `
        <div class="os-window modal-card pause-card">
          <div class="os-titlebar os-titlebar-amber">
            <span class="os-title-text">ПАУЗА.EXE — ${snapshot.nightConfig.title}</span>
            <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
          </div>
          <div class="modal-body">
            <div class="modal-head">
              <h1 id="pause-dialog-title">Пауза · ${snapshot.nightConfig.title}</h1>
            </div>
            <p class="modal-subtitle">${autoReason}</p>
            <ul class="pause-rules-list">
              ${snapshot.nightConfig.rules.map((r) => `<li>${r}</li>`).join('')}
            </ul>
            <div class="pause-actions">
              <button type="button" class="btn-primary" data-action="resume-pause" autofocus>
                Продолжить смену
              </button>
              <button type="button" class="btn-secondary" data-action="open-dossier">
                Альманах (${snapshot.save.discoveredAnomalies.length}/12)
              </button>
              <button type="button" class="btn-secondary" data-action="toggle-mute">
                ${snapshot.save.muted ? 'Включить звук' : 'Выключить звук'}
              </button>
              <button type="button" class="btn-secondary" data-action="restart-night">
                Начать смену заново
              </button>
              <button type="button" class="btn-ghost" data-action="go-menu">
                В главное меню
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
    if (this.journalDialog.open) this.journalDialog.close();
    if (this.pauseDialog.open) this.pauseDialog.close();
  }
}
