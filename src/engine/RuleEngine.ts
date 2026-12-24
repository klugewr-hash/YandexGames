import { ANOMALIES, createAnomalyMap } from './NightGenerator';
import type {
  AnomalyConfig,
  AnomalyId,
  CarEncounter,
  DecisionResult,
  HighlightZone,
  NightConfig,
  PassedLogEntry,
  PlayerDecision
} from './types';

export function detectAnomalies(
  car: CarEncounter,
  night: NightConfig,
  passedLog: PassedLogEntry[]
): AnomalyId[] {
  const detected: AnomalyId[] = [];

  if (car.pass.plate !== car.plate) {
    detected.push('plate_mismatch');
  }
  if (!car.pass.hasStamp) {
    detected.push('missing_stamp');
  }
  if (car.pass.shiftDate !== night.shiftDate) {
    detected.push('expired_date');
  }
  if (
    car.pass.vehicleType !== car.vehicle.type ||
    car.pass.vehicleColor !== car.vehicle.colorId
  ) {
    detected.push('car_mismatch');
  }
  if (!car.headlightsOn) {
    detected.push('headlights_off');
  }
  if (car.handprintOnGlass) {
    detected.push('handprint_glass');
  }
  if (passedLog.some((entry) => entry.plate === car.plate)) {
    detected.push('duplicate_car');
  }
  if (car.forestEyes) {
    detected.push('forest_eyes');
  }
  if (car.extraPassenger) {
    detected.push('extra_passenger');
  }
  if (car.driverState === 'empty') {
    detected.push('empty_driver_seat');
  }
  if (car.driverState === 'distorted') {
    detected.push('distorted_driver');
  }
  if (car.radioStatic) {
    detected.push('radio_static');
  }

  return detected;
}

export function evaluateDecision(
  decision: PlayerDecision,
  car: CarEncounter,
  night: NightConfig,
  passedLog: PassedLogEntry[],
  anomalyMap: Map<AnomalyId, AnomalyConfig> = createAnomalyMap(ANOMALIES)
): DecisionResult {
  const detected = detectAnomalies(car, night, passedLog);
  const primaryAnomalyId = detected[0] ?? null;
  const expectedDecision: PlayerDecision = primaryAnomalyId ? 'deny' : 'allow';
  const correct = decision === expectedDecision;

  if (primaryAnomalyId) {
    const config = anomalyMap.get(primaryAnomalyId);
    const reason = config
      ? config.failReason
      : 'Обнаружено нарушение регламента КПП-9.';

    return {
      correct,
      expectedDecision,
      anomalyId: primaryAnomalyId,
      detectedAnomalies: detected,
      reason,
      carPassed: decision === 'allow'
    };
  }

  if (correct) {
    return {
      correct: true,
      expectedDecision: 'allow',
      anomalyId: null,
      detectedAnomalies: [],
      reason: 'Документы и машина в порядке. Шлагбаум поднят.',
      carPassed: true
    };
  }

  return {
    correct: false,
    expectedDecision: 'allow',
    anomalyId: null,
    detectedAnomalies: [],
    reason: 'Машина была чистой — её следовало пропустить.',
    carPassed: false
  };
}

export function getRadioHintForCar(
  car: CarEncounter,
  night: NightConfig,
  passedLog: PassedLogEntry[],
  anomalyMap: Map<AnomalyId, AnomalyConfig> = createAnomalyMap(ANOMALIES)
): { text: string; zone: HighlightZone | null } {
  const detected = detectAnomalies(car, night, passedLog);
  const primary = detected[0];
  if (primary) {
    const config = anomalyMap.get(primary);
    if (config) {
      return {
        text: config.radioHint,
        zone: config.highlightZone
      };
    }
  }
  return {
    text: 'По докладу рации всё чисто — сверь пропуск и можешь пропускать.',
    zone: 'pass'
  };
}
