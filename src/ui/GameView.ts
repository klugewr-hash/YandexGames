import menuBgUrl from '../assets/kpp9_menu_bg.webp';
import windowBgUrl from '../assets/kpp9_window_bg.webp';
import { NIGHTS } from '../engine/NightGenerator';
import type { GameSnapshot } from '../engine/GameState';
import { renderJournalMarkup } from './JournalModal';
import { attachLightDismissFallback, renderPassDocumentMarkup } from './PassModal';
import { renderCheckpointScene } from './SceneRenderer';

export interface GameViewCallbacks {
  onStartNight(nightNumber: number): void;
  onToggleSpotlight(): void;
  onTogglePass(open: boolean): void;
  onToggleJournal(open: boolean): void;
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

export class GameView {
  private readonly root: HTMLElement;
  private readonly callbacks: GameViewCallbacks;
  private passDialog!: HTMLDialogElement;
  private journalDialog!: HTMLDialogElement;
  private pauseDialog!: HTMLDialogElement;
  private lastScreen: string | null = null;
  private currentSnapshot: GameSnapshot | null = null;

  constructor(root: HTMLElement, callbacks: GameViewCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.mountShell();
  }

  private mountShell(): void {
    this.root.innerHTML = `
      <div class="kpp-shell" data-screen="menu">
        <div class="rain-layer" aria-hidden="true"></div>

        <!-- Gameplay Layout -->
        <div class="game-layout" id="game-layout">
          <header class="hud-bar">
            <div class="hud-group">
              <span class="hud-pill hud-night" id="hud-night">НОЧЬ 1/5</span>
              <span class="hud-pill hud-date" id="hud-date">14.11</span>
              <span class="hud-pill hud-car" id="hud-car">МАШИНА 1/5</span>
            </div>

            <div class="hud-lives" id="hud-lives" aria-label="Жизни смены"></div>

            <div class="hud-actions">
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
              >Пауза / Правила</button>
            </div>
          </header>

          <main class="booth-grid">
            <!-- Left: Rules Tablet -->
            <aside class="rules-tablet" aria-label="Правила ночи">
              <div class="tablet-clip" aria-hidden="true"></div>
              <div class="tablet-header">
                <span class="tablet-kicker">РЕГЛАМЕНТ</span>
                <h2 class="tablet-title" id="rules-title">Правила ночи</h2>
              </div>
              <ul class="rules-list" id="rules-list"></ul>
            </aside>

            <!-- Center: KPP Window + Bottom Document Bar -->
            <section class="window-column" aria-label="Окно КПП">
              <div
                class="kpp-window"
                id="kpp-window"
                style="--window-bg: url('${windowBgUrl}')"
              >
                <div class="scene-host" id="scene-host"></div>
                <div class="shutter-overlay" id="shutter-overlay" aria-hidden="true">
                  <div class="shutter-badge">ШЛЮЗ ЗАКРЫТ</div>
                </div>
                <div class="radio-toast" id="radio-toast" hidden></div>
                <div class="feedback-overlay" id="feedback-overlay" hidden></div>
              </div>

              <div class="doc-tray">
                <button
                  type="button"
                  class="pass-preview-btn"
                  id="btn-pass"
                  aria-label="Открыть пропуск"
                >
                  <span class="pass-preview-badge">ПРОПУСК</span>
                  <span class="pass-preview-plate" id="pass-preview-plate">А 000 АА</span>
                  <span class="pass-preview-hint">Нажми, чтобы сверить</span>
                </button>

                <button
                  type="button"
                  class="journal-btn"
                  id="btn-journal"
                  aria-label="Открыть журнал проехавших"
                >
                  <span class="journal-btn-title">Журнал</span>
                  <span class="journal-btn-count" id="journal-count">0</span>
                </button>
              </div>
            </section>

            <!-- Right: Operator Console -->
            <aside class="control-console" aria-label="Пульт дежурного">
              <button
                type="button"
                class="console-btn btn-spotlight"
                id="btn-spotlight"
                aria-pressed="false"
              >
                <span class="spotlight-led" aria-hidden="true"></span>
                <span class="btn-label-stack">
                  <span class="btn-main-text">ПРОЖЕКТОР</span>
                  <span class="btn-sub-text" id="spotlight-state">ВЫКЛ</span>
                </span>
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
            </aside>
          </main>
        </div>

        <!-- Full-screen State Overlay (Menu / Night Complete / Game Over / Victory) -->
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
      </div>
    `;

    this.passDialog = this.root.querySelector('#pass-dialog') as HTMLDialogElement;
    this.journalDialog = this.root.querySelector('#journal-dialog') as HTMLDialogElement;
    this.pauseDialog = this.root.querySelector('#pause-dialog') as HTMLDialogElement;

    attachLightDismissFallback(this.passDialog);
    attachLightDismissFallback(this.journalDialog);
    attachLightDismissFallback(this.pauseDialog);

    this.bindEvents();
  }

