import type {
  ActiveHallucination,
  CameraId,
  CarEncounter,
  DriverAppearance,
  FeedbackState,
  GameMode,
  HighlightZone,
  ShiftPhase,
  VehicleType,
  WeatherBiome
} from '../engine/types';

export interface SceneRenderOptions {
  car: CarEncounter | null;
  upcomingCars: CarEncounter[];
  camera: CameraId;
  mode: GameMode;
  shiftPhase: ShiftPhase;
  remainingQueueCount: number;
  spotlightOn: boolean;
  fuseTripped?: boolean;
  feedback: FeedbackState | null;
  highlightZone: HighlightZone | null;
  forestClose?: boolean;
  criticalTension?: boolean;
  hallucination?: ActiveHallucination | null;
  weatherBiome?: WeatherBiome;
  lucidity?: number;
}

function renderRoofWeatherCap(
  x: number,
  y: number,
  width: number,
  weatherBiome: WeatherBiome,
  dryOverride = false
): string {
  if (dryOverride) {
    return `
      <rect x="${x + 4}" y="${y + 1}" width="${Math.max(16, width - 8)}" height="2" fill="#e8f7ff" opacity="0.48" />
      <rect x="${x + 12}" y="${y + 3}" width="18" height="1" fill="#ffffff" opacity="0.6" />
    `;
  }
  if (weatherBiome === 'snow') {
    return `
      <rect x="${x}" y="${y - 3}" width="${width}" height="4" fill="#d9e8f2" opacity="0.94" />
      <rect x="${x + 6}" y="${y - 5}" width="${Math.max(12, width - 12)}" height="3" fill="#f2f8fc" opacity="0.9" />
    `;
  }
  if (weatherBiome === 'ash') {
    return `
      <rect x="${x}" y="${y - 2}" width="${width}" height="4" fill="#6b5e4e" opacity="0.88" />
      <rect x="${x + 8}" y="${y - 4}" width="${Math.max(12, width - 18)}" height="2" fill="#9c8a72" opacity="0.78" />
    `;
  }
  if (weatherBiome === 'rain' || weatherBiome === 'storm' || weatherBiome === 'fog' || weatherBiome === 'blackout') {
    return `
      <rect x="${x + 2}" y="${y - 1}" width="${Math.max(10, width - 4)}" height="2" fill="#7cb8c4" opacity="0.34" />
      <rect x="${x + 14}" y="${y + 2}" width="3" height="6" fill="#9bd2de" opacity="0.28" />
      <rect x="${x + Math.floor(width * 0.68)}" y="${y + 2}" width="3" height="7" fill="#9bd2de" opacity="0.28" />
    `;
  }
  return '';
}

