import anomaliesJson from '../config/anomalies.json';
import biomesJson from '../config/biomes.json';
import corkboardJson from '../config/corkboard.json';
import dialogueJson from '../config/dialogue.json';
import directivesJson from '../config/directives.json';
import nightsJson from '../config/nights.json';
import storyJson from '../config/story.json';
import upgradesJson from '../config/upgrades.json';
import type {
  AnomalyConfig,
  AnomalyId,
  BiomeConfig,
  CarEncounter,
  ConsumableConfig,
  CorkboardConfig,
  DailyModifierId,
  DailyShiftMeta,
  DialogueConfig,
  DirectiveConfig,
  DriverAppearance,
  NightConfig,
  PassedLogEntry,
  StoryConfig,
  UpgradeConfig,
  VehicleColorId,
  VehicleInfo,
  VehicleType,
  WeatherBiome
} from './types';

export const ANOMALIES: AnomalyConfig[] = anomaliesJson as AnomalyConfig[];
export const BIOMES: BiomeConfig[] = biomesJson as BiomeConfig[];
export const CORKBOARD: CorkboardConfig = corkboardJson as CorkboardConfig;
export const NIGHTS: NightConfig[] = nightsJson as NightConfig[];
export const DIALOGUE: DialogueConfig = dialogueJson as DialogueConfig;
export const STORY: StoryConfig = storyJson as StoryConfig;
export const UPGRADES: UpgradeConfig[] = upgradesJson as UpgradeConfig[];
export const DIRECTIVES: DirectiveConfig[] = directivesJson as DirectiveConfig[];

export function getBiomeConfig(id: WeatherBiome = 'rain'): BiomeConfig {
  return BIOMES.find((b) => b.id === id) ?? BIOMES[0];
}

export const CONSUMABLES: ConsumableConfig[] = [
  {
    id: 'spare_fuse',
    name: 'Запасной предохранитель',
    price: 90,
    maxStack: 3,
    shortTag: 'Автозащита щитка',
    description:
      'Срабатывает сам при перегрузке сети или скачке: удерживает камеры и свет без похода к щитку (1 раз).'
  },
  {
    id: 'coolant_cartridge',
    name: 'Охлаждающий картридж',
    price: 80,
    maxStack: 3,
    shortTag: '−30% нагрева на смену',
    description:
      'Расходуется в начале смены: прожектор греется на 30% медленнее до самого утра.'
  },
  {
    id: 'clarity_pills',
    name: 'Таблетки от усталости',
    price: 75,
    maxStack: 3,
    shortTag: '+25 ясности',
    description:
      'Снимают наваждение и глитчи смены: возвращают +25 к ясности рассудка в казарме или при просадке в ночную.'
  },
  {
    id: 'reserve_battery',
    name: 'Резервная батарея',
    price: 85,
    maxStack: 3,
    shortTag: '−35% нагрузка рентгена',
    description:
      'Подключается на старте смены: снижает нагрузку рентгена на сеть на 35% до самого рассвета.'
  }
];

export const DRIVER_PERSONAS: DriverAppearance[] = [
  {
    personaId: 'trucker',
    npcId: 'mikhalych',
    roleLabel: 'Дальнобойщик',
    skinHex: '#938e7f',
    coatHex: '#1d2429',
    collarHex: '#594836',
    hatStyle: 'ushanka',
    hatHex: '#352b22',
    hasGlasses: false,
    facialHair: 'beard'
  },
  {
    personaId: 'engineer',
    npcId: 'lena',
    roleLabel: 'Инженер смены',
    skinHex: '#9c9688',
    coatHex: '#233238',
    collarHex: '#7c8e94',
    hatStyle: 'helmet',
    hatHex: '#c28b2c',
    hasGlasses: true,
    facialHair: 'none'
  },
  {
    personaId: 'medic',
    npcId: 'anna',
    roleLabel: 'Фельдшер сектора',
    skinHex: '#a39c8e',
    coatHex: '#334040',
    collarHex: '#9cb0ab',
    hatStyle: 'scarf',
    hatHex: '#5c3333',
    hasGlasses: false,
    facialHair: 'none'
  },
  {
    personaId: 'courier',
    npcId: 'volkov',
    roleLabel: 'Ночной курьер',
    skinHex: '#8d8b80',
    coatHex: '#262b22',
    collarHex: '#5a6650',
    hatStyle: 'hood',
    hatHex: '#2b3326',
    hasGlasses: false,
    facialHair: 'none'
  },
  {
    personaId: 'veteran',
    npcId: 'krasnov',
    roleLabel: 'Мастер подстанции',
    skinHex: '#968f82',
    coatHex: '#2c2520',
    collarHex: '#736557',
    hatStyle: 'cap',
    hatHex: '#181e22',
    hasGlasses: true,
    facialHair: 'mustache'
  },
  {
    personaId: 'inspector',
    npcId: 'passenger',
    roleLabel: 'Техник линии',
    skinHex: '#8f9288',
    coatHex: '#1c262e',
    collarHex: '#4f6573',
    hatStyle: 'beanie',
    hatHex: '#263842',
    hasGlasses: false,
    facialHair: 'none'
  }
];

