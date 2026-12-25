import type { GameSnapshot } from '../engine/GameState';
import {
  ANOMALIES,
  CORKBOARD,
  NIGHTS,
  getBiomeConfig,
  getNightConfig
} from '../engine/NightGenerator';

export function renderBarracksMarkup(snapshot: GameSnapshot): string {
  const completedNight = snapshot.nightNumber;
  const nextNight = Math.min(NIGHTS.length, completedNight + 1);
  const nextCfg = getNightConfig(nextNight);
  const nextBiome = getBiomeConfig(nextCfg.weatherBiome ?? 'rain');
  const flags = snapshot.worldFlags;

  const unlockedClues = CORKBOARD.clues.filter(
    (c) => c.unlockNight <= completedNight || flags.discoveredClues.includes(c.id)
  );
  const unlockedTapes = CORKBOARD.tapes.filter(
    (t) => t.unlockNight <= completedNight || flags.collectedTapes.includes(t.id)
  );

  const accuracy =
    snapshot.nightStats.checked > 0
      ? Math.round((snapshot.nightStats.correct / snapshot.nightStats.checked) * 100)
      : 100;

  const morningHeadline =
    snapshot.breachCount > 0
      ? 'Ночью периметр дал течь — на рассвете у сетки нашли свежие следы.'
      : snapshot.nightStats.mistakes === 0
        ? 'Смена прошла без проколов. В коридоре тихо, чайник ещё тёплый.'
        : 'До утра дотянули, но в сменном отчёте осталась пометка о сбое.';

  const helpedLine =
    flags.fixableHelped > 0
      ? `Ты не развернул зря живых водителей (${flags.fixableHelped}): мужики с трассы оставили на тумбочке пачку чая.`
      : 'Водители на трассе молчат — никто не задерживается у будки лишнюю секунду.';

  const fundPct = Math.min(
    100,
    Math.round((flags.motherFundPaid / Math.max(1, flags.motherFundGoal)) * 100)
  );
  const fundDone = flags.motherFundPaid >= flags.motherFundGoal;
  const canPay = !fundDone && snapshot.save.credits >= 100;

  return `
    <div class="barracks-stage" role="region" aria-label="Утро в казарме КПП-9">
      <div class="barracks-topbar">
        <div class="barracks-top-left">
          <span class="barracks-badge">УТРО ПОСЛЕ НОЧИ ${completedNight}</span>
          <h1 class="barracks-title">Казарма поста КПП-9</h1>
        </div>
        <div class="barracks-top-right">
          <span class="barracks-pill">Баланс: <strong>${snapshot.save.credits} ₽</strong></span>
          <span class="barracks-pill">Точность: <strong>${accuracy}%</strong></span>
        </div>
      </div>

      <div class="barracks-grid">
        <section class="barracks-card">
          <div class="barracks-card-head">УТРЕННЯЯ СВОДКА</div>
          <p class="barracks-summary">${morningHeadline}</p>
          <p class="barracks-note">${helpedLine}</p>

          <div class="barracks-forecast">
            <span class="barracks-forecast-label">ПРОГНОЗ НА НОЧЬ ${nextNight}:</span>
            <strong>${nextBiome.label}</strong>
            <span>${nextBiome.description}</span>
          </div>

          <div class="barracks-fund">
            <div class="barracks-fund-head">
              <span>Перевод на лечение матери</span>
              <strong>${flags.motherFundPaid} / ${flags.motherFundGoal} ₽ (${fundPct}%)</strong>
            </div>
            <div class="barracks-fund-track">
              <div class="barracks-fund-fill" style="width: ${fundPct}%"></div>
            </div>
            <button
              type="button"
              class="btn-secondary barracks-fund-btn"
              data-action="pay-mother-fund"
              ${canPay ? '' : 'disabled'}
            >${fundDone ? 'Сбор на операцию закрыт' : 'Перевести 100 ₽'}</button>
          </div>
        </section>

        <section class="barracks-card barracks-actions-card">
          <div class="barracks-card-head">ДЕЛА ДО ВЕЧЕРНЕЙ СМЕНЫ</div>

          <div class="barracks-hub-list">
            <button type="button" class="barracks-hub-btn is-highlight" data-action="open-corkboard">
              <span class="barracks-hub-title">Пробковая доска и кассетник</span>
              <span class="barracks-hub-meta">Улик: ${unlockedClues.length}/${CORKBOARD.clues.length} · Кассет: ${unlockedTapes.length}/${CORKBOARD.tapes.length}</span>
            </button>

            <button type="button" class="barracks-hub-btn" data-action="open-shop">
              <span class="barracks-hub-title">Снабжение поста</span>
              <span class="barracks-hub-meta">Приборы и расходники · ${snapshot.save.credits} ₽</span>
            </button>

            <button type="button" class="barracks-hub-btn" data-action="open-dossier">
              <span class="barracks-hub-title">Альманах аномалий</span>
              <span class="barracks-hub-meta">Открыто записей: ${snapshot.save.discoveredAnomalies.length}/${ANOMALIES.length}</span>
            </button>
          </div>

          <div class="barracks-footer">
            <button type="button" class="btn-primary btn-large" data-action="next-night" autofocus>
              Заступить на Ночь ${nextNight}
            </button>
            <button type="button" class="btn-ghost" data-action="go-menu">
              В главное меню
            </button>
          </div>
        </section>
      </div>
    </div>
  `;
}
