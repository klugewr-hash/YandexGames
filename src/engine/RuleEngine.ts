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
  const isFixableHeadlights =
    car.fixableIssue?.kind === 'forgot_headlights' && !car.fixableIssue.resolved;
  if (!car.headlightsOn && !headlightsExempt && !isFixableHeadlights) {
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
  if (car.uvForgedStamp || !car.pass.uvWatermarkValid) {
    detected.push('uv_forged_stamp');
  }
  if (car.voiceLoopEcho || car.oscilloscopeProfile === 'loop') {
    detected.push('voice_loop_echo');
  }
  if (car.spokenRoute !== car.pass.routeSector) {
    detected.push('interrogation_lie_route');
  }
  if (car.xrayCargoLabel !== car.pass.cargoLabel) {
    detected.push('interrogation_lie_cargo');
  }
  if (car.blinklessStare) {
    detected.push('blinkless_stare');
  }
  if (car.xrayHeartRateBpm <= 0) {
    detected.push('heartbeat_zero');
  }
  if (car.pass.photoNpcId && car.driver.npcId && car.pass.photoNpcId !== car.driver.npcId) {
    detected.push('photo_mismatch');
  }
  if (car.clockDesync) {
    detected.push('clock_desync_pass');
  }
  if (car.wrongMirrorReflection) {
    detected.push('wrong_reflection_mirror');
  }
  if (car.queueGhostSkip) {
    detected.push('queue_ghost_skip');
  }
  if (car.wrongWeatherCar) {
    detected.push('wrong_weather_car');
  }
  if (car.mimicKnownNpc) {
    detected.push('mimic_known_npc');
  }
  if (car.cameraFeedLoop) {
    detected.push('camera_feed_loop');
  }
  if (car.selfPassDoppelganger) {
    detected.push('self_pass_doppelganger');
  }
  if (car.boothKnockMimic) {
    detected.push('booth_knock_mimic');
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

function hasUnresolvedFixableIssue(
  car: CarEncounter,
  activeDirective?: ActiveDirective | null
): boolean {
  if (!car.fixableIssue || car.fixableIssue.resolved) return false;
  if (
    car.fixableIssue.kind === 'forgot_headlights' &&
    activeDirective?.effect === 'headlights_exempt'
  ) {
    return false;
  }
  return true;
}

export function evaluateDecision(
  decision: PlayerDecision,
  car: CarEncounter,
  night: NightConfig,
  passedLog: PassedLogEntry[],
  anomalyMap: Map<AnomalyId, AnomalyConfig> = createAnomalyMap(ANOMALIES),
  activeDirective?: ActiveDirective | null
): DecisionResult {
  if (car.storyDilemma) {
    const outcome =
      decision === 'allow' ? car.storyDilemma.allowOutcome : car.storyDilemma.denyOutcome;
    return {
      correct: true,
      expectedDecision: decision,
      anomalyId: null,
      detectedAnomalies: [],
      directiveTriggered: false,
      storyOutcome: outcome,
      reason: outcome.reason,
      carPassed: decision === 'allow'
    };
  }

  const detected = detectAnomalies(car, night, passedLog, activeDirective);
  const primaryAnomalyId = detected[0] ?? null;
  const directiveBlocked = isBlockedByDirective(car, activeDirective);
  const fixableUnresolved = hasUnresolvedFixableIssue(car, activeDirective);
  const expectedDecision: PlayerDecision =
    primaryAnomalyId || directiveBlocked || fixableUnresolved ? 'deny' : 'allow';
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

  if (fixableUnresolved && car.fixableIssue) {
    const isHeadlights = car.fixableIssue.kind === 'forgot_headlights';
    if (correct) {
      return {
        correct: true,
        expectedDecision: 'deny',
        anomalyId: null,
        detectedAnomalies: [],
        directiveTriggered: false,
        fixableUnresolved: true,
        reason: isHeadlights
          ? 'Отказ по регламенту засчитан, но за рулём был живой — можно было уточнить [Q] и попросить включить фары.'
          : 'Отказ по регламенту засчитан, но у водителя была накладная — стоило уточнить по рации [Q].',
        carPassed: false
      };
    }
    return {
      correct: false,
      expectedDecision: 'deny',
      anomalyId: null,
      detectedAnomalies: [],
      directiveTriggered: false,
      fixableUnresolved: true,
      reason: isHeadlights
        ? 'Машина ушла без ближнего света — надо было попросить включить фары через [Q] или развернуть.'
        : 'Машина ушла без накладной — надо было уточнить груз через [Q] или развернуть.',
      carPassed: true
    };
  }

  const fixableHelped = Boolean(car.fixableIssue?.resolved);
  const savedByHeadlightExemption =
    !car.headlightsOn && activeDirective?.effect === 'headlights_exempt';

  if (correct) {
    return {
      correct: true,
      expectedDecision: 'allow',
      anomalyId: null,
      detectedAnomalies: [],
      directiveTriggered: savedByHeadlightExemption,
      fixableHelped,
      reason: fixableHelped
        ? `${car.fixableIssue!.resolutionNote} Шлагбаум поднят.`
        : savedByHeadlightExemption
          ? 'Ориентировка учтена: фары сегодня не требуются. Шлагбаум поднят.'
          : 'Бумаги и машина чистые. Шлагбаум поднят.',
      carPassed: true
    };
  }

  return {
    correct: false,
    expectedDecision: 'allow',
    anomalyId: null,
    detectedAnomalies: [],
    directiveTriggered: savedByHeadlightExemption,
    fixableHelped,
    reason: savedByHeadlightExemption
      ? 'Шла ориентировка: машины без фар сегодня велено пропускать.'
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
  if (hasUnresolvedFixableIssue(car, activeDirective) && car.fixableIssue) {
    return {
      text:
        car.fixableIssue.kind === 'forgot_headlights'
          ? 'Водитель похож на живого, а фары не горят — жми «Уточнить» [Q] и попроси включить свет.'
          : 'У водителя не подтверждена накладная — жми «Уточнить» [Q] и спроси про груз.',
      zone: 'interrogate'
    };
  }
  if (isBlockedByDirective(car, activeDirective) && activeDirective) {
    return {
      text: `Сверься с ориентировкой в регламенте: ${activeDirective.stickyText}`,
      zone: 'scene'
    };
  }
  if (!car.headlightsOn && activeDirective?.effect === 'headlights_exempt') {
    return {
      text: 'По ориентировке фары сегодня не нужны — остальное чисто, пропускай.',
      zone: 'pass'
    };
  }
  return {
    text: 'По сводке всё чисто — сверь пропуск и поднимай шлагбаум.',
    zone: 'pass'
  };
}