export const ENDLESS_NIGHT_CONFIG: NightConfig = {
  nightNumber: 14,
  title: 'Бесконечная смена',
  shiftDate: '28.11',
  expiredDate: '27.11',
  weatherBiome: 'blackout',
  carCount: 999,
  anomalyCount: 0,
  firstCarSafe: true,
  rules: [
    'Пропуск (28.11, время, владелец, фото, УФ «С-9», номер, авто) и ближний свет',
    'CAM-1..4 и прожектор: живой таймкод, погода, зеркало, датчик очереди и лес',
    'Бронедверь [L]: при стуке запри засов; рация 148.2 МГц (144.8 МГц сбрасывай)',
    'Рентген и допрос [Q]: пульс >0, скелет, кузов, днище и честная память знакомых'
  ],
  allowedAnomalies: ANOMALIES.map((a) => a.id),
  featuredAnomalies: ANOMALIES.map((a) => a.id)
};

const DAILY_MODIFIERS: Array<{
  id: DailyModifierId;
  title: string;
  desc: string;
}> = [
  {
    id: 'storm_grid',
    title: 'Гроза на подстанции',
    desc: 'Рентген грузит сеть сильнее (+10% к нагрузке) и щиток сбоит чаще.'
  },
  {
    id: 'dense_fog',
    title: 'Тяжёлый туман',
    desc: 'Водители быстрее теряют терпение у шлагбаума (−5 с на проверку).'
  },
  {
    id: 'strict_directives',
    title: 'Ночь ориентировок',
    desc: 'Оперативная ориентировка от диспетчера приходит уже на первой машине.'
  }
];

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function buildDailyShift(dateKey: string = getTodayDateKey()): {
  seed: number;
  nightConfig: NightConfig;
  meta: DailyShiftMeta;
} {
  const numeric = Number(dateKey) || 20261225;
  const seed = ((numeric * 2654435761) >>> 0) ^ 0x9e3779b9;
  const mod = DAILY_MODIFIERS[numeric % DAILY_MODIFIERS.length];
  const dailyBiome = BIOMES[numeric % BIOMES.length]?.id ?? 'rain';
  const dd = dateKey.slice(6, 8) || '25';
  const mm = dateKey.slice(4, 6) || '12';
  const dayNum = Number(dd) || 25;
  const monthNum = Number(mm) || 12;
  const shiftDate = `${dd}.${mm}`;
  const expiredDate =
    dayNum > 1
      ? `${String(dayNum - 1).padStart(2, '0')}.${mm}`
      : `28.${String(monthNum > 1 ? monthNum - 1 : 12).padStart(2, '0')}`;

  const nightConfig: NightConfig = {
    nightNumber: 14,
    title: `Смена дня (${shiftDate})`,
    shiftDate,
    expiredDate,
    weatherBiome: dailyBiome,
    carCount: 6,
    anomalyCount: 4,
    firstCarSafe: true,
    firstCarTutorialHint: `Смена дня · ${mod.title}: ${mod.desc}`,
    rules: [
      `Пропуск (${shiftDate}, время, фото, УФ «С-9», номер, авто) и ближний свет`,
      'Прожектор, зеркало CAM-3 и рентген: живой водитель, чистые багажник и днище',
      'CAM-1..4 и дверь [L]: таймкод, погода, датчик очереди и засов при стуке',
      'Допрос [Q] и рация 148.2 МГц: без дублей, фальшивых вызовов и глаз в лесу'
    ],
    allowedAnomalies: ANOMALIES.map((a) => a.id),
    featuredAnomalies: [
      'clock_desync_pass',
      'wrong_reflection_mirror',
      'queue_ghost_skip',
      'booth_knock_mimic'
    ]
  };

  return {
    seed,
    nightConfig,
    meta: {
      dateKey,
      dateLabel: shiftDate,
      modifierId: mod.id,
      modifierTitle: mod.title,
      modifierDesc: mod.desc
    }
  };
}

export function createAnomalyMap(
  anomalies: AnomalyConfig[] = ANOMALIES
): Map<AnomalyId, AnomalyConfig> {
  return new Map(anomalies.map((item) => [item.id, item]));
}

