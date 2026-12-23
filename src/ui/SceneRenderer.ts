import type { CarEncounter, FeedbackState, HighlightZone } from '../engine/types';

export interface SceneRenderOptions {
  car: CarEncounter;
  spotlightOn: boolean;
  feedback: FeedbackState | null;
  highlightZone: HighlightZone | null;
}

function renderVehicleBody(car: CarEncounter): string {
  const { hex, accentHex, type } = car.vehicle;

  if (type === 'van') {
    return `
      <g class="car-body">
        <rect x="194" y="132" width="252" height="128" rx="18" fill="${hex}" stroke="#121c21" stroke-width="3" />
        <rect x="206" y="142" width="228" height="22" rx="8" fill="${accentHex}" opacity="0.65" />
        <rect x="184" y="220" width="272" height="44" rx="10" fill="${accentHex}" stroke="#0f171b" stroke-width="3" />
        <rect x="196" y="254" width="38" height="24" rx="6" fill="#0d1114" />
        <rect x="406" y="254" width="38" height="24" rx="6" fill="#0d1114" />
        <rect x="172" y="182" width="22" height="14" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
        <rect x="446" y="182" width="22" height="14" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
      </g>
    `;
  }

  if (type === 'suv') {
    return `
      <g class="car-body">
        <path d="M210 144 L430 144 L446 196 L194 196 Z" fill="${hex}" stroke="#121c21" stroke-width="3" />
        <rect x="186" y="192" width="268" height="68" rx="14" fill="${hex}" stroke="#121c21" stroke-width="3" />
        <rect x="182" y="232" width="276" height="32" rx="8" fill="${accentHex}" stroke="#0f171b" stroke-width="3" />
        <rect x="220" y="136" width="200" height="8" rx="4" fill="#172227" />
        <rect x="194" y="254" width="42" height="26" rx="7" fill="#0d1114" />
        <rect x="404" y="254" width="42" height="26" rx="7" fill="#0d1114" />
        <rect x="168" y="188" width="22" height="12" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
        <rect x="450" y="188" width="22" height="12" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
      </g>
    `;
  }

  if (type === 'pickup') {
    return `
      <g class="car-body">
        <path d="M220 146 L420 146 L434 196 L206 196 Z" fill="${hex}" stroke="#121c21" stroke-width="3" />
        <rect x="186" y="194" width="268" height="64" rx="11" fill="${hex}" stroke="#121c21" stroke-width="3" />
        <rect x="180" y="232" width="280" height="30" rx="6" fill="#232c30" stroke="#0f171b" stroke-width="3" />
        <line x1="258" y1="210" x2="382" y2="210" stroke="#141c20" stroke-width="5" />
        <line x1="258" y1="220" x2="382" y2="220" stroke="#141c20" stroke-width="5" />
        <rect x="194" y="254" width="44" height="26" rx="7" fill="#0d1114" />
        <rect x="402" y="254" width="44" height="26" rx="7" fill="#0d1114" />
        <rect x="168" y="190" width="22" height="12" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
        <rect x="450" y="190" width="22" height="12" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
      </g>
    `;
  }

  // Default: sedan
  return `
    <g class="car-body">
      <path d="M226 154 L414 154 L438 202 L202 202 Z" fill="${hex}" stroke="#121c21" stroke-width="3" />
      <rect x="186" y="200" width="268" height="58" rx="16" fill="${hex}" stroke="#121c21" stroke-width="3" />
      <rect x="182" y="234" width="276" height="26" rx="8" fill="${accentHex}" stroke="#0f171b" stroke-width="3" />
      <rect x="196" y="252" width="38" height="24" rx="6" fill="#0d1114" />
      <rect x="406" y="252" width="38" height="24" rx="6" fill="#0d1114" />
      <rect x="172" y="196" width="20" height="10" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
      <rect x="448" y="196" width="20" height="10" rx="4" fill="${accentHex}" stroke="#0f171b" stroke-width="2" />
    </g>
  `;
}

