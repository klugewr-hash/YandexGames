import type { CarEncounter, FeedbackState, HighlightZone } from '../engine/types';

export interface SceneRenderOptions {
  car: CarEncounter;
  spotlightOn: boolean;
  feedback: FeedbackState | null;
  highlightZone: HighlightZone | null;
  shiftDate?: string;
}

function renderPixelVehicle(car: CarEncounter): string {
  const { hex, accentHex, type } = car.vehicle;

  if (type === 'van') {
    return `
      <g class="car-chassis">
        <!-- Pixel Tires -->
        <rect x="102" y="124" width="20" height="17" fill="#0d1114" />
        <rect x="104" y="128" width="4" height="10" fill="#1d252b" />
        <rect x="198" y="124" width="20" height="17" fill="#0d1114" />
        <rect x="212" y="128" width="4" height="10" fill="#1d252b" />
        <!-- Pixel Mirrors -->
        <rect x="88" y="88" width="9" height="10" fill="${accentHex}" />
        <rect x="87" y="87" width="10" height="1" fill="#0d1215" />
        <rect x="223" y="88" width="9" height="10" fill="${accentHex}" />
        <rect x="223" y="87" width="10" height="1" fill="#0d1215" />
        <!-- Van Box Body (stepped pixel corners) -->
        <rect x="100" y="60" width="120" height="68" fill="${hex}" />
        <rect x="97" y="64" width="126" height="64" fill="${hex}" />
        <!-- Top sky pixel rim & right lamp rim -->
        <rect x="101" y="61" width="118" height="2" fill="#89bcc4" opacity="0.35" />
        <rect x="220" y="65" width="2" height="58" fill="#f0a848" opacity="0.32" />
        <!-- Pixel Outline -->
        <rect x="100" y="59" width="120" height="2" fill="#0e1316" />
        <rect x="96" y="63" width="2" height="64" fill="#0e1316" />
        <rect x="222" y="63" width="2" height="64" fill="#0e1316" />
        <!-- Roof rib -->
        <rect x="104" y="64" width="112" height="4" fill="${accentHex}" />
        <!-- Grille -->
        <rect x="128" y="104" width="64" height="12" fill="#101518" />
        <rect x="131" y="106" width="58" height="2" fill="#28343a" />
        <rect x="131" y="110" width="58" height="2" fill="#28343a" />
        <rect x="131" y="114" width="58" height="1" fill="#28343a" />
        <!-- Heavy Pixel Bumper -->
        <rect x="93" y="117" width="134" height="12" fill="#1a2024" />
        <rect x="93" y="116" width="134" height="2" fill="#0b0f12" />
        <rect x="97" y="118" width="126" height="2" fill="#4f5f68" opacity="0.5" />
      </g>
    `;
  }

  if (type === 'suv') {
    return `
      <g class="car-chassis">
        <!-- Chunky Pixel Tires -->
        <rect x="100" y="123" width="23" height="18" fill="#0d1114" />
        <rect x="103" y="127" width="4" height="11" fill="#1e272d" />
        <rect x="197" y="123" width="23" height="18" fill="#0d1114" />
        <rect x="213" y="127" width="4" height="11" fill="#1e272d" />
        <!-- Pixel Mirrors -->
        <rect x="86" y="91" width="11" height="7" fill="${accentHex}" />
        <rect x="223" y="91" width="11" height="7" fill="${accentHex}" />
        <!-- Pixel Roof Rack -->
        <rect x="112" y="64" width="96" height="3" fill="#182126" />
        <rect x="120" y="67" width="3" height="4" fill="#182126" />
        <rect x="197" y="67" width="3" height="4" fill="#182126" />
        <!-- Stepped Boxy SUV Cabin -->
        <rect x="106" y="70" width="108" height="28" fill="${hex}" />
        <rect x="102" y="76" width="116" height="22" fill="${hex}" />
        <rect x="106" y="69" width="108" height="2" fill="#0e1316" />
        <rect x="107" y="71" width="106" height="2" fill="#89bcc4" opacity="0.32" />
        <!-- Lower Hood & Fenders -->
        <rect x="94" y="97" width="132" height="29" fill="${hex}" />
        <rect x="93" y="97" width="2" height="29" fill="#0e1316" />
        <rect x="225" y="97" width="2" height="29" fill="#0e1316" />
        <rect x="222" y="98" width="3" height="22" fill="#f0a848" opacity="0.3" />
        <!-- Vertical Slats Grille -->
        <rect x="126" y="103" width="68" height="12" fill="#101518" />
        <rect x="134" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="146" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="159" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="172" y="104" width="2" height="10" fill="#2c3940" />
        <rect x="184" y="104" width="2" height="10" fill="#2c3940" />
        <!-- Bumper -->
        <rect x="91" y="117" width="138" height="12" fill="#1a2024" />
        <rect x="91" y="116" width="138" height="2" fill="#0b0f12" />
        <rect x="96" y="118" width="128" height="2" fill="#52636c" opacity="0.5" />
      </g>
    `;
  }

  if (type === 'pickup') {
    return `
      <g class="car-chassis">
        <!-- Pixel Tires -->
        <rect x="99" y="123" width="23" height="18" fill="#0d1114" />
        <rect x="198" y="123" width="23" height="18" fill="#0d1114" />
        <!-- Rollbar behind cabin -->
        <rect x="110" y="65" width="100" height="3" fill="#222d33" />
        <rect x="108" y="67" width="3" height="8" fill="#222d33" />
        <rect x="209" y="67" width="3" height="8" fill="#222d33" />
        <!-- Mirrors -->
        <rect x="86" y="92" width="11" height="7" fill="${accentHex}" />
        <rect x="223" y="92" width="11" height="7" fill="${accentHex}" />
        <!-- Cabin -->
        <rect x="110" y="72" width="100" height="26" fill="${hex}" />
        <rect x="104" y="80" width="112" height="18" fill="${hex}" />
        <rect x="110" y="71" width="100" height="2" fill="#0e1316" />
        <rect x="111" y="73" width="98" height="2" fill="#89bcc4" opacity="0.32" />
        <!-- Wide Pickup Body -->
        <rect x="93" y="97" width="134" height="28" fill="${hex}" />
        <rect x="92" y="97" width="2" height="28" fill="#0e1316" />
        <rect x="226" y="97" width="2" height="28" fill="#0e1316" />
        <rect x="223" y="98" width="3" height="21" fill="#f0a848" opacity="0.3" />
        <!-- Grille + Pixel Bullbar -->
        <rect x="124" y="103" width="72" height="12" fill="#101518" />
        <rect x="126" y="106" width="68" height="2" fill="#2d3b42" />
        <rect x="126" y="110" width="68" height="2" fill="#2d3b42" />
        <rect x="121" y="101" width="78" height="2" fill="#3b4950" />
        <rect x="121" y="101" width="3" height="17" fill="#3b4950" />
        <rect x="196" y="101" width="3" height="17" fill="#3b4950" />
        <!-- Bumper -->
        <rect x="90" y="117" width="140" height="12" fill="#181e22" />
        <rect x="90" y="116" width="140" height="2" fill="#0b0f12" />
      </g>
    `;
  }

  // Classic Pixel Post-Soviet Sedan
  return `
    <g class="car-chassis">
      <!-- Pixel Tires -->
      <rect x="102" y="124" width="20" height="16" fill="#0d1114" />
      <rect x="198" y="124" width="20" height="16" fill="#0d1114" />
      <!-- Pixel Mirrors -->
      <rect x="88" y="95" width="10" height="6" fill="${accentHex}" />
      <rect x="222" y="95" width="10" height="6" fill="${accentHex}" />
      <!-- Stepped Sedan Roof -->
      <rect x="114" y="75" width="92" height="25" fill="${hex}" />
      <rect x="108" y="82" width="104" height="18" fill="${hex}" />
      <rect x="102" y="90" width="116" height="10" fill="${hex}" />
      <rect x="114" y="74" width="92" height="2" fill="#0e1316" />
      <rect x="115" y="76" width="90" height="2" fill="#89bcc4" opacity="0.34" />
      <!-- Hood & Fenders -->
      <rect x="94" y="99" width="132" height="25" fill="${hex}" />
      <rect x="93" y="99" width="2" height="25" fill="#0e1316" />
      <rect x="225" y="99" width="2" height="25" fill="#0e1316" />
      <rect x="222" y="100" width="3" height="18" fill="#f0a848" opacity="0.32" />
      <!-- Classic Horizontal Grille -->
      <rect x="125" y="105" width="70" height="10" fill="#101518" />
      <rect x="127" y="107" width="66" height="2" fill="#2c3a42" />
      <rect x="127" y="111" width="66" height="2" fill="#2c3a42" />
      <rect x="157" y="106" width="6" height="8" fill="#4f616b" />
      <!-- Bumper -->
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
        <!-- Coat shoulders (pixel stepped) -->
        <rect x="168" y="93" width="28" height="7" fill="#12181c" />
        <rect x="171" y="91" width="22" height="3" fill="#182126" />
        ${spotlightOn ? `<rect x="171" y="91" width="22" height="1" fill="#6e8690" />` : ''}
        <!-- Collar -->
        <rect x="178" y="92" width="8" height="4" fill="${spotlightOn ? '#5d727a' : '#182126'}" />
        <!-- Pixel Head & Peaked Cap -->
        <rect x="177" y="82" width="10" height="10" fill="${spotlightOn ? '#7e867c' : '#151d21'}" />
        <rect x="178" y="91" width="8" height="2" fill="${spotlightOn ? '#646c63' : '#151d21'}" />
        <!-- Cap / Ushanka -->
        <rect x="176" y="79" width="12" height="4" fill="#10161a" />
        <rect x="175" y="82" width="14" height="2" fill="#1a2429" />
        ${
          spotlightOn
            ? `<!-- Solemn pixel eyes & brow -->
               <rect x="178" y="85" width="3" height="1" fill="#1b2226" />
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
        <!-- Empty pixel seat headrest & backrest -->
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
        <!-- Unnaturally tall stretched blank pixel head touching ceiling -->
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
        <!-- Second shadowy silhouette in back seat -->
        <rect x="128" y="92" width="24" height="8" fill="#090d10" />
        <rect x="131" y="89" width="18" height="4" fill="#0c1216" />
        <rect x="135" y="80" width="10" height="10" fill="#090e12" />
        <rect x="135" y="80" width="10" height="1" fill="#526a73" />
        <!-- Two unsettling lit pixel eyes -->
        <rect x="137" y="84" width="2" height="2" fill="#ffe18c" />
        <rect x="141" y="84" width="2" height="2" fill="#ffe18c" />
      </g>
    `
    : '';

  return `
    <g class="cabin-interior">
      <!-- Rearview mirror -->
      <rect x="155" y="79" width="10" height="3" fill="#0e1418" />
      <rect x="159" y="76" width="2" height="3" fill="#0e1418" />
      ${extraPassengerSvg}
      ${driverSvg}
      <!-- Pixel Dashboard & Steering Wheel -->
      <rect x="115" y="99" width="90" height="3" fill="#0a0f12" />
      <rect x="175" y="96" width="14" height="2" fill="${spotlightOn ? '#7e959e' : '#202b30'}" />
      <rect x="174" y="97" width="2" height="3" fill="${spotlightOn ? '#7e959e' : '#202b30'}" />
      <rect x="188" y="97" width="2" height="3" fill="${spotlightOn ? '#7e959e' : '#202b30'}" />
    </g>
  `;
}

function renderPixelHandprint(): string {
  return `
    <g class="glass-handprint" opacity="0.9">
      <!-- Smudged halo -->
      <rect x="130" y="80" width="14" height="15" fill="#9cc4cc" opacity="0.16" />
      <!-- Pixel Palm -->
      <rect x="133" y="87" width="8" height="7" fill="#070a0d" />
      <rect x="134" y="93" width="6" height="2" fill="#070a0d" />
      <!-- 5 Pixel Fingers -->
      <rect x="131" y="82" width="2" height="6" fill="#070a0d" />
      <rect x="134" y="79" width="2" height="8" fill="#070a0d" />
      <rect x="137" y="79" width="2" height="8" fill="#070a0d" />
      <rect x="140" y="81" width="2" height="7" fill="#070a0d" />
      <rect x="130" y="89" width="3" height="3" fill="#070a0d" />
    </g>
  `;
}

export function renderCheckpointScene(options: SceneRenderOptions): string {
  const { car, spotlightOn, feedback, highlightZone } = options;
  const isBarrierOpen = feedback?.actionAnimation === 'barrier_up';

  const windshieldY = car.vehicle.type === 'van' ? 72 : 77;
  const windshieldH = car.vehicle.type === 'van' ? 27 : 23;

  // Pixel wet-road reflections when headlights are on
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
        <!-- Pixel bloom halos -->
        <rect x="97" y="103" width="24" height="12" fill="#ffcf6b" opacity="0.26" />
        <rect x="199" y="103" width="24" height="12" fill="#ffcf6b" opacity="0.26" />
        <!-- Bright lamp cores -->
        <rect x="100" y="105" width="18" height="8" fill="#fff7d1" />
        <rect x="102" y="107" width="14" height="4" fill="#ffffff" />
        <rect x="202" y="105" width="18" height="8" fill="#fff7d1" />
        <rect x="204" y="107" width="14" height="4" fill="#ffffff" />
        <!-- Amber turn-signal pixels -->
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

  // Two eerie stationary pixel eyes in the shadowy treeline behind the fence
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

  // IR / Spotlight pixel wash over windshield & cabin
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

  // Static glitch bars across the camera feed when radio_static anomaly is active
  const glitchOverlaySvg = car.radioStatic
    ? `
      <g class="cam-glitch-bars" opacity="0.55">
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
      aria-label="Камера КПП-9: автомобиль ${car.vehicle.typeLabel} ${car.vehicle.colorLabel}, номер ${car.plate}"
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

      <!-- Forest Eyes Anomaly -->
      ${forestEyesSvg}

      <!-- Ground Shadow & Wet Asphalt Headlight Reflections -->
      <rect x="92" y="135" width="136" height="8" fill="#040709" opacity="0.72" />
      <rect x="98" y="133" width="124" height="10" fill="#040709" opacity="0.52" />
      ${wetReflectionsSvg}

      <!-- Arriving Pixel Vehicle -->
      <g class="vehicle-group ${isBarrierOpen ? 'is-passing' : ''}">
        ${renderPixelVehicle(car)}

        <!-- Pixel Windshield -->
        <rect
          x="113"
          y="${windshieldY}"
          width="94"
          height="${windshieldH}"
          fill="${spotlightOn ? '#3b575f' : '#0f1e24'}"
        />
        <rect
          x="112"
          y="${windshieldY - 1}"
          width="96"
          height="1"
          fill="#0b1114"
        />
        <rect
          x="112"
          y="${windshieldY}"
          width="1"
          height="${windshieldH}"
          fill="#0b1114"
        />
        <rect
          x="207"
          y="${windshieldY}"
          width="1"
          height="${windshieldH}"
          fill="#0b1114"
        />

        <!-- Cabin Interior -->
        ${renderPixelCabin(car, spotlightOn)}

        <!-- Handprint on Glass Anomaly -->
        ${car.handprintOnGlass ? renderPixelHandprint() : ''}

        <!-- Pixel Windshield Glare & Wipers -->
        <rect x="117" y="${windshieldY + 2}" width="8" height="2" fill="#a2dce3" opacity="0.22" />
        <rect x="115" y="${windshieldY + 4}" width="6" height="2" fill="#a2dce3" opacity="0.16" />
        <rect x="128" y="${windshieldY + windshieldH - 2}" width="26" height="1" fill="#0a0f12" />
        <rect x="168" y="${windshieldY + windshieldH - 2}" width="26" height="1" fill="#0a0f12" />

        <!-- Headlights -->
        ${headlightsSvg}

        <!-- Crisp Bumper License Plate -->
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

      <!-- Spotlight / IR Wash -->
      ${spotlightBeamSvg}

      <!-- FOREGROUND PIXEL BARRIER (in front of tires, below license plate) -->
      <g class="barrier-system ${isBarrierOpen ? 'is-open' : ''}">
        <!-- Right Catch Post -->
        <rect x="256" y="139" width="5" height="20" fill="#252e33" />
        <rect x="255" y="138" width="7" height="2" fill="#5b6d75" />

        <!-- Pivoting Striped Boom Arm + Counterweight -->
        <g class="barrier-arm-pivot">
          <rect x="12" y="140" width="22" height="4" fill="#2d363b" />
          <rect x="9" y="138" width="8" height="8" fill="#463b2d" />
          <rect x="35" y="139" width="225" height="5" fill="url(#pxBarrier)" />
          <rect x="35" y="138" width="225" height="1" fill="#0d1215" />
          <rect x="35" y="144" width="225" height="1" fill="#0d1215" />
        </g>

        <!-- Left Pixel Steel Pedestal -->
        <rect x="25" y="125" width="18" height="34" fill="#2b3438" />
        <rect x="24" y="125" width="1" height="34" fill="#0c1114" />
        <rect x="43" y="125" width="1" height="34" fill="#0c1114" />
        <rect x="27" y="148" width="14" height="9" fill="url(#pxHazard)" />
        <rect x="31" y="139" width="6" height="6" fill="#171e22" />
        <rect x="33" y="141" width="2" height="2" fill="#9fb0b8" />
        <!-- Beacon Lamp -->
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

      <!-- Hint Highlight Ring -->
      ${zoneHighlightSvg}

      <!-- Retro Booth Sill & Field Radio -->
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

      <!-- CCTV Glitch Bars on Radio Static -->
      ${glitchOverlaySvg}
    </svg>
  `;
}
