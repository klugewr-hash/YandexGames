import {
  DEFAULT_KEYBINDS,
  KEYBIND_LABELS,
  formatKeyCodeLabel
} from '../engine/SaveManager';
import type {
  CrtMode,
  GameSettings,
  KeybindAction,
  TextSizeMode,
  TypingSpeedMode
} from '../engine/types';

export type SettingsTab = 'audio' | 'visual' | 'controls';

export interface SettingsRenderState {
  settings: GameSettings;
  muted: boolean;
  activeTab: SettingsTab;
  listeningAction: KeybindAction | null;
}

export function renderSettingsMarkup(state: SettingsRenderState): string {
  const { settings, muted, activeTab, listeningAction } = state;

  let tabBody = '';
  if (activeTab === 'audio') {
    tabBody = `
      <div class="settings-panel">
        <label class="setting-check">
          <input type="checkbox" ${!muted ? 'checked' : ''} data-setting-toggle="soundOn" />
          <span>Общий звук включён</span>
        </label>

        <label class="setting-row">
          <span>Общая громкость: <strong>${settings.masterVolume}%</strong></span>
          <input type="range" min="0" max="100" step="5" value="${settings.masterVolume}" data-setting-range="masterVolume" />
        </label>

        <label class="setting-row">
          <span>Атмосфера (дождь, фон, тревога): <strong>${settings.ambienceVolume}%</strong></span>
          <input type="range" min="0" max="100" step="5" value="${settings.ambienceVolume}" data-setting-range="ambienceVolume" />
        </label>

        <label class="setting-row">
          <span>Эффекты приборов и шлагбаума: <strong>${settings.sfxVolume}%</strong></span>
          <input type="range" min="0" max="100" step="5" value="${settings.sfxVolume}" data-setting-range="sfxVolume" />
        </label>

        <label class="setting-row">
          <span>Голос рации и диспетчера: <strong>${settings.voiceVolume}%</strong></span>
          <input type="range" min="0" max="100" step="5" value="${settings.voiceVolume}" data-setting-range="voiceVolume" />
        </label>

        <label class="setting-check">
          <input type="checkbox" ${settings.radioVoiceEnabled ? 'checked' : ''} data-setting-toggle="radioVoiceEnabled" />
          <span>Синтез голоса по рации</span>
        </label>

        <div class="settings-test-row">
          <button type="button" class="btn-secondary slot-btn" data-action="settings-test-sfx">
            Тест приборов
          </button>
          <button type="button" class="btn-secondary slot-btn" data-action="settings-test-voice">
            Тест рации
          </button>
        </div>
      </div>
    `;
  } else if (activeTab === 'visual') {
    const crtChoices: Array<{ id: CrtMode; label: string }> = [
      { id: 'off', label: 'Выкл' },
      { id: 'soft', label: 'Мягкий' },
      { id: 'full', label: 'Полный' }
    ];
    const sizeChoices: Array<{ id: TextSizeMode; label: string }> = [
      { id: 'normal', label: 'Обычный' },
      { id: 'large', label: 'Крупный' }
    ];
    const speedChoices: Array<{ id: TypingSpeedMode; label: string }> = [
      { id: 'normal', label: 'Обычная' },
      { id: 'fast', label: 'Быстрая' },
      { id: 'instant', label: 'Сразу' }
    ];

    tabBody = `
      <div class="settings-panel">
        <div class="setting-seg-row">
          <span class="setting-seg-label">ЭЛТ-сканлайны</span>
          <div class="seg-group">
            ${crtChoices
              .map(
                (c) => `
              <button type="button" class="seg-btn ${settings.crtMode === c.id ? 'is-selected' : ''}" data-action="settings-crt" data-value="${c.id}">
                ${c.label}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="setting-seg-row">
          <span class="setting-seg-label">Размер субтитров</span>
          <div class="seg-group">
            ${sizeChoices
              .map(
                (c) => `
              <button type="button" class="seg-btn ${settings.textSize === c.id ? 'is-selected' : ''}" data-action="settings-text-size" data-value="${c.id}">
                ${c.label}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="setting-seg-row">
          <span class="setting-seg-label">Печать рации</span>
          <div class="seg-group">
            ${speedChoices
              .map(
                (c) => `
              <button type="button" class="seg-btn ${settings.typingSpeed === c.id ? 'is-selected' : ''}" data-action="settings-typing" data-value="${c.id}">
                ${c.label}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <label class="setting-check">
          <input type="checkbox" ${settings.reducedFlashes ? 'checked' : ''} data-setting-toggle="reducedFlashes" />
          <span>Щадящие вспышки (мягкие молнии и сигналы ошибок)</span>
        </label>

        <label class="setting-check">
          <input type="checkbox" ${settings.screenShake ? 'checked' : ''} data-setting-toggle="screenShake" />
          <span>Тряска экрана и дрожание рации</span>
        </label>
      </div>
    `;
  } else {
    const actions = Object.keys(DEFAULT_KEYBINDS) as KeybindAction[];
    tabBody = `
      <div class="settings-panel">
        <p class="modal-subtitle">
          Нажми на клавишу справа и нажми новую кнопку на клавиатуре. Esc всегда открывает паузу.
        </p>
        <div class="keybind-list">
          ${actions
            .map((action) => {
              const isListening = listeningAction === action;
              return `
                <div class="keybind-row">
                  <span class="keybind-label">${KEYBIND_LABELS[action]}</span>
                  <button
                    type="button"
                    class="keybind-btn ${isListening ? 'is-listening' : ''}"
                    data-action="settings-rebind"
                    data-keybind="${action}"
                  >${isListening ? 'Нажми клавишу...' : formatKeyCodeLabel(settings.keybinds[action])}</button>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  return `
    <div class="paper-card modal-card settings-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9</span>
          <span>Настройки терминала</span>
        </div>
        <div class="modal-head">
          <h1 id="settings-dialog-title">Настройки</h1>
          <button type="button" class="retro-btn" data-action="close-settings-modal" autofocus>Готово</button>
        </div>

        <div class="settings-tabs" role="tablist" aria-label="Разделы настроек">
          <button type="button" class="settings-tab ${activeTab === 'audio' ? 'is-active' : ''}" data-action="settings-tab" data-tab="audio" role="tab" aria-selected="${activeTab === 'audio'}">
            Звук
          </button>
          <button type="button" class="settings-tab ${activeTab === 'visual' ? 'is-active' : ''}" data-action="settings-tab" data-tab="visual" role="tab" aria-selected="${activeTab === 'visual'}">
            Графика и текст
          </button>
          <button type="button" class="settings-tab ${activeTab === 'controls' ? 'is-active' : ''}" data-action="settings-tab" data-tab="controls" role="tab" aria-selected="${activeTab === 'controls'}">
            Управление
          </button>
        </div>

        <div class="settings-scroll" tabindex="0">
          ${tabBody}
        </div>

        <div class="settings-foot">
          <button type="button" class="btn-ghost slot-btn" data-action="settings-reset">
            Сбросить настройки
          </button>
          <button type="button" class="btn-primary slot-btn" data-action="close-settings-modal">
            Закрыть
          </button>
        </div>
      </div>
    </div>
  `;
}
