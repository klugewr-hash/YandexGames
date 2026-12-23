import type { CameraId, CarEncounter, FeedbackState, HighlightZone } from '../engine/types';

export interface SceneRenderOptions {
  car: CarEncounter;
  camera: CameraId;
  spotlightOn: boolean;
  feedback: FeedbackState | null;
  highlightZone: HighlightZone | null;
  forestClose?: boolean;
  criticalTension?: boolean;
}

function renderPixelVehicle(car: CarEncounter): string {
  const { hex, accentHex, type } = car.vehicle;

  if (type === 'van') {
    return `
      <g class="car-chassis">
        <rect x="102" y="124" width="20" height="17" fill="#0d1114" />
        <rect x="104" y="128" width="4" height="10" fill="#1d252b" />
        <rect x="198" y="124" width="20" height="17" fill="#0d1114" />
        <rect x="212" y="128" width="4" height="10" fill="#1d252b" />
        <rect x="88" y="88" width="9" height="10" fill="${accentHex}" />
        <rect x="87" y="87" width="10" height="1" fill="#0d1215" />
        <rect x="223" y="88" width="9" height="10" fill="${accentHex}" />
        <rect x="223" y="87" width="10" height="1" fill="#0d1215" />
        <rect x="100" y="60" width="120" height="68" fill="${hex}" />
        <rect x="97" y="64" width="126" height="64" fill="${hex}" />
        <rect x="101" y="61" width="118" height="2" fill="#89bcc4" opacity="0.35" />
        <rect x="220" y="65" width="2" height="58" fill="#f0a848" opacity="0.32" />
        <rect x="100" y="59" width="120" height="2" fill="#0e1316" />
        <rect x="96" y="63" width="2" height="64" fill="#0e1316" />
        <rect x="222" y="63" width="2" height="64" fill="#0e1316" />
        <rect x="104" y="64" width="112" height="4" fill="${accentHex}" />
        <rect x="128" y="104" width="64" height="12" fill="#101518" />
        <rect x="131" y="106" width="58" height="2" fill="#28343a" />
        <rect x="131" y="110" width="58" height="2" fill="#28343a" />
        <rect x="131" y="114" width="58" height="1" fill="#28343a" />
        <rect x="93" y="117" width="134" height="12" fill="#1a2024" />
        <rect x="93" y="116" width="134" height="2" fill="#0b0f12" />
        <rect x="97" y="118" width="126" height="2" fill="#4f5f68" opacity="0.5" />
      </g>
    `;
  }

  if (type === 'suv') {
    return `
      <g class="car-chassis">
        <rect x="100" y="123" width="23" height="18" fill="#0d1114" />
        <rect x="103" y="127" width="4" height="11" fill="#1e272d" />
        <rect x="197" y="123" width="23" height="18" fill="#0d1114" />
        <rect x="213" y="127" width="4" height="11" fill="#1e272d" />
        <rect x="86" y="91" width="11" height="7" fill="${accentHex}" />
        <rect x="223" y="91" width="11" height="7" fill="${accentHex}" />
        <rect x="112" y="64" width="96" height="3" fill="#182126" />
        <rect x="120" y="67" width="3" height="4" fill="#182126" />
        <rect x="197" y="67" width="3" height="4" fill="#182126" />
        <rect x="106" y="70" width="108" height="28" fill="${hex}" />
        <rect x="102" y="76" width="116" height="22" fill="${hex}" />
        <rect x="106" y="69" width="108" height="2" fill="#0e1316" />
        <rect x="107" y="71" width="106" height="2" fill="#89bcc4" opacity="0.32" />
        <rect x="94" y="97" width="132" height="29" fill="${hex}" />
        <rect x="93" y="97" width="2" height="29" fill="#0e1316" />
        <rect x="225" y="97" width="2" height="29" fill="#0e1316" />
        <rect x="222" y="98" width="3" height="22" fill="#f0a848" opacity="0.3" />
        <rect x="126" y="103" width="68" height="12" fill="#101518" />
        <rect x="134" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="146" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="159" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="172" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="184" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="91" y="117" width="138" height="12" fill="#1a2024" />
        <rect x="91" y="116" width="138" height="2" fill="#0b0f12" />
        <rect x="96" y="118" width="128" height="2" fill="#52636c" opacity="0.5" />
      </g>
    `;
  }

  if (type === 'pickup') {
    return `
      <g class="car-chassis">
        <rect x="99" y="123" width="23" height="18" fill="#0d1114" />
        <rect x="198" y="123" width="23" height="18" fill="#0d1114" />
        <rect x="110" y="65" width="100" height="3" fill="#222d33" />
        <rect x="108" y="67" width="3" height="8" fill="#222d33" />
        <rect x="209" y="67" width="3" height="8" fill="#222d33" />
        <rect x="86" y="92" width="11" height="7" fill="${accentHex}" />
        <rect x="223" y="92" width="11" height="7" fill="${accentHex}" />
        <rect x="110" y="72" width="100" height="26" fill="${hex}" />
        <rect x="104" y="80" width="112" height="18" fill="${hex}" />
        <rect x="110" y="71" width="100" height="2" fill="#0e1316" />
        <rect x="111" y="73" width="98" height="2" fill="#89bcc4" opacity="0.32" />
        <rect x="93" y="97" width="134" height="28" fill="${hex}" />
        <rect x="92" y="97" width="2" height="28" fill="#0e1316" />
        <rect x="226" y="97" width="2" height="28" fill="#0e1316" />
        <rect x="223" y="98" width="3" height="21" fill="#f0a848" opacity="0.3" />
        <rect x="124" y="103" width="72" height="12" fill="#101518" />
        <rect x="126" y="106" width="68" height="2" fill="#2d3b42" />
        <rect x="126" y="110" width="68" height="2" fill="#2d3b42" />
        <rect x="121" y="101" width="78" height="2" fill="#3b4950" />
        <rect x="121" y="101" width="3" height="17" fill="#3b4950" />
        <rect x="196" y="101" width="3" height="17" fill="#3b4950" />
        <rect x="90" y="117" width="140" height="12" fill="#181e22" />
        <rect x="90" y="116" width="140" height="2" fill="#0b0f12" />
      </g>
    `;
  }

  return `
    <g class="car-chassis">
      <rect x="102" y="124" width="20" height="16" fill="#0d1114" />
      <rect x="198" y="124" width="20" height="16" fill="#0d1114" />
      <rect x="88" y="95" width="10" height="6" fill="${accentHex}" />
      <rect x="222" y="95" width="10" height="6" fill="${accentHex}" />
      <rect x="114" y="75" width="92" height="25" fill="${hex}" />
      <rect x="108" y="82" width="104" height="18" fill="${hex}" />
      <rect x="102" y="90" width="116" height="10" fill="${hex}" />
      <rect x="114" y="74" width="92" height="2" fill="#0e1316" />
      <rect x="115" y="76" width="90" height="2" fill="#89bcc4" opacity="0.34" />
      <rect x="94" y="99" width="132" height="25" fill="${hex}" />
      <rect x="93" y="99" width="2" height="25" fill="#0e1316" />
      <rect x="225" y="99" width="2" height="25" fill="#0e1316" />
      <rect x="222" y="100" width="3" height="18" fill="#f0a848" opacity="0.32" />
      <rect x="125" y="105" width="70" height="10" fill="#101518" />
      <rect x="127" y="107" width="66" height="2" fill="#2c3a42" />
      <rect x="127" y="111" width="66" height="2" fill="#2c3a42" />
      <rect x="157" y="106" width="6" height="8" fill="#4f616b" />
      <rect x="91" y="117" width="138" height="11" fill="#192024" />
      <rect x="91" y="116" width="138" height="2" fill="#0b0f12" />
      <rect x="96" y="119" width="128" height="2" fill="#6f828c" opacity="0.48" />
    </g>
  `;
}