export function getNightConfig(
  nightNumber: number,
  nights: NightConfig[] = NIGHTS
): NightConfig {
  const found = nights.find((n) => n.nightNumber === nightNumber);
  if (!found) {
    throw new Error(`Unknown nightNumber: ${nightNumber}`);
  }
  return found;
}

interface VehicleTypeDef {
  type: VehicleType;
  label: string;
}

interface VehicleColorDef {
  id: VehicleColorId;
  label: string;
  hex: string;
  accentHex: string;
}

export const VEHICLE_TYPES: VehicleTypeDef[] = [
  { type: 'sedan', label: 'Седан' },
  { type: 'suv', label: 'Внедорожник' },
  { type: 'van', label: 'Фургон' },
  { type: 'pickup', label: 'Пикап' },
  { type: 'ambulance', label: 'Скорая УАЗ' },
  { type: 'truck', label: 'Грузовик «Урал»' },
  { type: 'volga', label: '«Волга» ГАЗ-31' },
  { type: 'utility', label: 'Аварийная «Энерго»' }
];

const VEHICLE_COLORS: VehicleColorDef[] = [
  { id: 'slate', label: 'тёмно-синий', hex: '#384c5e', accentHex: '#253442' },
  { id: 'forest', label: 'хвойный', hex: '#2f4b44', accentHex: '#1f332e' },
  { id: 'rust', label: 'бордовый', hex: '#6c3933', accentHex: '#4a2520' },
  { id: 'sand', label: 'песочный', hex: '#7c6d52', accentHex: '#574c38' },
  { id: 'white', label: 'серый', hex: '#747f86', accentHex: '#525b61' }
];

const PLATE_LETTERS = ['А', 'В', 'Е', 'К', 'М', 'Н', 'О', 'Р', 'С', 'Т', 'У', 'Х'];

const ROUTE_SECTORS = [
  'Сектор А-1 · Подстанция',
  'Сектор Б-4 · Склад ГСМ',
  'Сектор В-2 · Насосная',
  'Сектор Г-3 · Медпункт',
  'Сектор Д-7 · Ремзона',
  'Сектор С-9 · Контур'
];

const CARGO_ITEMS = [
  'Инструменты и реле',
  'Катушки кабеля',
  'Медпакеты и бинты',
  'Запчасти насоса',
  'Пустой кузов',
  'Ящики с документацией'
];

const SUSPICIOUS_XRAY_CARGO = [
  'Герметичные колбы с сажей',
  'Свинцовый контейнер без маркировки',
  'Биологическая масса в ящике'
];

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandom<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

function pickDifferentString(current: string, pool: string[], rng: () => number): string {
  const candidates = pool.filter((item) => item !== current);
  return candidates.length > 0 ? pickRandom(candidates, rng) : current;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildVehicle(typeDef: VehicleTypeDef, colorDef: VehicleColorDef): VehicleInfo {
  return {
    type: typeDef.type,
    typeLabel: typeDef.label,
    colorId: colorDef.id,
    colorLabel: colorDef.label,
    hex: colorDef.hex,
    accentHex: colorDef.accentHex
  };
}

export function formatVehicleLabel(vehicle: Pick<VehicleInfo, 'typeLabel' | 'colorLabel'>): string {
  return `${vehicle.typeLabel} · ${vehicle.colorLabel}`;
}

function pickIntercomLine(
  anomalyId: AnomalyId | null,
  rng: () => number,
  deceptive = false
): string {
  if (anomalyId) {
    const pool = DIALOGUE.byAnomaly[anomalyId];
    const tellChance = deceptive ? 0.35 : 0.72;
    if (pool && pool.length > 0 && rng() < tellChance) {
      return pickRandom(pool, rng);
    }
  }
  return pickRandom(DIALOGUE.clean, rng);
}

function pickImpatientLine(anomalyId: AnomalyId | null, rng: () => number): string {
  return anomalyId
    ? pickRandom(DIALOGUE.impatientAnomaly, rng)
    : pickRandom(DIALOGUE.impatientClean, rng);
}

function generateUniquePlate(usedPlates: Set<string>, rng: () => number): string {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const l1 = pickRandom(PLATE_LETTERS, rng);
    const digits = String(100 + Math.floor(rng() * 899));
    const l2 = pickRandom(PLATE_LETTERS, rng);
    const l3 = pickRandom(PLATE_LETTERS, rng);
    const plate = `${l1} ${digits} ${l2}${l3}`;
    if (!usedPlates.has(plate)) {
      usedPlates.add(plate);
      return plate;
    }
  }
  const fallback = `К ${100 + usedPlates.size} ПП`;
  usedPlates.add(fallback);
  return fallback;
}

