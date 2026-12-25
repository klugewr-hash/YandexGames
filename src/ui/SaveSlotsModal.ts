import {
  SAVE_SLOT_IDS,
  formatPlayTime
} from '../engine/SaveManager';
import type {
  CustomDifficultyConfig,
  DifficultyMode,
  SaveProfileV2,
  SaveSlotId
} from '../engine/types';

export interface SaveSlotsRenderState {
  profile: SaveProfileV2;
  newGameSlot: SaveSlotId | null;
  draftDifficulty: DifficultyMode;
  draftCustom: CustomDifficultyConfig;
  draftIronman: boolean;
  confirmDeleteSlot: SaveSlotId | null;
  ioStatus: string | null;
}

export const DIFFICULTY_LABELS: Record<DifficultyMode, string> = {
  story: 'Сюжет',
  standard: 'Стандарт',
  paranoia: 'Паранойя',
  custom: 'Своя смена'
};

const DIFFICULTY_DESC: Record<DifficultyMode, string> = {
  story: '3 лампы допуска, мягкий таймер (+45%), медленный нагрев прожектора, редкие сбои щитка (+45 ₽/авто).',
  standard: '2 лампы допуска, базовый баланс смен, щитка и прожектора (+50 ₽/авто).',
  paranoia: '2 лампы, жёсткий таймер, обманчивые ответы водителей, частые сбои и путь к секретной концовке (+75 ₽/авто).',
  custom: 'Тонкая настройка числа ламп, таймера, нагрева, сбоев щитка и режима «Железная смена».'
};

