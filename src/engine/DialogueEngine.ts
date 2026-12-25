import type {
  CarEncounter,
  InterrogationExchange,
  InterrogationQuestion,
  InterrogationState,
  InterrogationTopic,
  OscilloscopeProfile
} from './types';

export function getOscilloscopeReadout(profile: OscilloscopeProfile): string {
  switch (profile) {
    case 'loop':
      return 'СИГНАЛ: ЦИКЛ 100% · СИНТЕЗ «ЭХО»';
    case 'static':
      return 'СИГНАЛ: ИНФРАЗВУК · ПОМЕХИ КАНАЛА';
    case 'nervous':
      return 'СИГНАЛ: ЖИВОЙ · ПОВЫШЕННЫЙ ПУЛЬС';
    case 'natural':
    default:
      return 'СИГНАЛ: ЖИВОЙ · ЕСТЕСТВЕННАЯ РЕЧЬ';
  }
}

export function buildInterrogationQuestions(car: CarEncounter): InterrogationQuestion[] {
  const questions: InterrogationQuestion[] = [
    {
      id: 'route',
      label: 'Назовите ваш сектор и цель маршрута',
      asked: false
    },
    {
      id: 'cargo',
      label:
        car.fixableIssue?.kind === 'missing_waybill' && !car.fixableIssue.resolved
          ? 'Что везёте? Где доп. накладная?'
          : 'Что везёте в багажнике / кузове?',
      asked: false
    }
  ];

  if (!car.headlightsOn) {
    questions.push({
      id: 'headlights',
      label: 'Почему вы подъехали без ближнего света?',
      asked: false
    });
  } else if (car.extraPassenger || car.handprintOnGlass) {
    questions.push({
      id: 'cabin',
      label: 'Кто в салоне? Что это на стекле?',
      asked: false
    });
  } else {
    questions.push({
      id: 'check',
      label: 'Контроль связи: повторите дату и номер',
      asked: false
    });
  }

  return questions;
}

export function createInitialInterrogation(car: CarEncounter | null): InterrogationState {
  if (!car) {
    return {
      open: false,
      questions: [],
      history: [],
      lastOscilloscope: 'natural',
      signalReadout: 'КАНАЛ ОЖИДАНИЯ'
    };
  }
  const initialOsc: OscilloscopeProfile = car.radioStatic ? 'static' : 'natural';
  return {
    open: false,
    questions: buildInterrogationQuestions(car),
    history: [],
    lastOscilloscope: initialOsc,
    signalReadout: 'НАЖМИТЕ ВОПРОС ДЛЯ ЗАМЕРА ВОЛНЫ'
  };
}

export interface AskQuestionOutcome {
  exchange: InterrogationExchange;
  mutatedCar: CarEncounter;
  resolvedFixable: boolean;
  headlightsTurnedOn: boolean;
}

