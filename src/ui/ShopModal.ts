import { UPGRADES } from '../engine/NightGenerator';
import type { UpgradeId } from '../engine/types';

export function renderShopMarkup(credits: number, owned: UpgradeId[]): string {
  const ownedSet = new Set(owned);

  const items = UPGRADES.map((u) => {
    const isOwned = ownedSet.has(u.id);
    const canAfford = credits >= u.price;
    return `
      <article class="shop-item ${isOwned ? 'is-owned' : ''}">
        <div class="shop-item-head">
          <div>
            <strong class="shop-name">${u.name}</strong>
            <span class="shop-tag">${u.shortTag}</span>
          </div>
          <span class="shop-price">${isOwned ? 'КУПЛЕНО' : `${u.price} ₽`}</span>
        </div>
        <p class="shop-desc">${u.description}</p>
        <div class="shop-item-foot">
          ${
            isOwned
              ? `<span class="shop-installed">УСТАНОВЛЕНО НА ПОСТУ ✓</span>`
              : `<button
                  type="button"
                  class="btn-primary shop-buy-btn"
                  data-action="buy-upgrade"
                  data-upgrade="${u.id}"
                  ${canAfford ? '' : 'disabled'}
                >${canAfford ? `Купить за ${u.price} ₽` : `Не хватает (${u.price} ₽)`}</button>`
          }
        </div>
      </article>
    `;
  }).join('');

  return `
    <div class="os-window modal-card shop-card">
      <div class="os-titlebar">
        <span class="os-title-text">СНАБЖЕНИЕ.EXE — ПРЕМИИ И ОБОРУДОВАНИЕ</span>
        <span class="os-win-dots" aria-hidden="true"><span>_</span><span>×</span></span>
      </div>
      <div class="modal-body">
        <div class="modal-head">
          <h1 id="shop-dialog-title">Снабжение поста · Баланс: ${credits} ₽</h1>
          <button type="button" class="retro-btn" data-action="close-shop" autofocus>Закрыть</button>
        </div>
        <p class="modal-subtitle">
          За каждую верную проверку начисляется премия (+50 ₽ / +75 ₽ в Паранойе), а за смену без ошибок — бонус +150 ₽.
        </p>
        <div class="shop-grid" tabindex="0" role="region" aria-label="Улучшения поста КПП-9">
          ${items}
        </div>
      </div>
    </div>
  `;
}
