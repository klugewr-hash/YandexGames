import type { CarEncounter, XRayPhase } from '../engine/types';

function renderXRayChassis(car: CarEncounter): string {
  const type = car.vehicle.type;
  if (type === 'ambulance') {
    return `
      <!-- Ambulance UAZ Bukhanka side wireframe with stretcher & med cabinet -->
      <rect x="44" y="46" width="218" height="84" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="196" y="52" width="58" height="32" fill="#041918" stroke="#28b896" stroke-width="1" />
      <!-- Roof beacon -->
      <rect x="150" y="38" width="22" height="8" fill="#0a2d28" stroke="#52f2cd" stroke-width="1.5" />
      <!-- Medical stretcher + IV rack inside rear compartment -->
      <rect x="54" y="96" width="106" height="10" fill="none" stroke="#39e0b8" stroke-width="1.5" />
      <line x1="62" y1="106" x2="62" y2="124" stroke="#28b896" stroke-width="1.5" />
      <line x1="150" y1="106" x2="150" y2="124" stroke="#28b896" stroke-width="1.5" />
      <rect x="54" y="54" width="38" height="28" fill="none" stroke="#269e82" stroke-width="1.2" />
      <line x1="73" y1="60" x2="73" y2="76" stroke="#4ff5cc" stroke-width="2" />
      <line x1="65" y1="68" x2="81" y2="68" stroke="#4ff5cc" stroke-width="2" />
      <!-- Engine block -->
      <rect x="230" y="96" width="26" height="24" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
    `;
  }
  if (type === 'truck') {
    return `
      <!-- Ural military/cargo canvas truck side wireframe -->
      <rect x="38" y="42" width="136" height="82" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <line x1="72" y1="42" x2="72" y2="124" stroke="#1b7a66" stroke-width="1" stroke-dasharray="3 2" />
      <line x1="112" y1="42" x2="112" y2="124" stroke="#1b7a66" stroke-width="1" stroke-dasharray="3 2" />
      <line x1="148" y1="42" x2="148" y2="124" stroke="#1b7a66" stroke-width="1" stroke-dasharray="3 2" />
      <!-- Heavy cargo crates -->
      <rect x="48" y="88" width="44" height="30" fill="none" stroke="#2eb897" stroke-width="1.5" />
      <line x1="48" y1="88" x2="92" y2="118" stroke="#1e7d67" stroke-width="1" />
      <rect x="98" y="92" width="38" height="26" fill="none" stroke="#2eb897" stroke-width="1.5" />
      <!-- Forward cab + long nose hood -->
      <rect x="176" y="52" width="54" height="76" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="182" y="58" width="42" height="26" fill="#041918" stroke="#28b896" stroke-width="1" />
      <rect x="230" y="78" width="42" height="50" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="236" y="92" width="30" height="28" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
    `;
  }
  if (type === 'volga') {
    return `
      <!-- Executive black Volga GAZ-31 long sedan wireframe -->
      <rect x="38" y="90" width="240" height="40" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="96" y="56" width="126" height="34" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="104" y="62" width="110" height="24" fill="#041918" stroke="#28b896" stroke-width="1" />
      <!-- Wide executive trunk -->
      <rect x="46" y="96" width="46" height="24" fill="none" stroke="#2eb897" stroke-width="1.5" />
      <!-- Engine block -->
      <rect x="230" y="96" width="40" height="24" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
      <rect x="236" y="100" width="28" height="4" fill="#4ff5cc" opacity="0.5" />
      <rect x="236" y="109" width="28" height="4" fill="#4ff5cc" opacity="0.5" />
    `;
  }
  if (type === 'utility') {
    return `
      <!-- Energo power-grid repair truck with cable reels & roof ladder -->
      <rect x="44" y="52" width="218" height="78" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <!-- Roof ladder -->
      <rect x="64" y="44" width="144" height="6" fill="none" stroke="#4ff5cc" stroke-width="1.5" />
      <rect x="188" y="58" width="66" height="30" fill="#041918" stroke="#28b896" stroke-width="1" />
      <!-- Cable reels & transformer box -->
      <circle cx="80" cy="102" r="14" fill="none" stroke="#39e0b8" stroke-width="1.5" />
      <circle cx="80" cy="102" r="5" fill="none" stroke="#269e82" stroke-width="1.2" />
      <rect x="106" y="88" width="42" height="32" fill="none" stroke="#2eb897" stroke-width="1.5" />
      <rect x="228" y="96" width="26" height="24" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
    `;
  }
  if (type === 'van') {
    return `
      <!-- Van side wireframe -->
      <rect x="48" y="48" width="212" height="82" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="192" y="54" width="60" height="32" fill="#041918" stroke="#28b896" stroke-width="1" />
      <rect x="54" y="54" width="132" height="36" fill="#041816" stroke="#1b7a66" stroke-width="1" />
      <!-- Cargo crates in back -->
      <rect x="64" y="94" width="38" height="28" fill="none" stroke="#269e82" stroke-width="1.5" />
      <line x1="64" y1="94" x2="102" y2="122" stroke="#1e7d67" stroke-width="1" />
      <rect x="108" y="100" width="28" height="22" fill="none" stroke="#269e82" stroke-width="1.5" />
      <!-- Engine block -->
      <rect x="228" y="96" width="26" height="24" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
      <rect x="234" y="100" width="14" height="5" fill="#4ff5cc" opacity="0.5" />
      <rect x="234" y="109" width="14" height="5" fill="#4ff5cc" opacity="0.5" />
    `;
  }
  if (type === 'pickup') {
    return `
      <!-- Pickup side wireframe -->
      <rect x="44" y="92" width="224" height="38" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="136" y="54" width="84" height="38" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="142" y="60" width="70" height="28" fill="#041918" stroke="#28b896" stroke-width="1" />
      <!-- Truck bed cargo -->
      <rect x="54" y="78" width="66" height="14" fill="none" stroke="#269e82" stroke-width="1.5" />
      <rect x="62" y="96" width="54" height="24" fill="none" stroke="#1e7d67" stroke-width="1" />
      <!-- Engine block -->
      <rect x="224" y="98" width="34" height="22" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
      <rect x="230" y="102" width="22" height="4" fill="#4ff5cc" opacity="0.5" />
      <rect x="230" y="110" width="22" height="4" fill="#4ff5cc" opacity="0.5" />
    `;
  }
  if (type === 'suv') {
    return `
      <!-- SUV side wireframe -->
      <rect x="48" y="88" width="218" height="42" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="74" y="52" width="146" height="36" fill="#062320" stroke="#39e0b8" stroke-width="2" />
      <rect x="82" y="58" width="130" height="26" fill="#041918" stroke="#28b896" stroke-width="1" />
      <!-- Spare gear in trunk -->
      <rect x="60" y="98" width="36" height="22" fill="none" stroke="#269e82" stroke-width="1.5" />
      <!-- Engine block -->
      <rect x="222" y="96" width="36" height="24" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
      <rect x="228" y="101" width="24" height="4" fill="#4ff5cc" opacity="0.5" />
      <rect x="228" y="109" width="24" height="4" fill="#4ff5cc" opacity="0.5" />
    `;
  }
  return `
    <!-- Sedan side wireframe -->
    <rect x="44" y="92" width="228" height="38" fill="#062320" stroke="#39e0b8" stroke-width="2" />
    <rect x="92" y="56" width="128" height="36" fill="#062320" stroke="#39e0b8" stroke-width="2" />
    <rect x="100" y="62" width="112" height="26" fill="#041918" stroke="#28b896" stroke-width="1" />
    <!-- Trunk toolbox -->
    <rect x="56" y="100" width="34" height="20" fill="none" stroke="#269e82" stroke-width="1.5" />
    <!-- Engine block -->
    <rect x="224" y="98" width="38" height="22" fill="#0d3d35" stroke="#4ff5cc" stroke-width="1" />
    <rect x="230" y="102" width="26" height="4" fill="#4ff5cc" opacity="0.5" />
    <rect x="230" y="110" width="26" height="4" fill="#4ff5cc" opacity="0.5" />
  `;
}

