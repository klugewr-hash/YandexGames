import { ANOMALIES } from '../engine/NightGenerator';
import type { AnomalyConfig, AnomalyId } from '../engine/types';

const METHOD_LABELS: Record<AnomalyConfig['highlightZone'], string> = {
  pass: 'ПРОПУСК.DOC',
  scene: 'CAM-1 Въезд',
  windshield: 'CAM-3 Салон',
  journal: 'ЖУРНАЛ.LOG',
  forest: 'CAM-2 Лес',
  spotlight: 'CAM-3 + Прожектор',
  radio: 'Рация / Помехи'
};

export function renderDossierMarkup(discovered: AnomalyId[]): string {
  const discoveredSet = new Set(discovered);
  const cards = ANOMALIES.map((item, idx) => {
    const unlocked = discoveredSet.has(item.id);
    const num = String(idx + 1).padStart(2, '0');
    if (!unlocked) {
      return `
        <article class="dossier-item is-locked">
          <div class="dossier-item-head">
            <span class="dossier-code">#${num}</span>
            <strong class="dossier-name">[ ЗАСЕКРЕЧЕНО ]</strong>
          </div>
          <p class="dossier-meta">Появляется с Ночи ${item.minNight} · Поймай аномалию, чтобы открыть запись.</p>
        </article>
      `;
    }
    return `
      <article class="dossier-item is-unlocked">
        <div class="dossier-item-head">
          <span class="dossier-code">#${num}</span>
          <strong class="dossier-name">${item.name}</strong>
          <span class="dossier-tag">${METHOD_LABELS[item.highlightZone]}</span>
        </div>
        <p class="dossier-desc">${item.failReason}</p>
      </article>
    `;
  }).join('');

  return `
    <div class="os-window modal-card dossier-card">
      <div class="os-titlebar os-titlebar-amber">
        <span class="os-title-text">ДОСЬЕ.DB — АНОМАЛИИ СЕКТОРА (${discovered.length}/${ANOMALIES.length})</span>
        <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
      </div>
      <div class="modal-body">
        <div class="modal-head">
          <h1 id="dossier-dialog-title">Досье аномалий (${discovered.length}/12)</h1>
          <button type="button" class="retro-btn" data-action="close-dossier" autofocus>Закрыть</button>
        </div>
        <p class="modal-subtitle">
          Каждая пойманная на КПП-9 аномалия навсегда заносится в базу Центра «ОКО-1».
        </p>
        <div class="dossier-grid" tabindex="0" role="region" aria-label="Каталог обнаруженных аномалий">
          ${cards}
        </div>
      </div>
    </div>
  `;
}