export function evaluateInterrogationQuestion(
  car: CarEncounter,
  topic: InterrogationTopic,
  questionLabel: string
): AskQuestionOutcome {
  const updatedCar: CarEncounter = {
    ...car,
    pass: { ...car.pass },
    fixableIssue: car.fixableIssue ? { ...car.fixableIssue } : null
  };

  let answer = '';
  let resolvedFixable = false;
  let headlightsTurnedOn = false;
  let suspiciousTag: string | undefined;

  const osc: OscilloscopeProfile = updatedCar.voiceLoopEcho
    ? 'loop'
    : updatedCar.radioStatic
      ? 'static'
      : updatedCar.oscilloscopeProfile;

  // Empty driver seat or distorted driver special behavior
  if (updatedCar.driverState === 'empty') {
    answer = '... [в динамике только ровный гул мотора и глухой щелчок реле] ...';
    suspiciousTag = 'НЕТ ГОЛОСА';
    return {
      exchange: {
        topic,
        question: questionLabel,
        answer,
        oscilloscope: 'static',
        suspiciousTag
      },
      mutatedCar: updatedCar,
      resolvedFixable: false,
      headlightsTurnedOn: false
    };
  }

  // Voice Loop Echo repeats the exact same phrase mechanically on every question
  if (updatedCar.voiceLoopEcho) {
    answer = `${updatedCar.intercomLine} ${updatedCar.intercomLine}`;
    suspiciousTag = 'МЕХАНИЧЕСКИЙ ЦИКЛ';
    return {
      exchange: {
        topic,
        question: questionLabel,
        answer,
        oscilloscope: 'loop',
        suspiciousTag
      },
      mutatedCar: updatedCar,
      resolvedFixable: false,
      headlightsTurnedOn: false
    };
  }

  if (topic === 'route') {
    if (updatedCar.anomalyId === 'interrogation_lie_route') {
      answer = `Еду в «${updatedCar.spokenRoute}», срочный вызов. Открывай, не задерживай.`;
      suspiciousTag = 'СВЕРЬ С ПРОПУСКОМ';
    } else if (updatedCar.anomalyId === 'duplicate_car') {
      answer = `В «${updatedCar.spokenRoute}», я только выехал с трассы, раньше здесь не проезжал.`;
    } else {
      answer = `Направляюсь в «${updatedCar.spokenRoute}», всё как вписано в пропуск.`;
    }
  } else if (topic === 'cargo') {
    if (updatedCar.fixableIssue?.kind === 'missing_waybill' && !updatedCar.fixableIssue.resolved) {
      updatedCar.pass.waybillVerified = true;
      updatedCar.fixableIssue.resolved = true;
      resolvedFixable = true;
      answer = `Ой, извини, талон завалился под козырёк! Вот доп. накладная — везу «${updatedCar.spokenCargo}».`;
      suspiciousTag = 'НАКЛАДНАЯ ПОДТВЕРЖДЕНА';
    } else if (updatedCar.anomalyId === 'interrogation_lie_cargo') {
      answer = `В кузове только «${updatedCar.spokenCargo}», ничего лишнего. Рентген можешь не включать.`;
      suspiciousTag = 'ПРОВЕРЬ РЕНТГЕНОМ';
    } else if (updatedCar.anomalyId === 'trunk_entity') {
      answer = `В багажнике «${updatedCar.spokenCargo}». Замок замёрз, сам не открою.`;
    } else {
      answer = `Везу «${updatedCar.spokenCargo}», всё строго по накладной.`;
    }
  } else if (topic === 'headlights') {
    if (updatedCar.fixableIssue?.kind === 'forgot_headlights' && !updatedCar.fixableIssue.resolved) {
      updatedCar.headlightsOn = true;
      updatedCar.fixableIssue.resolved = true;
      resolvedFixable = true;
      headlightsTurnedOn = true;
      answer = 'Виноват, командир! На повороте переключил на габариты. Вот — включил ближний!';
      suspiciousTag = 'ФАРЫ ВКЛЮЧЕНЫ';
    } else {
      answer = 'Свет режет глаза в тумане. Мне и так всё видно, поднимай шлагбаум.';
      suspiciousTag = 'ОТКАЗ ВКЛЮЧИТЬ СВЕТ';
    }
  } else if (topic === 'cabin') {
    if (updatedCar.extraPassenger) {
      answer = 'Да один я еду, это брезент на заднем сиденье. Выключи прожектор!';
    } else if (updatedCar.handprintOnGlass) {
      answer = 'Просто конденсат и сажа от печки. Не тяни, пускай уже.';
    } else {
      answer = 'В салоне один, стекло чистое, всё по уставу.';
    }
  } else {
    // 'check'
    if (updatedCar.anomalyId === 'expired_date') {
      answer = `Сегодня ${updatedCar.pass.shiftDate}, номер ${updatedCar.plate}. Всё верно же?`;
    } else if (updatedCar.anomalyId === 'plate_mismatch') {
      answer = `Номер ${updatedCar.pass.plate}, дата ${updatedCar.pass.shiftDate}. Проверяй быстрее.`;
    } else if (updatedCar.anomalyId === 'uv_forged_stamp') {
      answer = `Дата ${updatedCar.pass.shiftDate}, номер ${updatedCar.plate}. Печать свежая, только поставили.`;
    } else {
      answer = `Связь слышу хорошо: дата ${updatedCar.pass.shiftDate}, номер ${updatedCar.plate}.`;
    }
  }

  return {
    exchange: {
      topic,
      question: questionLabel,
      answer,
      oscilloscope: osc,
      resolvedFixable,
      suspiciousTag
    },
    mutatedCar: updatedCar,
    resolvedFixable,
    headlightsTurnedOn
  };
}