  private bindEvents(): void {
    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.callbacks.onToggleMute();
    });
    this.root.querySelector('#btn-pause')?.addEventListener('click', () => {
      this.callbacks.onPauseToggle(true);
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

    this.pauseDialog.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const action = target?.closest<HTMLElement>('[data-action]')?.dataset.action;
      if (action === 'resume-pause') {
        this.callbacks.onPauseToggle(false);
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
      this.closeAllDialogs();
      this.renderOverlay(snapshot, overlay);
    }

    this.syncDialogs(snapshot);
    this.lastScreen = snapshot.screen;
  }

  private renderGameplay(snapshot: GameSnapshot): void {
    const hudNight = this.root.querySelector('#hud-night')!;
    const hudDate = this.root.querySelector('#hud-date')!;
    const hudCar = this.root.querySelector('#hud-car')!;
    const hudLives = this.root.querySelector('#hud-lives')!;
    const btnMute = this.root.querySelector('#btn-mute') as HTMLButtonElement;
    const rulesTitle = this.root.querySelector('#rules-title')!;
    const rulesList = this.root.querySelector('#rules-list')!;
    const sceneHost = this.root.querySelector('#scene-host')!;
    const shutterEl = this.root.querySelector('#shutter-overlay') as HTMLElement;
    const radioToast = this.root.querySelector('#radio-toast') as HTMLElement;
    const feedbackEl = this.root.querySelector('#feedback-overlay') as HTMLElement;
    const passBtn = this.root.querySelector('#btn-pass') as HTMLButtonElement;
    const passPlate = this.root.querySelector('#pass-preview-plate')!;
    const journalBtn = this.root.querySelector('#btn-journal') as HTMLButtonElement;
    const journalCount = this.root.querySelector('#journal-count')!;
    const spotlightBtn = this.root.querySelector('#btn-spotlight') as HTMLButtonElement;
    const spotlightState = this.root.querySelector('#spotlight-state')!;
    const allowBtn = this.root.querySelector('#btn-allow') as HTMLButtonElement;
    const denyBtn = this.root.querySelector('#btn-deny') as HTMLButtonElement;
    const hintBtn = this.root.querySelector('#btn-hint') as HTMLButtonElement;

    hudNight.textContent = `НОЧЬ ${snapshot.nightNumber}/5`;
    hudDate.textContent = snapshot.nightConfig.shiftDate;
    hudCar.textContent = `МАШИНА ${Math.min(snapshot.currentCarIndex + 1, snapshot.cars.length)}/${snapshot.cars.length}`;

    hudLives.innerHTML = Array.from({ length: snapshot.maxLives }, (_, i) => {
      const alive = i < snapshot.lives;
      return `<span class="life-bulb ${alive ? 'is-on' : 'is-dead'}" title="${alive ? 'Дежурство в норме' : 'Нарушение'}" aria-hidden="true"></span>`;
    }).join('');
    hudLives.setAttribute('aria-label', `Жизни: ${snapshot.lives} из ${snapshot.maxLives}`);

    btnMute.textContent = snapshot.save.muted ? 'Звук: ВЫКЛ' : 'Звук: ВКЛ';
    btnMute.classList.toggle('is-muted', snapshot.save.muted);

    rulesTitle.textContent = `Правила · Ночь ${snapshot.nightNumber}`;
    rulesList.innerHTML = snapshot.nightConfig.rules
      .map((rule) => `<li>${rule}</li>`)
      .join('');

    if (snapshot.currentCar) {
      sceneHost.innerHTML = renderCheckpointScene({
        car: snapshot.currentCar,
        spotlightOn: snapshot.spotlightOn,
        feedback: snapshot.feedback,
        highlightZone: snapshot.activeHint?.zone ?? null
      });
      passPlate.textContent = snapshot.currentCar.pass.plate;
    }

    shutterEl.classList.toggle(
      'is-closed',
      snapshot.screen === 'feedback' && snapshot.feedback?.actionAnimation === 'gate_close'
    );

    if (snapshot.activeHint && snapshot.screen === 'playing') {
      radioToast.hidden = false;
      radioToast.innerHTML = `<span class="radio-tag">РАЦИЯ</span><span>${snapshot.activeHint.text}</span>`;
    } else {
      radioToast.hidden = true;
    }

    if (snapshot.screen === 'feedback' && snapshot.feedback) {
      feedbackEl.hidden = false;
      feedbackEl.className = `feedback-overlay ${snapshot.feedback.correct ? 'is-ok' : 'is-bad'}`;
      feedbackEl.innerHTML = `
        <div class="feedback-card">
          <p class="feedback-headline">${snapshot.feedback.headline}</p>
          <p class="feedback-reason">${snapshot.feedback.reason}</p>
          <button type="button" class="btn-primary feedback-next-btn">
            ${snapshot.lives <= 0 ? 'К итогам ошибки' : 'Далее'}
          </button>
        </div>
      `;
    } else {
      feedbackEl.hidden = true;
    }

    journalCount.textContent = String(snapshot.passedLog.length);

    const disableActions = snapshot.screen !== 'playing' || snapshot.paused;
    spotlightBtn.disabled = disableActions;
    allowBtn.disabled = disableActions;
    denyBtn.disabled = disableActions;
    hintBtn.disabled = disableActions;
    passBtn.disabled = disableActions;
    journalBtn.disabled = disableActions;

    spotlightBtn.setAttribute('aria-pressed', String(snapshot.spotlightOn));
    spotlightBtn.classList.toggle('is-active', snapshot.spotlightOn);
    spotlightState.textContent = snapshot.spotlightOn ? 'ВКЛ' : 'ВЫКЛ';

    const zone = snapshot.activeHint?.zone ?? null;
    passBtn.classList.toggle('is-hint-pulse', zone === 'pass');
    journalBtn.classList.toggle('is-hint-pulse', zone === 'journal');
    spotlightBtn.classList.toggle('is-hint-pulse', zone === 'spotlight');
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

      overlay.innerHTML = `
        <div class="overlay-card menu-card">
          <div class="menu-badge">ПОСТ КОНТРОЛЯ · СЕКТОР 9</div>
          <h1 class="menu-title">Ночная смена: КПП-9</h1>
          <p class="menu-lead">
            Проверяй пропуска, включай прожектор и отсекай аномалии на ночном КПП.
            На каждую смену даётся 2 лампы допуска.
          </p>

          <div class="menu-primary-row">
            <button
              type="button"
              class="btn-primary btn-large"
              data-action="start-night"
              data-night="${continueNight}"
            >${primaryLabel}</button>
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
              ? `<p class="menu-stats">Проверено машин: <strong>${snapshot.save.totalChecked}</strong> · Точность: <strong>${overallAccuracy}%</strong></p>`
              : `<p class="menu-stats">5 ночей · 12 видов аномалий · Автосохранение смены</p>`
          }
        </div>
      `;
      return;
    }

    if (snapshot.screen === 'game_over') {
      const lastReason = snapshot.feedback?.reason ?? 'Исчерпан лимит ошибок на смене.';
      overlay.innerHTML = `
        <div class="overlay-card gameover-card">
          <div class="menu-badge is-danger">ТРЕВОГА · КПП-9</div>
          <h1 class="overlay-title">Смена провалена</h1>
          <p class="overlay-reason">${lastReason}</p>
          <div class="overlay-actions">
            <button type="button" class="btn-primary btn-large" data-action="restart-night">
              Начать ночь заново
            </button>
            <button type="button" class="btn-secondary" data-action="reward-continue">
              Продолжить с этой машины (Реклама)
            </button>
            <button type="button" class="btn-ghost" data-action="go-menu">
              В главное меню
            </button>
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
      overlay.innerHTML = `
        <div class="overlay-card complete-card">
          <div class="menu-badge is-ok">СМЕНА ЗАВЕРШЕНА</div>
          <h1 class="overlay-title">Ночь ${snapshot.nightNumber} пройдена</h1>
          <div class="stats-grid">
            <div class="stat-box">
              <span class="stat-label">Проверено машин</span>
              <strong class="stat-value">${snapshot.nightStats.checked}</strong>
            </div>
            <div class="stat-box">
              <span class="stat-label">Точность</span>
              <strong class="stat-value">${accuracy}%</strong>
            </div>
            <div class="stat-box">
              <span class="stat-label">Осталось жизней</span>
              <strong class="stat-value">${snapshot.lives}/${snapshot.maxLives}</strong>
            </div>
          </div>
          <div class="overlay-actions">
            <button type="button" class="btn-primary btn-large" data-action="next-night">
              Следующая ночь (${snapshot.nightNumber + 1}/5)
            </button>
            <button type="button" class="btn-ghost" data-action="go-menu">
              В главное меню
            </button>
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
      overlay.innerHTML = `
        <div class="overlay-card victory-card">
          <div class="menu-badge is-ok">РАССВЕТ · КПП-9</div>
          <h1 class="overlay-title">Все 5 ночей пройдены!</h1>
          <p class="menu-lead">
            Ты удержал периметр КПП-9 до конца недели и распознал все аномалии.
          </p>
          <div class="stats-grid">
            <div class="stat-box">
              <span class="stat-label">Точность Ночи 5</span>
              <strong class="stat-value">${nightAcc}%</strong>
            </div>
            <div class="stat-box">
              <span class="stat-label">Всего проверено</span>
              <strong class="stat-value">${snapshot.save.totalChecked}</strong>
            </div>
            <div class="stat-box">
              <span class="stat-label">Общая точность</span>
              <strong class="stat-value">${totalAcc}%</strong>
            </div>
          </div>
          <div class="overlay-actions">
            <button type="button" class="btn-primary btn-large" data-action="start-night" data-night="1">
              Пройти с Ночи 1
            </button>
            <button type="button" class="btn-ghost" data-action="go-menu">
              В главное меню
            </button>
          </div>
        </div>
      `;
    }
  }

