import type { CarEncounter, FeedbackState, HighlightZone } from '../engine/types';

export interface SceneRenderOptions {
  car: CarEncounter;
  spotlightOn: boolean;
  feedback: FeedbackState | null;
  highlightZone: HighlightZone | null;
}

function renderVehicleSilhouette(car: CarEncounter): string {
  const { hex, accentHex, type } = car.vehicle;

  if (type === 'van') {
    return `
      <g class="car-chassis">
        <!-- Tires -->
        <rect x="206" y="250" width="38" height="30" rx="6" fill="#080b0e" />
        <rect x="396" y="250" width="38" height="30" rx="6" fill="#080b0e" />
        <!-- Side mirrors -->
        <path d="M196 174 L179 178 L179 197 L196 195 Z" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
        <path d="M444 174 L461 178 L461 197 L444 195 Z" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
        <!-- Van body -->
        <rect x="196" y="124" width="248" height="132" rx="18" fill="${hex}" stroke="#0a1115" stroke-width="1.8" />
        <rect x="196" y="124" width="248" height="132" rx="18" fill="url(#carNoirShade)" />
        <!-- Roof rim & rain gutter -->
        <path d="M214 128 L426 128 L430 137 L210 137 Z" fill="${accentHex}" opacity="0.65" />
        <line x1="212" y1="126" x2="428" y2="126" stroke="#85b5c0" stroke-width="1" opacity="0.32" />
        <!-- Grille & panel crease -->
        <rect x="204" y="202" width="232" height="2" fill="#090f12" opacity="0.55" />
        <rect x="256" y="210" width="128" height="21" rx="3" fill="#0c1114" stroke="#2a363d" stroke-width="1.2" />
        <line x1="262" y1="216" x2="378" y2="216" stroke="#222d33" stroke-width="1.8" />
        <line x1="262" y1="221" x2="378" y2="221" stroke="#222d33" stroke-width="1.8" />
        <line x1="262" y1="226" x2="378" y2="226" stroke="#222d33" stroke-width="1.8" />
        <!-- Bumper -->
        <rect x="188" y="234" width="264" height="23" rx="6" fill="#141a1e" stroke="#080d10" stroke-width="1.8" />
        <rect x="196" y="237" width="248" height="2" fill="#5b6e78" opacity="0.35" />
      </g>
    `;
  }

  if (type === 'suv') {
    return `
      <g class="car-chassis">
        <!-- Tires -->
        <rect x="202" y="248" width="44" height="32" rx="7" fill="#080b0e" />
        <rect x="394" y="248" width="44" height="32" rx="7" fill="#080b0e" />
        <!-- Side mirrors -->
        <rect x="176" y="182" width="22" height="14" rx="3" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
        <rect x="442" y="182" width="22" height="14" rx="3" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
        <!-- Roof rack -->
        <rect x="224" y="130" width="192" height="6" rx="2" fill="#131b20" stroke="#2b383f" stroke-width="1" />
        <rect x="240" y="136" width="5" height="6" fill="#131b20" />
        <rect x="395" y="136" width="5" height="6" fill="#131b20" />
        <!-- Boxy cabin -->
        <path d="M214 142 L426 142 L444 196 L196 196 Z" fill="${hex}" stroke="#0a1115" stroke-width="1.8" />
        <path d="M214 142 L426 142 L444 196 L196 196 Z" fill="url(#carNoirShade)" />
        <line x1="216" y1="143" x2="424" y2="143" stroke="#8abbc7" stroke-width="1" opacity="0.3" />
        <!-- Hood & fenders -->
        <rect x="190" y="194" width="260" height="58" rx="10" fill="${hex}" stroke="#0a1115" stroke-width="1.8" />
        <rect x="190" y="194" width="260" height="58" rx="10" fill="url(#carNoirShade)" />
        <path d="M236 196 L248 210 M404 196 L392 210" stroke="#080d10" stroke-width="1.6" opacity="0.45" />
        <!-- Vertical-slat SUV grille -->
        <rect x="252" y="207" width="136" height="23" rx="3" fill="#0c1114" stroke="#2a363d" stroke-width="1.2" />
        <line x1="274" y1="208" x2="274" y2="229" stroke="#232f36" stroke-width="2.2" />
        <line x1="296" y1="208" x2="296" y2="229" stroke="#232f36" stroke-width="2.2" />
        <line x1="320" y1="208" x2="320" y2="229" stroke="#232f36" stroke-width="2.2" />
        <line x1="344" y1="208" x2="344" y2="229" stroke="#232f36" stroke-width="2.2" />
        <line x1="366" y1="208" x2="366" y2="229" stroke="#232f36" stroke-width="2.2" />
        <!-- Bumper -->
        <rect x="184" y="234" width="272" height="23" rx="5" fill="#151b1f" stroke="#080d10" stroke-width="1.8" />
        <rect x="192" y="237" width="256" height="2" fill="#5e717c" opacity="0.35" />
      </g>
    `;
  }

  if (type === 'pickup') {
    return `
      <g class="car-chassis">
        <!-- Tires -->
        <rect x="200" y="248" width="44" height="32" rx="7" fill="#080b0e" />
        <rect x="396" y="248" width="44" height="32" rx="7" fill="#080b0e" />
        <!-- Rollbar behind cabin -->
        <path d="M214 148 L224 133 L416 133 L426 148" fill="none" stroke="#182227" stroke-width="4.5" stroke-linecap="round" />
        <!-- Side mirrors -->
        <rect x="176" y="184" width="22" height="13" rx="3" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
        <rect x="442" y="184" width="22" height="13" rx="3" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
        <!-- Cabin -->
        <path d="M222 144 L418 144 L434 196 L206 196 Z" fill="${hex}" stroke="#0a1115" stroke-width="1.8" />
        <path d="M222 144 L418 144 L434 196 L206 196 Z" fill="url(#carNoirShade)" />
        <line x1="224" y1="145" x2="416" y2="145" stroke="#8abbc7" stroke-width="1" opacity="0.3" />
        <!-- Wide hood -->
        <rect x="188" y="194" width="264" height="58" rx="9" fill="${hex}" stroke="#0a1115" stroke-width="1.8" />
        <rect x="188" y="194" width="264" height="58" rx="9" fill="url(#carNoirShade)" />
        <!-- Grille + bullbar -->
        <rect x="250" y="206" width="140" height="23" rx="3" fill="#0c1114" stroke="#2a363d" stroke-width="1.2" />
        <line x1="254" y1="213" x2="386" y2="213" stroke="#28343b" stroke-width="2.5" />
        <line x1="254" y1="221" x2="386" y2="221" stroke="#28343b" stroke-width="2.5" />
        <path d="M245 236 L245 211 Q245 203 255 203 L385 203 Q395 203 395 211 L395 236" fill="none" stroke="#29343b" stroke-width="3.8" />
        <!-- Bumper -->
        <rect x="182" y="234" width="276" height="23" rx="5" fill="#141a1e" stroke="#080d10" stroke-width="1.8" />
      </g>
    `;
  }

  // Post-Soviet Sedan
  return `
    <g class="car-chassis">
      <!-- Tires -->
      <rect x="206" y="250" width="38" height="28" rx="6" fill="#080b0e" />
      <rect x="396" y="250" width="38" height="28" rx="6" fill="#080b0e" />
      <!-- Side mirrors -->
      <rect x="178" y="190" width="21" height="11" rx="3" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
      <rect x="441" y="190" width="21" height="11" rx="3" fill="${accentHex}" stroke="#0a1014" stroke-width="1.4" />
      <!-- Sedan roof & pillars -->
      <path d="M228 150 L412 150 L438 200 L202 200 Z" fill="${hex}" stroke="#0a1115" stroke-width="1.8" />
      <path d="M228 150 L412 150 L438 200 L202 200 Z" fill="url(#carNoirShade)" />
      <line x1="230" y1="151" x2="410" y2="151" stroke="#8abbc7" stroke-width="1" opacity="0.32" />
      <!-- Body & hood -->
      <rect x="190" y="198" width="260" height="52" rx="12" fill="${hex}" stroke="#0a1115" stroke-width="1.8" />
      <rect x="190" y="198" width="260" height="52" rx="12" fill="url(#carNoirShade)" />
      <path d="M234 200 L246 210 M406 200 L394 210" stroke="#080d10" stroke-width="1.5" opacity="0.4" />
      <!-- Grille -->
      <rect x="252" y="210" width="136" height="19" rx="3" fill="#0c1114" stroke="#3c4a52" stroke-width="1.2" />
      <line x1="256" y1="216" x2="384" y2="216" stroke="#243036" stroke-width="1.8" />
      <line x1="256" y1="222" x2="384" y2="222" stroke="#243036" stroke-width="1.8" />
      <rect x="315" y="213" width="10" height="13" rx="2" fill="#3a4952" />
      <!-- Bumper -->
      <rect x="184" y="234" width="272" height="22" rx="6" fill="#151b1f" stroke="#080d10" stroke-width="1.8" />
      <rect x="194" y="238" width="252" height="2" rx="1" fill="#738791" opacity="0.35" />
    </g>
  `;
}