function renderPixelCabin(car: CarEncounter, spotlightOn: boolean): string {
  const op = spotlightOn ? '1' : '0.18';
  const backOp = spotlightOn ? '0.96' : '0';

  let driverSvg = '';
  if (car.driverState === 'normal') {
    driverSvg = `
      <g opacity="${op}">
        <rect x="168" y="93" width="28" height="7" fill="#12181c" />
        <rect x="171" y="91" width="22" height="3" fill="#182126" />
        ${spotlightOn ? `<rect x="171" y="91" width="22" height="1" fill="#6e8690" />` : ''}
        <rect x="178" y="92" width="8" height="4" fill="${spotlightOn ? '#5d727a' : '#182126'}" />
        <rect x="177" y="82" width="10" height="10" fill="${spotlightOn ? '#7e867c' : '#151d21'}" />
        <rect x="178" y="91" width="8" height="2" fill="${spotlightOn ? '#646c63' : '#151d21'}" />
        <rect x="176" y="79" width="12" height="4" fill="#10161a" />
        <rect x="175" y="82" width="14" height="2" fill="#1a2429" />
        ${
          spotlightOn
            ? `<rect x="178" y="85" width="3" height="1" fill="#1b2226" />
               <rect x="183" y="85" width="3" height="1" fill="#1b2226" />
               <rect x="179" y="86" width="1" height="1" fill="#e6f0e8" />
               <rect x="184" y="86" width="1" height="1" fill="#e6f0e8" />
               <rect x="180" y="89" width="4" height="1" fill="#3a423d" />`
            : ''
        }
      </g>
    `;
  } else if (car.driverState === 'empty') {
    driverSvg = `
      <g opacity="${spotlightOn ? '1' : '0.1'}">
        <rect x="176" y="82" width="12" height="7" fill="#172227" />
        <rect x="176" y="82" width="12" height="1" fill="#5e7680" />
        <rect x="178" y="89" width="2" height="3" fill="#465961" />
        <rect x="184" y="89" width="2" height="3" fill="#465961" />
        <rect x="172" y="92" width="20" height="8" fill="#121a1e" />
        <rect x="172" y="92" width="20" height="1" fill="#455861" />
      </g>
    `;
  } else if (car.driverState === 'distorted') {
    driverSvg = `
      <g opacity="${op}" class="distorted-driver">
        <rect x="171" y="94" width="22" height="6" fill="#0b0f12" />
        <rect x="180" y="88" width="4" height="8" fill="#0f1417" />
        <rect x="178" y="72" width="8" height="17" fill="${spotlightOn ? '#dce3d8' : '#1a2328'}" />
        <rect x="179" y="70" width="6" height="20" fill="${spotlightOn ? '#e8eee3' : '#1a2328'}" />
        ${
          spotlightOn
            ? `<rect x="178" y="72" width="1" height="17" fill="#829188" />
               <rect x="185" y="72" width="1" height="17" fill="#829188" />`
            : ''
        }
      </g>
    `;
  }

  const extraPassengerSvg = car.extraPassenger
    ? `
      <g opacity="${backOp}" class="extra-passenger">
        <rect x="128" y="92" width="24" height="8" fill="#090d10" />
        <rect x="131" y="89" width="18" height="4" fill="#0c1216" />
        <rect x="135" y="80" width="10" height="10" fill="#090e12" />
        <rect x="135" y="80" width="10" height="1" fill="#526a73" />
        <rect x="137" y="84" width="2" height="2" fill="#ffe18c" />
        <rect x="141" y="84" width="2" height="2" fill="#ffe18c" />
      </g>
    `
    : '';

  return `
    <g class="cabin-interior">
      <rect x="155" y="79" width="10" height="3" fill="#0e1418" />
      <rect x="159" y="76" width="2" height="3" fill="#0e1418" />
      ${extraPassengerSvg}
      ${driverSvg}
      <rect x="115" y="99" width="90" height="3" fill="#0a0f12" />
      <rect x="175" y="96" width="14" height="2" fill="${spotlightOn ? '#7e959e' : '#202b30'}" />
      <rect x="174" y="97" width="2" height="3" fill="${spotlightOn ? '#7e959e' : '#202b30'}" />
      <rect x="188" y="97" width="2" height="3" fill="${spotlightOn ? '#7e959e' : '#202b30'}" />
    </g>
  `;
}

