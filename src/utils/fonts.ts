export type FontCategory =
  | 'All'
  | 'Heavy Display'
  | 'Retro & Poster'
  | 'Condensed'
  | 'Geometric & Tech'
  | 'Monospace'
  | 'Editorial Serif';

export interface FontOption {
  family: string;
  category: Exclude<FontCategory, 'All'>;
  weights: number[];
  fallback: string;
  sample: string;
  isOriginal?: boolean;
}

export const FONT_CATEGORIES: FontCategory[] = [
  'All',
  'Heavy Display',
  'Retro & Poster',
  'Condensed',
  'Geometric & Tech',
  'Monospace',
  'Editorial Serif',
];

/**
 * 8 original display/body fonts + 70 curated similar Google Fonts = 78 fonts.
 */
export const STUDIO_FONTS: FontOption[] = [
  // Original 8
  { family: 'Dela Gothic One', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027', isOriginal: true },
  { family: 'Rubik Mono One', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027', isOriginal: true },
  { family: 'Bowlby One', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027', isOriginal: true },
  { family: 'Gasoek One', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027', isOriginal: true },
  { family: 'Bungee', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027', isOriginal: true },
  { family: 'Chakra Petch', category: 'Geometric & Tech', weights: [400, 500, 600, 700], fallback: 'system-ui, sans-serif', sample: 'SUN MON TUE 01–31', isOriginal: true },
  { family: 'Barlow Semi Condensed', category: 'Condensed', weights: [400, 600, 700], fallback: 'system-ui, sans-serif', sample: 'SUN MON TUE 01–31', isOriginal: true },
  { family: 'Space Grotesk', category: 'Geometric & Tech', weights: [400, 600, 700], fallback: 'system-ui, sans-serif', sample: 'SUN MON TUE 01–31', isOriginal: true },

  // Heavy Display
  { family: 'Anton', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Archivo Black', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Bakbak One', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Secular One', category: 'Heavy Display', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Russo One', category: 'Heavy Display', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Paytone One', category: 'Heavy Display', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Krona One', category: 'Heavy Display', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Syne', category: 'Heavy Display', weights: [600, 700, 800], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Unbounded', category: 'Heavy Display', weights: [400, 700, 900], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Climate Crisis', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · 2027' },
  { family: 'Lalezar', category: 'Heavy Display', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Passion One', category: 'Heavy Display', weights: [400, 700, 900], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Black Ops One', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Staatliches', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Squada One', category: 'Heavy Display', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Fugaz One', category: 'Heavy Display', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },

  // Retro & Poster
  { family: 'Alfa Slab One', category: 'Retro & Poster', weights: [400], fallback: 'Georgia, serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Ultra', category: 'Retro & Poster', weights: [400], fallback: 'Georgia, serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Titan One', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Chango', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Bungee Shade', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · 2027' },
  { family: 'Monoton', category: 'Retro & Poster', weights: [400], fallback: 'sans-serif', sample: 'JAN · 2027' },
  { family: 'Shrikhand', category: 'Retro & Poster', weights: [400], fallback: 'Georgia, serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Luckiest Guy', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Rampart One', category: 'Retro & Poster', weights: [400], fallback: 'sans-serif', sample: 'JAN · 2027' },
  { family: 'Bagel Fat One', category: 'Retro & Poster', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Rubik Bubbles', category: 'Retro & Poster', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Modak', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Righteous', category: 'Retro & Poster', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Racing Sans One', category: 'Retro & Poster', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Calistoga', category: 'Retro & Poster', weights: [400], fallback: 'Georgia, serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Bowlby One SC', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Bungee Inline', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · 2027' },
  { family: 'Oi', category: 'Retro & Poster', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · FEB' },

  // Condensed
  { family: 'Bebas Neue', category: 'Condensed', weights: [400], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Oswald', category: 'Condensed', weights: [400, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Antonio', category: 'Condensed', weights: [400, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Big Shoulders Display', category: 'Condensed', weights: [600, 700, 800, 900], fallback: 'Impact, sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Barlow Condensed', category: 'Condensed', weights: [400, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Fjalla One', category: 'Condensed', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Teko', category: 'Condensed', weights: [400, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Saira Condensed', category: 'Condensed', weights: [400, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Saira Extra Condensed', category: 'Condensed', weights: [400, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Pathway Gothic One', category: 'Condensed', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },

  // Geometric & Tech
  { family: 'Orbitron', category: 'Geometric & Tech', weights: [400, 600, 700, 900], fallback: 'sans-serif', sample: 'JAN · 2027 · 01–31' },
  { family: 'Audiowide', category: 'Geometric & Tech', weights: [400], fallback: 'sans-serif', sample: 'JAN · JANUARY 2027' },
  { family: 'Michroma', category: 'Geometric & Tech', weights: [400], fallback: 'sans-serif', sample: 'JAN · 2027' },
  { family: 'Syncopate', category: 'Geometric & Tech', weights: [400, 700], fallback: 'sans-serif', sample: 'JAN · 2027' },
  { family: 'Rajdhani', category: 'Geometric & Tech', weights: [500, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Exo 2', category: 'Geometric & Tech', weights: [400, 600, 700, 800], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Kanit', category: 'Geometric & Tech', weights: [400, 600, 700, 800], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Quantico', category: 'Geometric & Tech', weights: [400, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Plus Jakarta Sans', category: 'Geometric & Tech', weights: [400, 600, 700, 800], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Outfit', category: 'Geometric & Tech', weights: [400, 600, 700, 900], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Bricolage Grotesque', category: 'Geometric & Tech', weights: [400, 600, 700, 800], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'DM Sans', category: 'Geometric & Tech', weights: [400, 500, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Manrope', category: 'Geometric & Tech', weights: [400, 600, 700, 800], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },
  { family: 'Instrument Sans', category: 'Geometric & Tech', weights: [400, 600, 700], fallback: 'sans-serif', sample: 'SUN MON TUE 01–31' },

  // Monospace
  { family: 'JetBrains Mono', category: 'Monospace', weights: [400, 600, 700], fallback: 'monospace', sample: '01 02 03 · 2027' },
  { family: 'Space Mono', category: 'Monospace', weights: [400, 700], fallback: 'monospace', sample: '01 02 03 · 2027' },
  { family: 'IBM Plex Mono', category: 'Monospace', weights: [400, 600, 700], fallback: 'monospace', sample: '01 02 03 · 2027' },
  { family: 'Share Tech Mono', category: 'Monospace', weights: [400], fallback: 'monospace', sample: '01 02 03 · 2027' },
  { family: 'Syne Mono', category: 'Monospace', weights: [400], fallback: 'monospace', sample: '01 02 03 · 2027' },
  { family: 'Silkscreen', category: 'Monospace', weights: [400, 700], fallback: 'monospace', sample: '01 02 03 · 2027' },

  // Editorial Serif
  { family: 'Playfair Display', category: 'Editorial Serif', weights: [400, 600, 700, 900], fallback: 'Georgia, serif', sample: 'January · 2027' },
  { family: 'Fraunces', category: 'Editorial Serif', weights: [400, 600, 700, 900], fallback: 'Georgia, serif', sample: 'January · 2027' },
  { family: 'Abril Fatface', category: 'Editorial Serif', weights: [400], fallback: 'Georgia, serif', sample: 'January · 2027' },
  { family: 'Yeseva One', category: 'Editorial Serif', weights: [400], fallback: 'Georgia, serif', sample: 'January · 2027' },
  { family: 'Cormorant Garamond', category: 'Editorial Serif', weights: [400, 600, 700], fallback: 'Georgia, serif', sample: 'January · 2027' },
  { family: 'Bodoni Moda', category: 'Editorial Serif', weights: [400, 600, 700, 900], fallback: 'Georgia, serif', sample: 'January · 2027' },
];

const loadedFonts = new Set<string>();
let allCatalogLoaded = false;

const MULTI_SCRIPT_FALLBACK =
  "'Noto Sans', 'Noto Sans JP', 'Noto Sans KR', 'Noto Sans SC', 'Noto Sans Thai', 'Noto Sans Devanagari', 'Noto Sans Arabic', 'Noto Sans Hebrew', 'Noto Sans Bengali', 'Hiragino Sans', 'Meiryo', 'Malgun Gothic', 'PingFang SC', 'Microsoft YaHei', 'Leelawadee UI', system-ui";

export function getFontCssStack(family: string): string {
  const found = STUDIO_FONTS.find((f) => f.family === family);
  return `'${family}', ${found?.fallback ?? 'sans-serif'}, ${MULTI_SCRIPT_FALLBACK}`;
}

export function buildGoogleFontsUrl(fonts: FontOption[]): string {
  const parts = fonts.map((f) => {
    const encoded = f.family.replace(/ /g, '+');
    if (f.weights.length === 1 && f.weights[0] === 400) {
      return `family=${encoded}`;
    }
    return `family=${encoded}:wght@${f.weights.join(';')}`;
  });
  return `https://fonts.googleapis.com/css2?${parts.join('&')}&display=swap`;
}

export async function ensureFontLoaded(family: string): Promise<void> {
  if (typeof document === 'undefined') return;
  if (!loadedFonts.has(family)) {
    const opt = STUDIO_FONTS.find((f) => f.family === family) ?? {
      family,
      category: 'Heavy Display',
      weights: [400, 600, 700],
      fallback: 'sans-serif',
      sample: '',
    };
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = buildGoogleFontsUrl([opt]);
    document.head.appendChild(link);
    loadedFonts.add(family);
  }
  try {
    await document.fonts.load(`40px "${family}"`);
  } catch {
    // Ignore offline font errors gracefully
  }
}

export function preloadAllStudioFonts(): void {
  if (typeof document === 'undefined' || allCatalogLoaded) return;
  allCatalogLoaded = true;

  const chunkSize = 15;
  for (let i = 0; i < STUDIO_FONTS.length; i += chunkSize) {
    const slice = STUDIO_FONTS.slice(i, i + chunkSize).filter(
      (f) => !loadedFonts.has(f.family)
    );
    if (slice.length === 0) continue;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = buildGoogleFontsUrl(slice);
    document.head.appendChild(link);
    slice.forEach((f) => loadedFonts.add(f.family));
  }
}
