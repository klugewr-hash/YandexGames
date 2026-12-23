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

function getThreatInfo(item: AnomalyConfig): { label: string; cls: string } {
  if (item.minNight >= 5 || item.id === 'distorted_driver') {
    return { label: 'КРИТИЧЕСКИЙ', cls: 'threat-critical' };
  }
  if (item.minNight >= 4 || item.id === 'forest_eyes' || item.id === 'empty_driver_seat') {
    return { label: 'ВЫСОКИЙ', cls: 'threat-high' };
  }
  if (item.minNight >= 2) {
    return { label: 'СРЕДНИЙ', cls: 'threat-mid' };
  }
  return { label: 'БАЗОВЫЙ', cls: 'threat-low' };
}

export function renderDossierMarkup(
  discovered: AnomalyId[],
  catchCounts: Partial<Record<AnomalyId, number>> = {}
): string {
  const discoveredSet = new Set(discovered);
  const cards = ANOMALIES.map((item, idx) => {
    const unlocked = discoveredSet.has(item.id);
    const num = String(idx + 1).padStart(2, '0');
    const threat = getThreatInfo(item);
    const count = catchCounts[item.id] ?? (unlocked ? 1 : 0);

    if (!unlocked) {
      return `
        <article class="dossier-item is-locked">
          <div class="dossier-item-head">
            <span class="dossier-code">#${num}</span>
            <strong class="dossier-name">[ ЗАПИСЬ ЗАСЕКРЕЧЕНА ]</strong>
            <span class="threat-badge ${threat.cls}">${threat.label}</span>
          </div>
          <p class="dossier-meta">
            Первое появление: Ночь ${item.minNight} · Канал: ${METHOD_LABELS[item.highlightZone]}.
            Отсеки эту аномалию шлюзом, чтобы открыть полную статью Альманаха.
          </p>
        </article>
      `;
    }
    return `
      <article class="dossier-item is-unlocked">
        <div class="dossier-item-head">
          <span class="dossier-code">#${num}</span>
          <strong class="dossier-name">${item.name}</strong>
          <span class="threat-badge ${threat.cls}">${threat.label}</span>
        </div>
        <p class="dossier-desc">${item.failReason}</p>
        <div class="dossier-foot">
          <span class="dossier-tag">${METHOD_LABELS[item.highlightZone]}</span>
          <span class="dossier-count">Отсечено раз: ${count}</span>
        </div>
      </article>
    `;
  }).join('');

  return `
    <div class="os-window modal-card dossier-card">
      <div class="os-titlebar os-titlebar-amber">
        <span class="os-title-text">АЛЬМАНАХ.DB — СПРАВОЧНИК АНОМАЛИЙ (${discovered.length}/${ANOMALIES.length})</span>
        <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
      </div>
      <div class="modal-body">
        <div class="modal-head">
          <h1 id="dossier-dialog-title">Альманах аномалий (${discovered.length}/12)</h1>
          <button type="button" class="retro-btn" data-action="close-dossier" autofocus>Закрыть</button>
        </div>
        <p class="modal-subtitle">
          Полевой справочник сектора КПП-9: угрозы, каналы обнаружения и личная статистика поимки.
        </p>
        <div class="dossier-grid" tabindex="0" role="region" aria-label="Альманах аномалий КПП-9">
          ${cards}
        </div>
      </div>
    </div>
  `;
}
