import type { PassDocument } from '../engine/types';
import { renderNpcPortraitSvg } from './NpcPortraitRenderer';

export interface PassScannerHints {
  enabled: boolean;
  dateMismatch: boolean;
  duplicateFound: boolean;
  clockDesync?: boolean;
  uvBooster?: boolean;
  shiftClockTime?: string;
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
  scanner?: PassScannerHints,
  uvOptions?: { uvLightOn: boolean; hasSootTrace?: boolean }
): string {
  const uvOn = Boolean(uvOptions?.uvLightOn);
  const uvWatermarkHtml = uvOn
    ? pass.uvWatermarkValid
      ? `
        <div class="uv-stamp-overlay is-uv-valid" aria-label="УФ-проверка: подлинная защитная сетка С-9">
          <span>УФ-СЕТКА «С-9»</span>
          <strong>ПОДЛИННИК</strong>
        </div>
      `
      : `
        <div class="uv-stamp-overlay is-uv-forged" aria-label="УФ-проверка: защитная сетка отсутствует, подделка">
          <span>НЕТ СЕТКИ «С-9»</span>
          <strong>ПОДДЕЛЬНАЯ КРАСКА</strong>
        </div>
      `
    : '';

  const stampHtml = pass.hasStamp
    ? `
      <div class="pass-stamp ${uvOn ? 'is-uv-lit' : ''}" aria-label="Красная печать КПП-9 присутствует">
        <span class="pass-stamp-top">КПП-9</span>
        <span class="pass-stamp-mid">ДОПУСК</span>
        <span class="pass-stamp-bot">ПРОВЕРЕНО</span>
        ${uvWatermarkHtml}
      </div>
    `
    : `
      <div class="pass-stamp-missing" aria-label="Печать отсутствует">
        <span>[ ПЕЧАТЬ ОТСУТСТВУЕТ ]</span>
      </div>
    `;

  const dupBadge =
    scanner?.enabled && scanner.duplicateFound
      ? `<span class="scanner-alert">! СКАНЕР: ДУБЛЬ В ЖУРНАЛЕ</span>`
      : '';

  const dateBadge =
    scanner?.enabled && scanner.dateMismatch
      ? `<span class="scanner-alert">! СКАНЕР: ПРОСРОЧЕНА ДАТА</span>`
      : '';

  const clockAlert =
    (scanner?.uvBooster || uvOn) && scanner?.clockDesync
      ? `<span class="scanner-alert">! УФ-СВЕРКА: ВРЕМЯ ИЗ БУДУЩЕГО</span>`
      : '';

  const waybillBadge = !pass.waybillVerified
    ? `<span class="scanner-alert">НЕТ ДОП. НАКЛАДНОЙ — УТОЧНИ ПО РАЦИИ [Q]</span>`
    : '';

  const sootOverlay =
    uvOn && uvOptions?.hasSootTrace
      ? `<div class="uv-soot-trace" aria-hidden="true">УФ: СЛЕД ЧЁРНОЙ САЖИ НА УГЛУ БЛАНКА</div>`
      : '';

  const photoHtml = pass.photoNpcId
    ? `
      <div class="pass-photo-frame" aria-label="Фотография в пропуске">
        ${renderNpcPortraitSvg(pass.photoNpcId, 'calm', { className: 'pass-photo-svg' })}
        <span class="pass-photo-caption">ФОТО 3×4</span>
      </div>
    `
    : '';

  const issuedTimeLabel = pass.issuedTime ?? '22:55';
  const boothTimeLabel = scanner?.shiftClockTime ?? '23:15';
  const holderRowHtml = pass.holderName
    ? `<span class="pass-holder-alert">ВЛАДЕЛЕЦ: ${pass.holderName}</span>`
    : '';

  return `
    <div class="paper-card pass-window">
      <div class="pass-sheet ${uvOn ? 'is-uv-mode' : ''}">
        ${sootOverlay}
        <div class="pass-sheet-header">
          <div class="pass-header-main">
            ${photoHtml}
            <div>
              <p class="pass-kicker">ПОСТ КПП-9 · ДОКУМЕНТ НА ВЪЕЗД${uvOn ? ' · УФ-СПЕКТР 365 нм' : ''}</p>
              <h1 id="pass-dialog-title" class="pass-title">Пропуск${scanner?.enabled ? ' · автосверка' : ''}</h1>
            </div>
          </div>
          <span class="pass-code">${pass.driverCode}</span>
        </div>

        <div class="pass-grid">
          <div class="pass-field pass-field-plate ${scanner?.enabled && scanner.duplicateFound ? 'is-scanner-flag' : ''}">
            <span class="pass-label">ГОСНОМЕР</span>
            <strong class="pass-plate-value">${pass.plate}</strong>
            ${dupBadge}
          </div>
          <div class="pass-field ${(scanner?.enabled && scanner.dateMismatch) || ((scanner?.uvBooster || uvOn) && scanner?.clockDesync) ? 'is-scanner-flag' : ''}">
            <span class="pass-label">ДАТА И ВРЕМЯ ВЫДАЧИ</span>
            <strong class="pass-value">${pass.shiftDate} · ${issuedTimeLabel}</strong>
            <span class="pass-sub">Пост: ${expectedShiftDate} · ${boothTimeLabel}</span>
            ${dateBadge}
            ${clockAlert}
          </div>
          <div class="pass-field">
            <span class="pass-label">АВТОМОБИЛЬ</span>
            <strong class="pass-value">${pass.vehicleLabel}</strong>
          </div>
          <div class="pass-field ${pass.holderName ? 'is-scanner-flag' : ''}">
            <span class="pass-label">ВОДИТЕЛЬ / РЕГЛАМЕНТ</span>
            <strong class="pass-value">${pass.driverRole} · ${pass.authorizedOccupants} чел.</strong>
            ${holderRowHtml}
          </div>
          <div class="pass-field">
            <span class="pass-label">МАРШРУТ / СЕКТОР</span>
            <strong class="pass-value">${pass.routeSector}</strong>
          </div>
          <div class="pass-field ${!pass.waybillVerified ? 'is-scanner-flag' : ''}">
            <span class="pass-label">ГРУЗ ПО НАКЛАДНОЙ</span>
            <strong class="pass-value">${pass.cargoLabel}</strong>
            ${waybillBadge}
          </div>
        </div>

        <div class="pass-footer">
          ${stampHtml}
          <div class="pass-footer-btns">
            <button
              type="button"
              class="retro-btn pass-uv-btn ${uvOn ? 'is-uv-on' : ''}"
              data-action="toggle-uv"
              aria-pressed="${uvOn}"
            >
              ${uvOn ? 'УФ-лампа: ВКЛ [U]' : 'УФ-лампа [U]'}
            </button>
            <button type="button" class="retro-btn retro-btn-dark pass-close-btn" data-action="close-pass" autofocus>
              Убрать пропуск
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}
