import { CORKBOARD } from '../engine/NightGenerator';
import { getCharacterCurrentStatus } from '../engine/StoryDirector';
import type { WorldFlags } from '../engine/types';
import { NPC_LIST, renderNpcPortraitSvg } from './NpcPortraitRenderer';

export type CorkboardTab = 'board' | 'tapes' | 'roster';
export type CorkboardActFilter = 'all' | 'act1' | 'act2' | 'act3';

export interface CorkboardRenderState {
  completedNight: number;
  worldFlags: WorldFlags;
  activeTab: CorkboardTab;
  actFilter?: CorkboardActFilter;
  selectedClueId: string | null;
  activeTapeId: string | null;
  investigationProgress?: number;
}

const ACT_SLOTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 18, y: 27 },
  { x: 50, y: 24 },
  { x: 82, y: 29 },
  { x: 20, y: 73 },
  { x: 52, y: 76 },
  { x: 80, y: 71 }
];

function getClueAct(index: number): 'act1' | 'act2' | 'act3' {
  if (index < 6) return 'act1';
  if (index < 12) return 'act2';
  return 'act3';
}

export function renderCorkboardMarkup(state: CorkboardRenderState): string {
  const {
    completedNight,
    worldFlags,
    activeTab,
    actFilter = 'all',
    selectedClueId,
    activeTapeId,
    investigationProgress
  } = state;

  const unlockedClues = CORKBOARD.clues.filter(
    (c) => c.unlockNight <= completedNight || worldFlags.discoveredClues.includes(c.id)
  );
  const unlockedIds = new Set(unlockedClues.map((c) => c.id));
  const unlockedTapes = CORKBOARD.tapes.filter(
    (t) => t.unlockNight <= completedNight || worldFlags.collectedTapes.includes(t.id)
  );

  let bodyHtml = '';

  if (activeTab === 'board') {
    const visibleEntries = CORKBOARD.clues
      .map((clue, idx) => ({ clue, idx, act: getClueAct(idx) }))
      .filter((entry) => actFilter === 'all' || entry.act === actFilter);

    const posMap = new Map<string, { x: number; y: number }>();
    visibleEntries.forEach((entry, localIdx) => {
      if (actFilter === 'all') {
        posMap.set(entry.clue.id, { x: entry.clue.x, y: entry.clue.y });
      } else {
        const slot = ACT_SLOTS[localIdx % ACT_SLOTS.length];
        posMap.set(entry.clue.id, slot);
      }
    });

    const visibleUnlockedClues = visibleEntries
      .map((e) => e.clue)
      .filter((c) => unlockedIds.has(c.id));
    const selectedClue =
      visibleUnlockedClues.find((c) => c.id === selectedClueId) ??
      unlockedClues.find((c) => c.id === selectedClueId) ??
      visibleUnlockedClues[0] ??
      unlockedClues[0] ??
      null;

    const threadsSvg = visibleEntries
      .flatMap(({ clue }) =>
        clue.linksTo.map((targetId) => {
          const fromPos = posMap.get(clue.id);
          const toPos = posMap.get(targetId);
          if (!fromPos || !toPos || !unlockedIds.has(clue.id) || !unlockedIds.has(targetId)) {
            return '';
          }
          return `<line x1="${fromPos.x}%" y1="${fromPos.y}%" x2="${toPos.x}%" y2="${toPos.y}%" stroke="#c73636" stroke-width="2" stroke-dasharray="4 2" opacity="0.85" />`;
        })
      )
      .join('');

    const pinsHtml = visibleEntries
      .map(({ clue }) => {
        const unlocked = unlockedIds.has(clue.id);
        const isSelected = selectedClue?.id === clue.id;
        const pos = posMap.get(clue.id) ?? { x: clue.x, y: clue.y };
        const lockLabel = clue.unlockNight >= 99 ? 'Сюжетная улика' : `Улика · Ночь ${clue.unlockNight}`;
        return `
          <button
            type="button"
            class="cork-pin ${unlocked ? 'is-unlocked' : 'is-locked'} ${isSelected ? 'is-selected' : ''} ${actFilter !== 'all' ? 'is-expanded' : ''}"
            style="left: ${pos.x}%; top: ${pos.y}%;"
            data-action="cork-select-clue"
            data-clue-id="${clue.id}"
            ${unlocked ? '' : 'disabled'}
          >
            <span class="cork-pin-dot" aria-hidden="true"></span>
            <span class="cork-pin-title">${unlocked ? clue.title : lockLabel}</span>
          </button>
        `;
      })
      .join('');

    const actButtons: Array<{ id: CorkboardActFilter; label: string }> = [
      { id: 'all', label: `Все (${CORKBOARD.clues.length})` },
      { id: 'act1', label: 'Акт I (Ночи 1–4)' },
      { id: 'act2', label: 'Акт II (Ночи 5–9)' },
      { id: 'act3', label: 'Акт III (Ночи 10–14)' }
    ];

    bodyHtml = `
      <div class="cork-act-bar" role="group" aria-label="Фильтр доски по актам">
        ${actButtons
          .map(
            (btn) => `
          <button
            type="button"
            class="cork-act-btn ${actFilter === btn.id ? 'is-active' : ''}"
            data-action="cork-act-filter"
            data-act="${btn.id}"
            aria-pressed="${actFilter === btn.id}"
          >${btn.label}</button>
        `
          )
          .join('')}
      </div>
      <div class="cork-board-canvas ${actFilter !== 'all' ? 'is-act-zoom' : ''}" role="region" aria-label="Схема улик сектора">
        <svg class="cork-threads-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${threadsSvg}
        </svg>
        ${pinsHtml}
      </div>
      <div class="cork-detail-box">
        ${
          selectedClue
            ? `
              <strong class="cork-detail-title">${selectedClue.title}</strong>
              <p class="cork-detail-text">${selectedClue.summary}</p>
            `
            : `<p class="cork-detail-text">Нажми на открытую карточку на доске, чтобы прочитать заметку.</p>`
        }
      </div>
    `;
  } else if (activeTab === 'tapes') {
    const activeTape =
      unlockedTapes.find((t) => t.id === activeTapeId) ?? unlockedTapes[0] ?? null;

    bodyHtml = `
      <div class="tape-deck-panel">
        <div class="tape-list">
          ${CORKBOARD.tapes
            .map((tape) => {
              const unlocked =
                tape.unlockNight <= completedNight || worldFlags.collectedTapes.includes(tape.id);
              const isPlaying = activeTape?.id === tape.id;
              return `
                <button
                  type="button"
                  class="tape-item ${unlocked ? '' : 'is-locked'} ${isPlaying ? 'is-active' : ''}"
                  data-action="cork-play-tape"
                  data-tape-id="${tape.id}"
                  ${unlocked ? '' : 'disabled'}
                >
                  <span class="tape-code">${tape.code}</span>
                  <span class="tape-title">${unlocked ? tape.title : `Доступна с ночи ${tape.unlockNight}`}</span>
                  <span class="tape-dur">${unlocked ? tape.durationLabel : 'Закрыто'}</span>
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="tape-transcript-box">
          ${
            activeTape
              ? `
                <div class="tape-transcript-head">
                  <span>${activeTape.code} · ${activeTape.title}</span>
                  <span>${activeTape.durationLabel}</span>
                </div>
                <p class="tape-transcript-text">«${activeTape.transcript}»</p>
              `
              : `<p class="tape-transcript-text">Выбери кассету Волкова для прослушивания.</p>`
          }
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="npc-roster-grid" role="region" aria-label="Ключевые лица сектора">
        ${NPC_LIST.map(
          (npc) => `
          <article class="npc-roster-card">
            ${renderNpcPortraitSvg(npc.id, 'calm', { className: 'npc-roster-portrait' })}
            <div class="npc-roster-meta">
              <strong>${npc.name}</strong>
              <span>${npc.role}</span>
              <p class="npc-roster-status">${getCharacterCurrentStatus(npc.id, worldFlags)}</p>
            </div>
          </article>
        `
        ).join('')}
      </div>
    `;
  }

  return `
    <div class="paper-card modal-card corkboard-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9 · Казарма</span>
          <span>${typeof investigationProgress === 'number' ? `Расследование · ${investigationProgress}%` : 'Расследование Сектора-9'}</span>
        </div>
        <div class="modal-head">
          <h1 id="corkboard-dialog-title">Пробковая доска и кассетник</h1>
          <button type="button" class="retro-btn" data-action="close-corkboard" autofocus>Закрыть</button>
        </div>

        <div class="settings-tabs" role="tablist" aria-label="Разделы расследования">
          <button type="button" class="settings-tab ${activeTab === 'board' ? 'is-active' : ''}" data-action="cork-tab" data-tab="board" role="tab" aria-selected="${activeTab === 'board'}">
            Доска (${unlockedClues.length}/${CORKBOARD.clues.length})
          </button>
          <button type="button" class="settings-tab ${activeTab === 'tapes' ? 'is-active' : ''}" data-action="cork-tab" data-tab="tapes" role="tab" aria-selected="${activeTab === 'tapes'}">
            Кассеты (${unlockedTapes.length}/${CORKBOARD.tapes.length})
          </button>
          <button type="button" class="settings-tab ${activeTab === 'roster' ? 'is-active' : ''}" data-action="cork-tab" data-tab="roster" role="tab" aria-selected="${activeTab === 'roster'}">
            Лица сектора (6)
          </button>
        </div>

        <div class="cork-scroll" tabindex="0">
          ${bodyHtml}
        </div>
      </div>
    </div>
  `;
}