function renderCabinContents(car: CarEncounter, spotlightOn: boolean): string {
  const baseOpacity = spotlightOn ? '0.96' : '0.16';
  const backOpacity = spotlightOn ? '0.94' : '0';

  let driverSvg = '';
  if (car.driverState === 'normal') {
    driverSvg = `
      <g opacity="${baseOpacity}">
        <!-- Heavy winter coat shoulders -->
        <path d="M332 201 C336 183, 394 183, 398 201 Z" fill="#11181c" stroke="${spotlightOn ? '#5f747d' : 'none'}" stroke-width="1" />
        <!-- Coat lapel & scarf -->
        <path d="M353 187 L365 198 L377 187" fill="none" stroke="${spotlightOn ? '#7e939c' : '#182024'}" stroke-width="1.5" />
        <!-- Realistic shadowed noir head silhouette (angular jawline, no cartoon smile) -->
        <path d="M353 168 C353 159, 377 159, 377 168 L375 180 C374 185, 369 188, 365 188 C361 188, 356 185, 355 180 Z" fill="${spotlightOn ? '#2a3338' : '#101619'}" stroke="${spotlightOn ? '#7c929c' : 'none'}" stroke-width="1" />
        <!-- Cap / ushanka silhouette -->
        <path d="M350 167 Q365 155 380 167 L382 170 L348 170 Z" fill="#0d1316" />
        ${
          spotlightOn
            ? `<!-- Subtle rim-lit brow & solemn eyes in shadow -->
               <path d="M356 173 L363 173 M367 173 L374 173" stroke="#99adb5" stroke-width="1.4" stroke-linecap="round" />
               <circle cx="359.5" cy="175" r="1.1" fill="#dbe6ea" opacity="0.85" />
               <circle cx="370.5" cy="175" r="1.1" fill="#dbe6ea" opacity="0.85" />
               <path d="M362 183 L368 183" stroke="#6d7f87" stroke-width="1.2" stroke-linecap="round" />`
            : ''
        }
      </g>
    `;
  } else if (car.driverState === 'empty') {
    driverSvg = `
      <g opacity="${spotlightOn ? '0.96' : '0.08'}">
        <!-- Visibly empty contoured seat headrest & backrest -->
        <rect x="352" y="164" width="26" height="15" rx="4" fill="#141d22" stroke="#536872" stroke-width="1.3" />
        <line x1="358" y1="179" x2="358" y2="185" stroke="#455861" stroke-width="2" />
        <line x1="372" y1="179" x2="372" y2="185" stroke="#455861" stroke-width="2" />
        <path d="M344 201 L349 184 L381 184 L386 201 Z" fill="#0f171b" stroke="#3c4f58" stroke-width="1.2" />
      </g>
    `;
  } else if (car.driverState === 'distorted') {
    driverSvg = `
      <g opacity="${baseOpacity}" class="distorted-driver">
        <!-- Unnaturally stretched thin neck & pale featureless oval pressing against roof -->
        <path d="M339 201 C346 190, 384 190, 391 201 Z" fill="#0a0e10" />
        <rect x="360.5" y="179" width="9" height="17" fill="#0d1215" />
        <ellipse cx="365" cy="164" rx="9" ry="20.5" fill="${spotlightOn ? '#cfd8d4' : '#182126'}" opacity="${spotlightOn ? '0.9' : '0.24'}" />
        ${
          spotlightOn
            ? `<ellipse cx="365" cy="164" rx="9" ry="20.5" fill="none" stroke="#7d8f8a" stroke-width="1.2" />
               <ellipse cx="365" cy="167" rx="4.5" ry="12" fill="#9ea8a4" opacity="0.28" />`
            : ''
        }
      </g>
    `;
  }

  const extraPassengerSvg = car.extraPassenger
    ? `
      <g opacity="${backOpacity}" class="extra-passenger">
        <path d="M254 201 C258 184, 304 184, 308 201 Z" fill="#080c0f" stroke="#41535c" stroke-width="1" />
        <path d="M268 171 C268 161, 294 161, 294 171 L292 183 C290 187, 272 187, 270 183 Z" fill="#0a0f12" stroke="#5d737d" stroke-width="1.1" />
        <circle cx="276" cy="173" r="1.7" fill="#ffe194" />
        <circle cx="286" cy="173" r="1.7" fill="#ffe194" />
      </g>
    `
    : '';

  return `
    <g class="cabin-interior">
      <!-- Rearview mirror -->
      <rect x="311" y="159" width="18" height="4.5" rx="2" fill="#0d1316" />
      <line x1="320" y1="154" x2="320" y2="159" stroke="#0d1316" stroke-width="1.8" />
      ${extraPassengerSvg}
      ${driverSvg}
      <!-- Dashboard & Steering wheel -->
      <path d="M232 198 Q320 194 408 198 L408 202 L232 202 Z" fill="#0a0f12" />
      <ellipse cx="365" cy="197" rx="14" ry="6.5" fill="none" stroke="${spotlightOn ? '#748891' : '#1e282e'}" stroke-width="2.4" />
    </g>
  `;
}