export function renderSaveSlotsMarkup(state: SaveSlotsRenderState): string {
  const { profile, newGameSlot, draftDifficulty, draftCustom, draftIronman, confirmDeleteSlot, ioStatus } = state;

  if (newGameSlot) {
    const slotNum = newGameSlot === 'slot_1' ? 1 : newGameSlot === 'slot_2' ? 2 : 3;
    const isCustom = draftDifficulty === 'custom';
    const isOverwrite = profile.slots[newGameSlot].occupied;

    return `
      <div class="paper-card modal-card slots-card">
        <div class="modal-body">
          <div class="paper-head">
            <span>КПП-9</span>
            <span>Назначение на смену · Слот ${slotNum}</span>
          </div>
          <div class="modal-head">
            <h1 id="slots-dialog-title">Новая игра — Слот ${slotNum}</h1>
            <button type="button" class="retro-btn" data-action="slots-cancel-new">Назад</button>
          </div>
          ${
            isOverwrite
              ? `<p class="slots-warn">В слоте ${slotNum} уже есть сохранение — при старте новой смены оно будет перезаписано.</p>`
              : `<p class="modal-subtitle">Выбери уровень сложности для новой вахты.</p>`
          }

          <div class="diff-preset-grid" role="group" aria-label="Выбор уровня сложности">
            ${(['story', 'standard', 'paranoia', 'custom'] as DifficultyMode[])
              .map(
                (mode) => `
              <button
                type="button"
                class="diff-preset-btn ${draftDifficulty === mode ? 'is-selected' : ''} ${mode === 'paranoia' ? 'is-paranoia' : ''}"
                data-action="slots-set-diff"
                data-difficulty="${mode}"
                aria-pressed="${draftDifficulty === mode}"
              >
                <strong>${DIFFICULTY_LABELS[mode]}</strong>
              </button>
            `
              )
              .join('')}
          </div>

          <p class="diff-preset-desc">${DIFFICULTY_DESC[draftDifficulty]}</p>

          ${
            isCustom
              ? `
            <div class="custom-diff-box">
              <label class="setting-row">
                <span>Лампы допуска: <strong>${draftCustom.maxLives}</strong></span>
                <input type="range" min="1" max="3" step="1" value="${draftCustom.maxLives}" data-custom-field="maxLives" />
              </label>
              <label class="setting-row">
                <span>Таймер терпения: <strong>${Math.round(draftCustom.patienceMultiplier * 100)}%</strong></span>
                <input type="range" min="65" max="150" step="5" value="${Math.round(draftCustom.patienceMultiplier * 100)}" data-custom-field="patienceMultiplier" />
              </label>
              <label class="setting-row">
                <span>Нагрев прожектора: <strong>${Math.round(draftCustom.heatMultiplier * 100)}%</strong></span>
                <input type="range" min="65" max="140" step="5" value="${Math.round(draftCustom.heatMultiplier * 100)}" data-custom-field="heatMultiplier" />
              </label>
              <label class="setting-row">
                <span>Интервал сбоев щитка: <strong>${Math.round(draftCustom.fuseMultiplier * 100)}%</strong></span>
                <input type="range" min="65" max="150" step="5" value="${Math.round(draftCustom.fuseMultiplier * 100)}" data-custom-field="fuseMultiplier" />
              </label>
              <label class="setting-check">
                <input type="checkbox" ${draftCustom.deceptiveDialogue ? 'checked' : ''} data-custom-field="deceptiveDialogue" />
                <span>Обманчивые реплики водителей (аномалии звучат спокойно)</span>
              </label>
            </div>
          `
              : ''
          }

          <label class="setting-check ironman-check">
            <input type="checkbox" ${draftIronman ? 'checked' : ''} data-action="slots-toggle-ironman" />
            <span><strong>Железная смена</strong> — без продолжения за рекламу, жёсткая фиксация ошибок</span>
          </label>

          <div class="overlay-actions slots-footer-actions">
            <button type="button" class="btn-primary btn-large" data-action="slots-confirm-new" data-slot="${newGameSlot}" autofocus>
              Начать смену (Ночь 1)
            </button>
            <button type="button" class="btn-ghost" data-action="slots-cancel-new">Отмена</button>
          </div>
        </div>
      </div>
    `;
  }

  const slotCards = SAVE_SLOT_IDS.map((slotId) => {
    const slot = profile.slots[slotId];
    const isActive = profile.activeSlotId === slotId;
    const isConfirmingDel = confirmDeleteSlot === slotId;
    const acc =
      slot.save.totalChecked > 0
        ? Math.round((slot.save.totalCorrect / slot.save.totalChecked) * 100)
        : null;
    const cpText = slot.checkpoint
      ? `Пауза в смене: ${slot.checkpoint.mode === 'daily' ? 'Смена дня' : `Ночь ${slot.checkpoint.nightNumber}`} · авто ${slot.checkpoint.currentCarIndex + 1}`
      : null;

    return `
      <article class="slot-card ${isActive ? 'is-active-slot' : ''} ${slot.occupied ? '' : 'is-empty-slot'}">
        <div class="slot-head">
          <div class="slot-title-group">
            <strong class="slot-name">${slot.label}</strong>
            ${isActive ? `<span class="slot-badge is-current">АКТИВНЫЙ</span>` : ''}
            ${slot.occupied ? `<span class="slot-badge">${DIFFICULTY_LABELS[slot.difficulty]}</span>` : ''}
            ${slot.ironman ? `<span class="slot-badge is-danger">ЖЕЛЕЗНАЯ</span>` : ''}
          </div>
          <span class="slot-time">${slot.occupied ? formatPlayTime(slot.playTimeSec) : 'Пусто'}</span>
        </div>

        ${
          slot.occupied
            ? `
          <div class="slot-meta">
            <span>Ночь ${slot.save.unlockedNight}/5</span>
            <span>Баланс: ${slot.save.credits} ₽</span>
            <span>${acc !== null ? `Точность: ${acc}%` : 'Без завершённых авто'}</span>
          </div>
          ${cpText ? `<p class="slot-cp">${cpText}</p>` : ''}
        `
            : `<p class="slot-empty-desc">Свободная ячейка. Можно начать новую вахту с отдельной сложностью.</p>`
        }

        <div class="slot-actions">
          ${
            slot.occupied
              ? `
            <button type="button" class="btn-primary slot-btn" data-action="slots-load" data-slot="${slotId}">
              ${isActive ? (slot.checkpoint ? 'Продолжить смену' : 'Выбран') : 'Загрузить'}
            </button>
            <button type="button" class="btn-secondary slot-btn" data-action="slots-open-new" data-slot="${slotId}">
              Новая игра
            </button>
            ${
              isConfirmingDel
                ? `
              <button type="button" class="btn-danger-sm slot-btn" data-action="slots-delete-confirm" data-slot="${slotId}">
                Удалить точно
              </button>
              <button type="button" class="btn-ghost slot-btn" data-action="slots-delete-cancel">
                Отмена
              </button>
            `
                : `
              <button type="button" class="btn-ghost slot-btn" data-action="slots-delete-ask" data-slot="${slotId}">
                Очистить
              </button>
            `
            }
          `
              : `
            <button type="button" class="btn-primary slot-btn" data-action="slots-open-new" data-slot="${slotId}">
              Начать новую игру
            </button>
          `
          }
        </div>
      </article>
    `;
  }).join('');

  return `
    <div class="paper-card modal-card slots-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9</span>
          <span>Журнал смен · 3 слота</span>
        </div>
        <div class="modal-head">
          <h1 id="slots-dialog-title">Сохранения и новая игра</h1>
          <button type="button" class="retro-btn" data-action="close-slots" autofocus>Закрыть</button>
        </div>
        <p class="modal-subtitle">
          Прогресс сохраняется автоматически после каждой машины, завершения ночи и при выходе в меню.
        </p>

        <div class="slots-list" tabindex="0" role="region" aria-label="Слоты сохранений">
          ${slotCards}
        </div>

        ${ioStatus ? `<p class="slots-io-status">${ioStatus}</p>` : ''}

        <div class="slots-io-bar">
          <button type="button" class="btn-secondary slot-btn" data-action="slots-export">
            Экспорт файла (.json)
          </button>
          <button type="button" class="btn-secondary slot-btn" data-action="slots-import">
            Импорт файла (.json)
          </button>
        </div>
      </div>
    </div>
  `;
}
