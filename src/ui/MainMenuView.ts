import type { GameSnapshot } from '../engine/GameState';

export function renderMainMenuMarkup(_snapshot: GameSnapshot): string {
  return `
    <div class="title-screen" role="region" aria-label="Главное меню">
      <div class="title-rain-layer" aria-hidden="true"></div>
      <header class="title-header">
        <h1 class="title-logo">
          <span class="title-logo-main">НОЧНАЯ СМЕНА</span>
          <span class="title-logo-sub">КПП-9</span>
        </h1>
      </header>

      <nav class="title-menu-stack" aria-label="Меню игры">
        <button type="button" class="title-btn title-btn-primary" data-action="menu-new-game" autofocus>
          НОВАЯ ИГРА
        </button>
        <button type="button" class="title-btn" data-action="menu-load-game">
          ЗАГРУЗИТЬ ИГРУ
        </button>
        <button type="button" class="title-btn" data-action="open-settings-modal">
          НАСТРОЙКИ
        </button>
        <button type="button" class="title-btn title-btn-exit" data-action="ask-exit">
          ВЫЙТИ
        </button>
      </nav>
    </div>
  `;
}

export function renderExitConfirmMarkup(): string {
  return `
    <div class="paper-card modal-card pause-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9</span>
          <span>Завершение работы</span>
        </div>
        <div class="modal-head">
          <h1 id="exit-dialog-title">Выйти из игры?</h1>
        </div>
        <p class="modal-subtitle">
          Слоты сохранений и настройки уже записаны. Звук отключится, терминал перейдёт в ожидание.
        </p>
        <div class="pause-actions">
          <button type="button" class="btn-primary" data-action="confirm-exit" autofocus>
            Выйти из игры
          </button>
          <button type="button" class="btn-ghost" data-action="cancel-exit">
            Остаться на посту
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderExitedScreenMarkup(): string {
  return `
    <div class="paper-card overlay-card exited-card">
      <div class="overlay-body">
        <div class="paper-head">
          <span>КПП-9</span>
          <span>Терминал отключён</span>
        </div>
        <div class="paper-stamp is-ok">Данные сохранены</div>
        <h1 class="overlay-title">Смена закрыта</h1>
        <p class="menu-lead">
          Журнал смены и настройки сохранены. Можно спокойно закрыть вкладку браузера.
        </p>
        <div class="overlay-actions">
          <button type="button" class="btn-primary btn-large" data-action="return-from-exit" autofocus>
            Вернуться в главное меню
          </button>
        </div>
      </div>
    </div>
  `;
}
