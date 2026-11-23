export type StickerCategory = 'All' | 'Holidays' | 'Celebrations' | 'Seasons & Sky';

export interface StickerDef {
  id: string;
  name: string;
  occasion: string;
  category: Exclude<StickerCategory, 'All'>;
  viewBox: string;
  /** SVG inner markup using `currentColor` so stickers match any layer/palette tint */
  svgInner: string;
}

export const STICKER_CATEGORIES: StickerCategory[] = [
  'All',
  'Holidays',
  'Celebrations',
  'Seasons & Sky',
];

export const SPECIAL_DAY_STICKERS: StickerDef[] = [
  {
    id: 'fireworks',
    name: 'New Year Fireworks',
    occasion: 'New Year’s Day',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<circle cx="32" cy="32" r="4" fill="currentColor"/><path d="M32 6v14M32 44v14M6 32h14M44 32h14M13.6 13.6l9.9 9.9M40.5 40.5l9.9 9.9M50.4 13.6l-9.9 9.9M23.5 40.5l-9.9 9.9" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="6" r="2.6" fill="currentColor"/><circle cx="58" cy="32" r="2.6" fill="currentColor"/><circle cx="32" cy="58" r="2.6" fill="currentColor"/><circle cx="6" cy="32" r="2.6" fill="currentColor"/><circle cx="13.6" cy="13.6" r="2.2" fill="currentColor" opacity="0.7"/><circle cx="50.4" cy="13.6" r="2.2" fill="currentColor" opacity="0.7"/><circle cx="50.4" cy="50.4" r="2.2" fill="currentColor" opacity="0.7"/><circle cx="13.6" cy="50.4" r="2.2" fill="currentColor" opacity="0.7"/>',
  },
  {
    id: 'valentine-heart',
    name: 'Valentine Heart',
    occasion: 'Valentine’s Day',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M32 54C32 54 10 39.5 10 23.5C10 15.8 16 10 23 10C27.5 10 30.8 12.4 32 15.6C33.2 12.4 36.5 10 41 10C48 10 54 15.8 54 23.5C54 39.5 32 54 32 54Z" fill="currentColor"/><path d="M20 20c1.5-2.5 4-4 6.5-4" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.55" fill="none"/>',
  },
  {
    id: 'shamrock',
    name: 'Lucky Shamrock',
    occasion: 'St. Patrick’s Day',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<circle cx="32" cy="19" r="10.5" fill="currentColor"/><circle cx="21" cy="32" r="10.5" fill="currentColor"/><circle cx="43" cy="32" r="10.5" fill="currentColor"/><path d="M32 34c0 10 3 17 8 21" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" fill="none"/>',
  },
  {
    id: 'easter-egg',
    name: 'Easter Egg',
    occasion: 'Easter Sunday',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M32 8C21 8 14 25 14 38C14 48.5 22 56 32 56C42 56 50 48.5 50 38C50 25 43 8 32 8Z" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="3.2"/><path d="M16 31l8 5 8-5 8 5 8-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 41h34" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="20" r="3" fill="currentColor"/>',
  },
  {
    id: 'star-ribbon',
    name: 'Liberty Star',
    occasion: 'Independence Day',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<polygon points="32,7 39.2,22.2 56,24.4 43.8,36.1 46.8,52.8 32,44.8 17.2,52.8 20.2,36.1 8,24.4 24.8,22.2" fill="currentColor"/><polygon points="32,16 36,24.5 45.2,25.8 38.6,32.2 40.2,41.4 32,37 23.8,41.4 25.4,32.2 18.8,25.8 28,24.5" fill="#ffffff" opacity="0.25"/>',
  },
  {
    id: 'halloween-ghost',
    name: 'Spooky Ghost',
    occasion: 'Halloween',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M14 54V29C14 17.4 22 9 32 9C42 9 50 17.4 50 29V54L43 49L37.5 54L32 49L26.5 54L21 49L14 54Z" fill="currentColor"/><circle cx="25.5" cy="27" r="3.2" fill="#ffffff" opacity="0.9"/><circle cx="38.5" cy="27" r="3.2" fill="#ffffff" opacity="0.9"/><ellipse cx="32" cy="36" rx="3" ry="3.8" fill="#ffffff" opacity="0.85"/>',
  },
  {
    id: 'pumpkin',
    name: 'Harvest Pumpkin',
    occasion: 'Thanksgiving / Fall',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M32 10c1-3 4-4 7-3" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" fill="none"/><rect x="29.5" y="10" width="5" height="9" rx="2" fill="currentColor"/><ellipse cx="22" cy="36" rx="12" ry="17" fill="currentColor" opacity="0.72"/><ellipse cx="42" cy="36" rx="12" ry="17" fill="currentColor" opacity="0.72"/><ellipse cx="32" cy="36" rx="11" ry="18" fill="currentColor"/>',
  },
  {
    id: 'christmas-tree',
    name: 'Holiday Tree',
    occasion: 'Christmas / Winter',
    category: 'Holidays',
    viewBox: '0 0 64 64',
    svgInner:
      '<polygon points="32,7 45,24 38,24 49,38 40,38 52,51 12,51 24,38 15,38 26,24 19,24" fill="currentColor"/><rect x="28" y="51" width="8" height="7" rx="1" fill="currentColor" opacity="0.8"/><circle cx="32" cy="7" r="3.2" fill="currentColor"/>',
  },
  {
    id: 'champagne',
    name: 'Celebration Toast',
    occasion: 'New Year’s Eve',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M18 14h12l-2 16c-.5 3.5-3 6-6 6s-5.5-2.5-6-6l-2-16z" fill="currentColor" opacity="0.85"/><path d="M22 36v14M16 50h12" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M36 14h12l-2 16c-.5 3.5-3 6-6 6s-5.5-2.5-6-6l-2-16z" fill="currentColor"/><path d="M40 36v14M34 50h12" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="31" cy="8" r="2.2" fill="currentColor"/>',
  },
  {
    id: 'birthday-cake',
    name: 'Birthday Cake',
    occasion: 'Birthday',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<rect x="12" y="34" width="40" height="19" rx="4" fill="currentColor"/><rect x="17" y="23" width="30" height="11" rx="3" fill="currentColor" opacity="0.78"/><path d="M32 12v11M23 15v8M41 15v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="9" r="2.3" fill="currentColor"/><circle cx="23" cy="12" r="2" fill="currentColor"/><circle cx="41" cy="12" r="2" fill="currentColor"/><path d="M12 41c4 3 8 3 12 0s8-3 12 0 8 3 16 0" stroke="#ffffff" stroke-width="2.5" fill="none" opacity="0.65"/>',
  },
  {
    id: 'gift-box',
    name: 'Gift Box',
    occasion: 'Gift / Celebration',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<rect x="12" y="25" width="40" height="30" rx="3" fill="currentColor" opacity="0.85"/><rect x="9" y="18" width="46" height="9" rx="2" fill="currentColor"/><rect x="29" y="18" width="6" height="37" fill="#ffffff" opacity="0.45"/><path d="M32 18c-5-8-14-7-12-1 1.5 3.5 8 2 12 1zm0 0c5-8 14-7 12-1-1.5 3.5-8 2-12 1z" fill="none" stroke="currentColor" stroke-width="3"/>',
  },
  {
    id: 'balloon',
    name: 'Party Balloon',
    occasion: 'Party / Milestone',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<ellipse cx="32" cy="24" rx="16" ry="19" fill="currentColor"/><polygon points="32,42 28,47 36,47" fill="currentColor"/><path d="M32 47c-3 4 4 8 0 12" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M23 16c1.5-3.5 4.5-6 8-7" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.55" fill="none"/>',
  },
  {
    id: 'grad-cap',
    name: 'Graduation Cap',
    occasion: 'Graduation',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<polygon points="32,12 58,25 32,38 6,25" fill="currentColor"/><path d="M18 32v12c0 4 6.5 7 14 7s14-3 14-7V32L32 39 18 32z" fill="currentColor" opacity="0.78"/><path d="M52 28v15" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="45" r="2.8" fill="currentColor"/>',
  },
  {
    id: 'rings',
    name: 'Anniversary Rings',
    occasion: 'Wedding / Anniversary',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<circle cx="25" cy="36" r="14" fill="none" stroke="currentColor" stroke-width="4.2"/><circle cx="39" cy="36" r="14" fill="none" stroke="currentColor" stroke-width="4.2"/><polygon points="39,12 45,19 39,23 33,19" fill="currentColor"/>',
  },
  {
    id: 'sparkler',
    name: 'Sparkle Star',
    occasion: 'Special Moment',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M32 6L37.5 26.5L58 32L37.5 37.5L32 58L26.5 37.5L6 32L26.5 26.5Z" fill="currentColor"/><circle cx="50" cy="14" r="3" fill="currentColor" opacity="0.7"/><circle cx="14" cy="50" r="2.5" fill="currentColor" opacity="0.7"/>',
  },
  {
    id: 'trophy',
    name: 'Milestone Trophy',
    occasion: 'Achievement',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M18 12h28v15c0 8-6 14-14 14s-14-6-14-14V12z" fill="currentColor"/><path d="M18 16H10c0 9 4 13 8 13M46 16h8c0 9-4 13-8 13" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><rect x="29" y="40" width="6" height="10" fill="currentColor"/><rect x="21" y="50" width="22" height="5" rx="2" fill="currentColor"/>',
  },
  {
    id: 'music-note',
    name: 'Concert Note',
    occasion: 'Music / Festival',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M24 44V16l26-5v28" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="46" r="7" fill="currentColor"/><circle cx="44" cy="41" r="7" fill="currentColor"/>',
  },
  {
    id: 'crown',
    name: 'Royal Crown',
    occasion: 'VIP / Celebration',
    category: 'Celebrations',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M10 46L14 20L26 31L32 16L38 31L50 20L54 46Z" fill="currentColor"/><rect x="12" y="49" width="40" height="5" rx="2" fill="currentColor"/>',
  },
  {
    id: 'flower-bloom',
    name: 'Spring Blossom',
    occasion: 'Mother’s Day / Spring',
    category: 'Seasons & Sky',
    viewBox: '0 0 64 64',
    svgInner:
      '<circle cx="32" cy="17" r="8" fill="currentColor" opacity="0.82"/><circle cx="46" cy="27" r="8" fill="currentColor" opacity="0.82"/><circle cx="41" cy="44" r="8" fill="currentColor" opacity="0.82"/><circle cx="23" cy="44" r="8" fill="currentColor" opacity="0.82"/><circle cx="18" cy="27" r="8" fill="currentColor" opacity="0.82"/><circle cx="32" cy="32" r="7.5" fill="currentColor"/>',
  },
  {
    id: 'earth-globe',
    name: 'Earth Day',
    occasion: 'Earth Day',
    category: 'Seasons & Sky',
    viewBox: '0 0 64 64',
    svgInner:
      '<circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="3.6"/><ellipse cx="32" cy="32" rx="10" ry="22" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M10 32h44M14 21h36M14 43h36" stroke="currentColor" stroke-width="2.6"/>',
  },
  {
    id: 'sunburst',
    name: 'Summer Solstice',
    occasion: 'Summer / Solstice',
    category: 'Seasons & Sky',
    viewBox: '0 0 64 64',
    svgInner:
      '<circle cx="32" cy="32" r="12" fill="currentColor"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.6 5.6M44.8 44.8l5.6 5.6M50.4 13.6l-5.6 5.6M19.2 44.8l-5.6 5.6" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>',
  },
  {
    id: 'autumn-leaf',
    name: 'Autumn Leaf',
    occasion: 'Fall Equinox',
    category: 'Seasons & Sky',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M32 8L37 20L48 16L43 27L55 31L42 39L45 48L32 43L19 48L22 39L9 31L21 27L16 16L27 20Z" fill="currentColor"/><path d="M32 25v31" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>',
  },
  {
    id: 'snowflake',
    name: 'Winter Snowflake',
    occasion: 'Winter Solstice',
    category: 'Seasons & Sky',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M32 7v50M10.3 19.5l43.4 25M53.7 19.5l-43.4 25" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M26 12l6 5 6-5M26 52l6-5 6 5M14 27l7-1-3-7M50 37l-7 1 3 7M14 37l7 1-3 7M50 27l-7-1 3-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'crescent-moon',
    name: 'Crescent & Stars',
    occasion: 'Moon / Night Event',
    category: 'Seasons & Sky',
    viewBox: '0 0 64 64',
    svgInner:
      '<path d="M37 11A20 20 0 1 0 53 43A16 16 0 1 1 37 11Z" fill="currentColor"/><polygon points="46,12 48,17 53,19 48,21 46,26 44,21 39,19 44,17" fill="currentColor"/>',
  },
];

export function getStickerById(id?: string): StickerDef {
  return (
    SPECIAL_DAY_STICKERS.find((s) => s.id === id) ?? SPECIAL_DAY_STICKERS[0]
  );
}

export function renderStickerSvgMarkup(stickerId: string | undefined, color: string): string {
  const def = getStickerById(stickerId);
  const safeColor = color || '#111111';
  const coloredInner = def.svgInner.replace(/currentColor/g, safeColor);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.viewBox}" width="256" height="256">${coloredInner}</svg>`;
}

export function stickerToDataUri(stickerId: string | undefined, color: string): string {
  const svg = renderStickerSvgMarkup(stickerId, color);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
