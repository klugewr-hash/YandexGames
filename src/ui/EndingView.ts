import { ACHIEVEMENTS, ALL_ENDING_IDS } from '../engine/Achievements';
import type { GameSnapshot } from '../engine/GameState';
import { STORY } from '../engine/NightGenerator';
import { ENDING_ART_MAP } from './EndingArt';
import { renderNpcPortraitSvg } from './NpcPortraitRenderer';

export function renderEndingViewMarkup(snapshot: GameSnapshot): string {
  const ending = snapshot.activeEnding ?? STORY.endings.perfect_protocol;
  const artSrc = ENDING_ART_MAP[ending.id];
  const overallAcc =
    snapshot.save.totalChecked > 0
      ? Math.round((snapshot.save.totalCorrect / snapshot.save.totalChecked) * 100)
      : 100;

  const unlockedEndingsCount = Math.max(
    snapshot.save.unlockedEndings.length,
    snapshot.profile.meta.unlockedEndings.length
  );
  const unlockedAchCount = snapshot.unlockedAchievements.length;
  const fundPct = Math.min(
    100,
    Math.round(
      (snapshot.worldFlags.motherFundPaid / Math.max(1, snapshot.worldFlags.motherFundGoal)) * 100
    )
  );

  const epilogueHtml = (ending.epilogueLines ?? [])
    .map((line) => `<p class="ending-epilogue-line">${line}</p>`)
    .join('');

  const fateCardsHtml = snapshot.npcEpilogues
    .map(
      (item) => `
      <article class="npc-fate-card is-${item.tone}">
        ${renderNpcPortraitSvg(item.npcId, item.tone === 'grim' ? 'nervous' : 'calm', {
          className: 'npc-fate-portrait'
        })}
        <div class="npc-fate-body">
          <div class="npc-fate-head">
            <strong>${item.name}</strong>
            <span>${item.role}</span>
          </div>
          <p class="npc-fate-text">${item.fate}</p>
        </div>
      </article>
    `
    )
    .join('');

  const recentAchNames = snapshot.recentAchievements
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title)
    .filter((t): t is string => Boolean(t));

  return `
    <div class="paper-card ending-view-card" role="region" aria-label="Финал вахты КПП-9">
      <div class="ending-scroll" tabindex="0">
        <div class="paper-head">
          <span>${ending.badge}</span>
          <span>${snapshot.ngPlus ? 'КПП-9 · Новая игра+' : 'КПП-9 · Итог вахты'}</span>
        </div>

        <div class="ending-hero-grid">
          <figure class="ending-art-banner">
            <img class="ending-art-img" src="${artSrc}" alt="${ending.title}" />
            <figcaption class="ending-art-caption">${ending.subtitle}</figcaption>
          </figure>

          <div class="ending-narrative">
            <h1 class="ending-title">${ending.title}</h1>
            <p class="ending-lead">${ending.description}</p>
            ${epilogueHtml}
          </div>
        </div>

        ${
          recentAchNames.length > 0
            ? `<div class="ending-ach-toast">
                <span>Открыты достижения:</span>
                <strong>${recentAchNames.join(' · ')}</strong>
              </div>`
            : ''
        }

        <div class="stats-grid ending-stats-grid">
          <div class="stat-item">
            <span>Точность</span>
            <strong>${overallAcc}%</strong>
          </div>
          <div class="stat-item">
            <span>Финалы</span>
            <strong>${unlockedEndingsCount}/${ALL_ENDING_IDS.length}</strong>
          </div>
          <div class="stat-item">
            <span>Достижения</span>
            <strong>${unlockedAchCount}/${ACHIEVEMENTS.length}</strong>
          </div>
          <div class="stat-item">
            <span>Сбор матери</span>
            <strong>${fundPct}%</strong>
          </div>
          <div class="stat-item">
            <span>Дело сектора</span>
            <strong>${snapshot.investigationProgress}%</strong>
          </div>
          <div class="stat-item">
            <span>Баланс</span>
            <strong>${snapshot.save.credits} ₽</strong>
          </div>
        </div>

        <section class="ending-fates-section" aria-label="Судьбы людей Сектора-9">
          <div class="ending-section-head">СУДЬБЫ ЛЮДЕЙ СЕКТОРА-9</div>
          <div class="ending-fates-grid">
            ${fateCardsHtml}
          </div>
        </section>

        <div class="overlay-actions ending-actions">
          <button type="button" class="btn-primary btn-large" data-action="start-ng-plus" autofocus>
            Новая игра+ (снаряжение и CAM-00)
          </button>
          <button type="button" class="btn-secondary" data-action="open-archive">
            Архив (${unlockedEndingsCount}/${ALL_ENDING_IDS.length} · ${unlockedAchCount}/${ACHIEVEMENTS.length})
          </button>
          <button type="button" class="btn-secondary" data-action="start-endless">
            Бесконечная смена
          </button>
          <button type="button" class="btn-secondary" data-action="open-shop">
            Снабжение (${snapshot.save.credits} ₽)
          </button>
          <button type="button" class="btn-ghost" data-action="go-menu">
            В главное меню
          </button>
        </div>
      </div>
    </div>
  `;
}
