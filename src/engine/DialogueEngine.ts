import type {
  CarEncounter,
  DriverPersonaId,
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
      return 'СИГНАЛ: ЖИВОЙ · ЧАСТЫЙ ПУЛЬС';
    case 'natural':
    default:
      return 'СИГНАЛ: ЖИВОЙ · РОВНАЯ РЕЧЬ';
  }
}

export function buildInterrogationQuestions(car: CarEncounter): InterrogationQuestion[] {
  const questions: InterrogationQuestion[] = [];

  if (car.storyDilemma) {
    questions.push({
      id: 'dilemma',
      label: car.storyDilemma.questionLabel,
      asked: false
    });
  }

  questions.push(
    {
      id: 'route',
      label: 'Куда едете? Назовите сектор.',
      asked: false
    },
    {
      id: 'cargo',
      label:
        car.fixableIssue?.kind === 'missing_waybill' && !car.fixableIssue.resolved
          ? 'Что в кузове? Где доп. накладная?'
          : 'Что везёте в багажнике / кузове?',
      asked: false
    }
  );

  if (!car.storyDilemma) {
    if (!car.headlightsOn) {
      questions.push({
        id: 'headlights',
        label: 'Почему без ближнего света?',
        asked: false
      });
    } else if (car.extraPassenger || car.handprintOnGlass) {
      questions.push({
        id: 'cabin',
        label: 'Кто в салоне? Что это на стекле?',
        asked: false
      });
    } else if (car.storyQuestionLabel) {
      questions.push({
        id: 'dilemma',
        label: car.storyQuestionLabel,
        asked: false
      });
    } else {
      questions.push({
        id: 'check',
        label: 'Проверка связи: дата и номер.',
        asked: false
      });
    }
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
    signalReadout: 'ВЫБЕРИ ВОПРОС ДЛЯ ЗАМЕРА ВОЛНЫ'
  };
}

export interface AskQuestionOutcome {
  exchange: InterrogationExchange;
  mutatedCar: CarEncounter;
  resolvedFixable: boolean;
  headlightsTurnedOn: boolean;
  unlockedClueId?: string;
}

function formatCleanRouteReply(persona: DriverPersonaId, route: string): string {
  switch (persona) {
    case 'trucker':
      return `Тяну в «${route}». Трасса мокрая, еле дошёл.`;
    case 'engineer':
      return `По наряду в «${route}», ночной осмотр линии.`;
    case 'medic':
      return `Дежурный выезд в «${route}», там смена ждёт.`;
    case 'courier':
      return `Мне в «${route}», пакет сдать и обратно.`;
    case 'veteran':
      return `В «${route}», как всегда по вторникам. В бланке всё написано.`;
    case 'inspector':
    default:
      return `Направляюсь в «${route}», сверь с пропуском.`;
  }
}

function formatCleanCargoReply(persona: DriverPersonaId, cargo: string): string {
  switch (persona) {
    case 'trucker':
      return `В кузове «${cargo}», ремнями стянул на базе.`;
    case 'engineer':
      return `Везу «${cargo}» — всё по накладной.`;
    case 'medic':
      return `С собой «${cargo}», ничего постороннего.`;
    case 'courier':
      return `Обычная поставка: «${cargo}».`;
    case 'veteran':
      return `Что велят, то и везу: «${cargo}».`;
    case 'inspector':
    default:
      return `По описи «${cargo}», можешь глянуть на рентгене.`;
  }
}

