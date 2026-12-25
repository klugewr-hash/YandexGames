import { ANOMALIES } from '../engine/NightGenerator';
import type { AnomalyConfig, AnomalyId } from '../engine/types';

const METHOD_LABELS: Record<AnomalyConfig['highlightZone'], string> = {
  pass: 'Пропуск',
  uv: 'УФ-лампа [U]',
  scene: 'CAM-1 Въезд',
  windshield: 'CAM-3 Салон',
  journal: 'Журнал проехавших',
  forest: 'CAM-2 Лес',
  spotlight: 'CAM-3 и прожектор',
  radio: 'Рация и помехи',
  interrogate: 'Допрос [Q] и осциллограф',
  xray: 'Рентген-сканер',
  queue: 'CAM-4 Очередь',
  door: 'Глазок двери [L]'
};

function getThreatInfo(item: AnomalyConfig): { label: string; cls: string } {
  if (
    item.minNight >= 10 ||
    item.id === 'distorted_driver' ||
    item.id === 'undercarriage_device' ||
    item.id === 'heartbeat_zero'
  ) {
    return { label: 'КРИТИЧЕСКИЙ', cls: 'threat-critical' };
  }
  if (
    item.minNight >= 4 ||
    item.id === 'forest_eyes' ||
    item.id === 'empty_driver_seat' ||
    item.id === 'trunk_entity' ||
    item.id === 'blinkless_stare' ||
    item.id === 'voice_loop_echo'
  ) {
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
            <strong class="dossier-name">Запись не открыта</strong>
            <span class="threat-badge ${threat.cls}">${threat.label}</span>
          </div>
          <p class="dossier-meta">
            С ночи ${item.minNight}, канал: ${METHOD_LABELS[item.highlightZone]}.
            Разверни такую машину на посту, чтобы открыть запись.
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
          <span class="dossier-count">Отсечено: ${count}</span>
        </div>
      </article>
    `;
  }).join('');

  return `
    <div class="paper-card modal-card dossier-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9</span>
          <span>Полевой справочник</span>
        </div>
        <div class="modal-head">
          <h1 id="dossier-dialog-title">Альманах аномалий (${discovered.length}/${ANOMALIES.length})</h1>
          <button type="button" class="retro-btn" data-action="close-dossier" autofocus>Закрыть</button>
        </div>
        <p class="modal-subtitle">
          Записи дежурных по сектору: признаки угроз, каналы проверки и личный счёт отсечений.
        </p>
        <div class="dossier-grid" tabindex="0" role="region" aria-label="Альманах аномалий КПП-9">
          ${cards}
        </div>
      </div>
    </div>
  `;
}
