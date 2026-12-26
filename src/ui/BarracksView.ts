import { ACHIEVEMENTS, ALL_ENDING_IDS } from '../engine/Achievements';
import type { GameSnapshot } from '../engine/GameState';
import {
  ANOMALIES,
  CORKBOARD,
  NIGHTS,
  getBiomeConfig,
  getNightConfig
} from '../engine/NightGenerator';
import { buildMorningReport } from '../engine/StoryDirector';

export function renderBarracksMarkup(snapshot: GameSnapshot): string {
  const completedNight = snapshot.nightNumber;
  const nextNight = Math.max(1, Math.min(NIGHTS.length, completedNight + 1));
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

  const report = buildMorningReport(
    completedNight,
    flags,
    snapshot.nightStats,
    snapshot.breachCount
  );

  const fundPct = Math.min(
    100,
    Math.round((flags.motherFundPaid / Math.max(1, flags.motherFundGoal)) * 100)
  );
  const fundDone = flags.motherFundPaid >= flags.motherFundGoal;
  const canPay = !fundDone && snapshot.save.credits >= 100;

  const endingsCount = Math.max(
    snapshot.save.unlockedEndings.length,
    snapshot.profile.meta.unlockedEndings.length
  );
  const achCount = snapshot.unlockedAchievements.length;
  const discoveredAnomaliesCount = new Set([
    ...snapshot.profile.meta.discoveredAnomalies,
    ...snapshot.save.discoveredAnomalies
  ]).size;
  const recentAchNames = snapshot.recentAchievements
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title)
    .filter((t): t is string => Boolean(t));

  const lettersHtml = report.personalLetters
    .map((line) => `<li class="barracks-letter-item">${line}</li>`)
    .join('');

  return `
    <div class="barracks-stage" role="region" aria-label="Утро в казарме КПП-9">
      <div class="barracks-topbar">
        <div class="barracks-top-left">
          <span class="barracks-badge">${report.dateLabel.toUpperCase()}${snapshot.ngPlus ? ' · НОВАЯ ИГРА+' : ''}</span>
          <h1 class="barracks-title">Казарма поста КПП-9</h1>
        </div>
        <div class="barracks-top-right">
          <span class="barracks-pill">Баланс: <strong>${snapshot.save.credits} ₽</strong></span>
          <span class="barracks-pill">Точность: <strong>${accuracy}%</strong></span>
          <span class="barracks-pill">Ясность: <strong>${flags.lucidity}%</strong></span>
          <span class="barracks-pill">Дело: <strong>${snapshot.investigationProgress}%</strong></span>
        </div>
      </div>

      ${
        recentAchNames.length > 0
          ? `<div class="ending-ach-toast barracks-ach-toast">
              <span>Новые достижения:</span>
              <strong>${recentAchNames.join(' · ')}</strong>
            </div>`
          : ''
      }

      <div class="barracks-grid">
        <section class="barracks-card">
          <div class="barracks-card-head">УТРЕННЯЯ СВОДКА И ПОЧТА</div>
          <p class="barracks-summary">${report.headline}</p>
          <p class="barracks-note">${report.dispatchNote}</p>

          <ul class="barracks-letters" aria-label="Письма и новости сектора">
            ${lettersHtml}
          </ul>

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
              <span class="barracks-hub-meta">Улик: ${unlockedClues.length}/${CORKBOARD.clues.length} · Кассет: ${unlockedTapes.length}/${CORKBOARD.tapes.length} · Дело: ${snapshot.investigationProgress}%</span>
            </button>

            <button type="button" class="barracks-hub-btn" data-action="open-shop">
              <span class="barracks-hub-title">Снабжение поста</span>
              <span class="barracks-hub-meta">Приборы и расходники · ${snapshot.save.credits} ₽</span>
            </button>

            <button type="button" class="barracks-hub-btn" data-action="open-dossier">
              <span class="barracks-hub-title">Альманах аномалий</span>
              <span class="barracks-hub-meta">Открыто записей: ${discoveredAnomaliesCount}/${ANOMALIES.length}</span>
            </button>

            <button type="button" class="barracks-hub-btn" data-action="open-archive">
              <span class="barracks-hub-title">Архив финалов и достижений</span>
              <span class="barracks-hub-meta">Финалы: ${endingsCount}/${ALL_ENDING_IDS.length} · Достижения: ${achCount}/${ACHIEVEMENTS.length}</span>
            </button>
            ${
              snapshot.save.consumables.clarity_pills > 0 && flags.lucidity < 100
                ? `<button type="button" class="barracks-hub-btn" data-action="use-clarity-pills">
                    <span class="barracks-hub-title">Принять капли ясности</span>
                    <span class="barracks-hub-meta">Ясность ${flags.lucidity}% → ${Math.min(100, flags.lucidity + 25)}% · в запасе ${snapshot.save.consumables.clarity_pills}</span>
                  </button>`
                : ''
            }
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