function renderPixelVehicle(car: CarEncounter, weatherBiome: WeatherBiome = 'rain'): string {
  const { hex, accentHex, type } = car.vehicle;
  const isDryAnomaly = Boolean(car.wrongWeatherCar);

  if (type === 'ambulance') {
    return `
      <g class="car-chassis">
        <rect x="100" y="124" width="21" height="17" fill="#0d1114" />
        <rect x="199" y="124" width="21" height="17" fill="#0d1114" />
        <rect x="87" y="86" width="9" height="11" fill="${accentHex}" />
        <rect x="224" y="86" width="9" height="11" fill="${accentHex}" />
        <!-- Roof emergency beacon -->
        <rect x="148" y="51" width="24" height="6" fill="#182226" />
        <rect x="150" y="52" width="9" height="4" fill="#3a9bff" />
        <rect x="161" y="52" width="9" height="4" fill="#ff4747" />
        <rect x="98" y="57" width="124" height="70" fill="${hex}" />
        <rect x="96" y="62" width="128" height="65" fill="${hex}" />
        <!-- Red medical cross & stripe -->
        <rect x="96" y="102" width="128" height="4" fill="#b32e2e" />
        <rect x="156" y="60" width="8" height="9" fill="#d9e0dc" />
        <rect x="159" y="61" width="2" height="7" fill="#c93232" />
        <rect x="157" y="64" width="6" height="2" fill="#c93232" />
        ${renderRoofWeatherCap(100, 57, 120, weatherBiome, isDryAnomaly)}
        <rect x="128" y="106" width="64" height="10" fill="#101518" />
        <rect x="131" y="108" width="58" height="2" fill="#2b383f" />
        <rect x="131" y="112" width="58" height="2" fill="#2b383f" />
        <rect x="92" y="117" width="136" height="12" fill="#1a2024" />
        <rect x="92" y="116" width="136" height="2" fill="#0b0f12" />
      </g>
    `;
  }

  if (type === 'truck') {
    return `
      <g class="car-chassis">
        <rect x="94" y="122" width="26" height="19" fill="#0d1114" />
        <rect x="200" y="122" width="26" height="19" fill="#0d1114" />
        <!-- High canvas cargo tent behind cab -->
        <rect x="96" y="46" width="128" height="24" fill="${accentHex}" />
        <rect x="98" y="45" width="124" height="2" fill="#0e1316" />
        <rect x="108" y="48" width="2" height="20" fill="#0d1215" opacity="0.45" />
        <rect x="159" y="48" width="2" height="20" fill="#0d1215" opacity="0.45" />
        <rect x="210" y="48" width="2" height="20" fill="#0d1215" opacity="0.45" />
        ${renderRoofWeatherCap(98, 46, 124, weatherBiome, isDryAnomaly)}
        <!-- Heavy Ural front cab & square hood -->
        <rect x="84" y="84" width="10" height="12" fill="#242e33" />
        <rect x="226" y="84" width="10" height="12" fill="#242e33" />
        <rect x="102" y="68" width="116" height="32" fill="${hex}" />
        <rect x="92" y="96" width="136" height="28" fill="${hex}" />
        <rect x="122" y="101" width="76" height="15" fill="#101518" />
        <rect x="128" y="102" width="3" height="13" fill="#2d3a40" />
        <rect x="140" y="102" width="3" height="13" fill="#2d3a40" />
        <rect x="152" y="102" width="3" height="13" fill="#2d3a40" />
        <rect x="164" y="102" width="3" height="13" fill="#2d3a40" />
        <rect x="176" y="102" width="3" height="13" fill="#2d3a40" />
        <rect x="188" y="102" width="3" height="13" fill="#2d3a40" />
        <rect x="88" y="116" width="144" height="13" fill="#192024" />
        <rect x="88" y="115" width="144" height="2" fill="#0b0f12" />
      </g>
    `;
  }

  if (type === 'volga') {
    return `
      <g class="car-chassis">
        <rect x="100" y="124" width="21" height="16" fill="#0d1114" />
        <rect x="199" y="124" width="21" height="16" fill="#0d1114" />
        <rect x="86" y="95" width="11" height="5" fill="${accentHex}" />
        <rect x="223" y="95" width="11" height="5" fill="${accentHex}" />
        <rect x="112" y="74" width="96" height="26" fill="${hex}" />
        <rect x="104" y="82" width="112" height="18" fill="${hex}" />
        ${renderRoofWeatherCap(112, 74, 96, weatherBiome, isDryAnomaly)}
        <!-- Wide low executive hood + chrome Volga grille -->
        <rect x="90" y="98" width="140" height="26" fill="${hex}" />
        <rect x="90" y="98" width="140" height="2" fill="#7f96a0" opacity="0.35" />
        <rect x="122" y="103" width="76" height="12" fill="#0d1215" />
        <rect x="124" y="104" width="72" height="1" fill="#9eb0b8" />
        <rect x="124" y="114" width="72" height="1" fill="#9eb0b8" />
        <rect x="132" y="105" width="2" height="9" fill="#70828a" />
        <rect x="144" y="105" width="2" height="9" fill="#70828a" />
        <rect x="159" y="105" width="2" height="9" fill="#b4c4cc" />
        <rect x="174" y="105" width="2" height="9" fill="#70828a" />
        <rect x="186" y="105" width="2" height="9" fill="#70828a" />
        <rect x="88" y="117" width="144" height="11" fill="#181f24" />
        <rect x="92" y="119" width="136" height="2" fill="#a2b4bc" opacity="0.6" />
      </g>
    `;
  }

  if (type === 'utility') {
    return `
      <g class="car-chassis">
        <rect x="100" y="124" width="22" height="17" fill="#0d1114" />
        <rect x="198" y="124" width="22" height="17" fill="#0d1114" />
        <!-- Roof ladder & amber utility strobe -->
        <rect x="108" y="54" width="104" height="4" fill="#3a474d" />
        <rect x="152" y="50" width="16" height="6" fill="#f0a830" />
        <rect x="86" y="88" width="10" height="10" fill="${accentHex}" />
        <rect x="224" y="88" width="10" height="10" fill="${accentHex}" />
        <rect x="98" y="58" width="124" height="68" fill="${hex}" />
        <!-- Yellow-black hazard bumper stripe -->
        <rect x="96" y="101" width="128" height="4" fill="#d99b26" />
        <rect x="104" y="101" width="8" height="4" fill="#161b1e" />
        <rect x="128" y="101" width="8" height="4" fill="#161b1e" />
        <rect x="184" y="101" width="8" height="4" fill="#161b1e" />
        <rect x="208" y="101" width="8" height="4" fill="#161b1e" />
        ${renderRoofWeatherCap(100, 58, 120, weatherBiome, isDryAnomaly)}
        <rect x="126" y="106" width="68" height="10" fill="#101518" />
        <rect x="129" y="108" width="62" height="2" fill="#2c3a42" />
        <rect x="129" y="112" width="62" height="2" fill="#2c3a42" />
        <rect x="92" y="117" width="136" height="12" fill="#1a2024" />
        <rect x="92" y="116" width="136" height="2" fill="#0b0f12" />
      </g>
    `;
  }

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
        ${renderRoofWeatherCap(100, 60, 120, weatherBiome, isDryAnomaly)}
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
        ${renderRoofWeatherCap(106, 70, 108, weatherBiome, isDryAnomaly)}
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
        ${renderRoofWeatherCap(110, 72, 100, weatherBiome, isDryAnomaly)}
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
      ${renderRoofWeatherCap(114, 75, 92, weatherBiome, isDryAnomaly)}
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

function renderMiniDriverHat(driver: DriverAppearance, spotlightOn: boolean): string {
  const fill = spotlightOn ? driver.hatHex : '#10161a';
  if (driver.hatStyle === 'ushanka') {
    return `
      <rect x="176" y="79" width="12" height="4" fill="${fill}" />
      <rect x="175" y="82" width="2" height="7" fill="${fill}" />
      <rect x="187" y="82" width="2" height="7" fill="${fill}" />
    `;
  }
  if (driver.hatStyle === 'helmet') {
    return `
      <rect x="176" y="78" width="12" height="5" fill="${fill}" />
      <rect x="174" y="82" width="16" height="2" fill="${fill}" />
    `;
  }
  if (driver.hatStyle === 'scarf') {
    return `
      <rect x="176" y="80" width="12" height="4" fill="${fill}" />
      <rect x="175" y="83" width="2" height="9" fill="${fill}" />
      <rect x="187" y="83" width="2" height="9" fill="${fill}" />
    `;
  }
  if (driver.hatStyle === 'hood') {
    return `
      <rect x="175" y="79" width="14" height="4" fill="${fill}" />
      <rect x="174" y="82" width="3" height="11" fill="${fill}" />
      <rect x="187" y="82" width="3" height="11" fill="${fill}" />
    `;
  }
  if (driver.hatStyle === 'beanie') {
    return `
      <rect x="177" y="79" width="10" height="4" fill="${fill}" />
      <rect x="176" y="82" width="12" height="2" fill="${spotlightOn ? '#3f5a69' : '#151c20'}" />
    `;
  }
  return `
    <rect x="176" y="79" width="12" height="4" fill="${fill}" />
    <rect x="175" y="82" width="14" height="2" fill="#1a2429" />
  `;
}

function renderPixelCabin(car: CarEncounter, spotlightOn: boolean): string {
  const op = spotlightOn ? '1' : '0.18';
  const backOp = spotlightOn ? '0.96' : '0';
  const d = car.driver;

  let driverSvg = '';
  if (car.driverState === 'normal') {
    driverSvg = `
      <g opacity="${op}">
        <rect x="168" y="93" width="28" height="7" fill="${spotlightOn ? d.coatHex : '#12181c'}" />
        <rect x="171" y="91" width="22" height="3" fill="${spotlightOn ? d.coatHex : '#182126'}" />
        ${spotlightOn ? `<rect x="171" y="91" width="22" height="1" fill="#6e8690" />` : ''}
        <rect x="178" y="92" width="8" height="4" fill="${spotlightOn ? d.collarHex : '#182126'}" />
        <rect x="177" y="82" width="10" height="10" fill="${spotlightOn ? d.skinHex : '#151d21'}" />
        <rect x="178" y="91" width="8" height="2" fill="${spotlightOn ? d.skinHex : '#151d21'}" />
        ${renderMiniDriverHat(d, spotlightOn)}
        ${
          spotlightOn
            ? `
               ${
                 d.hasGlasses
                   ? `<rect x="177" y="85" width="4" height="3" fill="#142024" />
                      <rect x="183" y="85" width="4" height="3" fill="#142024" />
                      <rect x="181" y="86" width="2" height="1" fill="#142024" />
                      <rect x="178" y="86" width="2" height="1" fill="#bfe8e2" />
                      <rect x="184" y="86" width="2" height="1" fill="#bfe8e2" />`
                   : `<rect x="178" y="85" width="3" height="1" fill="#1b2226" />
                      <rect x="183" y="85" width="3" height="1" fill="#1b2226" />
                      <rect x="179" y="86" width="1" height="1" fill="#e6f0e8" />
                      <rect x="184" y="86" width="1" height="1" fill="#e6f0e8" />`
               }
               ${
                 d.facialHair === 'beard'
                   ? `<rect x="177" y="89" width="10" height="4" fill="#2e251e" />`
                   : d.facialHair === 'mustache'
                     ? `<rect x="179" y="88" width="6" height="2" fill="#3a332c" />`
                     : `<rect x="180" y="89" width="4" height="1" fill="#3a423d" />`
               }`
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
    <g class="glass-handprint" transform="translate(${tx} ${ty}) scale(${scale})" opacity="0.95">
      <!-- Quarantine black soot smear + dripping streaks from inside glass -->
      <rect x="129" y="79" width="16" height="19" fill="#2b1212" opacity="0.34" />
      <rect x="130" y="80" width="14" height="15" fill="#9cc4cc" opacity="0.16" />
      <rect x="133" y="87" width="8" height="7" fill="#050708" />
      <rect x="134" y="93" width="6" height="2" fill="#050708" />
      <rect x="131" y="82" width="2" height="6" fill="#050708" />
      <rect x="134" y="79" width="2" height="8" fill="#050708" />
      <rect x="137" y="79" width="2" height="8" fill="#050708" />
      <rect x="140" y="81" width="2" height="7" fill="#050708" />
      <rect x="130" y="89" width="3" height="3" fill="#050708" />
      <!-- Oily black soot drips running down inner windshield -->
      <rect x="134" y="95" width="1" height="6" fill="#070a0b" />
      <rect x="138" y="94" width="2" height="5" fill="#070a0b" />
      <rect x="139" y="99" width="1" height="4" fill="#070a0b" />
      <rect x="132" y="92" width="1" height="4" fill="#3a1616" opacity="0.7" />
    </g>
  `;
}

function renderZoomDriverHat(driver: DriverAppearance, spotlightOn: boolean): string {
  const fill = spotlightOn ? driver.hatHex : '#11171b';
  if (driver.hatStyle === 'ushanka') {
    return `
      <rect x="196" y="50" width="46" height="18" fill="${fill}" />
      <rect x="200" y="52" width="38" height="4" fill="#524336" opacity="${spotlightOn ? '0.8' : '0.2'}" />
      <rect x="193" y="64" width="9" height="26" fill="${fill}" />
      <rect x="236" y="64" width="9" height="26" fill="${fill}" />
    `;
  }
  if (driver.hatStyle === 'helmet') {
    return `
      <rect x="196" y="50" width="46" height="16" fill="${fill}" />
      <rect x="202" y="47" width="34" height="5" fill="${fill}" />
      <rect x="190" y="64" width="58" height="6" fill="${fill}" />
      <rect x="204" y="52" width="30" height="3" fill="#ffe18c" opacity="${spotlightOn ? '0.55' : '0.1'}" />
    `;
  }
  if (driver.hatStyle === 'scarf') {
    return `
      <rect x="196" y="54" width="46" height="14" fill="${fill}" />
      <rect x="194" y="66" width="9" height="36" fill="${fill}" />
      <rect x="235" y="66" width="9" height="36" fill="${fill}" />
      <rect x="198" y="96" width="42" height="10" fill="${fill}" />
    `;
  }
  if (driver.hatStyle === 'hood') {
    return `
      <rect x="192" y="50" width="54" height="16" fill="${fill}" />
      <rect x="190" y="64" width="12" height="40" fill="${fill}" />
      <rect x="236" y="64" width="12" height="40" fill="${fill}" />
    `;
  }
  if (driver.hatStyle === 'beanie') {
    return `
      <rect x="200" y="50" width="38" height="14" fill="${fill}" />
      <rect x="198" y="62" width="42" height="7" fill="${spotlightOn ? '#3b5666' : '#161f24'}" />
      <rect x="204" y="64" width="30" height="2" fill="#5e7f91" opacity="${spotlightOn ? '0.6' : '0.1'}" />
    `;
  }
  return `
    <rect x="198" y="54" width="42" height="15" fill="${fill}" />
    <rect x="194" y="66" width="50" height="5" fill="#1d272d" />
    <rect x="200" y="56" width="38" height="2" fill="#3a4a52" />
  `;
}

function renderCam2Forest(
  car: CarEncounter | null,
  highlightZone: HighlightZone | null,
  forestClose: boolean,
  criticalTension: boolean,
  hallucination: ActiveHallucination | null,
  fuseTripped: boolean
): string {
  const hasRealEyes = Boolean(car?.forestEyes);

  // Clear, unmistakable humanoid entity behind the chain-link fence
  const entityBehindFence = hasRealEyes
    ? forestClose
      ? `
        <g class="forest-eyes is-close">
          <!-- Tall hooded/gaunt figure right up against the chain-link fence -->
          <rect x="134" y="66" width="56" height="92" fill="#091114" />
          <rect x="136" y="66" width="52" height="3" fill="#4f787a" opacity="0.55" />
          <rect x="144" y="34" width="36" height="36" fill="#0b1417" />
          <rect x="148" y="30" width="28" height="6" fill="#0b1417" />
          <rect x="146" y="34" width="32" height="2" fill="#6d9996" opacity="0.5" />
          <!-- Pale gaunt face area behind mesh -->
          <rect x="150" y="42" width="24" height="22" fill="#1e2d30" />
          <!-- Wide unmistakable glowing pale-amber eyes staring through the fence -->
          <rect x="151" y="48" width="9" height="6" fill="#ffe17d" opacity="0.5" />
          <rect x="164" y="48" width="9" height="6" fill="#ffe17d" opacity="0.5" />
          <rect x="153" y="49" width="5" height="4" fill="#fffbe6" />
          <rect x="166" y="49" width="5" height="4" fill="#fffbe6" />
          <rect x="155" y="50" width="2" height="2" fill="#0d1214" />
          <rect x="168" y="50" width="2" height="2" fill="#0d1214" />
          <!-- Arms reaching out toward the fence -->
          <rect x="120" y="72" width="16" height="14" fill="#0b1417" />
          <rect x="188" y="72" width="16" height="14" fill="#0b1417" />
        </g>
      `
      : `
        <g class="forest-eyes">
          <!-- Clear standing humanoid figure behind the perimeter fence -->
          <rect x="144" y="74" width="42" height="78" fill="#0a1215" />
          <rect x="146" y="74" width="38" height="2" fill="#4d7578" opacity="0.55" />
          <rect x="151" y="48" width="28" height="28" fill="#0c1518" />
          <rect x="154" y="45" width="22" height="5" fill="#0c1518" />
          <rect x="155" y="54" width="20" height="18" fill="#1b292c" />
          <!-- Bright staring eyes through the wire -->
          <rect x="156" y="59" width="7" height="5" fill="#ffdf70" opacity="0.48" />
          <rect x="167" y="59" width="7" height="5" fill="#ffdf70" opacity="0.48" />
          <rect x="157" y="60" width="4" height="3" fill="#fffbe3" />
          <rect x="168" y="60" width="4" height="3" fill="#fffbe3" />
          <rect x="159" y="61" width="1" height="1" fill="#0a0e10" />
          <rect x="170" y="61" width="1" height="1" fill="#0a0e10" />
          <!-- Arms holding onto fence -->
          <rect x="132" y="78" width="14" height="12" fill="#0c1518" />
          <rect x="184" y="78" width="14" height="12" fill="#0c1518" />
        </g>
      `
    : '';

  // Pale pixel fingers visibly clutching OVER the chain-link fence wire!
  const handsGrippingFence = hasRealEyes
    ? forestClose
      ? `
        <g class="fence-grip-hands">
          <!-- Left hand gripping wire mesh -->
          <rect x="116" y="71" width="11" height="15" fill="#7c8f88" />
          <rect x="118" y="73" width="2" height="11" fill="#23302f" />
          <rect x="121" y="73" width="2" height="11" fill="#23302f" />
          <rect x="124" y="73" width="2" height="11" fill="#23302f" />
          <rect x="116" y="71" width="11" height="2" fill="#b4c9c0" />
          <!-- Right hand gripping wire mesh -->
          <rect x="197" y="71" width="11" height="15" fill="#7c8f88" />
          <rect x="199" y="73" width="2" height="11" fill="#23302f" />
          <rect x="202" y="73" width="2" height="11" fill="#23302f" />
          <rect x="205" y="73" width="2" height="11" fill="#23302f" />
          <rect x="197" y="71" width="11" height="2" fill="#b4c9c0" />
        </g>
      `
      : `
        <g class="fence-grip-hands">
          <!-- Left hand gripping wire mesh -->
          <rect x="128" y="77" width="9" height="12" fill="#748780" />
          <rect x="130" y="79" width="1" height="8" fill="#1e2929" />
          <rect x="133" y="79" width="1" height="8" fill="#1e2929" />
          <rect x="128" y="77" width="9" height="2" fill="#a8bdb5" />
          <!-- Right hand gripping wire mesh -->
          <rect x="193" y="77" width="9" height="12" fill="#748780" />
          <rect x="195" y="79" width="1" height="8" fill="#1e2929" />
          <rect x="198" y="79" width="1" height="8" fill="#1e2929" />
          <rect x="193" y="77" width="9" height="2" fill="#a8bdb5" />
        </g>
      `
    : '';

  // Non-jumpscare hallucination: pale staring silhouette peeking right at the lens edge!
  const hallucinationMarkup =
    hallucination?.kind === 'cam2_stare'
      ? `
        <g class="hallucination-layer" opacity="0.86">
          <rect x="12" y="84" width="56" height="96" fill="#060a0c" />
          <rect x="20" y="62" width="40" height="34" fill="#080d10" />
          <rect x="26" y="75" width="8" height="4" fill="#e6f5ed" />
          <rect x="44" y="75" width="8" height="4" fill="#e6f5ed" />
          <rect x="29" y="76" width="2" height="2" fill="#0b1012" />
          <rect x="47" y="76" width="2" height="2" fill="#0b1012" />
          <rect x="0" y="92" width="320" height="2" fill="#8df5e4" opacity="0.4" />
        </g>
      `
      : '';

  const motionBadge = hasRealEyes
    ? `
      <rect x="10" y="156" width="${forestClose ? '164' : '150'}" height="14" fill="#5e1616" opacity="0.95" />
      <rect x="10" y="156" width="${forestClose ? '164' : '150'}" height="1" fill="#ff6666" />
      <text x="16" y="165.5" font-family="'JetBrains Mono', monospace" font-size="6.2" font-weight="800" fill="#ffe0e0">${
        forestClose ? '! КТО-ТО ДЕРЖИТСЯ ЗА СЕТКУ' : '! ОБЪЕКТ У ЗАБОРА ПЕРИМЕТРА'
      }</text>
    `
    : `
      <rect x="10" y="156" width="124" height="14" fill="#102124" opacity="0.9" />
      <rect x="10" y="156" width="124" height="1" fill="#467a80" />
      <text x="16" y="165.5" font-family="'JetBrains Mono', monospace" font-size="6.2" font-weight="700" fill="#9cd1c8">ПЕРИМЕТР: ЗАБОР ЧИСТ</text>
    `;

  const hintRing =
    highlightZone === 'forest'
      ? `<rect x="122" y="34" width="84" height="72" class="hint-ring" />`
      : '';

  const glitchOverlay =
    car?.radioStatic || (criticalTension && car?.anomalyId) || hallucination?.kind === 'cam2_stare' || fuseTripped
      ? `
        <g class="cam-glitch-bars" opacity="0.62">
          <rect x="0" y="42" width="320" height="2" fill="#ff5252" />
          <rect x="0" y="112" width="320" height="1" fill="#8df5e4" />
          ${fuseTripped ? `<rect x="0" y="0" width="320" height="180" fill="#050809" opacity="0.68" />` : ''}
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
      aria-label="Камера CAM-02 Обочина: ${hasRealEyes ? 'у забора стоит фигура, держится руками за сетку и смотрит в камеру' : 'периметр за забором пуст'}"
    >
      <defs>
        <pattern id="chainLinkMesh" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 8 L8 0 L16 8 L8 16 Z" fill="none" stroke="#395252" stroke-width="1" opacity="0.65" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="320" height="180" fill="#102e28" opacity="0.22" />

      <!-- Entity standing behind the perimeter chain-link fence -->
      ${entityBehindFence}

      <!-- Foreground steel perimeter chain-link fence -->
      <g class="perimeter-fence">
        <!-- Top barbed wire strands -->
        <line x1="0" y1="22" x2="320" y2="22" stroke="#4f6969" stroke-width="1" />
        <line x1="0" y1="28" x2="320" y2="28" stroke="#3a5252" stroke-width="1" />
        <!-- Mesh wall -->
        <rect x="0" y="30" width="320" height="128" fill="url(#chainLinkMesh)" />
        <!-- Steel horizontal rails -->
        <rect x="0" y="30" width="320" height="3" fill="#233033" />
        <rect x="0" y="30" width="320" height="1" fill="#5e7a7a" />
        <rect x="0" y="106" width="320" height="2" fill="#233033" opacity="0.7" />
        <!-- Vertical steel fence posts -->
        <rect x="74" y="18" width="6" height="142" fill="#1e292c" />
        <rect x="75" y="18" width="2" height="142" fill="#4e6669" opacity="0.6" />
        <rect x="242" y="18" width="6" height="142" fill="#1e292c" />
        <rect x="243" y="18" width="2" height="142" fill="#4e6669" opacity="0.6" />
      </g>

      <!-- Entity hands wrapped OVER the fence wire! -->
      ${handsGrippingFence}

      ${hallucinationMarkup}
      ${hintRing}
      ${motionBadge}
      ${glitchOverlay}
    </svg>
  `;
}

function renderCam3CabinZoom(
  car: CarEncounter | null,
  spotlightOn: boolean,
  highlightZone: HighlightZone | null
): string {
  if (!car) {
    return `
      <svg
        class="scene-svg"
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMax meet"
        shape-rendering="crispEdges"
        role="img"
        aria-label="Камера CAM-03 Салон: нет автомобиля на линии осмотра"
      >
        <rect x="0" y="0" width="320" height="180" fill="#0d1518" />
        <rect x="34" y="34" width="252" height="112" fill="#121e22" stroke="#2c444a" stroke-width="2" />
        <text x="160" y="88" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="800" fill="#7aa6a0">НЕТ ОБЪЕКТА В ЗОНЕ ЗУМА</text>
        <text x="160" y="102" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6.2" fill="#527572">ВЫЗОВИТЕ АВТОМОБИЛЬ НА CAM-01</text>
      </svg>
    `;
  }

  const { hex, accentHex } = car.vehicle;
  const d = car.driver;
  const op = spotlightOn ? '1' : '0.16';

  let driverPortrait = '';
  if (car.driverState === 'normal') {
    driverPortrait = `
      <g opacity="${op}">
        <rect x="182" y="106" width="74" height="38" fill="${spotlightOn ? d.coatHex : '#12181c'}" />
        <rect x="190" y="98" width="58" height="12" fill="${spotlightOn ? d.coatHex : '#172026'}" />
        ${spotlightOn ? `<rect x="190" y="98" width="58" height="2" fill="#6f8b96" />` : ''}
        <rect x="206" y="102" width="26" height="14" fill="${spotlightOn ? d.collarHex : '#182126'}" />
        <rect x="212" y="106" width="14" height="18" fill="#1e262b" />
        <rect x="202" y="66" width="34" height="34" fill="${spotlightOn ? d.skinHex : '#161f24'}" />
        <rect x="206" y="98" width="26" height="6" fill="${spotlightOn ? d.skinHex : '#161f24'}" />
        ${renderZoomDriverHat(d, spotlightOn)}
        ${
          spotlightOn
            ? `
               ${
                 car.blinklessStare
                   ? `<g class="driver-eyes-blinkless">
                        <rect x="205" y="76" width="11" height="8" fill="#f7fff8" />
                        <rect x="222" y="76" width="11" height="8" fill="#f7fff8" />
                        <rect x="208" y="78" width="5" height="5" fill="#090c0e" />
                        <rect x="225" y="78" width="5" height="5" fill="#090c0e" />
                        <rect x="209" y="79" width="1" height="1" fill="#ffffff" />
                        <rect x="226" y="79" width="1" height="1" fill="#ffffff" />
                        ${
                          d.hasGlasses
                            ? `<rect x="204" y="75" width="13" height="10" fill="none" stroke="#131e22" stroke-width="1.2" />
                               <rect x="221" y="75" width="13" height="10" fill="none" stroke="#131e22" stroke-width="1.2" />
                               <rect x="217" y="79" width="4" height="2" fill="#131e22" />`
                            : ''
                        }
                      </g>`
                   : d.hasGlasses
                     ? `<g class="driver-eyes-blink">
                          <rect x="204" y="77" width="13" height="9" fill="#131e22" />
                          <rect x="221" y="77" width="13" height="9" fill="#131e22" />
                          <rect x="217" y="80" width="4" height="2" fill="#131e22" />
                          <rect x="206" y="79" width="9" height="5" fill="#9bc7c2" opacity="0.72" />
                          <rect x="223" y="79" width="9" height="5" fill="#9bc7c2" opacity="0.72" />
                          <rect x="209" y="81" width="3" height="2" fill="#12181b" />
                          <rect x="226" y="81" width="3" height="2" fill="#12181b" />
                        </g>`
                     : `<g class="driver-eyes-blink">
                          <rect x="207" y="77" width="8" height="2" fill="#1b2226" />
                          <rect x="223" y="77" width="8" height="2" fill="#1b2226" />
                          <rect x="209" y="80" width="4" height="3" fill="#e9f2ea" />
                          <rect x="210" y="81" width="2" height="2" fill="#161b1e" />
                          <rect x="225" y="80" width="4" height="3" fill="#e9f2ea" />
                          <rect x="226" y="81" width="2" height="2" fill="#161b1e" />
                        </g>`
               }
               <rect x="218" y="84" width="2" height="6" fill="#5e665c" />
               ${
                 d.facialHair === 'beard'
                   ? `<rect x="202" y="91" width="34" height="11" fill="#2c241d" />
                      <rect x="208" y="100" width="22" height="5" fill="#2c241d" />
                      <rect x="213" y="93" width="12" height="2" fill="#4f4338" />`
                   : d.facialHair === 'mustache'
                     ? `<rect x="210" y="89" width="18" height="4" fill="#3a332b" />
                        <rect x="213" y="94" width="12" height="2" fill="#463f38" />`
                     : `<rect x="213" y="93" width="12" height="2" fill="#3b423c" />`
               }`
            : ''
        }
      </g>
    `;
  } else if (car.driverState === 'empty') {
    driverPortrait = `
      <g opacity="${spotlightOn ? '1' : '0.1'}">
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
      <rect x="78" y="156" width="164" height="14" fill="#172c2a" opacity="0.9" />
      <rect x="78" y="156" width="164" height="1" fill="#66c9be" />
      <text x="160" y="165.5" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6" font-weight="800" fill="#b8f2e6">ИК-ЗУМ · ${d.roleLabel.toUpperCase()}</text>
    `;

  const mirrorReflectionSvg =
    car.wrongMirrorReflection && spotlightOn
      ? `
        <g class="mirror-wrong-reflection">
          <rect x="136" y="31" width="48" height="14" fill="#0d1417" stroke="#ff6659" stroke-width="1" />
          <rect x="138" y="33" width="44" height="10" fill="#182226" />
          <!-- Pale smiling/staring reflection that does not match the driver -->
          <rect x="150" y="33" width="20" height="10" fill="#d9e6dc" />
          <rect x="153" y="36" width="5" height="3" fill="#090d10" />
          <rect x="162" y="36" width="5" height="3" fill="#090d10" />
          <rect x="155" y="37" width="2" height="1" fill="#ffffff" />
          <rect x="164" y="37" width="2" height="1" fill="#ffffff" />
          <rect x="155" y="41" width="10" height="1" fill="#1b2226" />
        </g>
      `
      : `
        <g class="mirror-normal">
          <rect x="138" y="32" width="44" height="11" fill="#0d1418" />
          <rect x="140" y="34" width="40" height="7" fill="${spotlightOn ? '#243c44' : '#121e24'}" />
          <rect x="142" y="35" width="12" height="2" fill="#8dc4cc" opacity="0.22" />
        </g>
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
      aria-label="Камера CAM-03 Салон: крупный план лобового стекла и кабины${car.wrongMirrorReflection && spotlightOn ? ', в зеркале заднего вида чужое отражение' : ''}"
    >
      <rect x="0" y="0" width="320" height="180" fill="${accentHex}" />
      <rect x="14" y="12" width="292" height="156" fill="${hex}" />
      <rect x="14" y="12" width="292" height="4" fill="#8bbdc7" opacity="0.28" />
      <rect x="28" y="24" width="264" height="126" fill="#0b1114" />
      <rect x="32" y="28" width="256" height="118" fill="${spotlightOn ? '#38545c' : '#0e1b21'}" />
      <rect x="157" y="28" width="6" height="6" fill="#0e1418" />
      ${mirrorReflectionSvg}
      ${backSeatPassenger}
      ${driverPortrait}
      <rect x="32" y="138" width="256" height="8" fill="#0a0f12" />
      <rect x="192" y="124" width="54" height="5" fill="${spotlightOn ? '#7e97a1' : '#1e282e'}" />
      <rect x="188" y="128" width="6" height="14" fill="${spotlightOn ? '#7e97a1' : '#1e282e'}" />
      <rect x="244" y="128" width="6" height="14" fill="${spotlightOn ? '#7e97a1' : '#1e282e'}" />
      <rect x="214" y="129" width="10" height="11" fill="${spotlightOn ? '#506269' : '#172024'}" />
      ${largeHandprint}
      <rect x="44" y="36" width="18" height="4" fill="#a8e0e6" opacity="0.18" />
      <rect x="40" y="42" width="12" height="3" fill="#a8e0e6" opacity="0.14" />
      <rect x="52" y="140" width="90" height="3" fill="#090e10" />
      <rect x="176" y="140" width="90" height="3" fill="#090e10" />
      ${spotlightOn ? `<rect x="32" y="28" width="256" height="118" fill="#fff5cc" opacity="0.1" />` : ''}
      ${hintRing}
      ${statusTag}
    </svg>
  `;
}

function renderSideProfileCar(
  x: number,
  y: number,
  scale: number,
  type: VehicleType,
  hex: string,
  accentHex: string,
  headlightsOn: boolean,
  plateTag?: string
): string {
  const s = scale.toFixed(2);
  let bodySvg = '';
  if (type === 'ambulance') {
    bodySvg = `
      <rect x="0" y="6" width="56" height="24" fill="${hex}" />
      <rect x="26" y="3" width="8" height="3" fill="#ff4747" />
      <rect x="0" y="18" width="56" height="3" fill="#b32e2e" />
      <rect x="38" y="9" width="14" height="8" fill="#13262e" />
      <rect x="14" y="10" width="8" height="6" fill="#d9e0dc" />
      <rect x="17" y="11" width="2" height="4" fill="#c93232" />
      <rect x="15" y="12" width="6" height="2" fill="#c93232" />
    `;
  } else if (type === 'truck') {
    bodySvg = `
      <rect x="0" y="3" width="34" height="25" fill="${accentHex}" />
      <rect x="35" y="9" width="14" height="19" fill="${hex}" />
      <rect x="39" y="11" width="9" height="7" fill="#13262e" />
      <rect x="48" y="16" width="10" height="12" fill="${hex}" />
    `;
  } else if (type === 'volga') {
    bodySvg = `
      <rect x="-2" y="17" width="60" height="13" fill="${hex}" />
      <rect x="13" y="8" width="29" height="10" fill="${hex}" />
      <rect x="16" y="10" width="10" height="7" fill="#13262e" />
      <rect x="29" y="10" width="11" height="7" fill="#13262e" />
      <rect x="0" y="21" width="56" height="1" fill="#a2b4bc" opacity="0.6" />
    `;
  } else if (type === 'utility') {
    bodySvg = `
      <rect x="0" y="7" width="56" height="23" fill="${hex}" />
      <rect x="6" y="4" width="38" height="3" fill="#4f6169" />
      <rect x="28" y="3" width="6" height="3" fill="#f0a830" />
      <rect x="38" y="10" width="14" height="8" fill="#13262e" />
      <rect x="0" y="21" width="56" height="3" fill="#d99b26" />
    `;
  } else if (type === 'van') {
    bodySvg = `
      <rect x="0" y="6" width="56" height="24" fill="${hex}" />
      <rect x="1" y="5" width="54" height="2" fill="${accentHex}" />
      <rect x="38" y="9" width="14" height="10" fill="#13262e" />
      <rect x="6" y="10" width="28" height="8" fill="${accentHex}" opacity="0.65" />
    `;
  } else if (type === 'suv') {
    bodySvg = `
      <rect x="0" y="16" width="56" height="14" fill="${hex}" />
      <rect x="10" y="6" width="34" height="11" fill="${hex}" />
      <rect x="13" y="8" width="12" height="8" fill="#13262e" />
      <rect x="28" y="8" width="13" height="8" fill="#13262e" />
      <rect x="12" y="5" width="30" height="1" fill="#4f6670" />
    `;
  } else if (type === 'pickup') {
    bodySvg = `
      <rect x="0" y="16" width="58" height="14" fill="${hex}" />
      <rect x="24" y="7" width="20" height="10" fill="${hex}" />
      <rect x="27" y="9" width="14" height="7" fill="#13262e" />
      <rect x="2" y="14" width="20" height="2" fill="${accentHex}" />
    `;
  } else {
    bodySvg = `
      <rect x="0" y="17" width="56" height="13" fill="${hex}" />
      <rect x="13" y="8" width="28" height="10" fill="${hex}" />
      <rect x="16" y="10" width="10" height="7" fill="#13262e" />
      <rect x="28" y="10" width="11" height="7" fill="#13262e" />
    `;
  }

  const headBeam = headlightsOn
    ? `
      <polygon points="56,20 82,13 82,31 56,26" fill="#ffe18c" opacity="0.16" />
      <rect x="54" y="20" width="3" height="5" fill="#fff7d1" />
    `
    : `<rect x="54" y="20" width="3" height="5" fill="#202a2e" />`;

  const plateCallout = plateTag
    ? `
      <rect x="12" y="-11" width="38" height="9" fill="#0d1316" stroke="#85a6a0" stroke-width="0.8" />
      <rect x="13" y="-10" width="36" height="7" fill="#ede6d5" />
      <text x="31" y="-4.5" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="4.8" font-weight="800" fill="#121619">${plateTag}</text>
    `
    : '';

  return `
    <g transform="translate(${x} ${y}) scale(${s})">
      <rect x="-2" y="30" width="62" height="4" fill="#04080a" opacity="0.65" />
      ${bodySvg}
      <!-- Dark outline trim & bumper -->
      <rect x="0" y="28" width="57" height="2" fill="#141a1e" />
      <!-- Red brake/tail light -->
      <rect x="0" y="20" width="2" height="5" fill="#ff4747" />
      <rect x="-3" y="19" width="3" height="7" fill="#ff3838" opacity="0.3" />
      <!-- Front headlights -->
      ${headBeam}
      <!-- Wheels -->
      <rect x="8" y="25" width="10" height="8" fill="#0d1114" />
      <rect x="11" y="27" width="4" height="4" fill="#526269" />
      <rect x="40" y="25" width="10" height="8" fill="#0d1114" />
      <rect x="43" y="27" width="4" height="4" fill="#526269" />
      ${plateCallout}
    </g>
  `;
}

function renderCam4Queue(
  currentCar: CarEncounter | null,
  upcomingCars: CarEncounter[],
  remainingQueueCount: number,
  mode: GameMode,
  hallucination: ActiveHallucination | null,
  highlightZone: HighlightZone | null,
  fuseTripped: boolean
): string {
  // Side-angle highway view: cars lined up left-to-right waiting toward KPP-9 on the right
  const previewList: Array<{
    type: VehicleType;
    hex: string;
    accentHex: string;
    headlightsOn: boolean;
    plate?: string;
  }> =
    mode === 'endless'
      ? [
          { type: 'volga', hex: '#28333b', accentHex: '#182026', headlightsOn: true },
          { type: 'ambulance', hex: '#747f86', accentHex: '#525b61', headlightsOn: true },
          { type: 'truck', hex: '#2f4b44', accentHex: '#1f332e', headlightsOn: true },
          { type: 'utility', hex: '#384c5e', accentHex: '#253442', headlightsOn: true }
        ]
      : upcomingCars.slice(0, 4).map((c, idx) => ({
          type: c.vehicle.type,
          hex: c.vehicle.hex,
          accentHex: c.vehicle.accentHex,
          headlightsOn: c.headlightsOn,
          // Show exact error-free license plate tag on the lead waiting vehicle!
          plate: idx === 0 ? c.plate : undefined
        }));

  // Draw cars from left (farthest back in queue) to right (closest to KPP-9 checkpoint)
  const slots = [
    { x: 222, y: 102, scale: 1.05 }, // 1st waiting (closest to KPP-9)
    { x: 146, y: 103, scale: 0.96 }, // 2nd
    { x: 76, y: 104, scale: 0.88 },  // 3rd
    { x: 14, y: 106, scale: 0.8 }    // 4th
  ];

  const queueCarsMarkup = previewList
    .map((item, idx) => {
      const slot = slots[idx];
      if (!slot) return '';
      return renderSideProfileCar(
        slot.x,
        slot.y,
        slot.scale,
        item.type,
        item.hex,
        item.accentHex,
        item.headlightsOn,
        item.plate
      );
    })
    .reverse()
    .join('');

  const isGhostSkip = Boolean(currentCar?.queueGhostSkip);

  // Entry loop sensor badge at top-left so player can cross-check whether the current car actually entered from highway
  const entrySensorSvg = currentCar
    ? isGhostSkip
      ? `
        <g class="queue-ghost-alert">
          <rect x="10" y="14" width="186" height="16" fill="#4f1212" opacity="0.96" stroke="#ff5e52" stroke-width="1" />
          <text x="16" y="24.5" font-family="'JetBrains Mono', monospace" font-size="6" font-weight="800" fill="#ffe1de">ДАТЧИК ВЪЕЗДА: ПУСТО · МИМО ОЧЕРЕДИ</text>
          <!-- Faint static silhouette blinking near checkpoint edge -->
          <rect x="278" y="108" width="38" height="22" fill="#8df5e4" opacity="0.16" />
          <rect x="276" y="114" width="42" height="2" fill="#ff5e52" opacity="0.55" />
          <rect x="276" y="122" width="42" height="1" fill="#8df5e4" opacity="0.65" />
        </g>
      `
      : `
        <g class="queue-sensor-ok">
          <rect x="10" y="14" width="154" height="15" fill="#102124" opacity="0.92" stroke="#468085" stroke-width="0.8" />
          <text x="16" y="24" font-family="'JetBrains Mono', monospace" font-size="5.8" font-weight="700" fill="#9fe0d6">ДАТЧИК ВЪЕЗДА: ${currentCar.plate} OK</text>
        </g>
      `
    : '';

  const hintRing =
    highlightZone === 'queue'
      ? `<rect x="8" y="12" width="192" height="20" class="hint-ring" />`
      : '';

  // Eerie non-jumpscare hallucination: tall dark figure standing right in front of CAM-04 lens staring straight at you!
  const watcherSvg =
    hallucination?.kind === 'cam4_watcher'
      ? `
        <g class="hallucination-layer">
          <rect x="116" y="72" width="88" height="108" fill="#06090b" opacity="0.96" />
          <rect x="132" y="34" width="56" height="48" fill="#090e11" />
          <rect x="136" y="30" width="48" height="8" fill="#090e11" />
          <rect x="142" y="52" width="12" height="5" fill="#e8f3ec" />
          <rect x="166" y="52" width="12" height="5" fill="#e8f3ec" />
          <rect x="147" y="53" width="3" height="3" fill="#070a0c" />
          <rect x="171" y="53" width="3" height="3" fill="#070a0c" />
          <rect x="0" y="64" width="320" height="2" fill="#8df5e4" opacity="0.45" />
          <rect x="0" y="128" width="320" height="1" fill="#ff5c5c" opacity="0.5" />
        </g>
      `
      : '';

  const queueText =
    mode === 'endless'
      ? 'ОЧЕРЕДЬ НА ШОССЕ: БЕСКОНЕЧНЫЙ ПОТОК'
      : remainingQueueCount === 0
        ? 'ОЧЕРЕДЬ ПУСТА · ПОСЛЕДНЯЯ МАШИНА У ПОСТА'
        : `В ОЧЕРЕДИ: ${remainingQueueCount} АВТО${
            previewList[0]?.plate ? ` · СЛЕДУЮЩАЯ: ${previewList[0].plate}` : ''
          }`;

  return `
    <svg
      class="scene-svg"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax meet"
      shape-rendering="crispEdges"
      role="img"
      aria-label="Камера CAM-04 Очередь: ${queueText}${isGhostSkip ? '. Датчик въезда пуст, машина не проходила очередь' : ''}"
    >
      <!-- Night sky & pine forest horizon -->
      <rect x="0" y="0" width="320" height="92" fill="#0b181d" />
      <rect x="0" y="54" width="320" height="38" fill="#102226" />
      <!-- Distant jagged pine silhouettes -->
      <polygon points="0,84 18,52 34,84 52,48 70,84 94,56 116,84 138,44 160,84 186,54 208,84 232,46 254,84 280,52 304,84 320,62 320,96 0,96" fill="#081316" />
      <!-- Highway sodium lamp posts casting warm light cones -->
      <g>
        <rect x="86" y="28" width="3" height="68" fill="#263338" />
        <rect x="86" y="28" width="14" height="3" fill="#263338" />
        <rect x="96" y="31" width="5" height="2" fill="#ffe082" />
        <polygon points="98,33 56,142 140,142" fill="#ffd970" opacity="0.1" />
        <rect x="246" y="28" width="3" height="68" fill="#263338" />
        <rect x="234" y="28" width="14" height="3" fill="#263338" />
        <rect x="234" y="31" width="5" height="2" fill="#ffe082" />
        <polygon points="236,33 192,142 282,142" fill="#ffd970" opacity="0.12" />
      </g>
      <!-- Roadside metal guardrail -->
      <rect x="0" y="94" width="320" height="4" fill="#324147" />
      <rect x="0" y="94" width="320" height="1" fill="#637b85" />
      <!-- Wet highway asphalt -->
      <rect x="0" y="98" width="320" height="82" fill="#131c20" />
      <rect x="0" y="138" width="320" height="2" fill="#25343b" />
      <!-- Dashed amber road markings -->
      <rect x="14" y="146" width="24" height="2" fill="#c99a3a" opacity="0.55" />
      <rect x="64" y="146" width="24" height="2" fill="#c99a3a" opacity="0.55" />
      <rect x="114" y="146" width="24" height="2" fill="#c99a3a" opacity="0.55" />
      <rect x="164" y="146" width="24" height="2" fill="#c99a3a" opacity="0.55" />
      <rect x="214" y="146" width="24" height="2" fill="#c99a3a" opacity="0.55" />
      <rect x="264" y="146" width="24" height="2" fill="#c99a3a" opacity="0.55" />
      <!-- Right-side KPP-9 direction signpost -->
      <rect x="296" y="72" width="3" height="34" fill="#2c383d" />
      <rect x="282" y="62" width="32" height="12" fill="#182226" stroke="#648085" stroke-width="1" />
      <text x="298" y="70" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="5.2" font-weight="800" fill="#ffd27a">КПП-9 →</text>

      <!-- Real side-profile queued cars in actual colors & body types! -->
      ${queueCarsMarkup}
      ${entrySensorSvg}
      ${hintRing}

      ${watcherSvg}
      ${fuseTripped ? `<rect x="0" y="0" width="320" height="180" fill="#050809" opacity="0.68" />` : ''}

      <!-- Bottom queue status bar -->
      <rect x="10" y="156" width="276" height="14" fill="#0e1a1e" opacity="0.94" />
      <rect x="10" y="156" width="276" height="1" fill="#5aa19a" />
      <text x="16" y="165.5" font-family="'JetBrains Mono', monospace" font-size="6" font-weight="800" fill="#c6f0e8">${queueText}</text>
    </svg>
  `;
}

function renderCam00BoothOutside(lucidity: number, fuseTripped: boolean): string {
  const showWatcher = lucidity <= 70;
  return `
    <svg
      class="scene-svg cam00-svg"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax meet"
      shape-rendering="crispEdges"
      role="img"
      aria-label="Секретная камера CAM-00: вид снаружи на будку КПП-9 и твоё окно"
    >
      <!-- Cold monochrome surveillance night sky -->
      <rect x="0" y="0" width="320" height="180" fill="#090f12" />
      <polygon points="0,98 24,52 48,98 78,44 106,98 228,98 256,48 282,98 304,58 320,98 320,118 0,118" fill="#060b0d" />
      <rect x="0" y="118" width="320" height="62" fill="#10181b" />

      <!-- Guard booth KPP-9 exterior viewed from across the yard -->
      <g class="kpp-booth-exterior">
        <rect x="86" y="42" width="148" height="92" fill="#1d2629" stroke="#0c1114" stroke-width="2" />
        <!-- Roof overhang & antenna -->
        <rect x="78" y="36" width="164" height="8" fill="#2a3538" />
        <rect x="218" y="12" width="2" height="24" fill="#637b80" />
        <rect x="217" y="11" width="4" height="2" fill="#ff5447" />
        <!-- Signboard KPP-9 -->
        <rect x="132" y="46" width="56" height="11" fill="#0e1417" stroke="#536d73" stroke-width="1" />
        <text x="160" y="54" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="6.4" font-weight="800" fill="#e5d8b8">КПП-9</text>

        <!-- Glowing booth window showing YOUR OWN silhouette sitting at the CRT desk! -->
        <rect x="100" y="64" width="76" height="44" fill="#0c1114" />
        <rect x="103" y="67" width="70" height="38" fill="${fuseTripped ? '#182124' : '#3a3424'}" />
        <!-- CRT monitor cyan glow inside booth -->
        <rect x="109" y="84" width="18" height="13" fill="${fuseTripped ? '#0d1417' : '#3ba89e'}" opacity="0.72" />
        <!-- Guard silhouette (you!) sitting in profile looking at screen -->
        <rect x="140" y="76" width="14" height="14" fill="#0b0f12" />
        <rect x="134" y="90" width="26" height="15" fill="#0b0f12" />
        <!-- Window frame mullions -->
        <rect x="137" y="67" width="2" height="38" fill="#151d20" />
        <rect x="103" y="85" width="70" height="2" fill="#151d20" />

        <!-- Armored steel booth door with peephole on the right -->
        <rect x="188" y="64" width="34" height="68" fill="#263136" stroke="#0d1316" stroke-width="1.5" />
        <rect x="203" y="82" width="4" height="4" fill="#0b1012" stroke="#769196" stroke-width="0.8" />
        <rect x="192" y="98" width="6" height="2" fill="#899ea3" />
      </g>

      ${
        showWatcher
          ? `
        <!-- Tall dark silhouette standing right beside your window looking inside -->
        <g class="cam00-watcher" opacity="0.9">
          <rect x="64" y="62" width="22" height="72" fill="#05080a" />
          <rect x="68" y="46" width="14" height="18" fill="#05080a" />
          <rect x="76" y="53" width="3" height="2" fill="#eaf5ee" />
          <rect x="0" y="74" width="320" height="2" fill="#8df5e4" opacity="0.35" />
        </g>
      `
          : ''
      }

      <rect x="10" y="154" width="234" height="15" fill="#1a0d10" opacity="0.94" stroke="#a63c3c" stroke-width="1" />
      <text x="16" y="164" font-family="'JetBrains Mono', monospace" font-size="5.8" font-weight="800" fill="#f5c6c0">
        CAM-00 · ВНЕШНИЙ ОБЗОР БУДКИ · ЯСНОСТЬ ${lucidity}%
      </text>
      ${fuseTripped ? `<rect x="0" y="0" width="320" height="180" fill="#050809" opacity="0.68" />` : ''}
    </svg>
  `;
}

export function renderCheckpointScene(options: SceneRenderOptions): string {
  const {
    car,
    upcomingCars,
    camera,
    mode,
    shiftPhase,
    remainingQueueCount,
    spotlightOn,
    fuseTripped = false,
    feedback,
    highlightZone,
    forestClose = false,
    criticalTension = false,
    hallucination = null,
    weatherBiome = 'rain',
    lucidity = 100
  } = options;

  if (camera === 'cam00') {
    return renderCam00BoothOutside(lucidity, fuseTripped);
  }
  if (camera === 'cam2') {
    return renderCam2Forest(
      car,
      highlightZone,
      forestClose,
      criticalTension,
      hallucination,
      fuseTripped
    );
  }
  if (camera === 'cam3') {
    return renderCam3CabinZoom(car, spotlightOn, highlightZone);
  }
  if (camera === 'cam4') {
    return renderCam4Queue(
      car,
      upcomingCars,
      remainingQueueCount,
      mode,
      hallucination,
      highlightZone,
      fuseTripped
    );
  }

  const isBarrierOpen =
    feedback?.actionAnimation === 'barrier_up' || shiftPhase === 'departing_allow';
  const isRejected =
    feedback?.actionAnimation === 'gate_close' || shiftPhase === 'departing_deny';
  const vehicleMotionClass =
    shiftPhase === 'arriving'
      ? 'is-arriving'
      : isBarrierOpen
        ? 'is-passing'
        : shiftPhase === 'departing_deny'
          ? 'is-reversing'
          : '';

  const boothShadowHallucination =
    hallucination?.kind === 'cam1_booth_shadow'
      ? `
        <g class="hallucination-layer">
          <!-- Dark watching silhouette inside the right abandoned guard hut window -->
          <rect x="262" y="88" width="12" height="16" fill="#06090b" opacity="0.92" />
          <rect x="265" y="92" width="2" height="2" fill="#e8f5ec" />
          <rect x="270" y="92" width="2" height="2" fill="#e8f5ec" />
        </g>
      `
      : '';

  let vehicleBlock = '';
  let wetReflectionsSvg = '';
  let forestEyesSvg = '';
  let spotlightBeamSvg = '';
  let zoneHighlightSvg = '';
  let glitchOverlaySvg = '';
  const radioClasses = ['radio-unit'];
  const isRadioStatic = Boolean(car?.radioStatic);

  if (car) {
    const isTallCab =
      car.vehicle.type === 'van' ||
      car.vehicle.type === 'ambulance' ||
      car.vehicle.type === 'utility' ||
      car.vehicle.type === 'truck';
    const windshieldY = isTallCab ? 72 : 77;
    const windshieldH = isTallCab ? 27 : 23;

    if (car.headlightsOn) {
      wetReflectionsSvg = `
        <g class="wet-reflections">
          <polygon points="107,114 62,162 134,162" fill="#ffe194" opacity="0.14" />
          <polygon points="213,114 186,162 258,162" fill="#ffe194" opacity="0.14" />
          <rect x="92" y="146" width="28" height="4" fill="#ffd97a" opacity="0.22" />
          <rect x="98" y="152" width="18" height="2" fill="#ffe8a8" opacity="0.26" />
          <rect x="200" y="146" width="28" height="4" fill="#ffd97a" opacity="0.22" />
          <rect x="204" y="152" width="18" height="2" fill="#ffe8a8" opacity="0.26" />
        </g>
      `;
    }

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

    if (car.forestEyes) {
      forestEyesSvg = `
        <g class="forest-eyes">
          <rect x="74" y="92" width="4" height="4" fill="#ffd970" opacity="0.32" />
          <rect x="81" y="92" width="4" height="4" fill="#ffd970" opacity="0.32" />
          <rect x="75" y="93" width="2" height="2" fill="#fff8d4" />
          <rect x="82" y="93" width="2" height="2" fill="#fff8d4" />
        </g>
      `;
    }

    if (spotlightOn) {
      spotlightBeamSvg = `
        <g class="spotlight-beam">
          <rect x="108" y="68" width="104" height="46" fill="#dff8f2" opacity="0.14" />
          <rect x="114" y="74" width="92" height="32" fill="#fff5cc" opacity="0.14" />
        </g>
      `;
    }

    if (car.radioStatic) radioClasses.push('is-static');
    if (highlightZone === 'radio') radioClasses.push('is-highlighted');

    zoneHighlightSvg =
      highlightZone === 'forest'
        ? `<rect x="68" y="84" width="24" height="20" class="hint-ring" />`
        : highlightZone === 'windshield'
          ? `<rect x="110" y="${windshieldY - 2}" width="100" height="${windshieldH + 4}" class="hint-ring" />`
          : highlightZone === 'scene'
            ? `<rect x="92" y="102" width="136" height="28" class="hint-ring" />`
            : '';

    if (car.cameraFeedLoop) {
      glitchOverlaySvg = `
        <g class="cam-loop-overlay">
          <rect x="0" y="28" width="320" height="3" fill="#b8fff4" opacity="0.28" />
          <rect x="0" y="31" width="320" height="1" fill="#ff5252" opacity="0.55" />
          <rect x="0" y="136" width="320" height="2" fill="#8df5e4" opacity="0.4" />
          <rect x="10" y="141" width="106" height="13" fill="#2a1111" opacity="0.92" stroke="#ff5e52" stroke-width="0.8" />
          <text x="15" y="149.8" font-family="'JetBrains Mono', monospace" font-size="5.6" font-weight="800" fill="#ffd4cf">ПОВТОР КАДРА · ЦИКЛ</text>
        </g>
      `;
    } else if (car.radioStatic || (criticalTension && car.anomalyId) || hallucination?.kind === 'cam1_booth_shadow') {
      glitchOverlaySvg = `
        <g class="cam-glitch-bars" opacity="0.58">
          <rect x="0" y="34" width="320" height="2" fill="#ff5252" />
          <rect x="0" y="96" width="320" height="1" fill="#8df5e4" />
          <rect x="0" y="132" width="320" height="2" fill="#ff5252" opacity="0.7" />
        </g>
      `;
    }

    const dryWeatherOverlay = car.wrongWeatherCar
      ? `
        <g class="car-dry-sheen">
          <rect x="116" y="${windshieldY + 1}" width="26" height="2" fill="#ffffff" opacity="0.55" />
          <rect x="180" y="${windshieldY + 3}" width="18" height="2" fill="#e8fbff" opacity="0.45" />
          <rect x="104" y="100" width="22" height="2" fill="#ffffff" opacity="0.52" />
          <rect x="194" y="100" width="22" height="2" fill="#ffffff" opacity="0.52" />
        </g>
      `
      : '';

    vehicleBlock = `
      <rect x="92" y="135" width="136" height="8" fill="#040709" opacity="0.72" />
      <rect x="98" y="133" width="124" height="10" fill="#040709" opacity="0.52" />
      ${wetReflectionsSvg}

      <g class="vehicle-group ${vehicleMotionClass}">
        ${renderPixelVehicle(car, weatherBiome)}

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
        ${dryWeatherOverlay}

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
    `;
  }

  return `
    <svg
      class="scene-svg"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax meet"
      shape-rendering="crispEdges"
      role="img"
      aria-label="${
        car
          ? `Камера CAM-01 Въезд КПП-9: автомобиль ${car.vehicle.typeLabel} ${car.vehicle.colorLabel}, номер ${car.plate}`
          : 'Камера CAM-01 Въезд КПП-9: дорога перед шлагбаумом пуста'
      }"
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
      ${boothShadowHallucination}
      ${vehicleBlock}
      ${spotlightBeamSvg}

      <!-- Foreground Pixel Barrier -->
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
          fill="${isRadioStatic ? '#ff3838' : '#3ee07a'}"
        />
        <text
          x="43"
          y="21"
          text-anchor="middle"
          font-family="'JetBrains Mono', monospace"
          font-size="4.4"
          font-weight="800"
          fill="${isRadioStatic ? '#ff9a9a' : '#a8bdad'}"
        >${isRadioStatic ? 'ПОМЕХИ' : 'РАЦИЯ'}</text>
        ${
          isRadioStatic
            ? `<rect class="radio-wave" x="-5" y="8" width="2" height="10" fill="#ff4747" />
               <rect class="radio-wave" x="-9" y="5" width="2" height="16" fill="#ff4747" />`
            : ''
        }
      </g>

      ${
        isRejected
          ? `
        <g class="reject-strobe-sign">
          <rect x="88" y="34" width="144" height="22" fill="#3b0c0c" opacity="0.94" stroke="#ff4a4a" stroke-width="2" />
          <rect x="92" y="38" width="10" height="14" fill="#ff3b3b" />
          <rect x="218" y="38" width="10" height="14" fill="#ff3b3b" />
          <text x="160" y="48.5" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8.2" font-weight="800" fill="#ffe6e6">СТОП · РАЗВОРОТ</text>
          <rect x="0" y="0" width="320" height="180" fill="#ff2a2a" opacity="0.1" />
        </g>
      `
          : ''
      }
      ${
        fuseTripped
          ? `
        <g class="fuse-blackout-layer">
          <rect x="0" y="0" width="320" height="180" fill="#06090b" opacity="0.72" />
          <rect x="0" y="64" width="320" height="3" fill="#ffae42" opacity="0.45" />
          <rect x="0" y="102" width="320" height="2" fill="#ff5252" opacity="0.4" />
          <rect x="52" y="74" width="216" height="30" fill="#17120c" stroke="#f0a848" stroke-width="1.5" />
          <text x="160" y="87" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="7.2" font-weight="800" fill="#ffd97a">ПОТЕРЯ ПИТАНИЯ КАМЕР</text>
          <text x="160" y="98" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="5.6" fill="#e0c79b">ВЕРНИТЕСЬ К СТОЛУ И ВКЛЮЧИТЕ ЭЛЕКТРОЩИТОК</text>
        </g>
      `
          : ''
      }
      ${glitchOverlaySvg}
    </svg>
  `;
}