function renderPixelHandprint(scale = 1, tx = 0, ty = 0): string {
  return `
    <g class="glass-handprint" transform="translate(${tx} ${ty}) scale(${scale})" opacity="0.9">
      <rect x="130" y="80" width="14" height="15" fill="#9cc4cc" opacity="0.16" />
      <rect x="133" y="87" width="8" height="7" fill="#070a0d" />
      <rect x="134" y="93" width="6" height="2" fill="#070a0d" />
      <rect x="131" y="82" width="2" height="6" fill="#070a0d" />
      <rect x="134" y="79" width="2" height="8" fill="#070a0d" />
      <rect x="137" y="79" width="2" height="8" fill="#070a0d" />
      <rect x="140" y="81" width="2" height="7" fill="#070a0d" />
      <rect x="130" y="89" width="3" height="3" fill="#070a0d" />
    </g>
  `;
}

function renderCam2Forest(
  car: CarEncounter,
  highlightZone: HighlightZone | null,
  forestClose: boolean,
  criticalTension: boolean
): string {
  const eyesMarkup = car.forestEyes
    ? forestClose
      ? `
        <g class="forest-eyes is-close">
          <!-- Looming dark silhouette moved right up against the barbed-wire fence! -->
          <rect x="150" y="42" width="44" height="72" fill="#04080a" opacity="0.86" />
          <rect x="158" y="30" width="28" height="22" fill="#04080a" opacity="0.92" />
          <rect x="160" y="41" width="8" height="6" fill="#ffdf6e" opacity="0.46" />
          <rect x="176" y="41" width="8" height="6" fill="#ffdf6e" opacity="0.46" />
          <rect x="162" y="42" width="4" height="3" fill="#fffbe0" />
          <rect x="178" y="42" width="4" height="3" fill="#fffbe0" />
        </g>
      `
      : `
        <g class="forest-eyes">
          <!-- Distant crouching figure between pine trunks behind barbed wire -->
          <rect x="172" y="58" width="24" height="36" fill="#050a0c" opacity="0.72" />
          <rect x="176" y="52" width="16" height="12" fill="#050a0c" opacity="0.8" />
          <rect x="177" y="59" width="5" height="4" fill="#ffd966" opacity="0.38" />
          <rect x="187" y="59" width="5" height="4" fill="#ffd966" opacity="0.38" />
          <rect x="178" y="60" width="3" height="2" fill="#fff9d6" />
          <rect x="188" y="60" width="3" height="2" fill="#fff9d6" />
        </g>
      `
    : '';

  const motionBadge = car.forestEyes
    ? `
      <rect x="10" y="156" width="${forestClose ? '146' : '124'}" height="14" fill="#5e1616" opacity="0.94" />
      <rect x="10" y="156" width="${forestClose ? '146' : '124'}" height="1" fill="#ff6666" />
      <text x="16" y="165.5" font-family="'JetBrains Mono', monospace" font-size="6.2" font-weight="800" fill="#ffe0e0">${
        forestClose ? '! ОБЪЕКТ У САМОЙ СЕТКИ' : '! ДВИЖЕНИЕ ЗА СЕТКОЙ'
      }</text>
    `
    : `
      <rect x="10" y="156" width="118" height="14" fill="#102124" opacity="0.88" />
      <rect x="10" y="156" width="118" height="1" fill="#467a80" />
      <text x="16" y="165.5" font-family="'JetBrains Mono', monospace" font-size="6.2" font-weight="700" fill="#9cd1c8">ПЕРИМЕТР: БЕЗ ДВИЖЕНИЯ</text>
    `;

  const hintRing =
    highlightZone === 'forest'
      ? `<rect x="150" y="30" width="44" height="50" class="hint-ring" />`
      : '';

  const glitchOverlay =
    car.radioStatic || (criticalTension && car.anomalyId)
      ? `
        <g class="cam-glitch-bars" opacity="0.58">
          <rect x="0" y="42" width="320" height="2" fill="#ff5252" />
          <rect x="0" y="112" width="320" height="1" fill="#8df5e4" />
        </g>
      `
      : '';

  return `
    <svg
      class="scene-svg"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax meet"
      shape-rendering="crispEdges"
      role="img"
      aria-label="Камера CAM-02 Обочина: ${car.forestEyes ? 'в лесу за сеткой видны светящиеся глаза' : 'лесная обочина пуста'}"
    >
      <rect x="0" y="0" width="320" height="180" fill="#143a33" opacity="0.16" />
      ${eyesMarkup}
      ${hintRing}
      ${motionBadge}
      ${glitchOverlay}
    </svg>
  `;
}

