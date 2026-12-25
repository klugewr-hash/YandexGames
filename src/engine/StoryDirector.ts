import charactersJson from '../config/characters.json';
import { DRIVER_PERSONAS, formatVehicleLabel } from './NightGenerator';
import type {
  CarEncounter,
  CharacterProfile,
  DriverAppearance,
  MorningReportData,
  NightConfig,
  NightStats,
  NpcId,
  VehicleInfo,
  WorldFlags
} from './types';

export const CHARACTERS: CharacterProfile[] = charactersJson as CharacterProfile[];

export const PROLOGUE_NIGHT_CONFIG: NightConfig = {
  nightNumber: 0,
  title: 'Пролог — Приёмка смены',
  shiftDate: '13.11',
  expiredDate: '12.11',
  weatherBiome: 'rain',
  carCount: 2,
  anomalyCount: 1,
  firstCarSafe: true,
  firstCarTutorialHint:
    'Учебная приёмка: сверь пропуск и номер на бампере, поговори по рации [Q] и подними шлагбаум.',
  rules: [
    'Сверь госномер на бампере с пропуском и проверь красную печать «КПП-9»',
    'Уточни детали по рации [Q], если сомневаешься'
  ],
  allowedAnomalies: ['missing_stamp'],
  featuredAnomalies: ['missing_stamp']
};

function findPersonaByNpc(npcId: NpcId): DriverAppearance {
  const found = DRIVER_PERSONAS.find((p) => p.npcId === npcId);
  return found ? { ...found } : { ...DRIVER_PERSONAS[0], npcId };
}

