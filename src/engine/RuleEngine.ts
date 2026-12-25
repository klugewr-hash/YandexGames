import { ANOMALIES, createAnomalyMap } from './NightGenerator';
import type {
  ActiveDirective,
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
  passedLog: PassedLogEntry[],
  activeDirective?: ActiveDirective | null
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
  const headlightsExempt = activeDirective?.effect === 'headlights_exempt';
  if (!car.headlightsOn && !headlightsExempt) {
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
  if (car.xrayBoneAnomaly) {
    detected.push('bone_anomaly');
  }
  if (car.xrayTrunkEntity) {
    detected.push('trunk_entity');
  }
  if (car.xrayUndercarriageDevice) {
    detected.push('undercarriage_device');
  }

  return detected;
}

function isBlockedByDirective(
  car: CarEncounter,
  activeDirective?: ActiveDirective | null
): boolean {
  if (!activeDirective) return false;
  if (
    activeDirective.effect === 'ban_color' &&
    activeDirective.targetColor &&
    car.vehicle.colorId === activeDirective.targetColor
  ) {
    return true;
  }
  return false;
}

export function evaluateDecision(
  decision: PlayerDecision,
  car: CarEncounter,
  night: NightConfig,
  passedLog: PassedLogEntry[],
  anomalyMap: Map<AnomalyId, AnomalyConfig> = createAnomalyMap(ANOMALIES),
  activeDirective?: ActiveDirective | null
): DecisionResult {
  const detected = detectAnomalies(car, night, passedLog, activeDirective);
  const primaryAnomalyId = detected[0] ?? null;
  const directiveBlocked = isBlockedByDirective(car, activeDirective);
  const expectedDecision: PlayerDecision =
    primaryAnomalyId || directiveBlocked ? 'deny' : 'allow';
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
      directiveTriggered: false,
      reason,
      carPassed: decision === 'allow'
    };
  }

  if (directiveBlocked && activeDirective) {
    return {
      correct,
      expectedDecision: 'deny',
      anomalyId: null,
      detectedAnomalies: [],
      directiveTriggered: true,
      reason:
        activeDirective.failReason ??
        `Действовала ориентировка диспетчера: ${activeDirective.stickyText}`,
      carPassed: decision === 'allow'
    };
  }

  const savedByHeadlightExemption =
    !car.headlightsOn && activeDirective?.effect === 'headlights_exempt';

  if (correct) {
    return {
      correct: true,
      expectedDecision: 'allow',
      anomalyId: null,
      detectedAnomalies: [],
      directiveTriggered: savedByHeadlightExemption,
      reason: savedByHeadlightExemption
        ? 'Ориентировка учтена: фары сегодня не требуются. Шлагбаум поднят.'
        : 'Документы и машина в порядке. Шлагбаум поднят.',
      carPassed: true
    };
  }

  return {
    correct: false,
    expectedDecision: 'allow',
    anomalyId: null,
    detectedAnomalies: [],
    directiveTriggered: savedByHeadlightExemption,
    reason: savedByHeadlightExemption
      ? 'Действовала ориентировка: машины без фар сегодня нужно было пропускать.'
      : 'Машина была чистой — её следовало пропустить.',
    carPassed: false
  };
}

export function getRadioHintForCar(
  car: CarEncounter,
  night: NightConfig,
  passedLog: PassedLogEntry[],
  anomalyMap: Map<AnomalyId, AnomalyConfig> = createAnomalyMap(ANOMALIES),
  activeDirective?: ActiveDirective | null
): { text: string; zone: HighlightZone | null } {
  const detected = detectAnomalies(car, night, passedLog, activeDirective);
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
  if (isBlockedByDirective(car, activeDirective) && activeDirective) {
    return {
      text: `Помни об ориентировке в регламенте: ${activeDirective.stickyText}`,
      zone: 'scene'
    };
  }
  if (!car.headlightsOn && activeDirective?.effect === 'headlights_exempt') {
    return {
      text: 'По ориентировке фары сегодня не требуются — остальное чисто, можно пропускать.',
      zone: 'pass'
    };
  }
  return {
    text: 'По докладу рации всё чисто — сверь пропуск и можешь пропускать.',
    zone: 'pass'
  };
}