function renderCam3CabinZoom(
  car: CarEncounter,
  spotlightOn: boolean,
  highlightZone: HighlightZone | null
): string {
  const { hex, accentHex } = car.vehicle;
  const op = spotlightOn ? '1' : '0.16';

  let driverPortrait = '';
  if (car.driverState === 'normal') {
    driverPortrait = `
      <g opacity="${op}">
        <!-- Coat shoulders -->
        <rect x="182" y="106" width="74" height="38" fill="#12181c" />
        <rect x="190" y="98" width="58" height="12" fill="#172026" />
        ${spotlightOn ? `<rect x="190" y="98" width="58" height="2" fill="#6f8b96" />` : ''}
        <!-- Scarf / Collar -->
        <rect x="206" y="102" width="26" height="14" fill="${spotlightOn ? '#566b73' : '#182126'}" />
        <rect x="212" y="106" width="14" height="18" fill="#232c30" />
        <!-- Pixel Face -->
        <rect x="202" y="66" width="34" height="34" fill="${spotlightOn ? '#8b9387' : '#161f24'}" />
        <rect x="206" y="98" width="26" height="6" fill="${spotlightOn ? '#737a6f' : '#161f24'}" />
        <!-- Cap / Ushanka -->
        <rect x="198" y="54" width="42" height="15" fill="#11171b" />
        <rect x="194" y="66" width="50" height="5" fill="#1d272d" />
        <rect x="200" y="56" width="38" height="2" fill="#3a4a52" />
        ${
          spotlightOn
            ? `<!-- Detailed solemn eyes, nose, neutral mouth -->
               <rect x="207" y="77" width="8" height="2" fill="#1b2226" />
               <rect x="223" y="77" width="8" height="2" fill="#1b2226" />
               <rect x="209" y="80" width="4" height="3" fill="#e9f2ea" />
               <rect x="210" y="81" width="2" height="2" fill="#161b1e" />
               <rect x="225" y="80" width="4" height="3" fill="#e9f2ea" />
               <rect x="226" y="81" width="2" height="2" fill="#161b1e" />
               <rect x="218" y="84" width="2" height="6" fill="#5e665c" />
               <rect x="213" y="93" width="12" height="2" fill="#3b423c" />`
            : ''
        }
      </g>
    `;
  } else if (car.driverState === 'empty') {
    driverPortrait = `
      <g opacity="${spotlightOn ? '1' : '0.1'}">
        <!-- Unmistakably empty headrest and driver seatback -->
        <rect x="198" y="68" width="42" height="24" fill="#182328" />
        <rect x="198" y="68" width="42" height="2" fill="#637c87" />
        <rect x="204" y="92" width="5" height="10" fill="#465b63" />
        <rect x="229" y="92" width="5" height="10" fill="#465b63" />
        <rect x="188" y="102" width="62" height="42" fill="#131c21" />
        <rect x="188" y="102" width="62" height="2" fill="#4b616b" />
        <rect x="202" y="112" width="34" height="2" fill="#233138" />
        <rect x="202" y="122" width="34" height="2" fill="#233138" />
      </g>
    `;
  } else if (car.driverState === 'distorted') {
    driverPortrait = `
      <g opacity="${op}" class="distorted-driver">
        <!-- Eerie elongated neck and blank pale face pressing against roof -->
        <rect x="192" y="114" width="54" height="30" fill="#0a0e10" />
        <rect x="212" y="92" width="14" height="26" fill="#0e1417" />
        <rect x="204" y="38" width="30" height="58" fill="${spotlightOn ? '#dfe6db' : '#1a2328'}" />
        <rect x="208" y="34" width="22" height="64" fill="${spotlightOn ? '#ebf2e6' : '#1a2328'}" />
        ${
          spotlightOn
            ? `<rect x="204" y="38" width="2" height="58" fill="#829188" />
               <rect x="232" y="38" width="2" height="58" fill="#829188" />
               <rect x="212" y="54" width="14" height="22" fill="#c2ccc0" opacity="0.45" />`
            : ''
        }
      </g>
    `;
  }

  const backSeatPassenger = car.extraPassenger
    ? `
      <g opacity="${spotlightOn ? '0.98' : '0'}" class="extra-passenger">
        <!-- Creepy second hooded silhouette leaning from rear seat -->
        <rect x="74" y="102" width="68" height="42" fill="#080c0f" />
        <rect x="82" y="90" width="52" height="16" fill="#0b1115" />
        <rect x="92" y="58" width="32" height="34" fill="#090e12" />
        <rect x="92" y="58" width="32" height="2" fill="#526a73" />
        <rect x="98" y="72" width="6" height="4" fill="#ffe18c" />
        <rect x="112" y="72" width="6" height="4" fill="#ffe18c" />
        <rect x="100" y="73" width="2" height="2" fill="#ffffff" />
        <rect x="114" y="73" width="2" height="2" fill="#ffffff" />
      </g>
    `
    : '';

  const largeHandprint = car.handprintOnGlass
    ? renderPixelHandprint(2.4, -228, -124)
    : '';

  const statusTag = !spotlightOn
    ? `
      <rect x="52" y="156" width="216" height="14" fill="#181b15" opacity="0.92" />
      <rect x="52" y="156" width="216" height="1" fill="#e69d35" />
      <text x="160" y="165.5" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6" font-weight="800" fill="#ffd37a">СЛАБЫЙ СВЕТ · ВКЛЮЧИТЕ ПРОЖЕКТОР</text>
    `
    : `
      <rect x="96" y="156" width="128" height="14" fill="#172c2a" opacity="0.9" />
      <rect x="96" y="156" width="128" height="1" fill="#66c9be" />
      <text x="160" y="165.5" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6" font-weight="800" fill="#b8f2e6">ИК-ПОДСВЕТКА САЛОНА · 2.5X</text>
    `;

  const hintRing =
    highlightZone === 'windshield' || highlightZone === 'spotlight'
      ? `<rect x="34" y="28" width="252" height="118" class="hint-ring" />`
      : '';

  return `
    <svg
      class="scene-svg"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax meet"
      shape-rendering="crispEdges"
      role="img"
      aria-label="Камера CAM-03 Салон: крупный план лобового стекла и кабины"
    >
      <!-- Outer vehicle cabin frame in vehicle color -->
      <rect x="0" y="0" width="320" height="180" fill="${accentHex}" />
      <rect x="14" y="12" width="292" height="156" fill="${hex}" />
      <rect x="14" y="12" width="292" height="4" fill="#8bbdc7" opacity="0.28" />

      <!-- Large Windshield Frame -->
      <rect x="28" y="24" width="264" height="126" fill="#0b1114" />
      <rect x="32" y="28" width="256" height="118" fill="${spotlightOn ? '#38545c' : '#0e1b21'}" />

      <!-- Rearview mirror -->
      <rect x="144" y="34" width="32" height="9" fill="#0e1418" />
      <rect x="157" y="28" width="6" height="7" fill="#0e1418" />

      <!-- Cabin occupants -->
      ${backSeatPassenger}
      ${driverPortrait}

      <!-- Close-up Steering Wheel & Dashboard -->
      <rect x="32" y="138" width="256" height="8" fill="#0a0f12" />
      <rect x="192" y="124" width="54" height="5" fill="${spotlightOn ? '#7e97a1' : '#1e282e'}" />
      <rect x="188" y="128" width="6" height="14" fill="${spotlightOn ? '#7e97a1' : '#1e282e'}" />
      <rect x="244" y="128" width="6" height="14" fill="${spotlightOn ? '#7e97a1' : '#1e282e'}" />
      <rect x="214" y="129" width="10" height="11" fill="${spotlightOn ? '#506269' : '#172024'}" />

      <!-- Large Windshield Handprint Anomaly -->
      ${largeHandprint}

      <!-- Glass glare & wiper blades -->
      <rect x="44" y="36" width="18" height="4" fill="#a8e0e6" opacity="0.18" />
      <rect x="40" y="42" width="12" height="3" fill="#a8e0e6" opacity="0.14" />
      <rect x="52" y="140" width="90" height="3" fill="#090e10" />
      <rect x="176" y="140" width="90" height="3" fill="#090e10" />

      <!-- Spotlight illumination wash -->
      ${spotlightOn ? `<rect x="32" y="28" width="256" height="118" fill="#fff5cc" opacity="0.1" />` : ''}

      ${hintRing}
      ${statusTag}
    </svg>
  `;
}

