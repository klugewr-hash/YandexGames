import type { DriverAppearance, NpcExpression, NpcId } from '../engine/types';

export interface NpcProfileMeta {
  id: NpcId;
  name: string;
  role: string;
  skinHex: string;
  coatHex: string;
  collarHex: string;
  hatHex: string;
  hairHex: string;
  hatStyle: DriverAppearance['hatStyle'];
  hasGlasses: boolean;
  facialHair: DriverAppearance['facialHair'];
  badgeHex?: string;
}

export const NPC_PROFILES: Record<NpcId, NpcProfileMeta> = {
  mikhalych: {
    id: 'mikhalych',
    name: 'Михалыч',
    role: 'Дальнобойщик',
    skinHex: '#a39582',
    coatHex: '#252c2b',
    collarHex: '#6b5338',
    hatHex: '#3b2e23',
    hairHex: '#4f463e',
    hatStyle: 'ushanka',
    hasGlasses: false,
    facialHair: 'beard'
  },
  anna: {
    id: 'anna',
    name: 'Анна Соколова',
    role: 'Фельдшер сектора',
    skinHex: '#b2a696',
    coatHex: '#334545',
    collarHex: '#b4c7c2',
    hatHex: '#633333',
    hairHex: '#362721',
    hatStyle: 'scarf',
    hasGlasses: false,
    facialHair: 'none',
    badgeHex: '#c94040'
  },
  krasnov: {
    id: 'krasnov',
    name: 'П. Краснов',
    role: 'Инспектор «ОКО-1»',
    skinHex: '#9d9589',
    coatHex: '#181c20',
    collarHex: '#505c63',
    hatHex: '#13171b',
    hairHex: '#2a2e33',
    hatStyle: 'cap',
    hasGlasses: true,
    facialHair: 'mustache',
    badgeHex: '#d4a238'
  },
  lena: {
    id: 'lena',
    name: 'Лена Маркова',
    role: 'Инженер подстанции',
    skinHex: '#aba193',
    coatHex: '#22353d',
    collarHex: '#8498a0',
    hatHex: '#c98e2b',
    hairHex: '#3d3128',
    hatStyle: 'helmet',
    hasGlasses: true,
    facialHair: 'none'
  },
  volkov: {
    id: 'volkov',
    name: 'Сергей Волков',
    role: 'Сменщик КПП-9',
    skinHex: '#948f82',
    coatHex: '#283024',
    collarHex: '#616e57',
    hatHex: '#2e3828',
    hairHex: '#2e2b26',
    hatStyle: 'hood',
    hasGlasses: false,
    facialHair: 'none'
  },
  passenger: {
    id: 'passenger',
    name: 'Тихий пассажир',
    role: 'Канал CAM-00',
    skinHex: '#8f9691',
    coatHex: '#151c20',
    collarHex: '#374850',
    hatHex: '#1d2b33',
    hairHex: '#1a2024',
    hatStyle: 'beanie',
    hasGlasses: false,
    facialHair: 'none'
  }
};

export const NPC_LIST: NpcProfileMeta[] = Object.values(NPC_PROFILES);

function renderHat(style: DriverAppearance['hatStyle'], hatHex: string): string {
  switch (style) {
    case 'ushanka':
      return `
        <rect x="11" y="7" width="26" height="8" fill="${hatHex}" />
        <rect x="10" y="13" width="4" height="12" fill="${hatHex}" />
        <rect x="34" y="13" width="4" height="12" fill="${hatHex}" />
        <rect x="14" y="9" width="20" height="3" fill="#5b4938" />
      `;
    case 'helmet':
      return `
        <rect x="12" y="6" width="24" height="8" fill="${hatHex}" />
        <rect x="10" y="12" width="28" height="3" fill="${hatHex}" />
        <rect x="16" y="8" width="16" height="2" fill="#ffe18c" opacity="0.6" />
      `;
    case 'scarf':
      return `
        <rect x="12" y="8" width="24" height="6" fill="${hatHex}" />
        <rect x="11" y="13" width="4" height="17" fill="${hatHex}" />
        <rect x="33" y="13" width="4" height="17" fill="${hatHex}" />
        <rect x="13" y="29" width="22" height="5" fill="${hatHex}" />
      `;
    case 'hood':
      return `
        <rect x="10" y="6" width="28" height="9" fill="${hatHex}" />
        <rect x="9" y="13" width="5" height="19" fill="${hatHex}" />
        <rect x="34" y="13" width="5" height="19" fill="${hatHex}" />
      `;
    case 'beanie':
      return `
        <rect x="13" y="7" width="22" height="7" fill="${hatHex}" />
        <rect x="12" y="12" width="24" height="3" fill="#3a515e" />
      `;
    case 'cap':
    default:
      return `
        <rect x="12" y="7" width="24" height="7" fill="${hatHex}" />
        <rect x="10" y="13" width="28" height="2" fill="#232c33" />
        <rect x="21" y="9" width="6" height="2" fill="#d4a238" />
      `;
  }
}

