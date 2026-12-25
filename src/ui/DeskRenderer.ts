import { XRAY_GRID_COST_BASE, XRAY_GRID_COST_STABILIZED, type GameSnapshot } from '../engine/GameState';
import { renderXRayScene } from './XRayRenderer';

export function renderGuardDeskMarkup(snapshot: GameSnapshot): string {
  const isEmpty = snapshot.shiftPhase === 'idle_empty';
  const fuseAlert = snapshot.fuseTripped;
  const radioRinging = Boolean(snapshot.dispatchCall && !snapshot.dispatchCall.answered);
  const radioAnswered = Boolean(snapshot.dispatchCall && snapshot.dispatchCall.answered);
  const hasCar = Boolean(snapshot.currentCar && snapshot.shiftPhase === 'inspecting');
  const spareFuses = snapshot.save.consumables.spare_fuse ?? 0;

  const pcStatus = fuseAlert
    ? 'НЕТ ПИТАНИЯ'
    : isEmpty
      ? `ОЧЕРЕДЬ: ${snapshot.mode === 'endless' ? '∞' : snapshot.remainingQueueCount}`
      : `АВТО: ${snapshot.currentCar?.plate ?? '—'}`;

  const xrayStatus = fuseAlert
    ? 'ОБЕСТОЧЕН'
    : !hasCar
      ? 'НЕТ ОБЪЕКТА'
      : snapshot.xrayPhase === 'ready'
        ? 'СНИМОК ГОТОВ'
        : snapshot.xrayPhase === 'scanning'
          ? 'СКАНИРОВАНИЕ...'
          : `СЕТЬ ${snapshot.gridLoad}%`;

  const radioStatus = radioRinging
    ? snapshot.dispatchCall?.directiveId
      ? 'ОРИЕНТИРОВКА (+15 ₽)'
      : 'ВХОДЯЩИЙ (+15 ₽)'
    : radioAnswered
      ? 'ПРИЁМ СООБЩЕНИЯ'
      : 'ТИШИНА В ЭФИРЕ';

  const fuseStatus = fuseAlert
    ? 'СБОЙ · ВКЛЮЧИТЬ'
    : `СЕТЬ ${snapshot.gridLoad}%${spareFuses > 0 ? ` · ЗАП:${spareFuses}` : ''}`;

  return `
    <div class="booth-room-stage ${snapshot.breachCount > 0 ? 'is-breach-room' : ''}">
      <div class="booth-room-header">
        <span class="booth-room-title">БУДКА КПП-9 · СТОЛ ДЕЖУРНОГО</span>
        <span class="booth-room-hint">Наведите на прибор: жёлтая рамка показывает доступные действия</span>
      </div>

      ${
        snapshot.breachCount > 0
          ? `
        <div class="desk-breach-banner">
          <span>ПЕРИМЕТР НАРУШЕН (ПРОРЫВОВ: ${snapshot.breachCount})</span>
          <span>За окном движение — сеть и нервы на пределе</span>
        </div>
      `
          : ''
      }

      ${
        radioAnswered && snapshot.dispatchCall
          ? `
        <div class="desk-radio-banner">
          <span class="radio-tag">ДИСПЕТЧЕР</span>
          <span class="desk-radio-text">«${snapshot.dispatchCall.text}»</span>
          <span class="desk-radio-bonus">+15 ₽</span>
        </div>
      `
          : ''
      }

      <div class="booth-interactive-scene">
        <!-- Atmospheric booth room wall & desk surface -->
        <div class="booth-wall-strip" aria-hidden="true"></div>
        <div class="booth-desk-surface" aria-hidden="true"></div>

        <!-- 1. Wall Electrical Fuse Box (left wall) -->
        <button
          type="button"
          class="desk-hotspot hs-fuse ${fuseAlert || snapshot.gridLoad >= 75 ? 'is-urgent-hotspot' : ''}"
          data-action="reset-fuse"
          aria-label="Электрощиток питания камер"
        >
          <span class="hotspot-tag">ЭЛЕКТРОЩИТОК</span>
          <svg class="hotspot-svg" viewBox="0 0 80 86" shape-rendering="crispEdges" aria-hidden="true">
            <rect x="6" y="4" width="68" height="78" fill="#2c3330" stroke="#101412" stroke-width="3" />
            <rect x="10" y="8" width="60" height="70" fill="#3a423e" />
            <rect x="16" y="14" width="48" height="14" fill="#181e1c" />
            <rect x="20" y="18" width="10" height="6" fill="${fuseAlert ? '#ff4242' : snapshot.gridLoad >= 70 ? '#f0a848' : '#40d97c'}" />
            <rect x="34" y="18" width="26" height="6" fill="#222b27" />
            <rect x="34" y="18" width="${Math.round((Math.min(100, snapshot.gridLoad) / 100) * 26)}" height="6" fill="${fuseAlert || snapshot.gridLoad >= 75 ? '#ff5447' : '#f0b848'}" />
            <!-- Breaker lever -->
            <rect x="26" y="36" width="28" height="32" fill="#1d2421" />
            <rect x="34" y="${fuseAlert ? '52' : '40'}" width="12" height="12" fill="${fuseAlert ? '#d94538' : '#d6a442'}" />
            <rect x="20" y="34" width="40" height="2" fill="#5e6b64" />
          </svg>
          <span class="hotspot-status ${fuseAlert || snapshot.gridLoad >= 75 ? 'is-alert' : ''}">${fuseStatus}</span>
        </button>

        <!-- 2. Main Surveillance PC "ОКО-КПП" (center desk) -->
        <button
          type="button"
          class="desk-hotspot hs-pc ${!fuseAlert && !radioRinging ? 'is-featured-hotspot' : ''}"
          data-action="return-monitor"
          aria-label="ПК ОКО-КПП: камеры наблюдения и шлагбаум"
        >
          <span class="hotspot-tag">ПК «ОКО-КПП»</span>
          <svg class="hotspot-svg" viewBox="0 0 160 118" shape-rendering="crispEdges" aria-hidden="true">
            <!-- CRT Monitor shell -->
            <rect x="12" y="6" width="136" height="84" fill="#9c9984" stroke="#181b15" stroke-width="3" />
            <rect x="16" y="10" width="128" height="76" fill="#7c7a66" />
            <!-- Screen glass -->
            <rect x="22" y="16" width="116" height="60" fill="${fuseAlert ? '#17120f' : '#102426'}" />
            ${
              fuseAlert
                ? `<rect x="22" y="38" width="116" height="4" fill="#f0a848" opacity="0.65" />
                   <text x="80" y="50" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="800" fill="#ff7059">НЕТ СИГНАЛА</text>`
                : `<!-- Mini 4-cam quad preview inside CRT -->
                   <rect x="26" y="20" width="52" height="24" fill="#1b3a3e" stroke="#3c7375" stroke-width="1" />
                   <rect x="82" y="20" width="52" height="24" fill="#17302c" stroke="#3c7375" stroke-width="1" />
                   <rect x="26" y="48" width="52" height="24" fill="#182e36" stroke="#3c7375" stroke-width="1" />
                   <rect x="82" y="48" width="52" height="24" fill="#15262e" stroke="#3c7375" stroke-width="1" />
                   <rect x="30" y="24" width="6" height="4" fill="#ff4747" />
                   <rect x="44" y="31" width="18" height="9" fill="#d9973e" opacity="0.7" />
                   <rect x="88" y="58" width="14" height="6" fill="#63879c" />
                   <rect x="108" y="58" width="14" height="6" fill="#8c7e62" />`
            }
            <!-- Power LED -->
            <rect x="128" y="80" width="8" height="4" fill="${fuseAlert ? '#ff4242' : '#40d97c'}" />
            <!-- Stand & Keyboard -->
            <rect x="52" y="90" width="56" height="10" fill="#6e6c5a" stroke="#181b15" stroke-width="2" />
            <rect x="18" y="100" width="124" height="14" fill="#9c9984" stroke="#181b15" stroke-width="2" />
            <rect x="24" y="104" width="112" height="6" fill="#4f4e41" />
          </svg>
          <span class="hotspot-status">${pcStatus}</span>
        </button>

        <!-- 3. X-Ray Scanner Terminal (right desk) -->
        <button
          type="button"
          class="desk-hotspot hs-xray ${hasCar && snapshot.xrayPhase === 'idle' && !fuseAlert ? 'is-ready-hotspot' : ''}"
          data-action="open-xray"
          aria-label="Рентген-сканер автомобиля"
        >
          <span class="hotspot-tag">РЕНТГЕН-СКАНЕР</span>
          <svg class="hotspot-svg" viewBox="0 0 116 102" shape-rendering="crispEdges" aria-hidden="true">
            <rect x="6" y="6" width="104" height="88" fill="#2c3834" stroke="#121715" stroke-width="3" />
            <rect x="12" y="12" width="92" height="54" fill="#041917" stroke="#1d594d" stroke-width="2" />
            <!-- Mini green wireframe car silhouette inside scanner -->
            <rect x="24" y="38" width="68" height="16" fill="none" stroke="${fuseAlert ? '#52342e' : '#3ee6be'}" stroke-width="2" />
            <rect x="38" y="24" width="38" height="14" fill="none" stroke="${fuseAlert ? '#52342e' : '#3ee6be'}" stroke-width="2" />
            <rect x="32" y="50" width="12" height="8" fill="#041917" stroke="${fuseAlert ? '#52342e' : '#2eb897'}" stroke-width="2" />
            <rect x="70" y="50" width="12" height="8" fill="#041917" stroke="${fuseAlert ? '#52342e' : '#2eb897'}" stroke-width="2" />
            ${!fuseAlert ? `<rect x="56" y="14" width="3" height="50" fill="#7bffdf" opacity="0.65" />` : ''}
            <!-- Console buttons -->
            <rect x="14" y="72" width="34" height="14" fill="#1a4f42" stroke="#3ee6be" stroke-width="1" />
            <rect x="56" y="74" width="10" height="10" fill="${hasCar ? '#40d97c' : '#5e5a46'}" />
            <rect x="72" y="74" width="28" height="10" fill="#1a2420" />
          </svg>
          <span class="hotspot-status ${snapshot.gridLoad >= 75 ? 'is-alert' : ''}">${xrayStatus}</span>
        </button>

        <!-- 4. Dispatch Radio Transceiver (bottom-left desk) -->
        <button
          type="button"
          class="desk-hotspot hs-radio ${radioRinging ? 'is-urgent-hotspot' : ''}"
          data-action="answer-dispatch"
          aria-label="Рация связи с диспетчером"
        >
          <span class="hotspot-tag">РАЦИЯ БАЗЫ</span>
          <svg class="hotspot-svg" viewBox="0 0 96 74" shape-rendering="crispEdges" aria-hidden="true">
            <rect x="76" y="2" width="4" height="24" fill="#7c8a8c" />
            <rect x="74" y="0" width="8" height="4" fill="#b7c6c9" />
            <rect x="6" y="20" width="82" height="48" fill="#353b38" stroke="#111513" stroke-width="3" />
            <rect x="12" y="28" width="42" height="32" fill="#171d1b" />
            <rect x="16" y="32" width="34" height="3" fill="#374540" />
            <rect x="16" y="39" width="34" height="3" fill="#374540" />
            <rect x="16" y="46" width="34" height="3" fill="#374540" />
            <rect x="16" y="53" width="34" height="3" fill="#374540" />
            <rect x="60" y="28" width="20" height="14" fill="${radioRinging ? '#ff4242' : radioAnswered ? '#f0b848' : '#264f3b'}" />
            <rect x="62" y="48" width="16" height="12" fill="#525e58" />
          </svg>
          <span class="hotspot-status ${radioRinging ? 'is-alert' : ''}">${radioStatus}</span>
        </button>

        <!-- 5. Supply Folder (bottom-right desk) -->
        <button
          type="button"
          class="desk-hotspot hs-supply"
          data-action="open-shop"
          aria-label="Каталог снабжения поста"
        >
          <span class="hotspot-tag">СНАБЖЕНИЕ</span>
          <svg class="hotspot-svg" viewBox="0 0 96 68" shape-rendering="crispEdges" aria-hidden="true">
            <rect x="8" y="14" width="80" height="48" fill="#8c7548" stroke="#1a1711" stroke-width="3" />
            <rect x="12" y="8" width="34" height="10" fill="#a88e58" stroke="#1a1711" stroke-width="2" />
            <rect x="18" y="24" width="60" height="28" fill="#ded6be" />
            <rect x="24" y="30" width="44" height="4" fill="#4a463a" />
            <rect x="24" y="38" width="32" height="4" fill="#706b5c" />
            <rect x="56" y="40" width="18" height="8" fill="#2e7d52" />
          </svg>
          <span class="hotspot-status">${snapshot.save.credits} ₽ · ${snapshot.save.upgrades.length}/4</span>
        </button>

        ${
          isEmpty
            ? `
          <!-- 6. Start-of-Shift Intercom Call Button on Desk -->
          <button
            type="button"
            class="desk-hotspot hs-call is-featured-hotspot"
            data-action="call-next-car"
            aria-label="Вызвать первую машину к шлагбауму"
          >
            <span class="hotspot-tag">ПУСК СМЕНЫ</span>
            <span class="hs-call-main">ВЫЗВАТЬ 1-Е АВТО</span>
            <span class="hotspot-status">В очереди: ${snapshot.mode === 'endless' ? '∞' : snapshot.remainingQueueCount}</span>
          </button>
        `
            : ''
        }
      </div>
    </div>
  `;
}