function renderCabinContents(car: CarEncounter, spotlightOn: boolean): string {
  // Driver sits on left side of car (viewer's right, x ~ 358)
  const opacity = spotlightOn ? '1' : '0.16';
  const backSeatOpacity = spotlightOn ? '0.96' : '0';

  let driverSvg = '';
  if (car.driverState === 'normal') {
    driverSvg = `
      <g opacity="${opacity}">
        <ellipse cx="364" cy="174" rx="14" ry="15" fill="#1b2428" stroke="#6d7c82" stroke-width="${spotlightOn ? 1.5 : 0.6}" />
        <path d="M336 202 C338 187, 390 187, 392 202 Z" fill="#161f23" />
        ${
          spotlightOn
            ? `<circle cx="359" cy="173" r="1.8" fill="#d9e4e6" />
               <circle cx="369" cy="173" r="1.8" fill="#d9e4e6" />
               <line x1="360" y1="181" x2="368" y2="181" stroke="#8c9ba1" stroke-width="1.3" stroke-linecap="round" />`
            : ''
        }
      </g>
    `;
  } else if (car.driverState === 'empty') {
    driverSvg = `
      <g opacity="${spotlightOn ? '0.95' : '0.1'}">
        <rect x="352" y="166" width="24" height="16" rx="6" fill="#182226" stroke="#4c5c63" stroke-width="1.4" stroke-dasharray="3 2" />
        <path d="M346 202 L352 184 L376 184 L382 202 Z" fill="#141c20" stroke="#39464d" stroke-width="1.2" />
      </g>
    `;
  } else if (car.driverState === 'distorted') {
    driverSvg = `
      <g opacity="${opacity}">
        <ellipse cx="364" cy="164" rx="10" ry="22" fill="#e2e8e4" opacity="${spotlightOn ? '0.88' : '0.15'}" />
        <rect x="359" y="182" width="10" height="16" fill="#14191c" />
        <path d="M334 202 C340 190, 388 190, 394 202 Z" fill="#101518" />
        ${
          spotlightOn
            ? `<ellipse cx="364" cy="164" rx="9" ry="20" fill="none" stroke="#9aa8a4" stroke-width="1.4" />`
            : ''
        }
      </g>
    `;
  }

  const extraPassengerSvg = car.extraPassenger
    ? `
      <g opacity="${backSeatOpacity}" class="extra-passenger">
        <ellipse cx="282" cy="172" rx="13" ry="15" fill="#0d1316" stroke="#a6b8bd" stroke-width="1.4" />
        <path d="M256 202 C259 186, 305 186, 308 202 Z" fill="#0b1013" />
        <circle cx="277" cy="171" r="1.7" fill="#f3d285" />
        <circle cx="287" cy="171" r="1.7" fill="#f3d285" />
      </g>
    `
    : '';

  const steeringWheel = `
    <ellipse cx="364" cy="199" rx="14" ry="7" fill="none" stroke="${spotlightOn ? '#6e7e84' : '#222d33'}" stroke-width="2.4" />
  `;

  return `
    <g class="cabin-interior">
      ${extraPassengerSvg}
      ${driverSvg}
      ${steeringWheel}
    </g>
  `;
}

function renderHandprint(): string {
  return `
    <g class="glass-handprint" transform="translate(262 162) rotate(-14)" opacity="0.82">
      <ellipse cx="14" cy="21" rx="9" ry="11" fill="#080c0e" />
      <rect x="4" y="6" width="3.4" height="12" rx="1.7" fill="#080c0e" transform="rotate(-14 5 12)" />
      <rect x="9.5" y="2" width="3.4" height="14" rx="1.7" fill="#080c0e" transform="rotate(-4 11 9)" />
      <rect x="15" y="2" width="3.4" height="14" rx="1.7" fill="#080c0e" transform="rotate(5 16 9)" />
      <rect x="20.5" y="6" width="3.2" height="12" rx="1.6" fill="#080c0e" transform="rotate(14 22 12)" />
      <rect x="0" y="16" width="3.4" height="10" rx="1.7" fill="#080c0e" transform="rotate(-38 2 21)" />
    </g>
  `;
}