export function renderNpcPortraitSvg(
  npcId: NpcId,
  expression: NpcExpression = 'calm',
  options?: { className?: string; blinkless?: boolean }
): string {
  const meta = NPC_PROFILES[npcId];
  const cls = options?.className ?? 'interrogate-portrait';

  if (expression === 'distorted') {
    return `
      <svg class="${cls} is-portrait-distorted" viewBox="0 0 48 48" shape-rendering="crispEdges" role="img" aria-label="Портрет: искажённый силуэт">
        <rect width="48" height="48" fill="#0d1215" />
        <rect x="17" y="4" width="14" height="26" fill="#d8e2d6" />
        <rect x="19" y="15" width="4" height="4" fill="#0b0f11" />
        <rect x="25" y="15" width="4" height="4" fill="#0b0f11" />
        <rect x="10" y="32" width="28" height="16" fill="#0a0e10" />
        <rect x="0" y="22" width="48" height="1" fill="#ff5e5e" opacity="0.55" />
      </svg>
    `;
  }

  const eyeCls = options?.blinkless ? 'driver-eyes-blinkless' : 'driver-eyes-blink';
  const browOffset = expression === 'nervous' ? -1 : 0;
  const mouthSvg =
    expression === 'nervous'
      ? `<rect x="20" y="26" width="8" height="3" fill="#2a221d" />
         <rect x="21" y="27" width="6" height="1" fill="#c7bfb1" />`
      : meta.facialHair === 'beard'
        ? `<rect x="14" y="25" width="20" height="7" fill="#2e241c" />
           <rect x="20" y="27" width="8" height="1" fill="#4f4034" />`
        : meta.facialHair === 'mustache'
          ? `<rect x="18" y="24" width="12" height="3" fill="#3a332c" />
             <rect x="21" y="28" width="6" height="1" fill="#4f453d" />`
          : `<rect x="20" y="27" width="8" height="2" fill="#423d37" />`;

  const eyesSvg = meta.hasGlasses
    ? `<g class="${eyeCls}">
         <rect x="15" y="17" width="7" height="5" fill="#131e22" />
         <rect x="26" y="17" width="7" height="5" fill="#131e22" />
         <rect x="22" y="19" width="4" height="1" fill="#131e22" />
         <rect x="16" y="18" width="5" height="3" fill="#9bc7c2" opacity="0.82" />
         <rect x="27" y="18" width="5" height="3" fill="#9bc7c2" opacity="0.82" />
         <rect x="18" y="19" width="2" height="2" fill="#11171a" />
         <rect x="29" y="19" width="2" height="2" fill="#11171a" />
       </g>`
    : `<g class="${eyeCls}">
         <rect x="16" y="${16 + browOffset}" width="5" height="1" fill="#221e1a" />
         <rect x="27" y="${16 + browOffset}" width="5" height="1" fill="#221e1a" />
         <rect x="17" y="18" width="4" height="3" fill="${options?.blinkless ? '#f5fff8' : '#dde8df'}" />
         <rect x="27" y="18" width="4" height="3" fill="${options?.blinkless ? '#f5fff8' : '#dde8df'}" />
         <rect x="18" y="19" width="2" height="2" fill="#14181b" />
         <rect x="28" y="19" width="2" height="2" fill="#14181b" />
       </g>`;

  const sweatPixel =
    expression === 'nervous'
      ? `<rect x="31" y="14" width="2" height="3" fill="#9ce0de" opacity="0.85" />`
      : '';

  const badgePixel = meta.badgeHex
    ? `<rect x="12" y="37" width="5" height="5" fill="${meta.badgeHex}" />`
    : '';

  return `
    <svg class="${cls}" viewBox="0 0 48 48" shape-rendering="crispEdges" role="img" aria-label="Портрет: ${meta.name} (${meta.role})">
      <rect width="48" height="48" fill="#0f181b" />
      <rect x="0" y="0" width="48" height="14" fill="#152328" opacity="0.5" />
      <rect x="8" y="32" width="32" height="16" fill="${meta.coatHex}" />
      <rect x="16" y="30" width="16" height="8" fill="${meta.collarHex}" />
      ${badgePixel}
      <rect x="14" y="13" width="20" height="19" fill="${meta.skinHex}" />
      <rect x="16" y="30" width="16" height="3" fill="${meta.skinHex}" />
      ${renderHat(meta.hatStyle, meta.hatHex)}
      ${eyesSvg}
      ${sweatPixel}
      ${mouthSvg}
    </svg>
  `;
}

export function renderDriverPortraitSvg(
  driver: DriverAppearance,
  options: {
    isEmpty: boolean;
    isDistorted: boolean;
    nervous?: boolean;
    blinkless?: boolean;
    className?: string;
  }
): string {
  const cls = options.className ?? 'interrogate-portrait';
  if (options.isEmpty) {
    return `
      <svg class="${cls}" viewBox="0 0 48 48" shape-rendering="crispEdges" role="img" aria-label="Пустое кресло водителя">
        <rect width="48" height="48" fill="#10181a" />
        <rect x="12" y="14" width="24" height="14" fill="#1b262b" stroke="#425961" stroke-width="1" />
        <rect x="10" y="30" width="28" height="16" fill="#162024" />
        <text x="24" y="24" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="7" font-weight="800" fill="#7c969e">ПУСТО</text>
      </svg>
    `;
  }
  const npcId: NpcId = driver.npcId ?? 'mikhalych';
  const expression: NpcExpression = options.isDistorted
    ? 'distorted'
    : options.nervous
      ? 'nervous'
      : 'calm';
  return renderNpcPortraitSvg(npcId, expression, {
    className: cls,
    blinkless: options.blinkless
  });
}