export function renderXRayWorkspaceMarkup(snapshot: GameSnapshot): string {
  const car = snapshot.currentCar;
  const canScan =
    snapshot.screen === 'playing' &&
    snapshot.shiftPhase === 'inspecting' &&
    !snapshot.fuseTripped &&
    Boolean(car) &&
    snapshot.xrayPhase === 'idle';

  const scanCost =
    (snapshot.save.upgrades.includes('stabilizer')
      ? XRAY_GRID_COST_STABILIZED
      : XRAY_GRID_COST_BASE) +
    (snapshot.dailyMeta?.modifierId === 'storm_grid' ? 10 : 0) +
    snapshot.breachCount * 6;

  const willTrip = snapshot.gridLoad + scanCost >= 100 && snapshot.save.consumables.spare_fuse <= 0;

  const scanLabel = snapshot.fuseTripped
    ? 'НЕТ ПИТАНИЯ (ПРОВЕРЬ ЩИТОК)'
    : !car
      ? 'НЕТ МАШИНЫ У ПОСТА'
      : snapshot.xrayPhase === 'scanning'
        ? 'ИДЁТ ПРОСВЕТКА...'
        : snapshot.xrayPhase === 'ready'
          ? 'ПРОСВЕТКА ЗАВЕРШЕНА'
          : willTrip
            ? `ЗАПУСТИТЬ РЕНТГЕН (РИСК ВЫБИТЬ ЩИТОК · +${scanCost}%)`
            : `ЗАПУСТИТЬ РЕНТГЕН (+${scanCost}% К СЕТИ)`;

  return `
    <div class="os-window xray-console-window">
      <div class="os-titlebar os-titlebar-xray">
        <span class="os-title-text">РЕНТГЕН КПП-9 · ПРОСВЕТКА САЛОНА, БАГАЖНИКА И ДНИЩА</span>
        <span class="grid-load-pill ${snapshot.gridLoad >= 70 ? 'is-hot' : ''}">СЕТЬ: ${snapshot.gridLoad}%</span>
      </div>
      <div class="xray-console-body">
        <div class="xray-screen-wrap">
          ${renderXRayScene(car, snapshot.xrayPhase, snapshot.gridLoad)}
        </div>
        <div class="xray-controls">
          <button
            type="button"
            class="btn-primary xray-scan-btn ${willTrip ? 'is-danger-scan' : ''}"
            data-action="trigger-xray"
            ${canScan ? '' : 'disabled'}
          >${scanLabel}</button>
          <button type="button" class="btn-secondary" data-action="return-monitor">
            К монитору (Камеры)
          </button>
          <button type="button" class="btn-ghost" data-action="go-desk">
            Назад к столу
          </button>
        </div>
      </div>
    </div>
  `;
}