  private syncDialogs(snapshot: GameSnapshot): void {
    // Pass modal
    if (snapshot.passOpen && snapshot.currentCar && snapshot.screen === 'playing') {
      this.passDialog.innerHTML = renderPassDocumentMarkup(
        snapshot.currentCar.pass,
        snapshot.nightConfig.shiftDate
      );
      if (!this.passDialog.open) {
        this.passDialog.showModal();
      }
    } else if (this.passDialog.open) {
      this.passDialog.close();
    }

    // Journal modal
    if (snapshot.journalOpen && snapshot.screen === 'playing') {
      this.journalDialog.innerHTML = renderJournalMarkup(snapshot.passedLog);
      if (!this.journalDialog.open) {
        this.journalDialog.showModal();
      }
    } else if (this.journalDialog.open) {
      this.journalDialog.close();
    }

    // Pause / Rules modal
    const showPauseModal =
      (snapshot.screen === 'playing' || snapshot.screen === 'feedback') &&
      snapshot.paused &&
      !snapshot.pauseReasons.includes('ad');

    if (showPauseModal) {
      const autoReason = snapshot.pauseReasons.includes('blur')
        ? 'Игра автоматически поставлена на паузу при переключении вкладки.'
        : 'Смена приостановлена. Освежите правила текущей ночи.';
      this.pauseDialog.innerHTML = `
        <div class="modal-card pause-card">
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
            <button type="button" class="btn-secondary" data-action="toggle-mute">
              ${snapshot.save.muted ? 'Включить звук' : 'Выключить звук'}
            </button>
            <button type="button" class="btn-secondary" data-action="restart-night">
              Начать ночь заново
            </button>
            <button type="button" class="btn-ghost" data-action="go-menu">
              В главное меню
            </button>
          </div>
        </div>
      `;
      if (!this.pauseDialog.open) {
        this.pauseDialog.showModal();
      }
    } else if (this.pauseDialog.open) {
      this.pauseDialog.close();
    }

    // Reset feedback focus subtly when changing screens
    if (this.lastScreen !== snapshot.screen && snapshot.screen === 'feedback') {
      const nextBtn = this.root.querySelector<HTMLButtonElement>('.feedback-next-btn');
      nextBtn?.focus();
    }
  }

  private closeAllDialogs(): void {
    if (this.passDialog.open) this.passDialog.close();
    if (this.journalDialog.open) this.journalDialog.close();
    if (this.pauseDialog.open) this.pauseDialog.close();
  }
}
