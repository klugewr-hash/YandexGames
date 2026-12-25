import type { DoorKnockState } from '../engine/types';

function renderPeepholeFisheyeSvg(doorKnock: DoorKnockState): string {
  const hasVisitor = doorKnock.active;
  const isBolted = doorKnock.bolted;

  const visitorSvg = hasVisitor
    ? doorKnock.silhouetteKind === 'volkov_echo'
      ? `
        <!-- Tall coat figure with hood right against the steel peephole -->
        <g class="peephole-visitor">
          <rect x="64" y="96" width="72" height="94" fill="#070c0e" />
          <rect x="74" y="42" width="52" height="58" fill="#0a1114" />
          <rect x="82" y="54" width="36" height="36" fill="#202e30" />
          <rect x="86" y="66" width="9" height="5" fill="#eaf5ee" />
          <rect x="105" y="66" width="9" height="5" fill="#eaf5ee" />
          <rect x="89" y="67" width="3" height="3" fill="#080c0e" />
          <rect x="108" y="67" width="3" height="3" fill="#080c0e" />
          <rect x="92" y="81" width="16" height="3" fill="#0f1719" />
        </g>
      `
      : `
        <!-- Distorted fisheye familiar mimic staring into the peephole -->
        <g class="peephole-visitor">
          <rect x="56" y="94" width="88" height="96" fill="#060a0d" />
          <rect x="70" y="38" width="60" height="62" fill="#091014" />
          <rect x="78" y="48" width="44" height="44" fill="#1e2a2d" />
          <rect x="84" y="62" width="11" height="7" fill="#fff7dc" />
          <rect x="105" y="62" width="11" height="7" fill="#fff7dc" />
          <rect x="88" y="64" width="3" height="3" fill="#090c0e" />
          <rect x="109" y="64" width="3" height="3" fill="#090c0e" />
          <rect x="89" y="79" width="22" height="3" fill="#0a1012" />
          <!-- Pale hand pressed beside the lens -->
          <rect x="44" y="102" width="14" height="28" fill="#5b6e68" opacity="0.7" />
        </g>
      `
    : `
      <!-- Quiet empty concrete step and dark pines -->
      <rect x="40" y="124" width="120" height="60" fill="#131c1f" />
      <polygon points="20,124 44,72 68,124 94,68 122,124 152,76 184,124" fill="#0a1417" />
      <rect x="96" y="104" width="8" height="20" fill="#1c272b" />
    `;

  return `
    <svg
      class="peephole-svg ${hasVisitor ? 'is-visitor' : ''} ${isBolted ? 'is-bolted' : ''}"
      viewBox="0 0 200 200"
      shape-rendering="crispEdges"
      role="img"
      aria-label="${hasVisitor ? 'Глазок двери: за дверью стоит силуэт и смотрит прямо в линзу' : 'Глазок двери: на крыльце никого нет'}"
    >
      <defs>
        <clipPath id="peepholeCircle">
          <circle cx="100" cy="100" r="84" />
        </clipPath>
        <radialGradient id="peepholeVignette" cx="50%" cy="50%" r="52%">
          <stop offset="56%" stop-color="#000000" stop-opacity="0" />
          <stop offset="86%" stop-color="#05080a" stop-opacity="0.62" />
          <stop offset="100%" stop-color="#020405" stop-opacity="0.96" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill="#1d2326" stroke="#0c1012" stroke-width="5" />
      <circle cx="100" cy="100" r="88" fill="#2c3538" />
      <g clip-path="url(#peepholeCircle)">
        <rect x="12" y="12" width="176" height="176" fill="${hasVisitor ? '#161113' : '#0f1c20'}" />
        ${visitorSvg}
        <circle cx="100" cy="100" r="84" fill="url(#peepholeVignette)" />
        <ellipse cx="74" cy="54" rx="22" ry="9" fill="#c9ece8" opacity="0.1" transform="rotate(-24 74 54)" />
      </g>
      <circle cx="100" cy="100" r="84" fill="none" stroke="${isBolted ? '#47d983' : hasVisitor ? '#ff5447' : '#586e73'}" stroke-width="3" />
    </svg>
  `;
}

export function renderPeepholeMarkup(
  doorKnock: DoorKnockState,
  hasHeavyBolt: boolean
): string {
  const statusBadge = doorKnock.bolted
    ? '<span class="peephole-status is-safe">ЗАСОВ ЗАПЕРТ · ДВЕРЬ УДЕРЖАНА</span>'
    : doorKnock.active
      ? `<span class="peephole-status is-danger">СТУК В БРОНЕДВЕРЬ · ОСТАЛОСЬ ${Math.max(1, Math.ceil(doorKnock.remainingSec))} с</span>`
      : '<span class="peephole-status">ЗА ДВЕРЬЮ ТИХО</span>';

  const voiceBlock = doorKnock.active
    ? `
      <div class="peephole-voice-box">
        <span class="peephole-voice-tag">${doorKnock.voiceName}</span>
        <p class="peephole-voice-line">«${doorKnock.voiceLine}»</p>
      </div>
    `
    : `
      <p class="peephole-quiet-note">
        На крыльце будки никого нет. Стальной засов${hasHeavyBolt ? ' (усиленный)' : ''} исправен.
      </p>
    `;

  const hintNote = doorKnock.isAnomalyKnock
    ? doorKnock.bolted
      ? '<p class="peephole-hint is-safe">Засов заперт. За дверью подмена — вернись к пульту и разверни машину у шлагбаума.</p>'
      : '<p class="peephole-hint is-danger">Не открывай! Запри засов [L], затем разверни машину перед шлагбаумом.</p>'
    : doorKnock.active
      ? '<p class="peephole-hint">Голоса снаружи проверяют дверь. Запри засов [L] — не отвечай и не выходи.</p>'
      : '';

  return `
    <div class="paper-card modal-card peephole-card">
      <div class="modal-body">
        <div class="paper-head">
          <span>КПП-9 · Бронедверь будки</span>
          <span>Глазок и засов [L]</span>
        </div>
        <div class="modal-head">
          <h1 id="peephole-dialog-title">Дверной глазок</h1>
          <button type="button" class="retro-btn" data-action="close-peephole" autofocus>Отойти</button>
        </div>

        <div class="peephole-stage">
          <div class="peephole-lens-wrap">
            ${renderPeepholeFisheyeSvg(doorKnock)}
          </div>
          <div class="peephole-info">
            ${statusBadge}
            ${voiceBlock}
            ${hintNote}
            <div class="peephole-actions">
              <button
                type="button"
                class="${doorKnock.bolted ? 'btn-secondary' : 'btn-primary'} peephole-bolt-btn"
                data-action="toggle-door-bolt"
                aria-pressed="${doorKnock.bolted}"
              >
                ${doorKnock.bolted ? 'Засов заперт (отпереть)' : 'Закрыть засов [L]'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