function renderHandprint(): string {
  return `
    <g class="glass-handprint" transform="translate(262 159) rotate(-13)" opacity="0.86">
      <ellipse cx="14" cy="21" rx="12" ry="15" fill="#9bc2ca" opacity="0.16" />
      <ellipse cx="14" cy="22" rx="8.8" ry="10.5" fill="#05080a" />
      <rect x="3.5" y="6" width="3.3" height="12.5" rx="1.6" fill="#05080a" transform="rotate(-15 5 12)" />
      <rect x="9" y="1.5" width="3.4" height="14.5" rx="1.7" fill="#05080a" transform="rotate(-5 11 9)" />
      <rect x="14.8" y="1.5" width="3.4" height="14.5" rx="1.7" fill="#05080a" transform="rotate(5 16 9)" />
      <rect x="20.4" y="6" width="3.1" height="12" rx="1.5" fill="#05080a" transform="rotate(15 22 12)" />
      <rect x="-0.5" y="16" width="3.4" height="10" rx="1.7" fill="#05080a" transform="rotate(-38 2 21)" />
    </g>
  `;
}

export function renderCheckpointScene(options: SceneRenderOptions): string {
  const { car, spotlightOn, feedback, highlightZone } = options;
  const isBarrierOpen = feedback?.actionAnimation === 'barrier_up';

  const windshieldY = car.vehicle.type === 'van' ? 144 : 154;
  const windshieldH = car.vehicle.type === 'van' ? 54 : 46;

  // Soft warm wet-asphalt headlight pools (blended naturally onto dark painted asphalt)
  const wetReflectionsSvg = car.headlightsOn
    ? `
      <g class="wet-reflections">
        <polygon points="214,226 116,324 270,324" fill="url(#headlightPool)" opacity="0.42" />
        <polygon points="426,226 370,324 524,324" fill="url(#headlightPool)" opacity="0.42" />
        <ellipse cx="212" cy="296" rx="44" ry="10" fill="#ffd98a" opacity="0.18" />
        <ellipse cx="428" cy="296" rx="44" ry="10" fill="#ffd98a" opacity="0.18" />
      </g>
    `
    : '';

  const headlightsSvg = car.headlightsOn
    ? `
      <g class="headlights-on">
        <circle cx="218" cy="219" r="24" fill="url(#headlightGlow)" />
        <circle cx="422" cy="219" r="24" fill="url(#headlightGlow)" />
        <rect x="200" y="211" width="38" height="15" rx="3.5" fill="#fff7d8" stroke="#ffcf6b" stroke-width="1.6" />
        <rect x="402" y="211" width="38" height="15" rx="3.5" fill="#fff7d8" stroke="#ffcf6b" stroke-width="1.6" />
        <rect x="195" y="212" width="6.5" height="13" rx="2" fill="#e69025" />
        <rect x="438.5" y="212" width="6.5" height="13" rx="2" fill="#e69025" />
      </g>
    `
    : `
      <g class="headlights-off">
        <rect x="200" y="211" width="38" height="15" rx="3.5" fill="#141c20" stroke="#2d3a42" stroke-width="1.4" />
        <rect x="402" y="211" width="38" height="15" rx="3.5" fill="#141c20" stroke="#2d3a42" stroke-width="1.4" />
        <line x1="204" y1="218.5" x2="234" y2="218.5" stroke="#232e34" stroke-width="1" />
        <line x1="406" y1="218.5" x2="436" y2="218.5" stroke="#232e34" stroke-width="1" />
        <rect x="195" y="212" width="6.5" height="13" rx="2" fill="#442b10" />
        <rect x="438.5" y="212" width="6.5" height="13" rx="2" fill="#442b10" />
      </g>
    `;

  // Eerie stationary eyes peeking from the shadowy left treeline behind the fence
  const forestEyesSvg = car.forestEyes
    ? `
      <g class="forest-eyes">
        <circle cx="152" cy="186" r="5.5" fill="#ffd970" opacity="0.3" />
        <circle cx="166" cy="186" r="5.5" fill="#ffd970" opacity="0.3" />
        <circle cx="152" cy="186" r="2.2" fill="#fff8d6" />
        <circle cx="166" cy="186" r="2.2" fill="#fff8d6" />
      </g>
    `
    : '';

  const spotlightBeamSvg = spotlightOn
    ? `
      <g class="spotlight-beam">
        <ellipse cx="320" cy="186" rx="146" ry="74" fill="url(#spotlightWash)" />
        <ellipse cx="320" cy="182" rx="92" ry="30" fill="#eefcff" opacity="0.16" />
      </g>
    `
    : '';

  const radioClasses = ['radio-unit'];
  if (car.radioStatic) radioClasses.push('is-static');
  if (highlightZone === 'radio') radioClasses.push('is-highlighted');

  const zoneHighlightSvg =
    highlightZone === 'forest'
      ? `<circle cx="159" cy="186" r="24" class="hint-ring" />`
      : highlightZone === 'windshield'
        ? `<rect x="220" y="${windshieldY - 4}" width="200" height="${windshieldH + 8}" rx="10" class="hint-ring" />`
        : highlightZone === 'scene'
          ? `<rect x="186" y="204" width="268" height="54" rx="10" class="hint-ring" />`
          : '';

  return `
    <svg
      class="scene-svg"
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label="Окно КПП-9: автомобиль ${car.vehicle.typeLabel} ${car.vehicle.colorLabel}, номер ${car.plate}"
    >
      <defs>
        <radialGradient id="fogDriftGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#9ad0d6" stop-opacity="0.16" />
          <stop offset="60%" stop-color="#7eb5bc" stop-opacity="0.06" />
          <stop offset="100%" stop-color="#6fa8b0" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="carNoirShade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#76b0be" stop-opacity="0.16" />
          <stop offset="38%" stop-color="#000000" stop-opacity="0.14" />
          <stop offset="76%" stop-color="#e89a38" stop-opacity="0.14" />
          <stop offset="100%" stop-color="#040709" stop-opacity="0.58" />
        </linearGradient>
        <linearGradient id="glassTint" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${spotlightOn ? '#53717b' : '#122228'}" />
          <stop offset="100%" stop-color="${spotlightOn ? '#263940' : '#081014'}" />
        </linearGradient>
        <linearGradient id="headlightPool" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe7a6" stop-opacity="0.72" />
          <stop offset="65%" stop-color="#ffd578" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#ffd578" stop-opacity="0" />
        </linearGradient>
        <radialGradient id="headlightGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fff4c7" stop-opacity="0.72" />
          <stop offset="55%" stop-color="#ffc85c" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#ffc85c" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="spotlightWash" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stop-color="#fff4ce" stop-opacity="0.46" />
          <stop offset="52%" stop-color="#c9f3fa" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#c9f3fa" stop-opacity="0" />
        </radialGradient>
        <pattern id="barrierStripes" width="26" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <rect width="13" height="12" fill="#e4ddd0" />
          <rect x="13" width="13" height="12" fill="#b42a2a" />
        </pattern>
        <pattern id="pedestalHazard" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
          <rect width="6" height="12" fill="#c78b28" />
          <rect x="6" width="6" height="12" fill="#1a1714" />
        </pattern>
      </defs>

      <!-- Subtle organic drifting mist over the painted forest background -->
      <ellipse class="fog-drift" cx="320" cy="186" rx="340" ry="52" fill="url(#fogDriftGrad)" />

      <!-- Forest Eyes Anomaly -->
      ${forestEyesSvg}

      <!-- Wet Asphalt Ground Shadow & Headlight Reflections -->
      <ellipse cx="320" cy="276" rx="142" ry="17" fill="#020507" opacity="0.82" />
      ${wetReflectionsSvg}

      <!-- Arriving Vehicle -->
      <g class="vehicle-group ${isBarrierOpen ? 'is-passing' : ''}">
        ${renderVehicleSilhouette(car)}

        <!-- Windshield -->
        <rect
          x="226"
          y="${windshieldY}"
          width="188"
          height="${windshieldH}"
          rx="6"
          fill="url(#glassTint)"
          stroke="#0c1519"
          stroke-width="2.4"
        />

        <!-- Cabin interior -->
        ${renderCabinContents(car, spotlightOn)}

        <!-- Handprint on Glass Anomaly -->
        ${car.handprintOnGlass ? renderHandprint() : ''}

        <!-- Subtle glass glare & wipers -->
        <polygon
          points="234,${windshieldY + 4} 268,${windshieldY + 4} 248,${windshieldY + windshieldH - 4} 230,${windshieldY + windshieldH - 4}"
          fill="#a9dbe3"
          opacity="0.09"
        />
        <line x1="256" y1="${windshieldY + windshieldH - 2}" x2="310" y2="${windshieldY + windshieldH - 8}" stroke="#0b1013" stroke-width="2" stroke-linecap="round" />
        <line x1="336" y1="${windshieldY + windshieldH - 2}" x2="388" y2="${windshieldY + windshieldH - 8}" stroke="#0b1013" stroke-width="2" stroke-linecap="round" />

        <!-- Headlights -->
        ${headlightsSvg}

        <!-- License Plate on Bumper -->
        <g class="bumper-plate">
          <rect x="264" y="236" width="112" height="22" rx="3.5" fill="#e6dfd1" stroke="#141c20" stroke-width="1.8" />
          <line x1="356" y1="238" x2="356" y2="256" stroke="#a8a091" stroke-width="1" />
          <text
            x="318"
            y="251.5"
            text-anchor="middle"
            font-family="'JetBrains Mono', 'Courier New', monospace"
            font-size="13.5"
            font-weight="800"
            fill="#11171a"
            letter-spacing="0.5"
          >${car.plate}</text>
        </g>
      </g>

      <!-- Spotlight Volumetric Beam -->
      ${spotlightBeamSvg}

      <!-- FOREGROUND CHECKPOINT BARRIER (fully visible pedestal on left, boom below bumper, catch post on right) -->
      <g class="barrier-system ${isBarrierOpen ? 'is-open' : ''}">
        <!-- Right support catch post -->
        <rect x="518" y="278" width="9" height="40" rx="2" fill="#21292d" stroke="#0c1114" stroke-width="1.5" />
        <path d="M515 276 L518 282 L527 282 L530 276" fill="none" stroke="#53626a" stroke-width="2" />

        <!-- Pivoting Striped Boom Arm + Counterweight -->
        <g class="barrier-arm-pivot">
          <rect x="26" y="279" width="46" height="9" rx="2" fill="#283034" stroke="#0d1316" stroke-width="1.4" />
          <rect x="20" y="275" width="17" height="17" rx="3" fill="#3a3025" stroke="#100d0a" stroke-width="1.6" />
          <rect x="70" y="278" width="456" height="10" rx="3" fill="url(#barrierStripes)" stroke="#101619" stroke-width="1.5" />
          <rect x="204" y="288" width="6" height="4" fill="#d93b3b" opacity="0.85" />
          <rect x="318" y="288" width="6" height="4" fill="#d93b3b" opacity="0.85" />
          <rect x="432" y="288" width="6" height="4" fill="#d93b3b" opacity="0.85" />
        </g>

        <!-- Left Heavy Steel Barrier Pedestal -->
        <rect x="52" y="250" width="36" height="66" rx="4" fill="#272f33" stroke="#0b1013" stroke-width="2" />
        <rect x="56" y="294" width="28" height="18" rx="2" fill="url(#pedestalHazard)" opacity="0.88" />
        <circle cx="70" cy="283" r="7.5" fill="#171e22" stroke="#596972" stroke-width="1.8" />
        <circle cx="70" cy="283" r="2.8" fill="#9fb0b8" />
        <!-- Barrier Status Beacon Lamp -->
        <rect x="63" y="241" width="14" height="9" rx="3" fill="#171e22" stroke="#47555d" stroke-width="1.3" />
        <circle
          class="barrier-beacon"
          cx="70"
          cy="245.5"
          r="3.8"
          fill="${isBarrierOpen ? '#42e082' : '#e84343'}"
        />
      </g>

      <!-- Hint Highlight Ring -->
      ${zoneHighlightSvg}

      <!-- Guard Booth Windowsill & Field Radio (seated cleanly inside the frame on right sill) -->
      <rect x="0" y="318" width="640" height="42" fill="#1b1510" stroke="#3c2f21" stroke-width="2" />
      <rect x="0" y="318" width="640" height="3.5" fill="#f0a43b" opacity="0.28" />

      <g class="${radioClasses.join(' ')}" transform="translate(508 286)">
        <line x1="94" y1="12" x2="100" y2="-22" stroke="#667378" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="100" cy="-22" r="2" fill="#9fb0b8" />
        <rect x="0" y="10" width="110" height="40" rx="5" fill="#212729" stroke="#4a555a" stroke-width="1.8" />
        <rect x="9" y="16" width="52" height="26" rx="3" fill="#101517" stroke="#2f3a3f" stroke-width="1" />
        <line x1="14" y1="22" x2="56" y2="22" stroke="#29353a" stroke-width="1.8" />
        <line x1="14" y1="28" x2="56" y2="28" stroke="#29353a" stroke-width="1.8" />
        <line x1="14" y1="34" x2="56" y2="34" stroke="#29353a" stroke-width="1.8" />
        <line x1="14" y1="39" x2="56" y2="39" stroke="#29353a" stroke-width="1.8" />
        <circle
          class="radio-led"
          cx="85"
          cy="23"
          r="4.8"
          fill="${car.radioStatic ? '#ff3838' : '#35cc6e'}"
        />
        <text
          x="85"
          y="40"
          text-anchor="middle"
          font-family="system-ui, sans-serif"
          font-size="8"
          font-weight="800"
          fill="${car.radioStatic ? '#ff9494' : '#8da399'}"
        >${car.radioStatic ? 'ПОМЕХИ' : 'РАЦИЯ'}</text>
        ${
          car.radioStatic
            ? `<path class="radio-wave" d="M-7 16 Q-16 29 -7 42" fill="none" stroke="#ff4a4a" stroke-width="2.4" stroke-linecap="round" />
               <path class="radio-wave" d="M-15 10 Q-28 29 -15 48" fill="none" stroke="#ff4a4a" stroke-width="1.8" stroke-linecap="round" />`
            : ''
        }
      </g>
    </svg>
  `;
}
