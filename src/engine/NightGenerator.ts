import anomaliesJson from '../config/anomalies.json';
import nightsJson from '../config/nights.json';
import type {
  AnomalyConfig,
  AnomalyId,
  CarEncounter,
  NightConfig,
  VehicleColorId,
  VehicleInfo,
  VehicleType
} from './types';

export const ANOMALIES: AnomalyConfig[] = anomaliesJson as AnomalyConfig[];
export const NIGHTS: NightConfig[] = nightsJson as NightConfig[];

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

const VEHICLE_TYPES: VehicleTypeDef[] = [
  { type: 'sedan', label: 'Седан' },
  { type: 'suv', label: 'Внедорожник' },
  { type: 'van', label: 'Фургон' },
  { type: 'pickup', label: 'Пикап' }
];

const VEHICLE_COLORS: VehicleColorDef[] = [
  { id: 'slate', label: 'тёмно-синий', hex: '#384c5e', accentHex: '#253442' },
  { id: 'forest', label: 'хвойный', hex: '#2f4b44', accentHex: '#1f332e' },
  { id: 'rust', label: 'бордовый', hex: '#6c3933', accentHex: '#4a2520' },
  { id: 'sand', label: 'песочный', hex: '#7c6d52', accentHex: '#574c38' },
  { id: 'white', label: 'серый', hex: '#747f86', accentHex: '#525b61' }
];

const PLATE_LETTERS = ['А', 'В', 'Е', 'К', 'М', 'Н', 'О', 'Р', 'С', 'Т', 'У', 'Х'];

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

function selectAnomaliesForNight(
  night: NightConfig,
  rng: () => number
): AnomalyId[] {
  const allowed = [...night.allowedAnomalies];
  const featured = night.featuredAnomalies.filter((id) => allowed.includes(id));
  const selected: AnomalyId[] = [];

  if (featured.length > 0 && night.anomalyCount > 0) {
    const firstFeatured = pickRandom(featured, rng);
    selected.push(firstFeatured);
  }

  const remainingFeatured = shuffle(
    featured.filter((id) => !selected.includes(id)),
    rng
  );
  const remainingPool = shuffle(
    allowed.filter((id) => !selected.includes(id) && !remainingFeatured.includes(id)),
    rng
  );

  // Favor featured anomalies so players reliably encounter new night mechanics
  const combined = [...remainingFeatured, ...remainingPool];
  for (const id of combined) {
    if (selected.length >= night.anomalyCount) break;
    selected.push(id);
  }

  // Fallback if anomalyCount > allowed.length (never happens in standard configs)
  while (selected.length < night.anomalyCount && allowed.length > 0) {
    selected.push(pickRandom(allowed, rng));
  }

  return shuffle(selected, rng);
}

export function generateNightEncounters(
  night: NightConfig,
  seed: number = night.nightNumber * 1009 + 37,
  anomalies: AnomalyConfig[] = ANOMALIES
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

  // If duplicate_car is chosen, assign it to the latest anomaly slot so it has maximum safe predecessors
  const orderedSlots = [...anomalySlots].sort((a, b) => a - b);
  const nonDuplicates = chosenAnomalies.filter((id) => id !== 'duplicate_car');
  const orderedAnomalies: AnomalyId[] = hasDuplicate
    ? [...nonDuplicates, 'duplicate_car']
    : [...nonDuplicates];

  orderedSlots.forEach((slot, idx) => {
    slotToAnomaly.set(slot, orderedAnomalies[idx]);
  });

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
      cars.push({
        index,
        id: `n${night.nightNumber}-c${index + 1}`,
        plate: sourceCar.plate,
        vehicle,
        pass: {
          plate: sourceCar.plate,
          vehicleLabel: formatVehicleLabel(vehicle),
          vehicleType: vehicle.type,
          vehicleColor: vehicle.colorId,
          shiftDate: night.shiftDate,
          hasStamp: true,
          authorizedOccupants: 1,
          driverCode: sourceCar.pass.driverCode
        },
        headlightsOn: true,
        handprintOnGlass: false,
        forestEyes: false,
        extraPassenger: false,
        driverState: 'normal',
        radioStatic: false,
        anomalyId: 'duplicate_car',
        duplicateOfIndex: sourceCar.index
      });
      continue;
    }

    const vehicle = buildVehicle(
      pickRandom(VEHICLE_TYPES, rng),
      pickRandom(VEHICLE_COLORS, rng)
    );
    const plate = generateUniquePlate(usedPlates, rng);
    const driverCode = `Д-${10 + night.nightNumber}${index + 1}`;

    const car: CarEncounter = {
      index,
      id: `n${night.nightNumber}-c${index + 1}`,
      plate,
      vehicle,
      pass: {
        plate,
        vehicleLabel: formatVehicleLabel(vehicle),
        vehicleType: vehicle.type,
        vehicleColor: vehicle.colorId,
        shiftDate: night.shiftDate,
        hasStamp: true,
        authorizedOccupants: 1,
        driverCode
      },
      headlightsOn: true,
      handprintOnGlass: false,
      forestEyes: false,
      extraPassenger: false,
      driverState: 'normal',
      radioStatic: false,
      anomalyId,
      duplicateOfIndex: null
    };

    if (anomalyCfg) {
      if (anomalyCfg.passOverride.plateMismatch) {
        car.pass.plate = mutatePlate(plate, usedPlates, rng);
      }
      if (anomalyCfg.passOverride.hasStamp === false) {
        car.pass.hasStamp = false;
      }
      if (anomalyCfg.passOverride.expiredDate) {
        car.pass.shiftDate = night.expiredDate;
      }
      if (anomalyCfg.passOverride.carMismatch) {
        const fakeVehicle = pickDifferentVehicle(vehicle, rng);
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
      }
    }

    cars.push(car);
  }

  return cars;
}