function formatCleanCheckReply(persona: DriverPersonaId, date: string, plate: string): string {
  switch (persona) {
    case 'trucker':
      return `Слышу, брат: число ${date}, номер ${plate}.`;
    case 'medic':
      return `Да, связь чистая: ${date}, госномер ${plate}.`;
    case 'veteran':
      return `Да слышу я. Сегодня ${date}, номер ${plate}.`;
    default:
      return `Принял: дата ${date}, номер ${plate}.`;
  }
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

  // Empty driver seat special behavior
  if (updatedCar.driverState === 'empty') {
    answer = '... [в динамике ровный гул мотора и сухой щелчок реле] ...';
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

  const persona = updatedCar.driver.personaId;
  let unlockedClueId: string | undefined;

  if (topic === 'dilemma') {
    if (updatedCar.storyDilemma) {
      answer = updatedCar.storyDilemma.questionAnswer;
      suspiciousTag = updatedCar.storyDilemma.suspiciousTag ?? 'СЮЖЕТНЫЙ ВЫБОР';
    } else if (updatedCar.storyQuestionAnswer) {
      answer = updatedCar.storyQuestionAnswer;
      if (updatedCar.storyClueOnTalk) {
        unlockedClueId = updatedCar.storyClueOnTalk;
        suspiciousTag = 'НОВАЯ УЛИКА ДЛЯ ДОСКИ';
      }
    } else {
      answer = formatCleanCheckReply(persona, updatedCar.pass.shiftDate, updatedCar.plate);
    }
  } else if (topic === 'route') {
    if (updatedCar.mimicKnownNpc && updatedCar.mimicWrongMemory) {
      answer = updatedCar.mimicWrongMemory;
      suspiciousTag = 'ОШИБКА В ПАМЯТИ · ДВОЙНИК';
    } else if (updatedCar.anomalyId === 'interrogation_lie_route') {
      answer = `В «${updatedCar.spokenRoute}», срочный вызов. Открывай, не держи.`;
      suspiciousTag = 'СВЕРЬ С ПРОПУСКОМ';
    } else if (updatedCar.anomalyId === 'duplicate_car') {
      answer = `В «${updatedCar.spokenRoute}», только свернул с трассы, раньше тут не был.`;
    } else {
      answer = formatCleanRouteReply(persona, updatedCar.spokenRoute);
    }
  } else if (topic === 'cargo') {
    if (updatedCar.fixableIssue?.kind === 'missing_waybill' && !updatedCar.fixableIssue.resolved) {
      updatedCar.pass.waybillVerified = true;
      updatedCar.fixableIssue.resolved = true;
      resolvedFixable = true;
      answer = `Ой, талон за козырёк уполз! Вот накладная — везу «${updatedCar.spokenCargo}».`;
      suspiciousTag = 'НАКЛАДНАЯ ПОДТВЕРЖДЕНА';
    } else if (updatedCar.anomalyId === 'interrogation_lie_cargo') {
      answer = `В кузове только «${updatedCar.spokenCargo}», железо одно. Рентген не гоняй зря.`;
      suspiciousTag = 'ПРОВЕРЬ РЕНТГЕНОМ';
    } else if (updatedCar.anomalyId === 'trunk_entity') {
      answer = `В багажнике «${updatedCar.spokenCargo}». Замок прихватило морозом, не открою.`;
    } else {
      answer = formatCleanCargoReply(persona, updatedCar.spokenCargo);
    }
  } else if (topic === 'headlights') {
    if (updatedCar.fixableIssue?.kind === 'forgot_headlights' && !updatedCar.fixableIssue.resolved) {
      updatedCar.headlightsOn = true;
      updatedCar.fixableIssue.resolved = true;
      resolvedFixable = true;
      headlightsTurnedOn = true;
      answer = 'Виноват, дежурный! На повороте сбросил на габариты. Вот — включил ближний.';
      suspiciousTag = 'ФАРЫ ВКЛЮЧЕНЫ';
    } else {
      answer = 'Свет режет глаза в тумане. Мне и так всё видно, поднимай шлагбаум.';
      suspiciousTag = 'ОТКАЗ ВКЛЮЧИТЬ СВЕТ';
    }
  } else if (topic === 'cabin') {
    if (updatedCar.extraPassenger) {
      answer = 'Один я еду, сзади брезент накинут. Выключи прожектор!';
    } else if (updatedCar.handprintOnGlass) {
      answer = 'Конденсат и копоть от печки. Не тяни, открывай.';
    } else {
      answer = 'В кабине один, стекло чистое.';
    }
  } else {
    // 'check'
    if (updatedCar.mimicKnownNpc && updatedCar.mimicWrongMemory) {
      answer = updatedCar.mimicWrongMemory;
      suspiciousTag = 'ОШИБКА В ПАМЯТИ · ДВОЙНИК';
    } else if (updatedCar.selfPassDoppelganger) {
      answer = 'Алексей Громов, пост КПП-9. Всё совпадает — открой мне мой шлагбаум.';
      suspiciousTag = 'ТВОЁ ИМЯ В ПРОПУСКЕ';
    } else if (updatedCar.clockDesync) {
      answer = `Время в бланке ${updatedCar.pass.issuedTime ?? '04:40'}. Это у тебя часы встали.`;
      suspiciousTag = 'СВЕРЬ ЧАСЫ ПОСТА';
    } else if (updatedCar.wrongWeatherCar) {
      answer = 'Кузов сухой, потому что в боксе стоял. Хватит разглядывать, открывай.';
      suspiciousTag = 'СУХОЙ КУЗОВ';
    } else if (updatedCar.boothKnockMimic) {
      answer = 'Я уже у твоей двери стою, Алексей. Открой засов, тут холодно.';
      suspiciousTag = 'ПРОВЕРЬ ГЛАЗОК [L]';
    } else if (updatedCar.anomalyId === 'expired_date') {
      answer = `Число ${updatedCar.pass.shiftDate}, номер ${updatedCar.plate}. Всё же верно?`;
    } else if (updatedCar.anomalyId === 'plate_mismatch') {
      answer = `Номер ${updatedCar.pass.plate}, число ${updatedCar.pass.shiftDate}. Пускай быстрее.`;
    } else if (updatedCar.anomalyId === 'uv_forged_stamp') {
      answer = `Дата ${updatedCar.pass.shiftDate}, номер ${updatedCar.plate}. Печать свежая, с базы.`;
    } else {
      answer = formatCleanCheckReply(persona, updatedCar.pass.shiftDate, updatedCar.plate);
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
    headlightsTurnedOn,
    unlockedClueId
  };
}