function mutatePlate(original: string, usedPlates: Set<string>, rng: () => number): string {
  const parts = original.split(' ');
  const digits = parts[1] ?? '404';
  const alteredDigit = String((Number(digits[2]) + 1 + Math.floor(rng() * 8)) % 10);
  const candidate = `${parts[0]} ${digits.slice(0, 2)}${alteredDigit} ${parts[2]}`;
  if (candidate !== original && !usedPlates.has(candidate)) {
    usedPlates.add(candidate);
    return candidate;
  }
  return generateUniquePlate(usedPlates, rng);
}

function pickDifferentVehicle(actual: VehicleInfo, rng: () => number): VehicleInfo {
  const otherTypes = VEHICLE_TYPES.filter((t) => t.type !== actual.type);
  const otherColors = VEHICLE_COLORS.filter((c) => c.id !== actual.colorId);
  return buildVehicle(pickRandom(otherTypes, rng), pickRandom(otherColors, rng));
}

function applyAnomalyToCar(
  car: CarEncounter,
  anomalyCfg: AnomalyConfig,
  night: NightConfig,
  usedPlates: Set<string>,
  rng: () => number
): void {
  if (anomalyCfg.passOverride.plateMismatch) {
    car.pass.plate = mutatePlate(car.plate, usedPlates, rng);
  }
  if (anomalyCfg.passOverride.hasStamp === false) {
    car.pass.hasStamp = false;
  }
  if (anomalyCfg.passOverride.uvForgedStamp) {
    car.uvForgedStamp = true;
    car.pass.uvWatermarkValid = false;
  }
  if (anomalyCfg.passOverride.expiredDate) {
    car.pass.shiftDate = night.expiredDate;
  }
  if (anomalyCfg.passOverride.carMismatch) {
    const fakeVehicle = pickDifferentVehicle(car.vehicle, rng);
    car.pass.vehicleType = fakeVehicle.type;
    car.pass.vehicleColor = fakeVehicle.colorId;
    car.pass.vehicleLabel = formatVehicleLabel(fakeVehicle);
  }
  if (anomalyCfg.visualFlags.includes('headlights_off')) {
    car.headlightsOn = false;
  }
  if (anomalyCfg.visualFlags.includes('handprint_glass')) {
    car.handprintOnGlass = true;
  }
  if (anomalyCfg.visualFlags.includes('forest_eyes')) {
    car.forestEyes = true;
  }
  if (anomalyCfg.visualFlags.includes('extra_passenger')) {
    car.extraPassenger = true;
  }
  if (anomalyCfg.visualFlags.includes('empty_driver_seat')) {
    car.driverState = 'empty';
  }
  if (anomalyCfg.visualFlags.includes('distorted_driver')) {
    car.driverState = 'distorted';
  }
  if (anomalyCfg.visualFlags.includes('radio_static')) {
    car.radioStatic = true;
    car.oscilloscopeProfile = 'static';
  }
  if (anomalyCfg.visualFlags.includes('bone_anomaly')) {
    car.xrayBoneAnomaly = true;
  }
  if (anomalyCfg.visualFlags.includes('trunk_entity')) {
    car.xrayTrunkEntity = true;
  }
  if (anomalyCfg.visualFlags.includes('undercarriage_device')) {
    car.xrayUndercarriageDevice = true;
  }
  if (anomalyCfg.visualFlags.includes('uv_forged_stamp')) {
    car.uvForgedStamp = true;
    car.pass.uvWatermarkValid = false;
  }
  if (anomalyCfg.visualFlags.includes('voice_loop_echo')) {
    car.voiceLoopEcho = true;
    car.oscilloscopeProfile = 'loop';
  }
  if (anomalyCfg.visualFlags.includes('interrogation_lie_route')) {
    car.spokenRoute = pickDifferentString(car.pass.routeSector, ROUTE_SECTORS, rng);
  }
  if (anomalyCfg.visualFlags.includes('interrogation_lie_cargo')) {
    car.xrayCargoLabel = pickRandom(SUSPICIOUS_XRAY_CARGO, rng);
  }
  if (anomalyCfg.visualFlags.includes('blinkless_stare')) {
    car.blinklessStare = true;
  }
  if (anomalyCfg.visualFlags.includes('heartbeat_zero')) {
    car.xrayHeartRateBpm = 0;
  }
  if (anomalyCfg.passOverride.photoMismatch || anomalyCfg.visualFlags.includes('photo_mismatch')) {
    const allNpcIds = DRIVER_PERSONAS.map((p) => p.npcId).filter(
      (id): id is NonNullable<typeof id> => Boolean(id)
    );
    const currentNpc = car.driver.npcId ?? 'mikhalych';
    const others = allNpcIds.filter((id) => id !== currentNpc);
    car.pass.photoNpcId = others.length > 0 ? pickRandom(others, rng) : 'volkov';
  }
  if (anomalyCfg.passOverride.clockDesync || anomalyCfg.visualFlags.includes('clock_desync_pass')) {
    car.clockDesync = true;
    car.pass.issuedTime = computePassIssuedTime(car.index, true);
  }
  if (anomalyCfg.visualFlags.includes('wrong_reflection_mirror')) {
    car.wrongMirrorReflection = true;
  }
  if (anomalyCfg.visualFlags.includes('queue_ghost_skip')) {
    car.queueGhostSkip = true;
  }
  if (anomalyCfg.visualFlags.includes('wrong_weather_car')) {
    car.wrongWeatherCar = true;
  }
  if (anomalyCfg.visualFlags.includes('mimic_known_npc')) {
    const mimicPool: Array<{
      npcId: 'mikhalych' | 'anna' | 'lena';
      roleLabel: string;
      wrongMemory: string;
    }> = [
      {
        npcId: 'mikhalych',
        roleLabel: 'Дальнобойщик (Михалыч)',
        wrongMemory: 'Да я же Михалыч! Всегда езжу на белой «Волге» и чай терпеть не могу.'
      },
      {
        npcId: 'anna',
        roleLabel: 'Фельдшер (Анна Соколова)',
        wrongMemory: 'Это я, Анна! Работаю электриком на четвёртой подстанции, больных не вожу.'
      },
      {
        npcId: 'lena',
        roleLabel: 'Инженер (Лена Маркова)',
        wrongMemory: 'Лена с медпункта, ты забыл? Никаких дискет и реле я в жизни не трогала.'
      }
    ];
    const picked = pickRandom(mimicPool, rng);
    const matchedPersona = DRIVER_PERSONAS.find((p) => p.npcId === picked.npcId) ?? DRIVER_PERSONAS[0];
    car.driver = { ...matchedPersona, roleLabel: picked.roleLabel };
    car.pass.driverRole = picked.roleLabel;
    car.pass.photoNpcId = picked.npcId;
    car.mimicKnownNpc = true;
    car.mimicWrongMemory = picked.wrongMemory;
    car.oscilloscopeProfile = 'nervous';
  }
  if (anomalyCfg.visualFlags.includes('camera_feed_loop')) {
    car.cameraFeedLoop = true;
  }
  if (anomalyCfg.passOverride.selfPass || anomalyCfg.visualFlags.includes('self_pass_doppelganger')) {
    car.selfPassDoppelganger = true;
    car.pass.holderName = 'Алексей Громов · Дежурный КПП-9';
    car.pass.driverCode = 'КПП-9 (ЛИЧНЫЙ)';
    car.pass.driverRole = 'Дежурный поста КПП-9';
  }
  if (anomalyCfg.visualFlags.includes('booth_knock_mimic')) {
    car.boothKnockMimic = true;
  }
}

