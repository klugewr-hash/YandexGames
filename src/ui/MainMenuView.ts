import type { GameSnapshot } from '../engine/GameState';
import { ANOMALIES, NIGHTS, buildDailyShift, getTodayDateKey } from '../engine/NightGenerator';
import { formatPlayTime } from '../engine/SaveManager';
import { DIFFICULTY_LABELS } from './SaveSlotsModal';

export function renderMainMenuMarkup(snapshot: GameSnapshot): string {
  const activeSlot = snapshot.profile.slots[snapshot.activeSlotId];
  const continueNight = snapshot.save.unlockedNight;
  const hasCheckpoint = Boolean(activeSlot.checkpoint);
  const cp = activeSlot.checkpoint;

  const primaryAction = hasCheckpoint ? 'resume-checkpoint' : 'start-night';
  const primaryLabel = hasCheckpoint && cp
    ? `Продолжить смену (Ночь ${cp.nightNumber} · авто ${cp.currentCarIndex + 1})`
    : activeSlot.occupied && continueNight > 1
      ? `Продолжить: Ночь ${continueNight}`
      : 'Заступить на смену';

  const overallAccuracy =
    snapshot.save.totalChecked > 0
      ? Math.round((snapshot.save.totalCorrect / snapshot.save.totalChecked) * 100)
      : null;
  const endlessUnlocked =
    snapshot.save.completedNights.includes(5) ||
    snapshot.profile.meta.unlockedEndings.length > 0;
  const isParanoia = snapshot.difficulty === 'paranoia';
  const todayKey = getTodayDateKey();
  const todayShift = buildDailyShift(todayKey);
  const dailyDone =
    snapshot.save.dailyCompletedDate === todayKey ||
    snapshot.profile.meta.dailyCompletedDate === todayKey;

  const slotSummary = `${activeSlot.label} · ${DIFFICULTY_LABELS[snapshot.difficulty]}${
    snapshot.ironman ? ' · Железная' : ''
  } · ${snapshot.save.credits} ₽${
    activeSlot.playTimeSec > 0 ? ` · ${formatPlayTime(activeSlot.playTimeSec)}` : ''
  }`;

  return `
    <div class="paper-card overlay-card menu-card">
      <div class="overlay-body">
        <div class="paper-head">
          <span>Пост КПП-9</span>
          <span>Ночное дежурство</span>
        </div>
        <div class="paper-stamp ${isParanoia || snapshot.ironman ? 'is-danger' : ''}">
          ${slotSummary}
        </div>
        <h1 class="menu-title">Ночная смена: КПП-9</h1>
        <p class="menu-lead">
          Проверяй машины на въезде по камерам, пропускам и рентгену. Не пропускай то, чему здесь не место.
        </p>

        <div class="menu-nav-row" role="navigation" aria-label="Разделы игры">
          <button type="button" class="menu-link" data-action="open-slots">
            Сохранения <span>${activeSlot.label}</span>
          </button>
          <button type="button" class="menu-link" data-action="open-dossier">
            Альманах <span>${snapshot.save.discoveredAnomalies.length}/${ANOMALIES.length}</span>
          </button>
          <button type="button" class="menu-link" data-action="open-shop">
            Снабжение <span>${snapshot.save.credits} ₽</span>
          </button>
          <button type="button" class="menu-link" data-action="open-settings-modal">
            Настройки
          </button>
          <button type="button" class="menu-link menu-link-exit" data-action="ask-exit">
            Выход
          </button>
        </div>

        <div class="menu-primary-row">
          <button
            type="button"
            class="btn-primary btn-large"
            data-action="${primaryAction}"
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
                  Бесконечная смена (Рекорд: ${Math.max(snapshot.save.endlessBestStreak, snapshot.profile.meta.endlessBestStreak)})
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
            ? `<p class="menu-stats">Проверено машин: <strong>${snapshot.save.totalChecked}</strong>, точность <strong>${overallAccuracy}%</strong>, концовок <strong>${snapshot.profile.meta.unlockedEndings.length}/4</strong></p>`
            : `<p class="menu-stats">Пять ночных смен, 4 камеры, рентген-сканер, 3 слота сохранений и ${ANOMALIES.length} аномалий</p>`
        }
      </div>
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
          Все слоты сохранений и настройки уже записаны. Звук будет отключён, и пост перейдёт в режим ожидания.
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
          Журнал смены и настройки сохранены. Теперь можно спокойно закрыть вкладку или окно браузера.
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
