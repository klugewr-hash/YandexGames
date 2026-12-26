import { ACHIEVEMENTS, ALL_ENDING_IDS } from '../engine/Achievements';
import { STORY } from '../engine/NightGenerator';
import type { AchievementId, EndingId } from '../engine/types';
import { ENDING_ART_MAP } from './EndingArt';

export type ArchiveTab = 'endings' | 'achievements';

export interface ArchiveRenderState {
  activeTab: ArchiveTab;
  selectedEndingId: EndingId | null;
  unlockedEndings: EndingId[];
  unlockedAchievements: AchievementId[];
}

export function renderArchiveMarkup(state: ArchiveRenderState): string {
  const { activeTab, selectedEndingId, unlockedEndings, unlockedAchievements } = state;
  const unlockedEndingSet = new Set<EndingId>(unlockedEndings);
  const unlockedAchSet = new Set<AchievementId>(unlockedAchievements);

  let bodyHtml = '';

  if (activeTab === 'endings') {
    const activeId: EndingId =
      selectedEndingId && ALL_ENDING_IDS.includes(selectedEndingId)
        ? selectedEndingId
        : (unlockedEndings[0] ?? ALL_ENDING_IDS[0]);
    const activeEnding = STORY.endings[activeId];
    const activeUnlocked = unlockedEndingSet.has(activeId);

    const thumbsHtml = ALL_ENDING_IDS.map((id, idx) => {
      const cfg = STORY.endings[id];
      const isUnlocked = unlockedEndingSet.has(id);
      const isSelected = id === activeId;
      return `
        <button
          type="button"
          class="archive-ending-tile ${isUnlocked ? 'is-unlocked' : 'is-locked'} ${isSelected ? 'is-selected' : ''}"
          data-action="archive-select-ending"
          data-ending-id="${id}"
        >
          <span class="archive-tile-thumb-wrap">
            <img class="archive-tile-thumb" src="${ENDING_ART_MAP[id]}" alt="${isUnlocked ? cfg.title : `Финал ${idx + 1}`}" />
          </span>
          <span class="archive-tile-num">Финал ${idx + 1}/7</span>
          <strong class="archive-tile-title">${isUnlocked ? cfg.title : 'Засекречено'}</strong>
        </button>
      `;
    }).join('');

    bodyHtml = `
      <div class="archive-endings-layout">
        <div class="archive-endings-grid" role="list" aria-label="Список финалов">
          ${thumbsHtml}
        </div>

        <article class="archive-detail-card ${activeUnlocked ? 'is-unlocked' : 'is-locked'}">
          <div class="archive-detail-media">
            <img
              class="archive-detail-img"
              src="${ENDING_ART_MAP[activeId]}"
              alt="${activeUnlocked ? activeEnding.title : 'Закрытый финал'}"
            />
          </div>
          <div class="archive-detail-copy">
            <span class="archive-detail-badge">${activeEnding.badge}</span>
            <h2 class="archive-detail-title">${activeUnlocked ? activeEnding.title : 'Финал не открыт'}</h2>
            ${
              activeUnlocked
                ? `
                  <p class="archive-detail-sub">${activeEnding.subtitle}</p>
                  <p class="archive-detail-text">${activeEnding.description}</p>
                  ${(activeEnding.epilogueLines ?? [])
                    .map((line) => `<p class="archive-detail-epilogue">${line}</p>`)
                    .join('')}
                `
                : `
                  <p class="archive-detail-hint-label">Условие открытия:</p>
                  <p class="archive-detail-hint">${activeEnding.unlockHint}</p>
                `
            }
          </div>
        </article>
      </div>
    `;
  } else {
    const cardsHtml = ACHIEVEMENTS.map((ach) => {
      const unlocked = unlockedAchSet.has(ach.id);
      return `
        <article class="archive-ach-card ${unlocked ? 'is-unlocked' : 'is-locked'}">
          <div class="archive-ach-head">
            <span class="archive-ach-code">${ach.badge}</span>
            <span class="archive-ach-state">${unlocked ? 'ОТКРЫТО' : 'ЗАКРЫТО'}</span>
          </div>
          <strong class="archive-ach-title">${ach.title}</strong>
          <p class="archive-ach-desc">${ach.description}</p>
        </article>
      `;
    }).join('');

    bodyHtml = `
      <div class="archive-ach-grid" role="list" aria-label="Достижения поста КПП-9">
        ${cardsHtml}
      </div>
    `;
  }

  return `
    <div class="paper-card modal-card archive-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9 · Архив профиля</span>
          <span>Финалы: ${unlockedEndingSet.size}/${ALL_ENDING_IDS.length} · Достижения: ${unlockedAchSet.size}/${ACHIEVEMENTS.length}</span>
        </div>
        <div class="modal-head">
          <h1 id="archive-dialog-title">Архив финалов и достижений</h1>
          <button type="button" class="retro-btn" data-action="close-archive" autofocus>Закрыть</button>
        </div>

        <div class="settings-tabs" role="tablist" aria-label="Разделы архива">
          <button
            type="button"
            class="settings-tab ${activeTab === 'endings' ? 'is-active' : ''}"
            data-action="archive-tab"
            data-tab="endings"
            role="tab"
            aria-selected="${activeTab === 'endings'}"
          >
            Концовки (${unlockedEndingSet.size}/${ALL_ENDING_IDS.length})
          </button>
          <button
            type="button"
            class="settings-tab ${activeTab === 'achievements' ? 'is-active' : ''}"
            data-action="archive-tab"
            data-tab="achievements"
            role="tab"
            aria-selected="${activeTab === 'achievements'}"
          >
            Достижения (${unlockedAchSet.size}/${ACHIEVEMENTS.length})
          </button>
        </div>

        <div class="archive-scroll" tabindex="0">
          ${bodyHtml}
        </div>
      </div>
    </div>
  `;
}
