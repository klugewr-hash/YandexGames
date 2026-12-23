import type { PassedLogEntry } from '../engine/types';

export function renderJournalMarkup(entries: PassedLogEntry[]): string {
  const rows =
    entries.length === 0
      ? `<p class="journal-empty">Этой ночью через КПП ещё никто не проезжал.</p>`
      : `
        <table class="journal-table">
          <thead>
            <tr>
              <th scope="col">Время</th>
              <th scope="col">Госномер</th>
              <th scope="col">Автомобиль</th>
            </tr>
          </thead>
          <tbody>
            ${entries
              .map(
                (entry) => `
                  <tr>
                    <td>${entry.timeLabel}</td>
                    <td class="journal-plate">${entry.plate}</td>
                    <td>${entry.vehicleLabel}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      `;

  return `
    <div class="modal-card journal-card">
      <div class="modal-head">
        <h1 id="journal-dialog-title">Журнал проехавших</h1>
        <button type="button" class="btn-ghost" data-action="close-journal" autofocus>Закрыть</button>
      </div>
      <p class="modal-subtitle">Сверяйте госномера — повторный заезд одной и той же машины запрещён.</p>
      <div class="journal-scroll" tabindex="0" role="region" aria-label="Список проехавших автомобилей">
        ${rows}
      </div>
    </div>
  `;
}
