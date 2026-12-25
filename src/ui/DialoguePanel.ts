import type {
  CarEncounter,
  InterrogationState,
  OscilloscopeProfile
} from '../engine/types';
import { renderDriverPortraitSvg } from './NpcPortraitRenderer';

export function renderOscilloscopeSvg(profile: OscilloscopeProfile, active: boolean): string {
  const stroke =
    profile === 'loop'
      ? '#ff6b6b'
      : profile === 'static'
        ? '#ff5252'
        : profile === 'nervous'
          ? '#f6be4f'
          : '#52e8b0';

  let wavePath = 'M 4 24 L 216 24';
  if (active) {
    if (profile === 'loop') {
      // Unnaturally identical repeating mechanical saw/pulse cycle
      wavePath =
        'M 4 24 L 16 24 L 22 10 L 28 38 L 34 24 L 52 24 L 58 10 L 64 38 L 70 24 L 88 24 L 94 10 L 100 38 L 106 24 L 124 24 L 130 10 L 136 38 L 142 24 L 160 24 L 166 10 L 172 38 L 178 24 L 196 24 L 202 10 L 208 38 L 216 24';
    } else if (profile === 'static') {
      wavePath =
        'M 4 24 L 12 8 L 18 40 L 24 6 L 30 42 L 38 14 L 46 36 L 54 10 L 62 39 L 70 18 L 78 34 L 88 7 L 96 41 L 104 12 L 112 37 L 122 9 L 132 42 L 142 15 L 154 38 L 164 8 L 176 41 L 186 12 L 198 37 L 208 11 L 216 24';
    } else if (profile === 'nervous') {
      wavePath =
        'M 4 24 Q 14 14 22 26 T 42 17 T 64 31 T 84 13 T 106 34 T 128 19 T 150 29 T 172 15 T 194 31 T 216 24';
    } else {
      wavePath =
        'M 4 24 Q 16 18 28 24 T 56 16 T 88 30 T 120 19 T 156 28 T 188 20 T 216 24';
    }
  }

  const loopMarkers =
    active && profile === 'loop'
      ? `
        <line x1="25" y1="4" x2="25" y2="44" stroke="#ff6b6b" stroke-width="1" stroke-dasharray="2 2" opacity="0.55" />
        <line x1="61" y1="4" x2="61" y2="44" stroke="#ff6b6b" stroke-width="1" stroke-dasharray="2 2" opacity="0.55" />
        <line x1="97" y1="4" x2="97" y2="44" stroke="#ff6b6b" stroke-width="1" stroke-dasharray="2 2" opacity="0.55" />
        <line x1="133" y1="4" x2="133" y2="44" stroke="#ff6b6b" stroke-width="1" stroke-dasharray="2 2" opacity="0.55" />
        <line x1="169" y1="4" x2="169" y2="44" stroke="#ff6b6b" stroke-width="1" stroke-dasharray="2 2" opacity="0.55" />
      `
      : '';

  return `
    <svg class="osc-svg ${active ? `is-osc-${profile}` : ''}" viewBox="0 0 220 48" role="img" aria-label="Осциллограф рации">
      <rect width="220" height="48" fill="#071715" />
      <g stroke="#123832" stroke-width="1">
        <line x1="0" y1="12" x2="220" y2="12" />
        <line x1="0" y1="24" x2="220" y2="24" />
        <line x1="0" y1="36" x2="220" y2="36" />
        <line x1="55" y1="0" x2="55" y2="48" />
        <line x1="110" y1="0" x2="110" y2="48" />
        <line x1="165" y1="0" x2="165" y2="48" />
      </g>
      ${loopMarkers}
      <path class="osc-wave" d="${wavePath}" fill="none" stroke="${stroke}" stroke-width="2" />
    </svg>
  `;
}

export function renderInterrogationMarkup(
  car: CarEncounter,
  interrogation: InterrogationState
): string {
  const hasHistory = interrogation.history.length > 0;
  const oscAlert =
    hasHistory &&
    (interrogation.lastOscilloscope === 'loop' || interrogation.lastOscilloscope === 'static');

  const transcriptHtml = hasHistory
    ? interrogation.history
        .map(
          (ex) => `
          <div class="interrogate-entry ${ex.resolvedFixable ? 'is-resolved' : ''}">
            <div class="interrogate-q">Вы: «${ex.question}»</div>
            <div class="interrogate-a">
              <span>Водитель: «${ex.answer}»</span>
              ${
                ex.suspiciousTag
                  ? `<span class="interrogate-tag ${
                      ex.resolvedFixable ? 'is-ok' : 'is-warn'
                    }">${ex.suspiciousTag}</span>`
                  : ''
              }
            </div>
          </div>
        `
        )
        .join('')
    : `
      <p class="interrogate-empty">
        Задай вопрос по рации — осциллограф снимет волну голоса и поможет проверить маршрут, груз или фары.
      </p>
    `;

  const questionsHtml = interrogation.questions
    .map(
      (q) => `
      <button
        type="button"
        class="btn-secondary interrogate-q-btn ${q.asked ? 'is-asked' : ''}"
        data-action="ask-question"
        data-topic="${q.id}"
        ${q.asked ? 'disabled' : ''}
      >
        <span>${q.label}</span>
        ${q.asked ? '<small>Спрошено</small>' : ''}
      </button>
    `
    )
    .join('');

  return `
    <div class="paper-card modal-card interrogate-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9 · Интерком и осциллограф</span>
          <span>${car.plate}</span>
        </div>
        <div class="modal-head">
          <h1 id="interrogate-dialog-title">Допрос по рации · ${car.driver.roleLabel}</h1>
          <button type="button" class="retro-btn" data-action="close-interrogate" autofocus>Закрыть</button>
        </div>

        <div class="interrogate-top">
          ${renderDriverPortraitSvg(car.driver, {
            isEmpty: car.driverState === 'empty',
            isDistorted: car.driverState === 'distorted',
            nervous: interrogation.lastOscilloscope === 'nervous',
            blinkless: car.blinklessStare
          })}
          <div class="osc-box ${oscAlert ? 'is-osc-alert' : ''}">
            <div class="osc-head">
              <span>ОСЦИЛЛОГРАФ РЕЧИ</span>
              <strong>${interrogation.signalReadout}</strong>
            </div>
            ${renderOscilloscopeSvg(interrogation.lastOscilloscope, hasHistory)}
          </div>
        </div>

        <div class="interrogate-ref-strip">
          <span>Пропуск · Маршрут: <strong>${car.pass.routeSector}</strong></span>
          <span>Груз: <strong>${car.pass.cargoLabel}</strong>${
            car.pass.waybillVerified ? '' : ' <em class="ref-warn">(нет накладной!)</em>'
          }</span>
        </div>

        <div class="interrogate-log" tabindex="0" role="region" aria-label="Стенограмма допроса">
          ${transcriptHtml}
        </div>

        <div class="interrogate-questions" role="group" aria-label="Вопросы водителю">
          ${questionsHtml}
        </div>
      </div>
    </div>
  `;
}