export function renderCheckpointScene(options: SceneRenderOptions): string {
  const {
    car,
    camera,
    spotlightOn,
    feedback,
    highlightZone,
    forestClose = false,
    criticalTension = false
  } = options;

  if (camera === 'cam2') {
    return renderCam2Forest(car, highlightZone, forestClose, criticalTension);
  }
  if (camera === 'cam3') {
    return renderCam3CabinZoom(car, spotlightOn, highlightZone);
  }

  const isBarrierOpen = feedback?.actionAnimation === 'barrier_up';
  const windshieldY = car.vehicle.type === 'van' ? 72 : 77;
  const windshieldH = car.vehicle.type === 'van' ? 27 : 23;

  const wetReflectionsSvg = car.headlightsOn
    ? `
      <g class="wet-reflections">
        <polygon points="107,114 62,162 134,162" fill="#ffe194" opacity="0.14" />
        <polygon points="213,114 186,162 258,162" fill="#ffe194" opacity="0.14" />
        <rect x="92" y="146" width="28" height="4" fill="#ffd97a" opacity="0.22" />
        <rect x="98" y="152" width="18" height="2" fill="#ffe8a8" opacity="0.26" />
        <rect x="200" y="146" width="28" height="4" fill="#ffd97a" opacity="0.22" />
        <rect x="204" y="152" width="18" height="2" fill="#ffe8a8" opacity="0.26" />
      </g>
    `
    : '';

  const headlightsSvg = car.headlightsOn
    ? `
      <g class="headlights-on">
        <rect x="97" y="103" width="24" height="12" fill="#ffcf6b" opacity="0.26" />
        <rect x="199" y="103" width="24" height="12" fill="#ffcf6b" opacity="0.26" />
        <rect x="100" y="105" width="18" height="8" fill="#fff7d1" />
        <rect x="102" y="107" width="14" height="4" fill="#ffffff" />
        <rect x="202" y="105" width="18" height="8" fill="#fff7d1" />
        <rect x="204" y="107" width="14" height="4" fill="#ffffff" />
        <rect x="96" y="106" width="4" height="6" fill="#eb9224" />
        <rect x="220" y="106" width="4" height="6" fill="#eb9224" />
      </g>
    `
    : `
      <g class="headlights-off">
        <rect x="100" y="105" width="18" height="8" fill="#172025" />
        <rect x="101" y="106" width="16" height="1" fill="#2c3a42" />
        <rect x="202" y="105" width="18" height="8" fill="#172025" />
        <rect x="203" y="106" width="16" height="1" fill="#2c3a42" />
        <rect x="96" y="106" width="4" height="6" fill="#4a2e10" />
        <rect x="220" y="106" width="4" height="6" fill="#4a2e10" />
      </g>
    `;

  const forestEyesSvg = car.forestEyes
    ? `
      <g class="forest-eyes">
        <rect x="74" y="92" width="4" height="4" fill="#ffd970" opacity="0.32" />
        <rect x="81" y="92" width="4" height="4" fill="#ffd970" opacity="0.32" />
        <rect x="75" y="93" width="2" height="2" fill="#fff8d4" />
        <rect x="82" y="93" width="2" height="2" fill="#fff8d4" />
      </g>
    `
    : '';

  const spotlightBeamSvg = spotlightOn
    ? `
      <g class="spotlight-beam">
        <rect x="108" y="68" width="104" height="46" fill="#dff8f2" opacity="0.14" />
        <rect x="114" y="74" width="92" height="32" fill="#fff5cc" opacity="0.14" />
      </g>
    `
    : '';

  const radioClasses = ['radio-unit'];
  if (car.radioStatic) radioClasses.push('is-static');
  if (highlightZone === 'radio') radioClasses.push('is-highlighted');

  const zoneHighlightSvg =
    highlightZone === 'forest'
      ? `<rect x="68" y="84" width="24" height="20" class="hint-ring" />`
      : highlightZone === 'windshield'
        ? `<rect x="110" y="${windshieldY - 2}" width="100" height="${windshieldH + 4}" class="hint-ring" />`
        : highlightZone === 'scene'
          ? `<rect x="92" y="102" width="136" height="28" class="hint-ring" />`
          : '';

  const glitchOverlaySvg =
    car.radioStatic || (criticalTension && car.anomalyId)
      ? `
        <g class="cam-glitch-bars" opacity="0.58">
          <rect x="0" y="34" width="320" height="2" fill="#ff5252" />
          <rect x="0" y="96" width="320" height="1" fill="#8df5e4" />
          <rect x="0" y="132" width="320" height="2" fill="#ff5252" opacity="0.7" />
        </g>
      `
      : '';

  return `
    <svg
      class="scene-svg"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax meet"
      shape-rendering="crispEdges"
      role="img"
      aria-label="Камера CAM-01 Въезд КПП-9: автомобиль ${car.vehicle.typeLabel} ${car.vehicle.colorLabel}, номер ${car.plate}"
    >
      <defs>
        <pattern id="pxBarrier" width="12" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#ebe3d0" />
          <rect x="6" width="6" height="6" fill="#c43232" />
        </pattern>
        <pattern id="pxHazard" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="4" height="8" fill="#d4972a" />
          <rect x="4" width="4" height="8" fill="#1d1b17" />
        </pattern>
      </defs>

      ${forestEyesSvg}

      <rect x="92" y="135" width="136" height="8" fill="#040709" opacity="0.72" />
      <rect x="98" y="133" width="124" height="10" fill="#040709" opacity="0.52" />
      ${wetReflectionsSvg}

      <g class="vehicle-group ${isBarrierOpen ? 'is-passing' : ''}">
        ${renderPixelVehicle(car)}

        <rect
          x="113"
          y="${windshieldY}"
          width="94"
          height="${windshieldH}"
          fill="${spotlightOn ? '#3b575f' : '#0f1e24'}"
        />
        <rect x="112" y="${windshieldY - 1}" width="96" height="1" fill="#0b1114" />
        <rect x="112" y="${windshieldY}" width="1" height="${windshieldH}" fill="#0b1114" />
        <rect x="207" y="${windshieldY}" width="1" height="${windshieldH}" fill="#0b1114" />

        ${renderPixelCabin(car, spotlightOn)}
        ${car.handprintOnGlass ? renderPixelHandprint() : ''}

        <rect x="117" y="${windshieldY + 2}" width="8" height="2" fill="#a2dce3" opacity="0.22" />
        <rect x="115" y="${windshieldY + 4}" width="6" height="2" fill="#a2dce3" opacity="0.16" />
        <rect x="128" y="${windshieldY + windshieldH - 2}" width="26" height="1" fill="#0a0f12" />
        <rect x="168" y="${windshieldY + windshieldH - 2}" width="26" height="1" fill="#0a0f12" />

        ${headlightsSvg}

        <g class="bumper-plate">
          <rect x="131" y="117" width="58" height="12" fill="#0c1114" />
          <rect x="132" y="118" width="56" height="10" fill="#efe9d8" />
          <rect x="178" y="118" width="1" height="10" fill="#b4ab97" />
          <text
            x="159"
            y="125.6"
            text-anchor="middle"
            font-family="'JetBrains Mono', 'Courier New', monospace"
            font-size="7.2"
            font-weight="800"
            fill="#121619"
            letter-spacing="0.2"
          >${car.plate}</text>
        </g>
      </g>

      ${spotlightBeamSvg}

      <g class="barrier-system ${isBarrierOpen ? 'is-open' : ''}">
        <rect x="256" y="139" width="5" height="20" fill="#252e33" />
        <rect x="255" y="138" width="7" height="2" fill="#5b6d75" />

        <g class="barrier-arm-pivot">
          <rect x="12" y="140" width="22" height="4" fill="#2d363b" />
          <rect x="9" y="138" width="8" height="8" fill="#463b2d" />
          <rect x="35" y="139" width="225" height="5" fill="url(#pxBarrier)" />
          <rect x="35" y="138" width="225" height="1" fill="#0d1215" />
          <rect x="35" y="144" width="225" height="1" fill="#0d1215" />
        </g>

        <rect x="25" y="125" width="18" height="34" fill="#2b3438" />
        <rect x="24" y="125" width="1" height="34" fill="#0c1114" />
        <rect x="43" y="125" width="1" height="34" fill="#0c1114" />
        <rect x="27" y="148" width="14" height="9" fill="url(#pxHazard)" />
        <rect x="31" y="139" width="6" height="6" fill="#171e22" />
        <rect x="33" y="141" width="2" height="2" fill="#9fb0b8" />
        <rect x="31" y="120" width="6" height="5" fill="#182024" />
        <rect
          class="barrier-beacon"
          x="32"
          y="121"
          width="4"
          height="3"
          fill="${isBarrierOpen ? '#47e888' : '#ff4040'}"
        />
      </g>

      ${zoneHighlightSvg}

      <rect x="0" y="159" width="320" height="21" fill="#221e18" />
      <rect x="0" y="159" width="320" height="2" fill="#5e5240" />
      <rect x="0" y="161" width="320" height="1" fill="#f0a848" opacity="0.28" />

      <g class="${radioClasses.join(' ')}" transform="translate(254 143)">
        <rect x="47" y="-10" width="2" height="16" fill="#6f7d82" />
        <rect x="46" y="-11" width="4" height="2" fill="#a8b8be" />
        <rect x="0" y="5" width="56" height="20" fill="#2a2f2e" />
        <rect x="0" y="5" width="56" height="1" fill="#59635f" />
        <rect x="4" y="8" width="26" height="13" fill="#121718" />
        <rect x="6" y="10" width="22" height="1" fill="#323d40" />
        <rect x="6" y="13" width="22" height="1" fill="#323d40" />
        <rect x="6" y="16" width="22" height="1" fill="#323d40" />
        <rect x="6" y="19" width="22" height="1" fill="#323d40" />
        <rect
          class="radio-led"
          x="41"
          y="9"
          width="5"
          height="5"
          fill="${car.radioStatic ? '#ff3838' : '#3ee07a'}"
        />
        <text
          x="43"
          y="21"
          text-anchor="middle"
          font-family="'JetBrains Mono', monospace"
          font-size="4.4"
          font-weight="800"
          fill="${car.radioStatic ? '#ff9a9a' : '#a8bdad'}"
        >${car.radioStatic ? 'ПОМЕХИ' : 'РАЦИЯ'}</text>
        ${
          car.radioStatic
            ? `<rect class="radio-wave" x="-5" y="8" width="2" height="10" fill="#ff4747" />
               <rect class="radio-wave" x="-9" y="5" width="2" height="16" fill="#ff4747" />`
            : ''
        }
      </g>

      ${glitchOverlaySvg}
    </svg>
  `;
}