function renderHumanSkeleton(x: number, y: number, color = '#7bffdf'): string {
  return `
    <g fill="${color}">
      <!-- Skull -->
      <rect x="${x + 4}" y="${y}" width="12" height="11" />
      <rect x="${x + 12}" y="${y + 4}" width="3" height="3" fill="#051a18" />
      <!-- Neck & Spine -->
      <rect x="${x + 7}" y="${y + 11}" width="3" height="24" />
      <!-- Ribcage -->
      <rect x="${x + 5}" y="${y + 14}" width="12" height="2" />
      <rect x="${x + 5}" y="${y + 18}" width="13" height="2" />
      <rect x="${x + 5}" y="${y + 22}" width="12" height="2" />
      <rect x="${x + 6}" y="${y + 26}" width="10" height="2" />
      <!-- Pelvis & Legs -->
      <rect x="${x + 6}" y="${y + 32}" width="16" height="4" />
      <rect x="${x + 19}" y="${y + 34}" width="4" height="16" />
      <!-- Arm reaching forward -->
      <rect x="${x + 12}" y="${y + 15}" width="14" height="3" />
    </g>
  `;
}

export function renderXRayScene(
  car: CarEncounter | null,
  phase: XRayPhase,
  gridLoad = 0
): string {
  const safeLoad = Math.min(100, Math.max(0, Math.round(gridLoad)));
  const loadColor = safeLoad >= 75 ? '#ff5e5e' : safeLoad >= 45 ? '#f5b841' : '#4ff5cc';

  if (!car) {
    return `
      <svg class="xray-svg" viewBox="0 0 320 180" shape-rendering="crispEdges" role="img" aria-label="Рентген-сканер: нет автомобиля на линии">
        <rect width="320" height="180" fill="#031211" />
        <rect x="12" y="12" width="296" height="156" fill="#051a18" stroke="#1e6b5b" stroke-width="2" />
        <text x="160" y="84" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8.5" font-weight="800" fill="#46c9a8">НЕТ ТРАНСПОРТА В ЗОНЕ СКАНИРОВАНИЯ</text>
        <text x="160" y="102" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6.4" fill="#2c8570">ВЫЗОВИ МАШИНУ К ШЛАГБАУМУ · СЕТЬ ${safeLoad}%</text>
      </svg>
    `;
  }

  let interiorMarkup = '';
  let bioStatus = 'БИО-СИГНАТУР: 1 · КУЗОВ И ДНИЩЕ ЧИСТЫ';
  let statusAlert = false;

  if (phase === 'ready') {
    if (car.xrayBoneAnomaly) {
      statusAlert = true;
      bioStatus = '! ПОДМЕНА СКЕЛЕТА — НЕТ РЁБЕР, ДВОЙНЫЕ СУСТАВЫ';
      interiorMarkup += `
        <g class="xray-alert-pulse">
          <!-- Hollow ribless torso + fractured double-jointed arms & split spine -->
          <rect x="172" y="60" width="28" height="52" fill="none" stroke="#ff5e5e" stroke-width="1.4" stroke-dasharray="3 2" />
          <g fill="#ff8f5e">
            <rect x="178" y="62" width="12" height="12" />
            <rect x="181" y="66" width="3" height="3" fill="#1e0808" />
            <rect x="186" y="66" width="3" height="3" fill="#1e0808" />
            <!-- Split hollow spine, NO ribcage -->
            <rect x="180" y="74" width="2" height="24" />
            <rect x="186" y="74" width="2" height="24" />
            <rect x="179" y="84" width="10" height="2" fill="#ff4747" />
            <!-- Twisted jagged multi-joint arms -->
            <rect x="188" y="78" width="10" height="2" />
            <rect x="196" y="72" width="2" height="8" />
            <rect x="196" y="72" width="10" height="2" />
            <rect x="188" y="88" width="14" height="2" />
            <!-- Pelvis & elongated leg -->
            <rect x="179" y="98" width="16" height="3" />
            <rect x="192" y="100" width="3" height="15" />
          </g>
        </g>
      `;
    } else if (car.driverState === 'normal') {
      interiorMarkup += renderHumanSkeleton(174, 64, '#7bffdf');
    } else if (car.driverState === 'empty') {
      statusAlert = true;
      bioStatus = '! КАБИНА ПУСТА — ВОДИТЕЛЬ НЕ ОБНАРУЖЕН';
      interiorMarkup += `
        <rect x="172" y="62" width="28" height="48" fill="#5e1414" opacity="0.28" stroke="#ff5c5c" stroke-width="1.5" stroke-dasharray="3 2" />
        <text x="186" y="89" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6" font-weight="800" fill="#ff7575">0 БИО</text>
      `;
    } else if (car.driverState === 'distorted') {
      statusAlert = true;
      bioStatus = '! АНОМАЛЬНАЯ АНАТОМИЯ ВОДИТЕЛЯ';
      interiorMarkup += `
        <g fill="#ffcf6e">
          <rect x="178" y="44" width="12" height="24" />
          <rect x="184" y="52" width="4" height="4" fill="#260c0c" />
          <rect x="181" y="68" width="4" height="32" />
          <rect x="174" y="72" width="18" height="2" />
          <rect x="174" y="77" width="18" height="2" />
          <rect x="174" y="82" width="18" height="2" />
          <rect x="174" y="87" width="18" height="2" />
          <rect x="174" y="92" width="18" height="2" />
          <rect x="182" y="74" width="22" height="3" />
          <rect x="182" y="82" width="20" height="3" />
        </g>
      `;
    }

    if (car.extraPassenger) {
      statusAlert = true;
      bioStatus = '! ОБНАРУЖЕН 2-Й БИО-ОБЪЕКТ НА ЗАДНЕМ СИДЕНЬЕ';
      interiorMarkup += `
        <g class="xray-alert-pulse">
          ${renderHumanSkeleton(122, 68, '#ff7b54')}
          <rect x="116" y="62" width="38" height="54" fill="none" stroke="#ff5c5c" stroke-width="1.5" stroke-dasharray="3 2" />
        </g>
      `;
    }

    if (car.xrayTrunkEntity) {
      statusAlert = true;
      bioStatus = '! БИО-СИГНАТУРА В БАГАЖНИКЕ — ЖИВОЙ ГРУЗ';
      interiorMarkup += `
        <g class="xray-alert-pulse">
          <rect x="52" y="92" width="46" height="30" fill="#4f1212" opacity="0.34" stroke="#ff5c5c" stroke-width="1.5" stroke-dasharray="3 2" />
          <!-- Curled fetal skeleton tucked inside trunk/cargo bed -->
          <g fill="#ff7b54">
            <rect x="58" y="98" width="10" height="9" />
            <rect x="65" y="101" width="2" height="2" fill="#210808" />
            <rect x="68" y="101" width="14" height="3" />
            <rect x="72" y="104" width="2" height="8" />
            <rect x="76" y="104" width="2" height="8" />
            <rect x="80" y="104" width="2" height="8" />
            <rect x="82" y="103" width="8" height="10" />
            <rect x="64" y="112" width="20" height="3" />
            <rect x="60" y="107" width="6" height="6" />
          </g>
        </g>
      `;
    }

    if (car.xrayUndercarriageDevice) {
      statusAlert = true;
      bioStatus = '! ПОСТОРОННИЙ КОНТЕЙНЕР ПОД ДНИЩЕМ КУЗОВА';
      interiorMarkup += `
        <g class="xray-alert-pulse">
          <!-- Metal container clamped beneath chassis between axles -->
          <rect x="118" y="128" width="74" height="16" fill="#4f1212" opacity="0.45" stroke="#ff5c5c" stroke-width="1.5" stroke-dasharray="3 2" />
          <rect x="124" y="131" width="62" height="10" fill="#2b1010" stroke="#ff944d" stroke-width="1.5" />
          <rect x="130" y="134" width="14" height="4" fill="#ffcf6e" />
          <rect x="150" y="134" width="10" height="4" fill="#ff4747" />
          <rect x="166" y="134" width="14" height="4" fill="#ffcf6e" />
          <!-- Wiring clamps up to frame -->
          <rect x="128" y="126" width="3" height="5" fill="#ff944d" />
          <rect x="179" y="126" width="3" height="5" fill="#ff944d" />
        </g>
      `;
    }

    if (car.handprintOnGlass) {
      statusAlert = true;
      bioStatus = '! КАРАНТИН: БИО-ЗАРАЖЕНИЕ (ЧЁРНАЯ САЖА)';
      interiorMarkup += `
        <g class="xray-alert-pulse">
          <rect x="200" y="62" width="18" height="24" fill="#ff4747" opacity="0.28" stroke="#ff6666" stroke-width="1.5" />
          <rect x="204" y="67" width="4" height="4" fill="#ff9470" />
          <rect x="210" y="71" width="5" height="5" fill="#ff5c5c" />
          <rect x="205" y="77" width="6" height="4" fill="#ff9470" />
        </g>
      `;
    }

    if (car.xrayCargoLabel !== car.pass.cargoLabel) {
      statusAlert = true;
      bioStatus = `! ГРУЗ: ${car.xrayCargoLabel.toUpperCase()} (В ПРОПУСКЕ ДРУГОЕ)`;
      interiorMarkup += `
        <g class="xray-alert-pulse">
          <rect x="54" y="94" width="44" height="26" fill="#4f1e0e" opacity="0.48" stroke="#ffb347" stroke-width="1.5" stroke-dasharray="3 2" />
          <rect x="60" y="98" width="10" height="18" fill="#2e140c" stroke="#ff884d" stroke-width="1.2" />
          <rect x="74" y="98" width="10" height="18" fill="#2e140c" stroke="#ff884d" stroke-width="1.2" />
          <rect x="63" y="102" width="4" height="10" fill="#ffcf6e" />
          <rect x="77" y="102" width="4" height="10" fill="#ffcf6e" />
        </g>
      `;
    }

    if (car.xrayHeartRateBpm <= 0 && car.driverState !== 'empty') {
      statusAlert = true;
      bioStatus = '! БИО-ПУЛЬС: 00 УД/МИН — В КАБИНЕ НЕТ ЖИВОГО СЕРДЦА';
      interiorMarkup += `
        <g class="xray-alert-pulse">
          <rect x="174" y="74" width="18" height="14" fill="#5e1414" opacity="0.4" stroke="#ff4d4d" stroke-width="1.3" stroke-dasharray="2 2" />
        </g>
      `;
    }

    if (!statusAlert) {
      bioStatus = `ПУЛЬС: ${car.xrayHeartRateBpm} УД/МИН · ГРУЗ: ${car.xrayCargoLabel.toUpperCase()}`;
    }
  }

  const pulseBox =
    phase === 'ready'
      ? (() => {
          const deadPulse = car.xrayHeartRateBpm <= 0 || car.driverState === 'empty';
          const pColor = deadPulse ? '#ff5757' : '#52ffd5';
          const pPath = deadPulse
            ? 'M 234 38 L 304 38'
            : 'M 234 38 L 248 38 L 253 31 L 258 43 L 263 29 L 268 41 L 273 38 L 288 38 L 293 33 L 298 40 L 304 38';
          return `
            <rect x="228" y="23" width="84" height="24" fill="${deadPulse ? '#2b0b0b' : '#041c19'}" stroke="${pColor}" stroke-width="1" />
            <text x="233" y="31" font-family="'JetBrains Mono', monospace" font-size="5.5" font-weight="800" fill="${pColor}">ПУЛЬС: ${
              deadPulse ? '00 УД/М' : `${car.xrayHeartRateBpm} УД/М`
            }</text>
            <path d="${pPath}" fill="none" stroke="${pColor}" stroke-width="1.3" />
          `;
        })()
      : '';

  const scanBeam =
    phase === 'scanning'
      ? `
        <g class="xray-scan-beam">
          <rect x="0" y="20" width="24" height="134" fill="#52ffd5" opacity="0.26" />
          <rect x="11" y="20" width="3" height="134" fill="#c7fff0" />
        </g>
        <text x="160" y="94" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="800" fill="#a8ffea">ИДЁТ ПРОСВЕТКА САЛОНА И ДНИЩА...</text>
      `
      : '';

  const idlePrompt =
    phase === 'idle'
      ? `
        <rect x="64" y="74" width="192" height="32" fill="#031715" opacity="0.92" stroke="#39e0b8" stroke-width="1.5" />
        <text x="160" y="88" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="7.4" font-weight="800" fill="#7bffdf">ОБЪЕКТ ЗАФИКСИРОВАН: ${car.plate}</text>
        <text x="160" y="100" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6" fill="#46b89c">НАЖМИТЕ «ЗАПУСТИТЬ РЕНТГЕН» НИЖЕ</text>
      `
      : '';

  return `
    <svg class="xray-svg" viewBox="0 0 320 180" shape-rendering="crispEdges" role="img" aria-label="Рентген автомобиля ${car.plate}">
      <rect width="320" height="180" fill="#031211" />
      <!-- Calibration grid -->
      <g stroke="#0e3b33" stroke-width="1">
        <line x1="0" y1="36" x2="320" y2="36" />
        <line x1="0" y1="72" x2="320" y2="72" />
        <line x1="0" y1="108" x2="320" y2="108" />
        <line x1="0" y1="144" x2="320" y2="144" />
        <line x1="64" y1="0" x2="64" y2="180" />
        <line x1="128" y1="0" x2="128" y2="180" />
        <line x1="192" y1="0" x2="192" y2="180" />
        <line x1="256" y1="0" x2="256" y2="180" />
      </g>

      <!-- Ground baseline -->
      <rect x="20" y="142" width="280" height="2" fill="#217865" />

      <!-- Vehicle wireframe -->
      <g opacity="${phase === 'idle' ? '0.42' : '1'}">
        ${renderXRayChassis(car)}
        <!-- Steering wheel -->
        <rect x="198" y="82" width="4" height="14" fill="#4ff5cc" />
        <rect x="202" y="86" width="12" height="3" fill="#2fa388" />
        <!-- Wheels -->
        <rect x="74" y="120" width="32" height="24" fill="#031211" stroke="#39e0b8" stroke-width="2" />
        <rect x="84" y="126" width="12" height="12" fill="none" stroke="#248f75" stroke-width="1.5" />
        <rect x="206" y="120" width="32" height="24" fill="#031211" stroke="#39e0b8" stroke-width="2" />
        <rect x="216" y="126" width="12" height="12" fill="none" stroke="#248f75" stroke-width="1.5" />
        ${interiorMarkup}
      </g>

      ${pulseBox}
      ${scanBeam}
      ${idlePrompt}

      <!-- Top telemetry bar -->
      <rect x="8" y="6" width="304" height="13" fill="#051c19" stroke="#1f6e5c" stroke-width="1" />
      <text x="14" y="15" font-family="'JetBrains Mono', monospace" font-size="5.8" font-weight="800" fill="#7bffdf">РЕНТГЕН КПП-9 · ${car.vehicle.typeLabel.toUpperCase()} (${car.vehicle.colorLabel.toUpperCase()}) · ${car.plate}</text>
      <text x="306" y="15" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="5.8" font-weight="800" fill="${loadColor}">СЕТЬ ${safeLoad}%</text>

      <!-- Bottom status bar -->
      <rect x="8" y="158" width="304" height="15" fill="${statusAlert ? '#421212' : '#051f1b'}" stroke="${statusAlert ? '#ff5e5e' : '#2aa68a'}" stroke-width="1" />
      <text x="14" y="168" font-family="'JetBrains Mono', monospace" font-size="5.8" font-weight="800" fill="${statusAlert ? '#ffcfcf' : '#8cffdf'}">${
        phase === 'ready'
          ? bioStatus
          : phase === 'scanning'
            ? 'СКАНИРОВАНИЕ КАБИНЫ, БАГАЖНИКА И ДНИЩА...'
            : 'СТАТУС: ОЖИДАНИЕ КОМАНДЫ ОПЕРАТОРА'
      }</text>
    </svg>
  `;
}
