import charactersJson from '../config/characters.json';
import {
  DRIVER_PERSONAS,
  computePassIssuedTime,
  computeShiftClockTime,
  formatVehicleLabel
} from './NightGenerator';
import type {
  CarEncounter,
  CharacterProfile,
  DriverAppearance,
  EndingId,
  MorningReportData,
  NightConfig,
  NightStats,
  NpcEpilogueItem,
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

function findUnprotectedCleanIndices(
  cars: CarEncounter[],
  protectedIndices: Set<number>,
  preferAfterFirst = true
): number[] {
  const afterFirst = cars
    .filter((c) => c.index > 0 && c.anomalyId === null && !protectedIndices.has(c.index))
    .map((c) => c.index);
  const firstIncluded = cars
    .filter((c) => c.index === 0 && c.anomalyId === null && !protectedIndices.has(c.index))
    .map((c) => c.index);
  return preferAfterFirst ? [...afterFirst, ...firstIncluded] : [...firstIncluded, ...afterFirst];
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
      issuedTime: computePassIssuedTime(0, false),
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
    shiftClockTime: computeShiftClockTime(0),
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
      issuedTime: computePassIssuedTime(1, false),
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
    impatientLine: 'Чего уставился в бланк? Открывай шлагбаум.',
    shiftClockTime: computeShiftClockTime(1)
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

  // Night 2: Inspector Pavel Krasnov arrives in black Volga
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
    const targetIdx = findUnprotectedCleanIndices(cars, protectedIndices, true)[0];
    if (targetIdx !== undefined) {
      const ambulance: VehicleInfo = {
        type: 'ambulance',
        typeLabel: 'Скорая УАЗ',
        colorId: 'white',
        colorLabel: 'белый',
        hex: '#c4ccc6',
        accentHex: '#7d8a82'
      };
      const driver = { ...findPersonaByNpc('anna'), roleLabel: 'Фельдшер (Анна Соколова)' };
      const plate = cars[targetIdx].plate;
      cars[targetIdx] = {
        ...cars[targetIdx],
        vehicle: ambulance,
        driver,
        pass: {
          plate,
          vehicleType: ambulance.type,
          vehicleColor: ambulance.colorId,
          vehicleLabel: formatVehicleLabel(ambulance),
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(targetIdx, false),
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
            npcDecisionValue: 'denied_n3',
            deniedVoiceName: 'Анна Соколова'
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

  // Night 5: MORAL DILEMMA #2 — Father with child on back seat
  if (nightNumber === 5) {
    const targetIdx = findUnprotectedCleanIndices(cars, protectedIndices, true)[0];
    if (targetIdx !== undefined) {
      const sedan: VehicleInfo = {
        type: 'sedan',
        typeLabel: 'Седан',
        colorId: 'slate',
        colorLabel: 'тёмно-синий',
        hex: '#384c5e',
        accentHex: '#253442'
      };
      const driver = { ...findPersonaByNpc('volkov'), roleLabel: 'Рабочий посёлка (А. Петров)' };
      const plate = cars[targetIdx].plate;
      cars[targetIdx] = {
        ...cars[targetIdx],
        vehicle: sedan,
        driver,
        pass: {
          plate,
          vehicleType: sedan.type,
          vehicleColor: sedan.colorId,
          vehicleLabel: formatVehicleLabel(sedan),
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(targetIdx, false),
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
            npcDecisionValue: 'denied',
            deniedVoiceName: 'Отец с дочкой'
          }
        }
      };
    }
    return cars;
  }

  // Night 6: MORAL DILEMMA #3 — Lena Markova ("Беглянка") with substation floppy disks, no stamp, off the log
  if (nightNumber === 6) {
    const targetIdx = findUnprotectedCleanIndices(cars, protectedIndices, true)[0];
    if (targetIdx !== undefined) {
      const utility: VehicleInfo = {
        type: 'utility',
        typeLabel: 'Аварийная «Энерго»',
        colorId: 'sand',
        colorLabel: 'жёлто-песочный',
        hex: '#a68d4b',
        accentHex: '#665327'
      };
      const driver = { ...findPersonaByNpc('lena'), roleLabel: 'Инженер (Лена Маркова)' };
      const plate = cars[targetIdx].plate;
      cars[targetIdx] = {
        ...cars[targetIdx],
        vehicle: utility,
        driver,
        pass: {
          plate,
          vehicleType: utility.type,
          vehicleColor: utility.colorId,
          vehicleLabel: formatVehicleLabel(utility),
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(targetIdx, false),
          hasStamp: false,
          uvWatermarkValid: true,
          routeSector: 'Трасса · В обход контура',
          cargoLabel: 'Коробка дискет с логами',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'ЭН-04',
          driverRole: driver.roleLabel,
          photoNpcId: 'lena'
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
        xrayHeartRateBpm: 96,
        xrayCargoLabel: 'Коробка дискет с логами',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'nervous',
        spokenRoute: 'Трасса · В обход контура',
        spokenCargo: 'Коробка дискет с логами',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine:
          'Алексей, это Лена! Везу дискеты с логами подстанции — без печати. Пропусти и не пиши мой номер в журнал!',
        impatientLine: 'Краснов уже едет на подстанцию №4. Если запишешь меня — нас накроют до рассвета!',
        storyDilemma: {
          id: 'dilemma_lena_disks',
          title: 'Беглянка с дискетами',
          npcId: 'lena',
          questionLabel: 'Что на этих дискетах и зачем мимо журнала?',
          questionAnswer:
            'Записи с реле Лаборатории-3: заслонки в ночь прорыва отключили вручную из «ОКО-1». Пропусти тихо — я передам копию тебе.',
          suspiciousTag: 'МОРАЛЬНЫЙ ВЫБОР · БЕЗ ПЕЧАТИ И ЖУРНАЛА',
          allowOutcome: {
            headline: 'ПРОПУЩЕНА МИМО ЖУРНАЛА · −90 ₽',
            reason:
              'Шлагбаум поднялся, а строка в журнале осталась пустой. Лена сунула в окно дискету с копией логов. Утром «ОКО-1» снял 90 ₽ за пропуск без печати.',
            creditsDelta: -90,
            loyaltyDelta: -4,
            humanityDelta: 4,
            npcDecisionKey: 'lena',
            npcDecisionValue: 'helped_n6',
            unlockClueId: 'clue_lena_disks',
            skipJournalLog: true
          },
          denyOutcome: {
            headline: 'ОТКАЗ ПО РЕГЛАМЕНТУ · +100 ₽',
            reason:
              'Красный свет. Лена ударила по рулю и сдала назад в ливень. Центр начислил 100 ₽ за пресечение вывоза служебных носителей.',
            creditsDelta: 100,
            loyaltyDelta: 4,
            humanityDelta: -3,
            npcDecisionKey: 'lena',
            npcDecisionValue: 'denied_n6',
            deniedVoiceName: 'Лена Маркова'
          }
        }
      };
    }
    return cars;
  }

  // Night 7: MORAL DILEMMA #4 — Inspector Krasnov's Black Volga with bound living person in trunk
  if (nightNumber === 7) {
    const targetIdx = findUnprotectedCleanIndices(cars, protectedIndices, true)[0];
    if (targetIdx !== undefined) {
      const volga: VehicleInfo = {
        type: 'volga',
        typeLabel: '«Волга» ГАЗ-31',
        colorId: 'slate',
        colorLabel: 'чёрно-синий',
        hex: '#222b36',
        accentHex: '#121820'
      };
      const driver = { ...findPersonaByNpc('krasnov'), roleLabel: 'Инспектор (П. Краснов)' };
      const plate = cars[targetIdx].plate;
      cars[targetIdx] = {
        ...cars[targetIdx],
        vehicle: volga,
        driver,
        pass: {
          plate,
          vehicleType: volga.type,
          vehicleColor: volga.colorId,
          vehicleLabel: formatVehicleLabel(volga),
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(targetIdx, false),
          hasStamp: true,
          uvWatermarkValid: true,
          routeSector: 'Штаб «ОКО-1» · Спецрейс',
          cargoLabel: 'Опечатанный спецгруз',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'ОК-01',
          driverRole: driver.roleLabel,
          photoNpcId: 'krasnov'
        },
        headlightsOn: true,
        handprintOnGlass: false,
        forestEyes: false,
        extraPassenger: false,
        driverState: 'normal',
        radioStatic: false,
        xrayBoneAnomaly: false,
        xrayTrunkEntity: true,
        xrayUndercarriageDevice: false,
        xrayHeartRateBpm: 72,
        xrayCargoLabel: 'Опечатанный спецгруз',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'natural',
        spokenRoute: 'Штаб «ОКО-1» · Спецрейс',
        spokenCargo: 'Опечатанный спецгруз',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine:
          'Алексей, доброй ночи. Бумаги безупречны. Рентген сегодня лишний — поднимите шлагбаум и получите премию.',
        impatientLine: 'Не испытывайте терпение штаба. Подумайте о счёте из больницы матери.',
        storyDilemma: {
          id: 'dilemma_krasnov_trunk',
          title: 'Груз инспектора',
          npcId: 'krasnov',
          questionLabel: 'Кто связан у вас в багажнике на рентгене?',
          questionAnswer:
            'Нарушитель режима секретности с Лаборатории-3. Это не ваше дело, Громов. Пропустите молча — утром переведу 220 ₽ на счёт.',
          suspiciousTag: 'МОРАЛЬНЫЙ ВЫБОР · ЧЕЛОВЕК В БАГАЖНИКЕ',
          allowOutcome: {
            headline: 'СПЕЦРЕЙС ПРОПУЩЕН · +220 ₽',
            reason:
              'Шлагбаум медленно поднялся. В зеркале «Волги» блеснули очки Краснова, а из багажника донёсся глухой стук. На счёт сразу легли 220 ₽.',
            creditsDelta: 220,
            loyaltyDelta: 5,
            humanityDelta: -5,
            lucidityDelta: -4,
            npcDecisionKey: 'krasnov',
            npcDecisionValue: 'complicit_n7'
          },
          denyOutcome: {
            headline: 'СПЕЦРЕЙС ОСТАНОВЛЕН · −60 ₽',
            reason:
              'Красный свет ударил в лобовое «Волги». Краснов долго молчал, потом развернулся в снег. Утром сняли 60 ₽, но свидетель успел вырваться в посёлке.',
            creditsDelta: -60,
            loyaltyDelta: -4,
            humanityDelta: 5,
            npcDecisionKey: 'krasnov',
            npcDecisionValue: 'defied_n7',
            unlockClueId: 'clue_krasnov_prisoner',
            deniedVoiceName: 'Павел Краснов'
          }
        }
      };
    }
    return cars;
  }

  // Night 9: Quiet Passenger calls Alexey by name on an eerie clean encounter
  if (nightNumber === 9) {
    const targetIdx = findUnprotectedCleanIndices(cars, protectedIndices, true)[0];
    if (targetIdx !== undefined) {
      const sedan: VehicleInfo = {
        type: 'sedan',
        typeLabel: 'Седан',
        colorId: 'slate',
        colorLabel: 'тёмно-синий',
        hex: '#2b3944',
        accentHex: '#182229'
      };
      const driver = { ...findPersonaByNpc('passenger'), roleLabel: 'Ночной попутчик' };
      const plate = cars[targetIdx].plate;
      cars[targetIdx] = {
        ...cars[targetIdx],
        vehicle: sedan,
        driver,
        pass: {
          ...cars[targetIdx].pass,
          plate,
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(targetIdx, false),
          hasStamp: true,
          uvWatermarkValid: true,
          vehicleType: sedan.type,
          vehicleColor: sedan.colorId,
          vehicleLabel: formatVehicleLabel(sedan),
          driverRole: driver.roleLabel,
          photoNpcId: 'passenger',
          routeSector: 'Сектор С-9 · Контур',
          cargoLabel: 'Пустой кузов'
        },
        spokenRoute: 'Сектор С-9 · Контур',
        spokenCargo: 'Пустой кузов',
        xrayCargoLabel: 'Пустой кузов',
        fixableIssue: null,
        intercomLine: 'Здравствуй, Алексей Громов. Бумаги у меня чистые. Как сегодня здоровье матери?',
        storyQuestionLabel: 'Откуда вы знаете моё имя и про мать?',
        storyQuestionAnswer:
          'Ты читал её письмо вслух вчера в казарме. Стекло у твоей будки тонкое, Алексей. Мы слышим всё.',
        storyClueOnTalk: 'clue_passenger_name'
      };
    }
    return cars;
  }

  // Night 10: MORAL DILEMMA #5 — Infected Mikhalych with black soot trace
  if (nightNumber === 10) {
    const targetIdx = findUnprotectedCleanIndices(cars, protectedIndices, true)[0];
    if (targetIdx !== undefined) {
      const ural: VehicleInfo = {
        type: 'truck',
        typeLabel: 'Грузовик «Урал»',
        colorId: 'forest',
        colorLabel: 'хвойный',
        hex: '#2f4b44',
        accentHex: '#1f332e'
      };
      const driver = { ...findPersonaByNpc('mikhalych'), roleLabel: 'Дальнобойщик (Михалыч)' };
      const plate = cars[targetIdx].plate;
      cars[targetIdx] = {
        ...cars[targetIdx],
        vehicle: ural,
        driver,
        pass: {
          plate,
          vehicleType: ural.type,
          vehicleColor: ural.colorId,
          vehicleLabel: formatVehicleLabel(ural),
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(targetIdx, false),
          hasStamp: true,
          uvWatermarkValid: true,
          routeSector: 'Сектор Г-3 · Медпункт',
          cargoLabel: 'Канистры и термосы',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'МХ-10',
          driverRole: driver.roleLabel,
          photoNpcId: 'mikhalych'
        },
        headlightsOn: true,
        handprintOnGlass: true,
        forestEyes: false,
        extraPassenger: false,
        driverState: 'normal',
        radioStatic: false,
        xrayBoneAnomaly: false,
        xrayTrunkEntity: false,
        xrayUndercarriageDevice: false,
        xrayHeartRateBpm: 98,
        xrayCargoLabel: 'Канистры и термосы',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'nervous',
        spokenRoute: 'Сектор Г-3 · Медпункт',
        spokenCargo: 'Канистры и термосы',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine:
          'Лёша, это я, Михалыч! Глянь на стекло — клянусь, это мазут от шланга! Дай дотянуть до медпункта, в груди жжёт.',
        impatientLine: 'Проверь рентгеном, я живой! Не бросай старика в этом пепле, прошу!',
        storyDilemma: {
          id: 'dilemma_mikhalych_soot',
          title: 'Заражённый Михалыч',
          npcId: 'mikhalych',
          questionLabel: 'Это не мазут — на стекле чёрная сажа. Где вляпался?',
          questionAnswer:
            'У старой вентиляции шланг сорвало, пылью обдало прямо в кабину. Пульс живой, сам глянь! Анна в медпункте отмоет, пропусти!',
          suspiciousTag: 'МОРАЛЬНЫЙ ВЫБОР · СЛЕД САЖИ',
          allowOutcome: {
            headline: 'МИХАЛЫЧ ПРОПУЩЕН К МЕДПУНКТУ · −90 ₽',
            reason:
              'Шлагбаум поднялся, и «Урал» проскрежетал к медпункту. Центр оштрафовал на 90 ₽ за пропуск сажи, но Анна успела промыть ему лёгкие.',
            creditsDelta: -90,
            loyaltyDelta: -3,
            humanityDelta: 5,
            npcDecisionKey: 'mikhalych',
            npcDecisionValue: 'helped_n10',
            unlockClueId: 'clue_soot_origin'
          },
          denyOutcome: {
            headline: 'КАРАНТИННЫЙ РАЗВОРОТ · +110 ₽',
            reason:
              'Зажёгся красный. Михалыч долго смотрел на тебя сквозь закопчённое стекло, потом тихо сдал назад в пепел. Начислена премия 110 ₽.',
            creditsDelta: 110,
            loyaltyDelta: 3,
            humanityDelta: -4,
            npcDecisionKey: 'mikhalych',
            npcDecisionValue: 'denied_n10',
            deniedVoiceName: 'Михалыч'
          }
        }
      };
    }
    return cars;
  }

  // Night 12: MORAL DILEMMA #6 — Return of Sergei Volkov
  if (nightNumber === 12) {
    const targetIdx = findUnprotectedCleanIndices(cars, protectedIndices, true)[0];
    if (targetIdx !== undefined) {
      const pickup: VehicleInfo = {
        type: 'pickup',
        typeLabel: 'Пикап',
        colorId: 'forest',
        colorLabel: 'хвойный',
        hex: '#2f4b44',
        accentHex: '#1f332e'
      };
      const driver = { ...findPersonaByNpc('volkov'), roleLabel: 'Сменщик (С. Волков)' };
      const plate = cars[targetIdx].plate;
      cars[targetIdx] = {
        ...cars[targetIdx],
        vehicle: pickup,
        driver,
        pass: {
          plate,
          vehicleType: pickup.type,
          vehicleColor: pickup.colorId,
          vehicleLabel: formatVehicleLabel(pickup),
          shiftDate: '13.11',
          issuedTime: computePassIssuedTime(targetIdx, false),
          hasStamp: true,
          uvWatermarkValid: true,
          routeSector: 'Архив Сектора-9',
          cargoLabel: 'Ключи и кассеты смены №8',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'СМ-08',
          driverRole: driver.roleLabel,
          photoNpcId: 'volkov'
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
        xrayHeartRateBpm: 86,
        xrayCargoLabel: 'Ключи и кассеты смены №8',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'natural',
        spokenRoute: 'Архив Сектора-9',
        spokenCargo: 'Ключи и кассеты смены №8',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine:
          'Громов! Это Сергей Волков! Пропуск у меня старый, от 13 ноября — нового мне не выпишут. Проверь пульс и УФ, я настоящий!',
        impatientLine: 'Свети в глаза, гоняй осциллограф, я не подмена! Если завернёшь — архив сгорит завтра.',
        storyDilemma: {
          id: 'dilemma_volkov_return',
          title: 'Возвращение Волкова',
          npcId: 'volkov',
          questionLabel: 'Докажи, что ты настоящий Волков, а не подмена.',
          questionAnswer:
            'На первой кассете я писал: живые забывают фары, а лес боится света. Пульс у меня 86, УФ-сетка подлинная, я моргаю. Верь приборам!',
          suspiciousTag: 'МОРАЛЬНЫЙ ВЫБОР · ПРОПУСК ОТ 13.11',
          allowOutcome: {
            headline: 'ВОЛКОВ ПРОПУЩЕН · КЛЮЧ АРХИВА ПОЛУЧЕН',
            reason:
              'Приборы не соврали — перед тобой живой сменщик. Волков бросил на стойку ключ от архива и седьмую кассету. Центр снял 80 ₽ за старую дату.',
            creditsDelta: -80,
            loyaltyDelta: -5,
            humanityDelta: 5,
            lucidityDelta: 5,
            npcDecisionKey: 'volkov',
            npcDecisionValue: 'trusted_n12',
            unlockClueId: 'clue_volkov_archive',
            unlockTapeId: 'tape_07'
          },
          denyOutcome: {
            headline: 'ПРОСРОЧЕННЫЙ ПРОПУСК ОТКЛОНЁН · +140 ₽',
            reason:
              'Красный свет. Волков покачал головой: «Жаль, Громов, они тебя дожали» — и развернулся в пепел. «ОКО-1» выписал премию 140 ₽.',
            creditsDelta: 140,
            loyaltyDelta: 5,
            humanityDelta: -4,
            npcDecisionKey: 'volkov',
            npcDecisionValue: 'rejected_n12',
            deniedVoiceName: 'Сергей Волков'
          }
        }
      };
    }
    return cars;
  }

  // Night 14: FINAL SHIFT — "Последняя колонна" (Evacuation convoy + Krasnov special group)
  if (nightNumber === 14) {
    const cleanSlots = findUnprotectedCleanIndices(cars, protectedIndices, true);

    if (cleanSlots.length >= 1) {
      const evacIdx = cleanSlots[0];
      const ambulance: VehicleInfo = {
        type: 'ambulance',
        typeLabel: 'Скорая УАЗ',
        colorId: 'white',
        colorLabel: 'белый',
        hex: '#c4ccc6',
        accentHex: '#7d8a82'
      };
      const driver = { ...findPersonaByNpc('anna'), roleLabel: 'Колонна эвакуации (Анна)' };
      const plate = cars[evacIdx].plate;
      cars[evacIdx] = {
        ...cars[evacIdx],
        vehicle: ambulance,
        driver,
        pass: {
          plate,
          vehicleType: ambulance.type,
          vehicleColor: ambulance.colorId,
          vehicleLabel: formatVehicleLabel(ambulance),
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(evacIdx, false),
          hasStamp: false,
          uvWatermarkValid: true,
          routeSector: 'Выезд · Эвакуация посёлка',
          cargoLabel: 'Семьи и раненые (6 чел.)',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'ЭВ-14',
          driverRole: driver.roleLabel,
          photoNpcId: 'anna'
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
        xrayHeartRateBpm: 95,
        xrayCargoLabel: 'Семьи и раненые (6 чел.)',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'nervous',
        spokenRoute: 'Выезд · Эвакуация посёлка',
        spokenCargo: 'Семьи и раненые (6 чел.)',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine:
          'Алексей, это Анна и Лена! За нами последние семьи посёлка — через час трассу зальют бетоном. Подними шлагбаум!',
        impatientLine: 'Все живые, проверь пульс! Это последний шанс вывезти людей из Сектора-9!',
        storyDilemma: {
          id: 'dilemma_final_evac_convoy',
          title: 'Эвакуационная колонна',
          npcId: 'anna',
          questionLabel: 'Сколько людей в машине и куда вы уходите?',
          questionAnswer:
            'Шестеро живых из посёлка, среди них дети. Печати нам никто не даст — «ОКО-1» списывает сектор целиком. Решай, Алексей!',
          suspiciousTag: 'ФИНАЛЬНЫЙ ВЫБОР · ЭВАКУАЦИЯ',
          allowOutcome: {
            headline: 'ЭВАКУАЦИЯ ПРОРВАЛАСЬ ЗА ПЕРИМЕТР',
            reason:
              'Шлагбаум взлетел вверх. Скорая и две машины с жителями пронеслись мимо будки к большой трассе. Сирена «ОКО-1» завыла на пульте.',
            creditsDelta: -100,
            loyaltyDelta: -6,
            humanityDelta: 8,
            npcDecisionKey: 'convoy_anna',
            npcDecisionValue: 'saved'
          },
          denyOutcome: {
            headline: 'КОЛОННА ОСТАНОВЛЕНА У ШЛАГБАУМА · +180 ₽',
            reason:
              'Загорелся красный. Анна прижала ладонь к стеклу, затем увела машины обратно в штормовую мглу посёлка. Центр начислил 180 ₽.',
            creditsDelta: 180,
            loyaltyDelta: 6,
            humanityDelta: -8,
            npcDecisionKey: 'convoy_anna',
            npcDecisionValue: 'blocked',
            deniedVoiceName: 'Анна Соколова'
          }
        }
      };
    }

    if (cleanSlots.length >= 2) {
      const krasnovIdx = cleanSlots[1];
      const volga: VehicleInfo = {
        type: 'volga',
        typeLabel: '«Волга» ГАЗ-31',
        colorId: 'slate',
        colorLabel: 'чёрно-синий',
        hex: '#222b36',
        accentHex: '#121820'
      };
      const driver = { ...findPersonaByNpc('krasnov'), roleLabel: 'Спецгруппа «ОКО-1»' };
      const plate = cars[krasnovIdx].plate;
      cars[krasnovIdx] = {
        ...cars[krasnovIdx],
        vehicle: volga,
        driver,
        pass: {
          plate,
          vehicleType: volga.type,
          vehicleColor: volga.colorId,
          vehicleLabel: formatVehicleLabel(volga),
          shiftDate: nightConfig.shiftDate,
          issuedTime: computePassIssuedTime(krasnovIdx, false),
          hasStamp: true,
          uvWatermarkValid: true,
          routeSector: 'Сектор-9 · Консервация',
          cargoLabel: 'Заряды блокировки и ордер',
          waybillVerified: true,
          authorizedOccupants: 1,
          driverCode: 'ОК-99',
          driverRole: driver.roleLabel,
          photoNpcId: 'krasnov'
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
        xrayHeartRateBpm: 70,
        xrayCargoLabel: 'Заряды блокировки и ордер',
        uvForgedStamp: false,
        blinklessStare: false,
        voiceLoopEcho: false,
        oscilloscopeProfile: 'natural',
        spokenRoute: 'Сектор-9 · Консервация',
        spokenCargo: 'Заряды блокировки и ордер',
        fixableIssue: null,
        anomalyId: null,
        duplicateOfIndex: null,
        intercomLine:
          'Громов, финал вахты. Спецгруппа «ОКО-1» идёт на консервацию контура. Поднимайте шлагбаум — и ваша мать получит лучшую палату.',
        impatientLine: 'Выполняйте приказ, дежурный. Все документы безупречны.',
        storyDilemma: {
          id: 'dilemma_final_krasnov_squad',
          title: 'Спецгруппа «ОКО-1»',
          npcId: 'krasnov',
          questionLabel: 'Что вы сделаете с посёлком после проезда?',
          questionAnswer:
            'Полная изоляция объекта «Кристалл-9» и зачистка следов. Вы отработали контракт, Алексей — откройте дорогу и получите расчёт.',
          suspiciousTag: 'ФИНАЛЬНЫЙ ВЫБОР · ПРИКАЗ ОКО-1',
          allowOutcome: {
            headline: 'СПЕЦГРУППА ВОШЛА В СЕКТОР · +250 ₽',
            reason:
              'Шлагбаум поднялся перед чёрной «Волгой». Краснов кивнул без улыбки. На твой счёт сразу пришёл полный расчёт — 250 ₽.',
            creditsDelta: 250,
            loyaltyDelta: 8,
            humanityDelta: -6,
            npcDecisionKey: 'convoy_krasnov',
            npcDecisionValue: 'allowed'
          },
          denyOutcome: {
            headline: 'ШЛАГБАУМ ЗАКРЫТ ПЕРЕД ОКО-1',
            reason:
              'Красный свет перегородил путь спецгруппе. Краснов сорвал трубку рации, но на частоте уже стоял чужой белый шум.',
            creditsDelta: 0,
            loyaltyDelta: -8,
            humanityDelta: 6,
            npcDecisionKey: 'convoy_krasnov',
            npcDecisionValue: 'stopped',
            deniedVoiceName: 'Павел Краснов'
          }
        }
      };
    }

    return cars;
  }

  return cars;
}

export function pickSiegeKnockVoice(
  flags: WorldFlags,
  knockIndex: number
): {
  voiceName: string;
  voiceLine: string;
  silhouetteKind: 'shadow' | 'familiar_mimic' | 'volkov_echo';
} {
  const pool: Array<{
    voiceName: string;
    voiceLine: string;
    silhouetteKind: 'shadow' | 'familiar_mimic' | 'volkov_echo';
  }> = [];

  if (flags.npcDecisions.anna === 'denied_n3' || flags.deniedVoices.includes('Анна Соколова')) {
    pool.push({
      voiceName: 'Голос Анны',
      voiceLine: 'Алексей, открой дверь... мы не доехали до моста. Тут холодно, пусти погреться.',
      silhouetteKind: 'familiar_mimic'
    });
  }
  if (flags.npcDecisions.family_n5 === 'denied' || flags.deniedVoices.includes('Отец с дочкой')) {
    pool.push({
      voiceName: 'Голос отца с дочкой',
      voiceLine: 'Ты нас тогда развернул, помнишь? Открой засов, дочка совсем замёрзла у будки.',
      silhouetteKind: 'familiar_mimic'
    });
  }
  if (flags.npcDecisions.lena === 'denied_n6' || flags.deniedVoices.includes('Лена Маркова')) {
    pool.push({
      voiceName: 'Голос Лены',
      voiceLine: 'Лёша, подстанцию закрыли, мне некуда идти. Открой стальную дверь на минуту!',
      silhouetteKind: 'familiar_mimic'
    });
  }
  if (flags.npcDecisions.mikhalych === 'denied_n10' || flags.deniedVoices.includes('Михалыч')) {
    pool.push({
      voiceName: 'Голос Михалыча',
      voiceLine: 'Сынок, это я, Михалыч... сажа смылась, честно. Отопри засов, чай остынет.',
      silhouetteKind: 'familiar_mimic'
    });
  }
  if (flags.npcDecisions.volkov === 'rejected_n12' || flags.deniedVoices.includes('Сергей Волков')) {
    pool.push({
      voiceName: 'Голос Волкова',
      voiceLine: 'Громов, пусти в будку. Я твой сменщик, я ключи забыл у щитка.',
      silhouetteKind: 'volkov_echo'
    });
  }

  for (const voice of flags.deniedVoices) {
    if (!pool.some((p) => p.voiceName.includes(voice))) {
      pool.push({
        voiceName: `Голос: ${voice}`,
        voiceLine: 'Ты не поднял шлагбаум тогда. Открой хотя бы дверь будки, Алексей.',
        silhouetteKind: 'familiar_mimic'
      });
    }
  }

  if (pool.length === 0) {
    pool.push(
      {
        voiceName: 'Голос Волкова',
        voiceLine: 'Алексей, это я, Сергей. Камеры врут, выйди ко мне на крыльцо.',
        silhouetteKind: 'volkov_echo'
      },
      {
        voiceName: 'Знакомый шёпот',
        voiceLine: 'Мы стоим прямо за дверью, Алексей. Сними засов, ты же устал сидеть один.',
        silhouetteKind: 'shadow'
      }
    );
  }

  return pool[Math.abs(knockIndex) % pool.length];
}

export function getCharacterCurrentStatus(npcId: NpcId, flags: WorldFlags): string {
  const profile = CHARACTERS.find((c) => c.id === npcId);
  if (!profile) return 'Нет данных.';
  if (npcId === 'anna' && flags.npcDecisions.convoy_anna) {
    const key = flags.npcDecisions.convoy_anna === 'saved' ? 'convoy_saved' : 'convoy_blocked';
    if (profile.statusByDecision[key]) return profile.statusByDecision[key];
  }
  if (npcId === 'krasnov' && flags.npcDecisions.convoy_krasnov) {
    const key =
      flags.npcDecisions.convoy_krasnov === 'allowed' ? 'convoy_allowed' : 'convoy_stopped';
    if (profile.statusByDecision[key]) return profile.statusByDecision[key];
  }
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
    5: '19 ноября · Утро после Ночи 5',
    6: '20 ноября · Утро после Ночи 6',
    7: '21 ноября · Утро после Ночи 7',
    8: '22 ноября · Утро после Ночи 8',
    9: '23 ноября · Утро после Ночи 9',
    10: '24 ноября · Утро после Ночи 10',
    11: '25 ноября · Утро после Ночи 11',
    12: '26 ноября · Утро после Ночи 12',
    13: '27 ноября · Утро после Ночи 13',
    14: '28 ноября · Рассвет после вахты'
  };

  const headline =
    breachCount > 0
      ? 'Ночью периметр дал течь — на рассвете у сетки нашли свежие следы.'
      : nightStats.mistakes === 0
        ? 'Смена закрыта без срывов. В коридоре казармы тихо, чайник ещё тёплый.'
        : 'До утра дотянули, но в суточном рапорте осталась отметка о нарушении.';

  const letters: string[] = [];

  if (completedNight === 9) {
    letters.push(
      'СРОЧНОЕ ПИСЬМО ИЗ БОЛЬНИЦЫ: «Состояние вашей матери ухудшилось, операцию перенесли на 29 ноября. Нужно внести остаток до конца недели».'
    );
  }

  if (completedNight === 13) {
    letters.push(
      'Сводка поста: «В ночь блэкаута на бронедвери остались глубокие царапины снаружи. Впереди последняя смена вахты — 27 ноября».'
    );
  }

  if (flags.npcDecisions.volkov === 'trusted_n12' && completedNight >= 12) {
    letters.push(
      'Записка от Волкова: «Ключ от архива у тебя на доске. Завтра пойдёт последняя колонна — не отдавай посёлок Краснову».'
    );
  } else if (flags.npcDecisions.volkov === 'rejected_n12' && completedNight >= 12) {
    letters.push(
      'Телетайп «ОКО-1»: «Бывший дежурный Волков не допущен на пост. Премия 140 ₽ зачислена на счёт КПП-9».'
    );
  }

  if (flags.npcDecisions.mikhalych === 'helped_n10' && completedNight >= 10) {
    letters.push(
      'Записка из медпункта: «Михалыч жив, Анна отмыла сажу. Это графитовый конденсат из шахты, а не зараза — он просил передать тебе свежий чай».'
    );
  } else if (flags.npcDecisions.mikhalych === 'denied_n10' && completedNight >= 10) {
    letters.push(
      'Сводка трассы: «На третьем километре нашли брошенный „Урал“ Михалыча с открытой дверью. Водителя в кабине нет».'
    );
  }

  if (flags.npcDecisions.krasnov === 'complicit_n7' && completedNight >= 7) {
    letters.push(
      'Перевод от «ОКО-1»: «220 ₽ зачислены на расчётный лист. Спасибо за тишину на седьмой смене, Алексей».'
    );
  } else if (flags.npcDecisions.krasnov === 'defied_n7' && completedNight >= 7) {
    letters.push(
      'Записка под дверью: «Я тот самый лаборант из багажника „Волги“. Пока Краснов ругался с диспетчером, я выбрался. Спасибо, что не открыл ему».'
    );
  }

  if (flags.npcDecisions.lena === 'helped_n6' && completedNight >= 6) {
    letters.push(
      'Конверт от Лены: «Дискеты уже в городе. Внутри записи, кто на самом деле отключил вентиляцию 9 ноября — приколола распечатку к твоей доске».'
    );
  } else if (flags.npcDecisions.lena === 'denied_n6' && completedNight >= 6) {
    letters.push(
      'Сводка «Энерго»: «Инженер Л. Маркова отстранена от работ на подстанции №4. Носители изъяты инспектором Красновым».'
    );
  }

  if (flags.npcDecisions.family_n5 === 'saved' && completedNight >= 5 && letters.length < 3) {
    letters.push(
      'Обрывок из-под двери: «Спасибо за дочь. Выбирайтесь оттуда до 28 ноября — посёлок готовят к закрытию».'
    );
  } else if (flags.npcDecisions.family_n5 === 'denied' && completedNight >= 5 && letters.length < 3) {
    letters.push(
      'Телетайп «ОКО-1»: «Попытка несанкционированного выезда из посёлка пресечена на КПП-9. Премия начислена».'
    );
  }

  if (flags.npcDecisions.anna === 'saved_n3' && completedNight >= 3 && letters.length < 3) {
    letters.push(
      'Записка от Анны: «Парень в реанимации, но дышит сам. Врачи в шоке от чёрной пыли в его лёгких — я приложила копию анализа к твоей доске».'
    );
  } else if (flags.npcDecisions.anna === 'denied_n3' && completedNight >= 3 && letters.length < 3) {
    letters.push(
      'Сводка медпункта: «Скорая УАЗ потеряла сорок минут в объезде. Рабочего с подстанции довезти не успели. Инспектор Краснов выразил благодарность КПП-9».'
    );
  }

  if (flags.discoveredClues.includes('clue_krasnov_offer') && letters.length < 3) {
    letters.push(
      'Письмо из больницы: «Подтверждаем поступление звонка от куратора „ОКО-1“ по поводу оплаты палаты. Ждём первый перевод до конца вахты».'
    );
  }

  if (flags.fixableHelped > 0 && letters.length < 3) {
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
    flags.loyalty >= 6
      ? 'Центр «ОКО-1» отмечает твою дисциплину. Но в посёлке на тебя смотрят всё настороженнее.'
      : flags.humanity >= 5
        ? 'Начальство недовольно отступлениями от инструкции, зато люди в посёлке и на трассе тебе доверяют.'
        : 'Дежурство идёт по графику. В рации по утрам всё чаще слышен чужой низкий фон.';

  return {
    dateLabel: dates[completedNight] ?? `Утро после Ночи ${completedNight}`,
    headline,
    dispatchNote,
    personalLetters: letters.slice(0, 4)
  };
}

export function buildNpcEpilogues(flags: WorldFlags, endingId: EndingId): NpcEpilogueItem[] {
  const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
  const nameOf = (id: NpcId): string => byId.get(id)?.name ?? id;
  const roleOf = (id: NpcId): string => byId.get(id)?.role ?? '';

  const d = flags.npcDecisions;

  // 1. Михалыч
  let mikhalychOutcome =
    'После консервации трассы Михалыч перевёлся на областные рейсы. По выходным он всё ещё оставляет в диспетчерской термос с крепким чаем «для парня с девятого поста».';
  let mikhalychTone: NpcEpilogueItem['tone'] = 'neutral';
  if (d.mikhalych === 'denied_n10') {
    mikhalychOutcome =
      'Его «Урал» нашли у третьего километра с заглушённым мотором и остывшим термосом на сиденье. В списках пропавших Сектора-9 он значится под сухим номером без даты.';
    mikhalychTone = 'grim';
  } else if (endingId === 'escape_fog') {
    mikhalychOutcome =
      'На рассвете Михалыч подобрал тебя на старом «Урале» у поворота на трассу и молча довёз до областной больницы. Больше он в Сектор-9 не возвращался.';
    mikhalychTone = 'good';
  } else if (d.mikhalych === 'helped_n10' || endingId === 'last_barrier') {
    mikhalychOutcome =
      'Анна успела промыть ему лёгкие от графитовой пыли. В ночь эвакуации Михалыч вывел свой «Урал» в голове колонны и вывез три семьи из посёлка.';
    mikhalychTone = 'good';
  }

  // 2. Анна Соколова
  let annaOutcome =
    'После закрытия посёлка Анна перешла в областную станцию скорой помощи. На дежурствах она до сих пор проверяет печати на путевых листах дважды.';
  let annaTone: NpcEpilogueItem['tone'] = 'neutral';
  if (d.convoy_anna === 'saved' || endingId === 'last_barrier') {
    annaOutcome =
      'Её УАЗ первым проскочил под поднятым шлагбаумом. Все шестеро пассажиров и семьи из колонны добрались до городской больницы до того, как трассу перекрыли бетоном.';
    annaTone = 'good';
  } else if (d.convoy_anna === 'blocked') {
    annaOutcome =
      'После разворота в штормовую ночь связь с медпунктом оборвалась. Утром спецгруппа обнаружила пустую скорую у запертых ворот посёлка.';
    annaTone = 'grim';
  } else if (d.anna === 'saved_n3') {
    annaOutcome =
      'Парень с подстанции выжил, а анализы чёрной пыли из его лёгких Анна передала городским токсикологам. На КПП-9 её больше не пускали.';
    annaTone = 'good';
  } else if (d.anna === 'denied_n3') {
    annaOutcome =
      'Она так и не простила тебе сорока минут объезда у старого моста. Перед закрытием сектора Анна подала рапорт на перевод и уехала первым дневным рейсом.';
    annaTone = 'grim';
  }

  // 3. Павел Краснов
  let krasnovOutcome =
    'Инспектор закрыл отчётность по Сектору-9 и перешёл на другой закрытый объект в области. Его чёрную «Волгу» в этих краях больше не видели.';
  let krasnovTone: NpcEpilogueItem['tone'] = 'neutral';
  if (endingId === 'witness') {
    krasnovOutcome =
      'После публикации плёнок и логов подстанции куратора срочно отозвали в центр на служебную проверку. Его папка с грифом «Кристалл-9» легла в закрытый сейф.';
    krasnovTone = 'good';
  } else if (endingId === 'perfect_protocol' || d.convoy_krasnov === 'allowed') {
    krasnovOutcome =
      'Краснов довёл консервацию до конца и получил повышение в управлении «ОКО-1». Свой обещанный расчёт он перевёл копейка в копейку, но взгляд его остался холодным.';
    krasnovTone = 'neutral';
  } else if (d.convoy_krasnov === 'stopped' || d.krasnov === 'defied_n7') {
    krasnovOutcome =
      'Закрытый шлагбаум сорвал график зачистки. Краснов пытался выбить подкрепление по рации, но на частоте «ОКО-1» до самого утра шёл только белый шум.';
    krasnovTone = 'good';
  }

  // 4. Лена Маркова
  let lenaOutcome =
    'После отключения четвёртой подстанции Лену перевели на городскую ТЭЦ. Она редко говорит о Секторе-9, но всегда держит дома запасной фонарь и батарейки.';
  let lenaTone: NpcEpilogueItem['tone'] = 'neutral';
  if (endingId === 'witness' || d.lena === 'helped_n6') {
    lenaOutcome =
      'Дискеты с логами реле добрались до редакции в целости. Лена выступила под псевдонимом в местной прессе и помогла доказать, что аварию 9 ноября запустили вручную.';
    lenaTone = 'good';
  } else if (d.lena === 'denied_n6') {
    lenaOutcome =
      'Носители с подстанции изъяла служба безопасности, а саму Лену отстранили от работ с подпиской о неразглашении. Следов её расследования не осталось.';
    lenaTone = 'grim';
  }

  // 5. Сергей Волков
  let volkovOutcome =
    'В архиве «ОКО-1» бывший дежурный так и остался в графе уволившихся по собственному желанию. Только семь его кассет хранят правду о прошлой смене.';
  let volkovTone: NpcEpilogueItem['tone'] = 'neutral';
  if (d.volkov === 'trusted_n12' && (endingId === 'witness' || endingId === 'last_barrier')) {
    volkovOutcome =
      'Волков выбрался из зоны вместе с архивом восьмой смены. В городе он наконец выспался без прожектора и передал журналистам схему скрытой линии CAM-00.';
    volkovTone = 'good';
  } else if (d.volkov === 'trusted_n12') {
    volkovOutcome =
      'Передав тебе ключ и седьмую кассету, Волков ушёл лесной просекой к железнодорожной ветке. Через неделю пришла короткая открытка без обратного адреса: «Жив. Спасибо».';
    volkovTone = 'good';
  } else if (d.volkov === 'rejected_n12') {
    volkovOutcome =
      'После отказа на двенадцатой ночи его пикап ушёл обратно в пепел. В ночь осады кто-то говорил его голосом прямо за бронедверью будки.';
    volkovTone = 'grim';
  }

  // 6. Тихий попутчик
  let passengerOutcome =
    'Личность водителя с чистыми бланками так и не установили. В сводках трассы иногда мелькает тёмный седан, который не отражается в зеркалах на обочине.';
  let passengerTone: NpcEpilogueItem['tone'] = 'neutral';
  if (endingId === 'paranoia_master') {
    passengerOutcome =
      'В зелёном кадре CAM-00 он стоит прямо у стекла твоей будки, пока за столом никого нет. По рации слышен его ровный голос — один в один похожий на твой.';
    passengerTone = 'grim';
  } else if (endingId === 'narrow_escape') {
    passengerOutcome =
      'Следы шин его седана вели не от шлагбаума, а из глубины просеки прямо к открытой двери будки. Аккуратную записку на стекле эксперты так и не сумели атрибутировать.';
    passengerTone = 'grim';
  } else if (d.passenger === 'named_n9') {
    passengerOutcome =
      'Он знал имя твоей матери ещё до девятой ночи. После закрытия трассы в старом почтовом ящике твоего дома нашли пустой бланк пропуска КПП-9 без фамилии.';
    passengerTone = 'grim';
  }

  return [
    { npcId: 'mikhalych', name: nameOf('mikhalych'), role: roleOf('mikhalych'), fate: mikhalychOutcome, tone: mikhalychTone },
    { npcId: 'anna', name: nameOf('anna'), role: roleOf('anna'), fate: annaOutcome, tone: annaTone },
    { npcId: 'krasnov', name: nameOf('krasnov'), role: roleOf('krasnov'), fate: krasnovOutcome, tone: krasnovTone },
    { npcId: 'lena', name: nameOf('lena'), role: roleOf('lena'), fate: lenaOutcome, tone: lenaTone },
    { npcId: 'volkov', name: nameOf('volkov'), role: roleOf('volkov'), fate: volkovOutcome, tone: volkovTone },
    { npcId: 'passenger', name: nameOf('passenger'), role: roleOf('passenger'), fate: passengerOutcome, tone: passengerTone }
  ];
}