export function computeShiftClockTime(carIndex: number): string {
  const baseMinutes = 23 * 60 + 15 + carIndex * 27;
  const hour = Math.floor(baseMinutes / 60) % 24;
  const minute = baseMinutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function computePassIssuedTime(carIndex: number, desync = false): string {
  const baseMinutes = 23 * 60 + 15 + carIndex * 27;
  const offset = desync ? 215 : -22;
  const total = (baseMinutes + offset + 24 * 60) % (24 * 60);
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function maybeAttachFixableIssue(
  car: CarEncounter,
  nightNumber: number,
  rng: () => number
): void {
  if (car.anomalyId !== null || car.index === 0) return;
  if (rng() >= 0.26) return;

  if (nightNumber >= 2 && rng() < 0.45) {
    car.pass.waybillVerified = false;
    car.fixableIssue = {
      kind: 'missing_waybill',
      resolved: false,
      resolutionNote: 'Водитель предъявил доп. накладную на груз.'
    };
  } else {
    car.headlightsOn = false;
    car.fixableIssue = {
      kind: 'forgot_headlights',
      resolved: false,
      resolutionNote: 'Водитель извинился и включил ближний свет.'
    };
  }
}

function selectAnomaliesForNight(
  night: NightConfig,
  rng: () => number
): AnomalyId[] {
  const allowed = [...night.allowedAnomalies];
  const featured = night.featuredAnomalies.filter((id) => allowed.includes(id));
  const selected: AnomalyId[] = [];

  if (featured.length > 0 && night.anomalyCount > 0) {
    selected.push(pickRandom(featured, rng));
  }

  const remainingFeatured = shuffle(
    featured.filter((id) => !selected.includes(id)),
    rng
  );
  const remainingPool = shuffle(
    allowed.filter((id) => !selected.includes(id) && !remainingFeatured.includes(id)),
    rng
  );

  const combined = [...remainingFeatured, ...remainingPool];
  for (const id of combined) {
    if (selected.length >= night.anomalyCount) break;
    selected.push(id);
  }

  while (selected.length < night.anomalyCount && allowed.length > 0) {
    selected.push(pickRandom(allowed, rng));
  }

  return shuffle(selected, rng);
}

export function generateNightEncounters(
  night: NightConfig,
  seed: number = night.nightNumber * 1009 + 37,
  anomalies: AnomalyConfig[] = ANOMALIES,
  deceptive = false
): CarEncounter[] {
  const rng = createRng(seed);
  const anomalyMap = createAnomalyMap(anomalies);
  const chosenAnomalies = selectAnomaliesForNight(night, rng);
  const hasDuplicate = chosenAnomalies.includes('duplicate_car');
  const mustKeepFirstSafe = night.firstCarSafe || hasDuplicate;

  const candidateSlots: number[] = [];
  for (let i = mustKeepFirstSafe ? 1 : 0; i < night.carCount; i += 1) {
    candidateSlots.push(i);
  }

  const anomalySlots = shuffle(candidateSlots, rng).slice(0, chosenAnomalies.length);
  const slotToAnomaly = new Map<number, AnomalyId>();

  const orderedSlots = [...anomalySlots].sort((a, b) => a - b);
  const nonDuplicates = chosenAnomalies.filter((id) => id !== 'duplicate_car');
  const orderedAnomalies: AnomalyId[] = hasDuplicate
    ? [...nonDuplicates, 'duplicate_car']
    : [...nonDuplicates];

  orderedSlots.forEach((slot, idx) => {
    slotToAnomaly.set(slot, orderedAnomalies[idx]);
  });

  // Shuffle driver personas so each car in a night gets a distinct character!
  const personaOrder = shuffle(DRIVER_PERSONAS, rng);
  const usedPlates = new Set<string>();
  const cars: CarEncounter[] = [];

  for (let index = 0; index < night.carCount; index += 1) {
    const anomalyId = slotToAnomaly.get(index) ?? null;
    const anomalyCfg = anomalyId ? anomalyMap.get(anomalyId) : undefined;
    if (anomalyId && !anomalyCfg) {
      throw new Error(`Anomaly config missing for ${anomalyId}`);
    }

    if (anomalyId === 'duplicate_car') {
      const earlierSafeCars = cars.filter((c) => c.anomalyId === null);
      if (earlierSafeCars.length === 0) {
        throw new Error('Cannot create duplicate_car without an earlier safe car');
      }
      const sourceCar = pickRandom(earlierSafeCars, rng);
      const vehicle: VehicleInfo = { ...sourceCar.vehicle };
      const driver: DriverAppearance = { ...sourceCar.driver };
      const route = sourceCar.pass.routeSector;
      const cargo = sourceCar.pass.cargoLabel;
      const shiftClockTime = computeShiftClockTime(index);
      cars.push({
        index,
        id: `n${night.nightNumber}-c${index + 1}`,
        plate: sourceCar.plate,
        vehicle,
        driver,
        pass: {
          plate: sourceCar.plate,
          vehicleLabel: formatVehicleLabel(vehicle),
          vehicleType: vehicle.type,
          vehicleColor: vehicle.colorId,
          shiftDate: night.shiftDate,
          issuedTime: computePassIssuedTime(index, false),
          hasStamp: true,
          uvWatermarkValid: true,
          routeSector: route,
          cargoLabel: cargo,
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: sourceCar.pass.driverCode,
          driverRole: driver.roleLabel,
          photoNpcId: driver.npcId
        },
        headlightsOn: true,
        handprintOnGlass: false,
        forestEyes: false,
        extraPassenger: false,
        driverState: 'normal',
        radioStatic: false,
        xrayBoneAnomaly: false,
        xrayTrunkEntity: false,
        xrayUndercarriageDevice: false,
        xrayHeartRateBpm: 76,
        xrayCargoLabel: cargo,
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'natural',
        spokenRoute: route,
        spokenCargo: cargo,
        fixableIssue: null,
        anomalyId: 'duplicate_car',
        duplicateOfIndex: sourceCar.index,
        intercomLine: pickIntercomLine('duplicate_car', rng, deceptive),
        impatientLine: pickImpatientLine('duplicate_car', rng),
        shiftClockTime,
        clockDesync: false,
        wrongMirrorReflection: false,
        queueGhostSkip: false,
        wrongWeatherCar: false,
        mimicKnownNpc: false,
        cameraFeedLoop: false,
        boothKnockMimic: false,
        selfPassDoppelganger: false
      });
      continue;
    }

    const vehicle = buildVehicle(
      pickRandom(VEHICLE_TYPES, rng),
      pickRandom(VEHICLE_COLORS, rng)
    );
    const driver: DriverAppearance = { ...personaOrder[index % personaOrder.length] };
    const plate = generateUniquePlate(usedPlates, rng);
    const driverCode = `Д-${10 + night.nightNumber}${index + 1}`;
    const route = pickRandom(ROUTE_SECTORS, rng);
    const cargo = pickRandom(CARGO_ITEMS, rng);
    const heartRate = 68 + Math.floor(rng() * 26);
    const shiftClockTime = computeShiftClockTime(index);

    const car: CarEncounter = {
      index,
      id: `n${night.nightNumber}-c${index + 1}`,
      plate,
      vehicle,
      driver,
      pass: {
        plate,
        vehicleLabel: formatVehicleLabel(vehicle),
        vehicleType: vehicle.type,
        vehicleColor: vehicle.colorId,
        shiftDate: night.shiftDate,
        issuedTime: computePassIssuedTime(index, false),
        hasStamp: true,
        uvWatermarkValid: true,
        routeSector: route,
        cargoLabel: cargo,
        waybillVerified: true,
        authorizedOccupants: 1,
        driverCode,
        driverRole: driver.roleLabel,
        photoNpcId: driver.npcId
      },
      headlightsOn: true,
      handprintOnGlass: false,
      forestEyes: false,
      extraPassenger: false,
      driverState: 'normal',
      radioStatic: false,
      xrayBoneAnomaly: false,
      xrayTrunkEntity: false,
      xrayUndercarriageDevice: false,
      xrayHeartRateBpm: heartRate,
      xrayCargoLabel: cargo,
      uvForgedStamp: false,
      blinklessStare: false,
      voiceLoopEcho: false,
      oscilloscopeProfile: anomalyId === null && rng() < 0.2 ? 'nervous' : 'natural',
      spokenRoute: route,
      spokenCargo: cargo,
      fixableIssue: null,
      anomalyId,
      duplicateOfIndex: null,
      intercomLine: pickIntercomLine(anomalyId, rng, deceptive),
      impatientLine: pickImpatientLine(anomalyId, rng),
      shiftClockTime,
      clockDesync: false,
      wrongMirrorReflection: false,
      queueGhostSkip: false,
      wrongWeatherCar: false,
      mimicKnownNpc: false,
      cameraFeedLoop: false,
      boothKnockMimic: false,
      selfPassDoppelganger: false
    };

    if (anomalyCfg) {
      applyAnomalyToCar(car, anomalyCfg, night, usedPlates, rng);
    } else {
      maybeAttachFixableIssue(car, night.nightNumber, rng);
    }

    cars.push(car);
  }

  return cars;
}

export function generateEndlessCar(
  index: number,
  passedLog: PassedLogEntry[],
  previousCars: CarEncounter[],
  seed: number,
  anomalies: AnomalyConfig[] = ANOMALIES,
  deceptive = false
): CarEncounter {
  const rng = createRng(seed + index * 9973);
  const anomalyMap = createAnomalyMap(anomalies);
  const usedPlates = new Set<string>(previousCars.map((c) => c.plate));

  const isAnomalous = index > 0 && rng() < 0.56;
  let anomalyId: AnomalyId | null = null;

  if (isAnomalous) {
    const candidates = ENDLESS_NIGHT_CONFIG.allowedAnomalies.filter(
      (id) => id !== 'duplicate_car' || passedLog.length > 0
    );
    anomalyId = pickRandom(candidates, rng);
  }

  const shiftClockTime = computeShiftClockTime(index);

  if (anomalyId === 'duplicate_car' && passedLog.length > 0) {
    const sourceLog = pickRandom(passedLog, rng);
    const sourceCar = previousCars.find((c) => c.plate === sourceLog.plate);
    const vehicle = sourceCar
      ? { ...sourceCar.vehicle }
      : buildVehicle(VEHICLE_TYPES[0], VEHICLE_COLORS[0]);
    const driver = sourceCar ? { ...sourceCar.driver } : { ...DRIVER_PERSONAS[0] };
    const route = sourceCar?.pass.routeSector ?? ROUTE_SECTORS[0];
    const cargo = sourceCar?.pass.cargoLabel ?? CARGO_ITEMS[0];
    return {
      index,
      id: `endless-c${index + 1}`,
      plate: sourceLog.plate,
      vehicle,
      driver,
      pass: {
        plate: sourceLog.plate,
        vehicleLabel: formatVehicleLabel(vehicle),
        vehicleType: vehicle.type,
        vehicleColor: vehicle.colorId,
        shiftDate: ENDLESS_NIGHT_CONFIG.shiftDate,
        issuedTime: computePassIssuedTime(index, false),
        hasStamp: true,
        uvWatermarkValid: true,
        routeSector: route,
        cargoLabel: cargo,
        waybillVerified: true,
        authorizedOccupants: 1,
        driverCode: sourceCar?.pass.driverCode ?? `Б-${index + 1}`,
        driverRole: driver.roleLabel,
        photoNpcId: driver.npcId
      },
      headlightsOn: true,
      handprintOnGlass: false,
      forestEyes: false,
      extraPassenger: false,
      driverState: 'normal',
      radioStatic: false,
      xrayBoneAnomaly: false,
      xrayTrunkEntity: false,
      xrayUndercarriageDevice: false,
      xrayHeartRateBpm: 74,
      xrayCargoLabel: cargo,
      uvForgedStamp: false,
      blinklessStare: false,
      voiceLoopEcho: false,
      oscilloscopeProfile: 'natural',
      spokenRoute: route,
      spokenCargo: cargo,
      fixableIssue: null,
      anomalyId: 'duplicate_car',
      duplicateOfIndex: sourceLog.carIndex,
      intercomLine: pickIntercomLine('duplicate_car', rng, deceptive),
      impatientLine: pickImpatientLine('duplicate_car', rng),
      shiftClockTime,
      clockDesync: false,
      wrongMirrorReflection: false,
      queueGhostSkip: false,
      wrongWeatherCar: false,
      mimicKnownNpc: false,
      cameraFeedLoop: false,
      boothKnockMimic: false,
      selfPassDoppelganger: false
    };
  }

  const vehicle = buildVehicle(
    pickRandom(VEHICLE_TYPES, rng),
    pickRandom(VEHICLE_COLORS, rng)
  );
  const driver: DriverAppearance = { ...pickRandom(DRIVER_PERSONAS, rng) };
  const plate = generateUniquePlate(usedPlates, rng);
  const route = pickRandom(ROUTE_SECTORS, rng);
  const cargo = pickRandom(CARGO_ITEMS, rng);
  const heartRate = 68 + Math.floor(rng() * 26);

  const car: CarEncounter = {
    index,
    id: `endless-c${index + 1}`,
    plate,
    vehicle,
    driver,
    pass: {
      plate,
      vehicleLabel: formatVehicleLabel(vehicle),
      vehicleType: vehicle.type,
      vehicleColor: vehicle.colorId,
      shiftDate: ENDLESS_NIGHT_CONFIG.shiftDate,
      issuedTime: computePassIssuedTime(index, false),
      hasStamp: true,
      uvWatermarkValid: true,
      routeSector: route,
      cargoLabel: cargo,
      waybillVerified: true,
      authorizedOccupants: 1,
      driverCode: `Б-${10 + (index % 89)}`,
      driverRole: driver.roleLabel,
      photoNpcId: driver.npcId
    },
    headlightsOn: true,
    handprintOnGlass: false,
    forestEyes: false,
    extraPassenger: false,
    driverState: 'normal',
    radioStatic: false,
    xrayBoneAnomaly: false,
    xrayTrunkEntity: false,
    xrayUndercarriageDevice: false,
    xrayHeartRateBpm: heartRate,
    xrayCargoLabel: cargo,
    uvForgedStamp: false,
    blinklessStare: false,
    voiceLoopEcho: false,
    oscilloscopeProfile: anomalyId === null && rng() < 0.2 ? 'nervous' : 'natural',
    spokenRoute: route,
    spokenCargo: cargo,
    fixableIssue: null,
    anomalyId,
    duplicateOfIndex: null,
    intercomLine: pickIntercomLine(anomalyId, rng, deceptive),
    impatientLine: pickImpatientLine(anomalyId, rng),
    shiftClockTime,
    clockDesync: false,
    wrongMirrorReflection: false,
    queueGhostSkip: false,
    wrongWeatherCar: false,
    mimicKnownNpc: false,
    cameraFeedLoop: false,
    boothKnockMimic: false,
    selfPassDoppelganger: false
  };

  if (anomalyId) {
    const cfg = anomalyMap.get(anomalyId);
    if (cfg) {
      applyAnomalyToCar(car, cfg, ENDLESS_NIGHT_CONFIG, usedPlates, rng);
    }
  } else {
    maybeAttachFixableIssue(car, 14, rng);
  }

  return car;
}
