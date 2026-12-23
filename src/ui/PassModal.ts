import type { PassDocument } from '../engine/types';

export interface PassScannerHints {
  enabled: boolean;
  dateMismatch: boolean;
  duplicateFound: boolean;
}

export function attachLightDismissFallback(dialog: HTMLDialogElement): void {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  let pressedOutside = false;
  const isOutside = (e: PointerEvent): boolean => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };
  dialog.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e);
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutside(e)) {
      dialog.close();
    }
  });
}

export function renderPassDocumentMarkup(
  pass: PassDocument,
  expectedShiftDate: string,
  scanner?: PassScannerHints
): string {
  const stampHtml = pass.hasStamp
    ? `
      <div class="pass-stamp" aria-label="Красная печать КПП-9 присутствует">
        <span class="pass-stamp-top">КПП-9</span>
        <span class="pass-stamp-mid">ДОПУСК</span>
        <span class="pass-stamp-bot">ПРОВЕРЕНО</span>
      </div>
    `
    : `
      <div class="pass-stamp-missing" aria-label="Печать отсутствует">
        <span>[ ПЕЧАТЬ ОТСУТСТВУЕТ ]</span>
      </div>
    `;

  const dupBadge =
    scanner?.enabled && scanner.duplicateFound
      ? `<span class="scanner-alert">! СКАНЕР: ДУБЛЬ В ЖУРНАЛ.LOG</span>`
      : '';

  const dateBadge =
    scanner?.enabled && scanner.dateMismatch
      ? `<span class="scanner-alert">! СКАНЕР: ПРОСРОЧЕНА ДАТА</span>`
      : '';

  return `
    <div class="os-window pass-window" data-action="close-pass" title="Нажмите, чтобы закрыть пропуск">
      <div class="os-titlebar os-titlebar-amber">
        <span class="os-title-text">ПРОПУСК.DOC — ${pass.driverCode}${scanner?.enabled ? ' [АВТО-СВЕРКА]' : ''}</span>
        <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
      </div>
      <div class="pass-sheet">
        <div class="pass-sheet-header">
          <div>
            <p class="pass-kicker">СЕКТОР 9 · ДОСЬЕ ВЪЕЗДА</p>
            <h1 id="pass-dialog-title" class="pass-title">ПРОПУСК КПП-9</h1>
          </div>
          <span class="pass-code">${pass.driverCode}</span>
        </div>

        <div class="pass-grid">
          <div class="pass-field pass-field-plate ${scanner?.enabled && scanner.duplicateFound ? 'is-scanner-flag' : ''}">
            <span class="pass-label">ГОСНОМЕР</span>
            <strong class="pass-plate-value">${pass.plate}</strong>
            ${dupBadge}
          </div>
          <div class="pass-field ${scanner?.enabled && scanner.dateMismatch ? 'is-scanner-flag' : ''}">
            <span class="pass-label">ДАТА СМЕНЫ</span>
            <strong class="pass-value">${pass.shiftDate}</strong>
            <span class="pass-sub">Текущая: ${expectedShiftDate}</span>
            ${dateBadge}
          </div>
          <div class="pass-field">
            <span class="pass-label">АВТОМОБИЛЬ</span>
            <strong class="pass-value">${pass.vehicleLabel}</strong>
          </div>
          <div class="pass-field">
            <span class="pass-label">ВОДИТЕЛЬ / РЕГЛАМЕНТ</span>
            <strong class="pass-value">${pass.driverRole} · ${pass.authorizedOccupants} чел.</strong>
          </div>
        </div>

        <div class="pass-footer">
          ${stampHtml}
          <button type="button" class="retro-btn retro-btn-dark pass-close-btn" data-action="close-pass" autofocus>
            Убрать пропуск
          </button>
        </div>
      </div>
    </div>
  `;
}