export function renderCheckpointScene(options: SceneRenderOptions): string {
  const { car, spotlightOn, feedback, highlightZone } = options;
  const barrierClass =
    feedback?.actionAnimation === 'barrier_up' ? 'barrier-arm is-open' : 'barrier-arm';
  const gateClass =
    feedback?.actionAnimation === 'gate_close' ? 'steel-gate is-closed' : 'steel-gate';

  const windshieldY = car.vehicle.type === 'van' ? 150 : 158;
  const windshieldH = car.vehicle.type === 'van' ? 54 : 44;

  const headlightsSvg = car.headlightsOn
    ? `
      <g class="headlights-on">
        <polygon points="210,224 115,315 245,315" fill="url(#headlightBeam)" opacity="0.58" />
        <polygon points="430,224 395,315 525,315" fill="url(#headlightBeam)" opacity="0.58" />
        <rect x="198" y="210" width="36" height="16" rx="5" fill="#fff3c4" stroke="#ffd26a" stroke-width="2" />
        <rect x="406" y="210" width="36" height="16" rx="5" fill="#fff3c4" stroke="#ffd26a" stroke-width="2" />
      </g>
    `
    : `
      <g class="headlights-off">
        <rect x="198" y="210" width="36" height="16" rx="5" fill="#232c31" stroke="#3c4950" stroke-width="1.6" />
        <rect x="406" y="210" width="36" height="16" rx="5" fill="#232c31" stroke="#3c4950" stroke-width="1.6" />
      </g>
    `;

  const forestEyesSvg = car.forestEyes
    ? `
      <g class="forest-eyes">
        <circle cx="96" cy="146" r="4.2" fill="#ffdf7a" opacity="0.32" />
        <circle cx="110" cy="146" r="4.2" fill="#ffdf7a" opacity="0.32" />
        <circle cx="96" cy="146" r="2.1" fill="#fff5cc" />
        <circle cx="110" cy="146" r="2.1" fill="#fff5cc" />
      </g>
    `
    : '';

  const spotlightBeamSvg = spotlightOn
    ? `
      <g class="spotlight-beam">
        <polygon points="320,0 180,224 460,224" fill="url(#spotlightGrad)" opacity="0.46" />
      </g>
    `
    : '';

  const radioClasses = ['radio-unit'];
  if (car.radioStatic) radioClasses.push('is-static');
  if (highlightZone === 'radio') radioClasses.push('is-highlighted');

  const zoneHighlightSvg =
    highlightZone === 'forest'
      ? `<circle cx="103" cy="146" r="26" class="hint-ring" />`
      : highlightZone === 'windshield'
        ? `<rect x="218" y="${windshieldY - 4}" width="204" height="${windshieldH + 8}" rx="10" class="hint-ring" />`
        : highlightZone === 'scene'
          ? `<rect x="184" y="202" width="272" height="58" rx="10" class="hint-ring" />`
          : '';

  return `
    <svg
      class="scene-svg"
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Окно КПП-9: автомобиль ${car.vehicle.typeLabel} ${car.vehicle.colorLabel}, номер ${car.plate}"
    >
      <defs>
        <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#071115" />
          <stop offset="55%" stop-color="#10252c" />
          <stop offset="100%" stop-color="#19333a" />
        </linearGradient>
        <linearGradient id="fogLayer" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#5d949c" stop-opacity="0.06" />
          <stop offset="50%" stop-color="#87bcc2" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#5d949c" stop-opacity="0.06" />
        </linearGradient>
        <linearGradient id="roadGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#131e22" />
          <stop offset="100%" stop-color="#0a1013" />
        </linearGradient>
        <linearGradient id="headlightBeam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe7a1" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#ffe7a1" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="spotlightGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff4cc" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#c9f3f8" stop-opacity="0.12" />
        </linearGradient>
        <linearGradient id="glassTint" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${spotlightOn ? '#5d7c86' : '#182b33'}" />
          <stop offset="100%" stop-color="${spotlightOn ? '#344c54' : '#0d191e'}" />
        </linearGradient>
      </defs>

      <!-- Sky & Mist -->
      <rect width="640" height="360" fill="url(#nightSky)" />

      <!-- Distant Forest Silhouettes -->
      <g fill="#0b1a20">
        <polygon points="0,205 26,112 52,205" />
        <polygon points="34,205 68,96 102,205" />
        <polygon points="82,205 112,118 144,205" />
        <polygon points="122,205 160,104 198,205" />
        <polygon points="442,205 478,108 516,205" />
        <polygon points="496,205 538,94 580,205" />
        <polygon points="556,205 594,114 636,205" />
        <polygon points="602,205 636,126 660,205" />
      </g>

      <!-- Drifting Fog Band -->
      <rect class="fog-drift" x="-80" y="138" width="800" height="72" fill="url(#fogLayer)" />

      <!-- Forest Eyes Anomaly -->
      ${forestEyesSvg}

      <!-- Checkpoint Pole & Warm Lamp Glow -->
      <rect x="520" y="70" width="8" height="175" fill="#1e272b" />
      <circle cx="524" cy="74" r="32" fill="#f0a43b" opacity="0.14" />
      <circle cx="524" cy="74" r="5" fill="#ffd27d" />

      <!-- Asphalt Road -->
      <polygon points="150,204 490,204 620,318 20,318" fill="url(#roadGrad)" />
      <line x1="320" y1="208" x2="320" y2="305" stroke="#31464d" stroke-width="3" stroke-dasharray="12 12" />

      <!-- Barrier Arm (behind vehicle front / checkpoint line) -->
      <g class="${barrierClass}">
        <rect x="64" y="218" width="16" height="54" rx="3" fill="#2a3438" stroke="#11171a" stroke-width="2" />
        <g class="barrier-pole">
          <rect x="74" y="224" width="468" height="9" rx="4" fill="#d9d2c5" stroke="#151b1e" stroke-width="1.5" />
          <rect x="120" y="224" width="28" height="9" fill="#c93636" />
          <rect x="190" y="224" width="28" height="9" fill="#c93636" />
          <rect x="260" y="224" width="28" height="9" fill="#c93636" />
          <rect x="330" y="224" width="28" height="9" fill="#c93636" />
          <rect x="400" y="224" width="28" height="9" fill="#c93636" />
          <rect x="470" y="224" width="28" height="9" fill="#c93636" />
        </g>
      </g>

      <!-- Vehicle -->
      <g class="vehicle-group">
        <ellipse cx="320" cy="276" rx="150" ry="18" fill="#04080a" opacity="0.72" />
        ${renderVehicleBody(car)}

        <!-- Windshield -->
        <rect
          x="224"
          y="${windshieldY}"
          width="192"
          height="${windshieldH}"
          rx="8"
          fill="url(#glassTint)"
          stroke="#131e24"
          stroke-width="3"
        />

        <!-- Cabin silhouettes -->
        ${renderCabinContents(car, spotlightOn)}

        <!-- Handprint on Glass Anomaly -->
        ${car.handprintOnGlass ? renderHandprint() : ''}

        <!-- Windshield Glare -->
        <polygon
          points="232,${windshieldY + 4} 266,${windshieldY + 4} 248,${windshieldY + windshieldH - 4} 228,${windshieldY + windshieldH - 4}"
          fill="#9ad1db"
          opacity="0.1"
        />

        <!-- Headlights -->
        ${headlightsSvg}

        <!-- License Plate on Bumper -->
        <g class="bumper-plate">
          <rect x="262" y="236" width="116" height="24" rx="4" fill="#ebe7dc" stroke="#182024" stroke-width="2" />
          <text
            x="320"
            y="253"
            text-anchor="middle"
            font-family="'JetBrains Mono', 'Courier New', monospace"
            font-size="14"
            font-weight="800"
            fill="#12181c"
            letter-spacing="0.6"
          >${car.plate}</text>
        </g>
      </g>

      <!-- Spotlight Cone Overlay -->
      ${spotlightBeamSvg}

      <!-- Hint Highlight Ring -->
      ${zoneHighlightSvg}

      <!-- Steel Shutter Gate (slams down on deny) -->
      <g class="${gateClass}">
        <rect x="0" y="-310" width="640" height="310" fill="#232c30" stroke="#0d1316" stroke-width="4" />
        <line x1="0" y1="-250" x2="640" y2="-250" stroke="#141a1d" stroke-width="4" />
        <line x1="0" y1="-190" x2="640" y2="-190" stroke="#141a1d" stroke-width="4" />
        <line x1="0" y1="-130" x2="640" y2="-130" stroke="#141a1d" stroke-width="4" />
        <line x1="0" y1="-70" x2="640" y2="-70" stroke="#141a1d" stroke-width="4" />
        <rect x="190" y="-175" width="260" height="44" rx="6" fill="#7d1f1f" stroke="#d9534f" stroke-width="2" />
        <text
          x="320"
          y="-147"
          text-anchor="middle"
          font-family="system-ui, sans-serif"
          font-size="18"
          font-weight="800"
          fill="#ffdede"
          letter-spacing="2"
        >ШЛЮЗ ЗАКРЫТ</text>
      </g>

      <!-- Warm Booth Windowsill & Radio -->
      <rect x="0" y="308" width="640" height="52" fill="#1e1812" stroke="#3c2e20" stroke-width="2" />
      <rect x="0" y="308" width="640" height="5" fill="#f0a43b" opacity="0.22" />

      <!-- Radio on Windowsill -->
      <g class="${radioClasses.join(' ')}" transform="translate(508 274)">
        <line x1="94" y1="12" x2="98" y2="-24" stroke="#6f7a7e" stroke-width="3" stroke-linecap="round" />
        <rect x="0" y="10" width="108" height="42" rx="6" fill="#262c2e" stroke="#485256" stroke-width="2" />
        <rect x="10" y="18" width="54" height="24" rx="3" fill="#13191b" />
        <line x1="16" y1="25" x2="58" y2="25" stroke="#313d41" stroke-width="2" />
        <line x1="16" y1="31" x2="58" y2="31" stroke="#313d41" stroke-width="2" />
        <line x1="16" y1="37" x2="58" y2="37" stroke="#313d41" stroke-width="2" />
        <circle
          class="radio-led"
          cx="82"
          cy="24"
          r="5"
          fill="${car.radioStatic ? '#ff3b3b' : '#35c768'}"
        />
        <text
          x="82"
          y="42"
          text-anchor="middle"
          font-family="system-ui, sans-serif"
          font-size="8"
          font-weight="700"
          fill="${car.radioStatic ? '#ff8b8b' : '#8ea39a'}"
        >${car.radioStatic ? 'ПОМЕХИ' : 'РАЦИЯ'}</text>
        ${
          car.radioStatic
            ? `<path class="radio-wave" d="M-8 18 Q-16 30 -8 42" fill="none" stroke="#ff4d4d" stroke-width="2.5" stroke-linecap="round" />
               <path class="radio-wave" d="M-16 12 Q-28 30 -16 48" fill="none" stroke="#ff4d4d" stroke-width="2" stroke-linecap="round" />`
            : ''
        }
      </g>
    </svg>
  `;
}