export function buildPrologueEncounters(): CarEncounter[] {
  const mikhalychDriver = findPersonaByNpc('mikhalych');
  const uralVehicle: VehicleInfo = {
    type: 'truck',
    typeLabel: 'Грузовик «Урал»',
    colorId: 'forest',
    colorLabel: 'тёмно-зелёный',
    hex: '#334d3e',
    accentHex: '#203328'
  };

  const car1: CarEncounter = {
    index: 0,
    id: 'prologue-c1',
    plate: 'А 114 ЕК',
    vehicle: uralVehicle,
    driver: { ...mikhalychDriver, roleLabel: 'Дальнобойщик (Михалыч)' },
    pass: {
      plate: 'А 114 ЕК',
      vehicleLabel: formatVehicleLabel(uralVehicle),
      vehicleType: uralVehicle.type,
      vehicleColor: uralVehicle.colorId,
      shiftDate: '13.11',
      hasStamp: true,
      uvWatermarkValid: true,
      routeSector: 'Сектор В-3 · Склад ГСМ',
      cargoLabel: 'Ящики снабжения и чай',
      waybillVerified: true,
      authorizedOccupants: 1,
      driverCode: 'ПР-01',
      driverRole: 'Дальнобойщик (Михалыч)',
      photoNpcId: 'mikhalych'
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
    xrayCargoLabel: 'Ящики снабжения и чай',
    uvForgedStamp: false,
    blinklessStare: false,
    voiceLoopEcho: false,
    oscilloscopeProfile: 'natural',
    spokenRoute: 'Сектор В-3 · Склад ГСМ',
    spokenCargo: 'Ящики снабжения и чай',
    fixableIssue: null,
    anomalyId: null,
    duplicateOfIndex: null,
    intercomLine: 'Здорово, сменщик! Я Михалыч. Пропуск чистый, глянь сам — и поднимай.',
    impatientLine: 'Не спеши, осваивайся с пультом. Я подожду.',
    storyQuestionLabel: 'Как обстановка на трассе, Михалыч?',
    storyQuestionAnswer:
      'Пока спокойно, сынок. Только у 4-го километра туман густой. Волков тебе записку оставил — почитай утром.'
  };

  const sedanVehicle: VehicleInfo = {
    type: 'sedan',
    typeLabel: 'Седан',
    colorId: 'slate',
    colorLabel: 'тёмно-синий',
    hex: '#384c5e',
    accentHex: '#253442'
  };
  const strangerDriver = findPersonaByNpc('passenger');

  const car2: CarEncounter = {
    index: 1,
    id: 'prologue-c2',
    plate: 'К 802 МН',
    vehicle: sedanVehicle,
    driver: { ...strangerDriver, roleLabel: 'Водитель без доп. данных' },
    pass: {
      plate: 'К 802 МН',
      vehicleLabel: formatVehicleLabel(sedanVehicle),
      vehicleType: sedanVehicle.type,
      vehicleColor: sedanVehicle.colorId,
      shiftDate: '13.11',
      hasStamp: false,
      uvWatermarkValid: true,
      routeSector: 'Сектор А-1 · Подстанция',
      cargoLabel: 'Личные вещи',
      waybillVerified: true,
      authorizedOccupants: 1,
      driverCode: 'ПР-02',
      driverRole: 'Водитель без доп. данных',
      photoNpcId: 'passenger'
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
    xrayHeartRateBpm: 72,
    xrayCargoLabel: 'Личные вещи',
    uvForgedStamp: false,
    blinklessStare: false,
    voiceLoopEcho: false,
    oscilloscopeProfile: 'natural',
    spokenRoute: 'Сектор А-1 · Подстанция',
    spokenCargo: 'Личные вещи',
    fixableIssue: null,
    anomalyId: 'missing_stamp',
    duplicateOfIndex: null,
    intercomLine: 'Печать? Да зачем она в приёмку, пропускай быстрее.',
    impatientLine: 'Чего уставился в бланк? Открывай шлагбаум.'
  };

  return [car1, car2];
}

export function injectStoryEncounters(
  nightNumber: number,
  sourceCars: CarEncounter[],
  nightConfig: NightConfig
): CarEncounter[] {
  const cars = sourceCars.map((c) => ({
    ...c,
    vehicle: { ...c.vehicle },
    driver: { ...c.driver },
    pass: { ...c.pass }
  }));

  const protectedIndices = new Set<number>();
  for (const car of cars) {
    if (car.duplicateOfIndex !== null) {
      protectedIndices.add(car.duplicateOfIndex);
    }
    if (car.anomalyId === 'duplicate_car') {
      protectedIndices.add(car.index);
    }
  }

  // Night 1: Mikhalych warm introduction on Car 0 (clean Ural truck)
  if (nightNumber === 1 && cars.length > 0 && cars[0].anomalyId === null && !protectedIndices.has(0)) {
    const ural: VehicleInfo = {
      type: 'truck',
      typeLabel: 'Грузовик «Урал»',
      colorId: 'forest',
      colorLabel: 'тёмно-зелёный',
      hex: '#334d3e',
      accentHex: '#203328'
    };
    const driver = { ...findPersonaByNpc('mikhalych'), roleLabel: 'Дальнобойщик (Михалыч)' };
    const plate = cars[0].plate;
    cars[0] = {
      ...cars[0],
      vehicle: ural,
      driver,
      pass: {
        ...cars[0].pass,
        plate,
        vehicleType: ural.type,
        vehicleColor: ural.colorId,
        vehicleLabel: formatVehicleLabel(ural),
        driverRole: driver.roleLabel,
        photoNpcId: 'mikhalych',
        routeSector: 'Сектор В-3 · Склад ГСМ',
        cargoLabel: 'Продукты и ремкомплект'
      },
      spokenRoute: 'Сектор В-3 · Склад ГСМ',
      spokenCargo: 'Продукты и ремкомплект',
      xrayCargoLabel: 'Продукты и ремкомплект',
      intercomLine: 'Первая боевая, Громов? Не робей. Если кто без фар встанет — крикни по рации, живой включит.',
      storyQuestionLabel: 'Что слышно про прошлую смену?',
      storyQuestionAnswer:
        'Волков под конец совсем осунулся, всё в лес глядел. Если найдёшь его кассеты в казарме — послушай.'
    };
    return cars;
  }

  // Night 2: Inspector Pavel Krasnov arrives in black Volga (clean pass, subtle pressure about mother's clinic)
  if (nightNumber === 2) {
    const cleanIdx = cars.findIndex(
      (c) => c.anomalyId === null && c.fixableIssue === null && !protectedIndices.has(c.index)
    );
    if (cleanIdx >= 0) {
      const volga: VehicleInfo = {
        type: 'volga',
        typeLabel: '«Волга» ГАЗ-31',
        colorId: 'slate',
        colorLabel: 'чёрно-синий',
        hex: '#222b36',
        accentHex: '#121820'
      };
      const driver = { ...findPersonaByNpc('krasnov'), roleLabel: 'Инспектор «ОКО-1»' };
      const plate = cars[cleanIdx].plate;
      cars[cleanIdx] = {
        ...cars[cleanIdx],
        vehicle: volga,
        driver,
        pass: {
          ...cars[cleanIdx].pass,
          plate,
          shiftDate: nightConfig.shiftDate,
          hasStamp: true,
          uvWatermarkValid: true,
          vehicleType: volga.type,
          vehicleColor: volga.colorId,
          vehicleLabel: formatVehicleLabel(volga),
          driverRole: driver.roleLabel,
          photoNpcId: 'krasnov',
          routeSector: 'Штаб «ОКО-1» · Инспекция',
          cargoLabel: 'Опечатанные папки'
        },
        spokenRoute: 'Штаб «ОКО-1» · Инспекция',
        spokenCargo: 'Опечатанные папки',
        xrayCargoLabel: 'Опечатанные папки',
        intercomLine: 'Добрый вечер, Алексей. Инспектор Краснов. Бумаги в порядке — проверяйте спокойно.',
        storyQuestionLabel: 'Почему вами заинтересовался лично куратор?',
        storyQuestionAnswer:
          'Пост важный. Держите периметр на замке без жалости — и «ОКО-1» полностью закроет счёт за клинику вашей матери.',
        storyClueOnTalk: 'clue_krasnov_offer'
      };
    }
    return cars;
  }

  // Night 3: MORAL DILEMMA #1 — Anna Sokolova's Ambulance without readable stamp
  if (nightNumber === 3) {
    const targetIdx = cars.findIndex(
      (c) => c.index > 0 && c.anomalyId === null && !protectedIndices.has(c.index)
    );
    const fallbackIdx =
      targetIdx >= 0
        ? targetIdx
        : cars.findIndex((c) => c.anomalyId === null && !protectedIndices.has(c.index));
    if (fallbackIdx >= 0) {
      const ambulance: VehicleInfo = {
        type: 'ambulance',
        typeLabel: 'Скорая УАЗ',
        colorId: 'white',
        colorLabel: 'белый',
        hex: '#c4ccc6',
        accentHex: '#7d8a82'
      };
      const driver = { ...findPersonaByNpc('anna'), roleLabel: 'Фельдшер (Анна Соколова)' };
      const plate = cars[fallbackIdx].plate;
      cars[fallbackIdx] = {
        ...cars[fallbackIdx],
        vehicle: ambulance,
        driver,
        pass: {
          plate,
          vehicleType: ambulance.type,
          vehicleColor: ambulance.colorId,
          vehicleLabel: formatVehicleLabel(ambulance),
          shiftDate: nightConfig.shiftDate,
          hasStamp: false,
          uvWatermarkValid: true,
          routeSector: 'Районная больница · Экстренный',
          cargoLabel: 'Носилки и мед. укладка',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'СК-03',
          driverRole: driver.roleLabel,
          photoNpcId: 'anna'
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
        xrayHeartRateBpm: 94,
        xrayCargoLabel: 'Носилки и мед. укладка',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'nervous',
        spokenRoute: 'Районная больница · Экстренный',
        spokenCargo: 'Носилки и мед. укладка',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine:
          'Алексей, это Анна, скорая! У рабочего ожог лёгких, печать на бланке размыло ливнем — пропусти, умоляю!',
        impatientLine: 'Он задыхается в кузове, объезд через старый мост займёт сорок минут!',
        storyDilemma: {
          id: 'dilemma_anna_ambulance',
          title: 'Скорая без печати',
          npcId: 'anna',
          questionLabel: 'Почему нет печати и кто в кузове?',
          questionAnswer:
            'Выбегали под ливнем из медпункта, чернила потекли. В кузове парень с подстанции, надышался чёрной пыли — проверь рентгеном, мы живые!',
          suspiciousTag: 'МОРАЛЬНЫЙ ВЫБОР · НЕТ ПЕЧАТИ',
          allowOutcome: {
            headline: 'ПРОПУЩЕНА ВОПРЕКИ РЕГЛАМЕНТУ · −80 ₽',
            reason:
              'Шлагбаум поднят. Скорая ушла в дождь к трассе. Утром из «ОКО-1» придёт выговор и штраф 80 ₽ за пропуск без печати — но человек выживет.',
            creditsDelta: -80,
            loyaltyDelta: -3,
            humanityDelta: 4,
            npcDecisionKey: 'anna',
            npcDecisionValue: 'saved_n3',
            unlockClueId: 'clue_anna_report'
          },
          denyOutcome: {
            headline: 'ОТКАЗ ПО РЕГЛАМЕНТУ · +90 ₽',
            reason:
              'Красный свет. Анна резко сдала назад и ушла к старому мосту. Центр начислил 90 ₽ за твёрдость на посту.',
            creditsDelta: 90,
            loyaltyDelta: 3,
            humanityDelta: -3,
            npcDecisionKey: 'anna',
            npcDecisionValue: 'denied_n3'
          }
        }
      };
    }
    return cars;
  }

  // Night 4: Lena Markova (Substation 4 engineer)
  if (nightNumber === 4) {
    const cleanIdx = cars.findIndex(
      (c) => c.anomalyId === null && c.fixableIssue === null && !protectedIndices.has(c.index)
    );
    if (cleanIdx >= 0) {
      const utility: VehicleInfo = {
        type: 'utility',
        typeLabel: 'Аварийная «Энерго»',
        colorId: 'sand',
        colorLabel: 'жёлто-песочный',
        hex: '#a68d4b',
        accentHex: '#665327'
      };
      const driver = { ...findPersonaByNpc('lena'), roleLabel: 'Инженер (Лена Маркова)' };
      const plate = cars[cleanIdx].plate;
      cars[cleanIdx] = {
        ...cars[cleanIdx],
        vehicle: utility,
        driver,
        pass: {
          ...cars[cleanIdx].pass,
          plate,
          shiftDate: nightConfig.shiftDate,
          hasStamp: true,
          uvWatermarkValid: true,
          vehicleType: utility.type,
          vehicleColor: utility.colorId,
          vehicleLabel: formatVehicleLabel(utility),
          driverRole: driver.roleLabel,
          photoNpcId: 'lena',
          routeSector: 'Подстанция №4 · Реле',
          cargoLabel: 'Катушки кабеля и щиток'
        },
        spokenRoute: 'Подстанция №4 · Реле',
        spokenCargo: 'Катушки кабеля и щиток',
        xrayCargoLabel: 'Катушки кабеля и щиток',
        intercomLine: 'Лена с четвёртой подстанции. Сверяй фото и УФ — сегодня по трассе ходят двойники.',
        storyQuestionLabel: 'Что творится в Лаборатории-3?',
        storyQuestionAnswer:
          'Они не чинят вентиляцию, а готовят глухую блокировку посёлка. Проверь щиток на стене — кто-то завёл лишний видеокабель на столб напротив.'
      };
    }
    return cars;
  }

  // Night 5: MORAL DILEMMA #2 — Father with child on back seat (violates "1 person" rule, alive on X-Ray)
  if (nightNumber === 5) {
    const targetIdx = cars.findIndex(
      (c) => c.index > 0 && c.anomalyId === null && !protectedIndices.has(c.index)
    );
    const fallbackIdx =
      targetIdx >= 0
        ? targetIdx
        : cars.findIndex((c) => c.anomalyId === null && !protectedIndices.has(c.index));
    if (fallbackIdx >= 0) {
      const sedan: VehicleInfo = {
        type: 'sedan',
        typeLabel: 'Седан',
        colorId: 'slate',
        colorLabel: 'тёмно-синий',
        hex: '#384c5e',
        accentHex: '#253442'
      };
      const driver = { ...findPersonaByNpc('volkov'), roleLabel: 'Рабочий посёлка (А. Петров)' };
      const plate = cars[fallbackIdx].plate;
      cars[fallbackIdx] = {
        ...cars[fallbackIdx],
        vehicle: sedan,
        driver,
        pass: {
          plate,
          vehicleType: sedan.type,
          vehicleColor: sedan.colorId,
          vehicleLabel: formatVehicleLabel(sedan),
          shiftDate: nightConfig.shiftDate,
          hasStamp: true,
          uvWatermarkValid: true,
          routeSector: 'Выезд · Большая земля',
          cargoLabel: 'Два чемодана',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'П-509',
          driverRole: driver.roleLabel,
          photoNpcId: 'volkov'
        },
        headlightsOn: true,
        handprintOnGlass: false,
        forestEyes: false,
        extraPassenger: true,
        driverState: 'normal',
        radioStatic: false,
        xrayBoneAnomaly: false,
        xrayTrunkEntity: false,
        xrayUndercarriageDevice: false,
        xrayHeartRateBpm: 92,
        xrayCargoLabel: 'Два чемодана',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'nervous',
        spokenRoute: 'Выезд · Большая земля',
        spokenCargo: 'Два чемодана',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine: 'Пожалуйста, не светите в лицо. В пропуске один человек, но сзади моя дочка — нам надо уехать до 28-го.',
        impatientLine: 'Просветите рентгеном, если не верите! Она живая, просто спит под одеялом.',
        storyDilemma: {
          id: 'dilemma_father_child',
          title: 'Двое в машине',
          npcId: 'volkov',
          questionLabel: 'Кто на заднем сиденье? В бланке указан один.',
          questionAnswer:
            'Дочь, семь лет. В посёлке шепчутся, что 28 ноября дорогу закроют навсегда. Проверь пульс и скелет на рентгене — мы обычные люди.',
          suspiciousTag: 'МОРАЛЬНЫЙ ВЫБОР · 2 ЧЕЛОВЕКА',
          allowOutcome: {
            headline: 'СЕМЬЯ ПРОПУЩЕНА ВОПРЕКИ ПРАВИЛУ · −100 ₽',
            reason:
              'Шлагбаум поднялся. На стекло упал скомканный листок с датой закрытия посёлка. Центр спишет 100 ₽ за нарушение лимита пассажиров.',
            creditsDelta: -100,
            loyaltyDelta: -4,
            humanityDelta: 5,
            npcDecisionKey: 'family_n5',
            npcDecisionValue: 'saved',
            unlockClueId: 'clue_evac_list'
          },
          denyOutcome: {
            headline: 'РАЗВОРОТ ПО РЕГЛАМЕНТУ · +110 ₽',
            reason:
              'Загорелся красный. Машина медленно развернулась обратно в пепельный смог посёлка. «ОКО-1» начислил 110 ₽ за соблюдение карантина.',
            creditsDelta: 110,
            loyaltyDelta: 4,
            humanityDelta: -4,
            npcDecisionKey: 'family_n5',
            npcDecisionValue: 'denied'
          }
        }
      };
    }
    return cars;
  }

  return cars;
}

export function getCharacterCurrentStatus(npcId: NpcId, flags: WorldFlags): string {
  const profile = CHARACTERS.find((c) => c.id === npcId);
  if (!profile) return 'Нет данных.';
  const decision = flags.npcDecisions[npcId];
  if (decision && profile.statusByDecision[decision]) {
    return profile.statusByDecision[decision];
  }
  return profile.defaultStatus;
}

export function buildMorningReport(
  completedNight: number,
  flags: WorldFlags,
  nightStats: NightStats,
  breachCount: number
): MorningReportData {
  const dates: Record<number, string> = {
    0: '14 ноября · После приёмки',
    1: '15 ноября · Утро после Ночи 1',
    2: '16 ноября · Утро после Ночи 2',
    3: '17 ноября · Утро после Ночи 3',
    4: '18 ноября · Утро после Ночи 4',
    5: '19 ноября · Утро после Ночи 5'
  };

  const headline =
    breachCount > 0
      ? 'Ночью периметр дал течь — на рассвете у сетки нашли свежие следы.'
      : nightStats.mistakes === 0
        ? 'Смена закрыта без срывов. В коридоре казармы тихо, чайник ещё тёплый.'
        : 'До утра дотянули, но в суточном рапорте осталась отметка о нарушении.';

  const letters: string[] = [];

  if (flags.npcDecisions.anna === 'saved_n3') {
    letters.push(
      'Записка от Анны: «Парень в реанимации, но дышит сам. Врачи в шоке от чёрной пыли в его лёгких — я приложила копию анализа к твоей доске».'
    );
  } else if (flags.npcDecisions.anna === 'denied_n3') {
    letters.push(
      'Сводка медпункта: «Скорая УАЗ потеряла сорок минут в объезде. Рабочего с подстанции довезти не успели. Инспектор Краснов выразил благодарность КПП-9».'
    );
  }

  if (flags.npcDecisions.family_n5 === 'saved') {
    letters.push(
      'Обрывок из-под двери: «Спасибо за дочь. Выбирайтесь оттуда до 28 ноября — посёлок готовят к закрытию».'
    );
  } else if (flags.npcDecisions.family_n5 === 'denied') {
    letters.push(
      'Телетайп «ОКО-1»: «Попытка несанкционированного выезда из посёлка пресечена на КПП-9. Премия начислена».'
    );
  }

  if (flags.discoveredClues.includes('clue_krasnov_offer')) {
    letters.push(
      'Письмо из больницы: «Подтверждаем поступление звонка от куратора „ОКО-1“ по поводу оплаты палаты. Ждём первый перевод до конца вахты».'
    );
  }

  if (flags.fixableHelped > 0) {
    letters.push(
      `Водители с трассы (${flags.fixableHelped} вырученных за вахту) оставили на тумбочке пачку индийского чая.`
    );
  }

  if (letters.length === 0) {
    letters.push(
      'В казарме тихо. На тумбочке лежит свежий бланк перевода для больницы и старый кассетный плеер Волкова.'
    );
  }

  const dispatchNote =
    flags.loyalty >= 5
      ? 'Центр «ОКО-1» отмечает твою дисциплину. Но в посёлке на тебя смотрят всё настороженнее.'
      : flags.humanity >= 4
        ? 'Начальство недовольно отступлениями от инструкции, зато водители на трассе начинают тебе доверять.'
        : 'Дежурство идёт по графику. В рации по утрам всё чаще слышен чужой низкий фон.';

  return {
    dateLabel: dates[completedNight] ?? `Утро после Ночи ${completedNight}`,
    headline,
    dispatchNote,
    personalLetters: letters
  };
}
