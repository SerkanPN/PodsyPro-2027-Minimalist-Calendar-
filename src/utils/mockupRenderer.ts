import JSZip from 'jszip';
import type {
  CanvasLayer,
  MockupCustomConfig,
  StudioState,
} from '../types/studio';
import {
  CALENDAR_LANGUAGES,
  MONTH_NAMES,
  UI_MONTH_NAMES_EN,
  getCalendarRowCount,
  getDaysInMonth,
  getFirstColumnOffset,
  getHolidaysForYear,
  getISOWeekNumber,
  getMoonPhaseAt,
  getWeekdayLabels,
} from './calendarMath';
import { computePrintDimensions } from './dimensions';
import {
  STUDIO_FONTS,
  ensureFontLoaded,
  getFontCssStack,
  preloadAllStudioFonts,
} from './fonts';
import { BRAND_FOOTER_TEXT, resolveYearlyGridColumns } from './layoutEngine';
import { COLOR_PALETTES } from './palettes';
import { DEFAULT_LISTING_SETTINGS } from './specTextGenerator';
import { stickerToDataUri } from './stickers';

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#000000').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

let cachedPaperPattern: CanvasPattern | null = null;
function getPaperGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedPaperPattern) return cachedPaperPattern;
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 64;
  tile.height = 64;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const img = tctx.createImageData(64, 64);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + ((i * 73) % 35) - 17;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 14;
  }
  tctx.putImageData(img, 0, 0);
  cachedPaperPattern = ctx.createPattern(tile, 'repeat');
  return cachedPaperPattern;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function preloadStateImages(state: StudioState): Promise<Map<string, HTMLImageElement>> {
  const urls = new Set<string>();
  const fonts = new Set<string>();
  for (const m of state.months) {
    if (m.background.imageUrl) urls.add(m.background.imageUrl);
    for (const l of m.layers) {
      if (!l.visible) continue;
      if (l.fontFamily) fonts.add(l.fontFamily);
      if (l.yearlyMonthTitleFontFamily) fonts.add(l.yearlyMonthTitleFontFamily);
      if (l.imageUrl) urls.add(l.imageUrl);
      if (l.kind === 'sticker') urls.add(stickerToDataUri(l.stickerId, l.color));
    }
  }
  await Promise.all(Array.from(fonts).map((f) => ensureFontLoaded(f)));
  const map = new Map<string, HTMLImageElement>();
  await Promise.all(
    Array.from(urls).map(async (u) => {
      const el = await loadImg(u);
      if (el) map.set(u, el);
    })
  );
  return map;
}

let allFontsReadyPromise: Promise<void> | null = null;
async function ensureAllStudioFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined') return;
  if (!allFontsReadyPromise) {
    allFontsReadyPromise = (async () => {
      preloadAllStudioFonts();
      const links = Array.from(
        document.querySelectorAll<HTMLLinkElement>('link[href*="fonts.googleapis.com"]')
      );
      await Promise.race([
        Promise.allSettled(
          links.map(
            (link) =>
              new Promise<void>((resolve) => {
                if (link.sheet) {
                  resolve();
                  return;
                }
                link.addEventListener('load', () => resolve(), { once: true });
                link.addEventListener('error', () => resolve(), { once: true });
              })
          )
        ),
        new Promise<void>((resolve) => setTimeout(resolve, 3500)),
      ]);
      const loaders = STUDIO_FONTS.map((f) =>
        document.fonts
          .load(`${f.weights[0] || 400} 22px "${f.family}"`)
          .catch(() => [])
      );
      await Promise.race([
        Promise.allSettled(loaders),
        new Promise<void>((resolve) => setTimeout(resolve, 5000)),
      ]);
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise<void>((resolve) => setTimeout(resolve, 1500)),
        ]);
      } catch {
        // Ignore font readiness rejections offline
      }
    })();
  }
  await allFontsReadyPromise;
}

export type MockupCategory =
  | 'Hero'
  | 'Rooms (Unframed)'
  | 'Rooms (Framed)'
  | 'Close-ups'
  | 'Multi-Month'
  | 'Infographics';

export interface MockupDefinition {
  id: string;
  title: string;
  category: MockupCategory;
  description: string;
  monthIndex: number;
}

export const MOCKUP_DEFINITIONS: MockupDefinition[] = [
  // 1. Hero Image (60% surface coverage)
  {
    id: 'mockup-01-hero-showcase',
    title: '01. Hero Cover Showcase (60% Area)',
    category: 'Hero',
    description: 'Clean architectural gallery wall with calendar page covering 60% of total canvas area.',
    monthIndex: 0,
  },
  // 2-6. 5 Different Rooms (Unframed Poster Print)
  {
    id: 'mockup-02-unframed-living-room',
    title: '02. Modern Living Room (Unframed)',
    category: 'Rooms (Unframed)',
    description: 'Contemporary living room with oak sideboard, ceramic vase, and hanging poster print.',
    monthIndex: 0, // January
  },
  {
    id: 'mockup-03-unframed-scandi-bedroom',
    title: '03. Scandinavian Bedroom (Unframed)',
    category: 'Rooms (Unframed)',
    description: 'Nordic minimalist bedroom with linen bedding, warm ambient lamp, and clean poster.',
    monthIndex: 2, // March
  },
  {
    id: 'mockup-04-unframed-industrial-loft',
    title: '04. Industrial Loft Studio (Unframed)',
    category: 'Rooms (Unframed)',
    description: 'Exposed concrete wall, drafting table, architectural task lamp, and floating print.',
    monthIndex: 4, // May
  },
  {
    id: 'mockup-05-unframed-sunlit-office',
    title: '05. Sunlit Home Office (Unframed)',
    category: 'Rooms (Unframed)',
    description: 'Birch wood desk, ceramic coffee cup, window muntin sunbeam shadows, and wall calendar.',
    monthIndex: 8, // September
  },
  {
    id: 'mockup-06-unframed-dining-nook',
    title: '06. Minimalist Dining Nook (Unframed)',
    category: 'Rooms (Unframed)',
    description: 'Warm terrazzo wall, mid-century walnut dining chair, and poster print.',
    monthIndex: 10, // November
  },
  // 7-11. 5 Different Rooms (Framed)
  {
    id: 'mockup-07-framed-black-executive',
    title: '07. Executive Suite — Matte Black Frame',
    category: 'Rooms (Framed)',
    description: 'Charcoal slate accent wall with sleek thin matte-black aluminum frame and white mat.',
    monthIndex: 1, // February
  },
  {
    id: 'mockup-08-framed-natural-oak-japandi',
    title: '08. Japandi Lounge — Natural Oak Frame',
    category: 'Rooms (Framed)',
    description: 'Slatted acoustic wall, bonsai vase, and warm natural Scandinavian oak wood frame.',
    monthIndex: 3, // April
  },
  {
    id: 'mockup-09-framed-warm-walnut-solarium',
    title: '09. Botanical Solarium — Walnut Frame',
    category: 'Rooms (Framed)',
    description: 'Monstera and olive tree foliage, terracotta floor, and rich walnut gallery frame.',
    monthIndex: 5, // June
  },
  {
    id: 'mockup-10-framed-brass-design-studio',
    title: '10. Creative Studio — Brushed Brass Frame',
    category: 'Rooms (Framed)',
    description: 'Warm ivory studio wall, design books, and elegant polished brass metallic frame.',
    monthIndex: 7, // August
  },
  {
    id: 'mockup-11-framed-white-modern-gallery',
    title: '11. Art Gallery — White Float Frame',
    category: 'Rooms (Framed)',
    description: 'Museum track lighting with pure white shadowbox floating frame and bench.',
    monthIndex: 9, // October
  },
  // 12-14. 3 Close-Up / Macro Shots
  {
    id: 'mockup-12-macro-typography-title',
    title: '12. Macro Close-Up: Title & Typography',
    category: 'Close-ups',
    description: 'Dynamic 45° angled close-up highlighting letterpress paper grain and bold header typography.',
    monthIndex: 0, // January
  },
  {
    id: 'mockup-13-macro-grid-moon-phases',
    title: '13. Macro Close-Up: Grid Cells & Moon Phases',
    category: 'Close-ups',
    description: 'Angled macro shot of crisp planning grid lines, day numbers, astronomical moon icons, and stickers.',
    monthIndex: 6, // July
  },
  {
    id: 'mockup-14-macro-desk-flatlay',
    title: '14. Macro Close-Up: Desk Flatlay with Stationery',
    category: 'Close-ups',
    description: 'Overhead angled desk flatlay with fountain pen, linen notebook, and coffee saucer.',
    monthIndex: 11, // December
  },
  // 15-16. 2 All 12 Months Together Mockups
  {
    id: 'mockup-15-all-12-gallery-wall',
    title: '15. All 12 Months: Modern Gallery Wall Grid',
    category: 'Multi-Month',
    description: 'All 12 monthly calendar sheets displayed simultaneously in a 4×3 gallery wall grid layout.',
    monthIndex: 0,
  },
  {
    id: 'mockup-16-all-12-cascade-spread',
    title: '16. All 12 Months: Cascading Fan Flatlay Spread',
    category: 'Multi-Month',
    description: 'Artistic fanned-out cascade flatlay showing the color evolution across all 12 calendar sheets.',
    monthIndex: 0,
  },
  // 17-20. 4 Infographics
  {
    id: 'mockup-17-infographic-dimensions',
    title: '17. Infographic: Physical Size & Aspect Ratio Guide',
    category: 'Infographics',
    description: 'Editorial infographic detailing the 40" minimum shortest side, 300 DPI resolution, and aspect ratio comparisons.',
    monthIndex: 0,
  },
  {
    id: 'mockup-18-infographic-languages',
    title: '18. Infographic: 20 Languages with Native Scripts',
    category: 'Infographics',
    description: 'Visual showcase of all 20 international calendar languages rendered in their native alphabets.',
    monthIndex: 0,
  },
  {
    id: 'mockup-19-infographic-palettes',
    title: '19. Infographic: Color Themes & Swatches',
    category: 'Infographics',
    description: 'Palette showcase highlighting curated Retro Vintage, Dark Modern, Botanical, and custom swatches.',
    monthIndex: 0,
  },
  {
    id: 'mockup-20-infographic-features',
    title: '20. Infographic: Complete Calendar Features & Specs',
    category: 'Infographics',
    description: 'Comprehensive specification infographic highlighting 1900–2500 math, vector scaling, stickers, and publisher imprint.',
    monthIndex: 0,
  },
  // 21-22. Customer Reference Catalog Sheets (White Page, Black Typography)
  {
    id: 'mockup-21-infographic-fonts',
    title: '21. Infographic: All 78 Font Options (White Sheet)',
    category: 'Infographics',
    description: 'Single clean white poster listing all 78 calendar fonts stacked vertically in black ink for customer selection.',
    monthIndex: 0,
  },
  {
    id: 'mockup-22-infographic-palettes',
    title: '22. Infographic: All 16 Color Palettes (White Sheet)',
    category: 'Infographics',
    description: 'Single clean white poster listing all 16 curated color palettes stacked vertically in black ink with swatches.',
    monthIndex: 0,
  },
];

/**
 * Draws an accurate mini-rendering of a single calendar month onto any target Canvas 2D context.
 */
export function drawCalendarSheet(
  ctx: CanvasRenderingContext2D,
  state: StudioState,
  monthIndex: number,
  targetX: number,
  targetY: number,
  targetW: number,
  targetH: number,
  options: {
    dropShadow?: boolean;
    shadowBlur?: number;
    shadowOffsetY?: number;
    frameStyle?: 'none' | 'black' | 'oak' | 'walnut' | 'brass' | 'white';
    matWidth?: number; // percentage of targetW
    images?: Map<string, HTMLImageElement>;
    paperTexture?: boolean;
  } = {}
) {
  const monthData = state.months[monthIndex] || state.months[0];
  const shortest = Math.min(targetW, targetH);
  const frameStyle = options.frameStyle ?? 'none';
  const hasFrame = frameStyle !== 'none';
  const frameThick = hasFrame ? Math.max(8, targetW * 0.026) : 0;
  const matW = hasFrame ? Math.max(12, targetW * (options.matWidth ?? 0.055)) : 0;

  ctx.save();

  // Draw shadow behind frame or sheet
  if (options.dropShadow !== false) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = options.shadowBlur ?? targetW * 0.05;
    ctx.shadowOffsetY = options.shadowOffsetY ?? targetW * 0.025;
    ctx.fillStyle = '#000000';
    ctx.fillRect(
      targetX - frameThick,
      targetY - frameThick,
      targetW + frameThick * 2,
      targetH + frameThick * 2
    );
    ctx.restore();
  }

  // Draw outer Frame if requested
  if (hasFrame) {
    const fx = targetX - frameThick;
    const fy = targetY - frameThick;
    const fw = targetW + frameThick * 2;
    const fh = targetH + frameThick * 2;

    if (frameStyle === 'black') {
      ctx.fillStyle = '#18181c';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = '#27272e';
      ctx.lineWidth = 2;
      ctx.strokeRect(fx, fy, fw, fh);
    } else if (frameStyle === 'oak') {
      const grad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      grad.addColorStop(0, '#d2a679');
      grad.addColorStop(0.5, '#b88958');
      grad.addColorStop(1, '#9e7041');
      ctx.fillStyle = grad;
      ctx.fillRect(fx, fy, fw, fh);
    } else if (frameStyle === 'walnut') {
      const grad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      grad.addColorStop(0, '#5c3a21');
      grad.addColorStop(0.5, '#442813');
      grad.addColorStop(1, '#331c0c');
      ctx.fillStyle = grad;
      ctx.fillRect(fx, fy, fw, fh);
    } else if (frameStyle === 'brass') {
      const grad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      grad.addColorStop(0, '#e5c07b');
      grad.addColorStop(0.3, '#f3e5ab');
      grad.addColorStop(0.7, '#c99a42');
      grad.addColorStop(1, '#946d27');
      ctx.fillStyle = grad;
      ctx.fillRect(fx, fy, fw, fh);
    } else if (frameStyle === 'white') {
      ctx.fillStyle = '#f8f8fa';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = '#e2e2e8';
      ctx.lineWidth = 2;
      ctx.strokeRect(fx, fy, fw, fh);
    }

    // Inner Mat Board (Passe-partout)
    ctx.fillStyle = '#fbfbfa';
    ctx.fillRect(targetX - matW, targetY - matW, targetW + matW * 2, targetH + matW * 2);

    // Bevel shadow inside mat opening
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(targetX, targetY, targetW, targetH);
  }

  // Clip to Calendar Print Sheet area
  ctx.save();
  ctx.beginPath();
  ctx.rect(targetX, targetY, targetW, targetH);
  ctx.clip();

  // Sheet Background
  ctx.fillStyle = monthData.background.color || monthData.theme.bg;
  ctx.fillRect(targetX, targetY, targetW, targetH);

  // Sheet Background Image
  if (monthData.background.imageUrl && options.images) {
    const bgImg = options.images.get(monthData.background.imageUrl);
    if (bgImg && bgImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = monthData.background.imageOpacity;
      ctx.drawImage(bgImg, targetX, targetY, targetW, targetH);
      ctx.restore();
    }
  }

  // Background Scrim Overlay
  if (monthData.background.overlayOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = monthData.background.overlayOpacity;
    ctx.fillStyle = monthData.background.overlayColor || '#000000';
    ctx.fillRect(targetX, targetY, targetW, targetH);
    ctx.restore();
  }

  const holidays = getHolidaysForYear(state.year, state.holidayPreset);
  const weekdays = getWeekdayLabels(state.language, state.weekStart, state.weekdayFormat);

  // Render Sorted Visible Layers
  const sortedLayers = [...monthData.layers]
    .filter((l) => l.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const layer of sortedLayers) {
    const lx = targetX + (layer.x / 100) * targetW;
    const ly = targetY + (layer.y / 100) * targetH;
    const lw = (layer.width / 100) * targetW;
    const lh = (layer.height / 100) * targetH;
    const fontStack = getFontCssStack(layer.fontFamily);

    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.globalCompositeOperation =
      layer.blendMode === 'normal'
        ? 'source-over'
        : (layer.blendMode as GlobalCompositeOperation);
    if (layer.shadowEnabled) {
      const sc = shortest / 1000;
      ctx.shadowColor = hexToRgba(layer.shadowColor || '#000000', layer.shadowOpacity ?? 0.35);
      ctx.shadowBlur = (layer.shadowBlur ?? 12) * sc;
      ctx.shadowOffsetX = (layer.shadowOffsetX ?? 0) * sc;
      ctx.shadowOffsetY = (layer.shadowOffsetY ?? 4) * sc;
    }

    if (layer.rotation !== 0 || layer.flipX || layer.flipY) {
      const cx = lx + lw / 2;
      const cy = ly + lh / 2;
      ctx.translate(cx, cy);
      if (layer.rotation !== 0) ctx.rotate((layer.rotation * Math.PI) / 180);
      if (layer.flipX || layer.flipY) ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
      ctx.translate(-cx, -cy);
    }

    if (layer.kind === 'monthTitle') {
      const text =
        layer.customText?.trim() ||
        MONTH_NAMES[state.language][state.titleFormat][monthIndex];
      const caseText =
        layer.textTransform === 'uppercase'
          ? text.toUpperCase()
          : layer.textTransform === 'lowercase'
          ? text.toLowerCase()
          : text;
      const baseFs = lh * 0.92 * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 400} ${baseFs}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'top';

      const measured = Math.max(1, ctx.measureText(caseText).width);
      const scaleX = layer.autoFitWidth !== false ? Math.min(1, lw / measured) : 1;

      ctx.save();
      let anchorX = lx;
      if (layer.textAlign === 'center') {
        ctx.textAlign = 'center';
        anchorX = lx + lw / 2;
      } else if (layer.textAlign === 'right') {
        ctx.textAlign = 'right';
        anchorX = lx + lw;
      } else {
        ctx.textAlign = 'left';
        anchorX = lx;
      }
      ctx.translate(anchorX, ly);
      ctx.scale(scaleX, 1);
      ctx.fillText(caseText, 0, 0);
      ctx.restore();
    } else if (layer.kind === 'yearLabel') {
      const text = layer.customText?.trim() || String(state.year);
      const fs = Math.min(lh * 0.86, lw * 0.28) * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 700} ${fs}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'middle';
      if (layer.textAlign === 'center') {
        ctx.textAlign = 'center';
        ctx.fillText(text, lx + lw / 2, ly + lh / 2);
      } else if (layer.textAlign === 'right') {
        ctx.textAlign = 'right';
        ctx.fillText(text, lx + lw, ly + lh / 2);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(text, lx, ly + lh / 2);
      }
    } else if (layer.kind === 'weekdayHeader') {
      const colW = lw / 7;
      const fs = Math.min(lh * 0.72, colW * 0.32) * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 400} ${fs}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < 7; i++) {
        const raw = weekdays[i];
        const val =
          layer.textTransform === 'uppercase'
            ? raw.toUpperCase()
            : layer.textTransform === 'lowercase'
            ? raw.toLowerCase()
            : raw;
        ctx.fillText(val, lx + colW * (i + 0.5), ly + lh / 2);
      }
    } else if (layer.kind === 'calendarGrid') {
      const days = getDaysInMonth(state.year, monthIndex);
      const firstCol = getFirstColumnOffset(state.year, monthIndex, state.weekStart);
      const rows = getCalendarRowCount(state.year, monthIndex, state.weekStart);
      const colW = lw / 7;
      const rowH = lh / rows;
      const strokeW = ((layer.borderWidth ?? 1.4) / 1000) * targetW;
      const pad = ((layer.cellPadding ?? 8) / 1000) * shortest;
      const dayFontSize = Math.min(colW, rowH) * 0.2 * (layer.dayNumberSize || 1) * (layer.fontSizeScale || 1);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 7; c++) {
          const cx = lx + c * colW;
          const cy = ly + r * rowH;
          const cellIndex = r * 7 + c;
          const d = cellIndex - firstCol + 1;

          if (strokeW > 0) {
            ctx.strokeStyle = layer.color;
            ctx.lineWidth = Math.max(0.5, strokeW);
            ctx.strokeRect(cx, cy, colW, rowH);
          }

          if (d >= 1 && d <= days) {
            ctx.font = `700 ${dayFontSize}px ${fontStack}`;
            ctx.fillStyle = layer.color;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(String(d), cx + pad, cy + pad);

            if (state.showWeekNumbers && c === 0) {
              const wk = getISOWeekNumber(state.year, monthIndex, d);
              ctx.save();
              ctx.globalAlpha *= 0.5;
              ctx.font = `600 ${Math.max(5, dayFontSize * 0.52)}px 'JetBrains Mono', monospace`;
              ctx.textAlign = 'right';
              ctx.fillText(`W${wk}`, cx + colW - pad, cy + pad);
              ctx.restore();
            }

            // Moon icon indicator if enabled
            if (layer.showMoons !== false) {
              const moon = getMoonPhaseAt(state.year, monthIndex, d);
              if (moon >= 0) {
                const mr = dayFontSize * 0.36;
                const numW = ctx.measureText(String(d)).width;
                const mx = cx + pad + numW + mr * 1.8;
                const my = cy + pad + dayFontSize * 0.45;
                ctx.beginPath();
                ctx.arc(mx, my, mr, 0, Math.PI * 2);
                if (moon === 0) {
                  ctx.fillStyle = layer.color;
                  ctx.fill();
                } else {
                  ctx.strokeStyle = layer.color;
                  ctx.lineWidth = 1;
                  ctx.stroke();
                }
              }
            }

            // Custom special day badge / holiday label
            const customDay = state.customSpecialDays?.find(
              (sd) => sd.month === monthIndex && sd.day === d
            );
            const noteKey = `${state.year}-${monthIndex}-${d}`;
            const rawNote =
              state.dayNotes[noteKey] !== undefined
                ? state.dayNotes[noteKey]
                : holidays[`${monthIndex}-${d}`] ?? '';
            const label = rawNote
              ? rawNote
              : customDay
              ? `${customDay.emoji ? customDay.emoji + ' ' : ''}${customDay.title}`
              : '';
            if (label && rowH > 28) {
              const noteSize = Math.max(5, dayFontSize * 0.62);
              ctx.save();
              ctx.fillStyle = customDay && !rawNote && customDay.color ? customDay.color : layer.color;
              ctx.font = `600 ${noteSize}px ${fontStack}`;
              ctx.fillText(label, cx + pad, cy + pad + dayFontSize * 1.25, colW - pad * 2);
              ctx.restore();
            }
          }
        }
      }
    } else if (layer.kind === 'yearlyGrid') {
      const cols = resolveYearlyGridColumns(targetW, targetH, layer.yearlyColumns);
      const rows = Math.ceil(12 / cols);
      const wkFormat = state.weekdayFormat === 'full' ? 'short' : state.weekdayFormat;
      const wkLabels = getWeekdayLabels(state.language, state.weekStart, wkFormat);
      const headerTitleColor =
        layer.colorRole === 'custom'
          ? layer.color
          : layer.yearlyMonthTitleColor || monthData.theme.title || layer.color;
      const accentColor = layer.weekendTintColor || monthData.theme.accent || layer.color;
      const headerStyle = layer.yearlyHeaderStyle ?? 'rule';
      const showDots = layer.yearlyShowSpecialDots !== false;
      const titleFontStack = layer.yearlyMonthTitleFontFamily
        ? getFontCssStack(layer.yearlyMonthTitleFontFamily)
        : fontStack;
      const titleFontWeight = layer.yearlyMonthTitleFontWeight ?? 700;

      const gapX = lw * (cols >= 6 ? 0.022 : 0.034);
      const gapY = lh * (rows <= 2 ? 0.05 : 0.036);
      const cardW = (lw - gapX * (cols - 1)) / cols;
      const cardH = (lh - gapY * (rows - 1)) / rows;
      const headerH = cardH * 0.19;
      const bodyH = cardH - headerH;
      const dayColW = cardW / 7;
      const dayRowH = bodyH / 7;
      const dayScale = (layer.dayNumberSize ?? 1) * (layer.fontSizeScale || 1);
      const titleSize = Math.max(4, Math.min(headerH * 0.66, cardW * 0.13) * (layer.fontSizeScale || 1));
      const wkChars = Math.max(1, ...wkLabels.map((w) => w.length));
      const wkSize = Math.max(3, Math.min(dayRowH * 0.56, (dayColW * 0.85) / (wkChars * 0.58)) * dayScale);
      const daySize = Math.max(3.5, Math.min(dayColW * 0.48, dayRowH * 0.62) * dayScale);

      const transformText = (txt: string) =>
        layer.textTransform === 'uppercase'
          ? txt.toUpperCase()
          : layer.textTransform === 'lowercase'
          ? txt.toLowerCase()
          : txt;

      for (let m = 0; m < 12; m++) {
        const mc = m % cols;
        const mr = Math.floor(m / cols);
        const mx = lx + mc * (cardW + gapX);
        const my = ly + mr * (cardH + gapY);

        const mTitle = transformText(MONTH_NAMES[state.language][state.titleFormat][m]);
        ctx.fillStyle = headerTitleColor;
        ctx.font = `${titleFontWeight} ${titleSize}px ${titleFontStack}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(mTitle, mx, my + headerH - Math.max(1, shortest * 0.002), cardW);

        if (headerStyle === 'underline') {
          ctx.fillStyle = accentColor;
          ctx.fillRect(
            mx,
            my + headerH - Math.max(1, shortest * 0.0022),
            cardW,
            Math.max(1, shortest * 0.0022)
          );
        } else if (headerStyle === 'rule') {
          ctx.save();
          ctx.globalAlpha *= 0.28;
          ctx.fillStyle = layer.color;
          ctx.fillRect(
            mx,
            my + headerH - Math.max(0.5, shortest * 0.001),
            cardW,
            Math.max(0.5, shortest * 0.001)
          );
          ctx.restore();
        }

        const bodyTop = my + headerH;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.save();
        ctx.globalAlpha *= 0.68;
        ctx.fillStyle = layer.color;
        ctx.font = `700 ${wkSize}px ${fontStack}`;
        for (let c = 0; c < 7; c++) {
          ctx.fillText(
            transformText(wkLabels[c]),
            mx + dayColW * (c + 0.5),
            bodyTop + dayRowH * 0.5,
            dayColW * 0.92
          );
        }
        ctx.restore();

        const days = getDaysInMonth(state.year, m);
        const offset = getFirstColumnOffset(state.year, m, state.weekStart);

        for (let d = 1; d <= days; d++) {
          const cellIdx = offset + d - 1;
          const r = Math.floor(cellIdx / 7) + 1;
          const c = cellIdx % 7;
          const cellX = mx + c * dayColW;
          const cellY = bodyTop + r * dayRowH;
          const jsDay = (state.weekStart + c) % 7;
          const isWeekend = jsDay === 0 || jsDay === 6;

          const customDay = state.customSpecialDays?.find(
            (sd) => sd.month === m && sd.day === d
          );
          const noteKey = `${state.year}-${m}-${d}`;
          const hasSpecial = Boolean(
            state.dayNotes[noteKey] || holidays[`${m}-${d}`] || customDay
          );

          if (layer.weekendTint && isWeekend) {
            ctx.save();
            ctx.globalAlpha *= 0.14;
            ctx.fillStyle = accentColor;
            ctx.fillRect(cellX + 0.5, cellY + 0.5, Math.max(1, dayColW - 1), Math.max(1, dayRowH - 1));
            ctx.restore();
          }

          ctx.fillStyle = layer.color;
          ctx.font = `${isWeekend || hasSpecial ? 700 : layer.fontWeight || 500} ${daySize}px ${fontStack}`;
          ctx.fillText(
            String(d),
            cellX + dayColW * 0.5,
            cellY + dayRowH * (showDots && hasSpecial ? 0.44 : 0.5)
          );

          if (showDots && hasSpecial && dayColW >= 5) {
            const dotR = Math.max(0.8, daySize * 0.12);
            ctx.save();
            ctx.fillStyle = customDay?.color || accentColor;
            ctx.beginPath();
            ctx.arc(cellX + dayColW * 0.5, cellY + dayRowH * 0.78, dotR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    } else if (layer.kind === 'text') {
      const fs = shortest * 0.032 * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 600} ${fs}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'top';
      ctx.textAlign = layer.textAlign || 'left';
      const textX = layer.textAlign === 'center' ? lx + lw / 2 : layer.textAlign === 'right' ? lx + lw : lx;
      ctx.fillText(layer.customText || 'Custom Note', textX, ly, lw);
    } else if (layer.kind === 'shape') {
      ctx.fillStyle = layer.fillColor || layer.color;
      ctx.strokeStyle = layer.strokeColor || layer.color;
      ctx.lineWidth = ((layer.strokeWidth ?? 2) / 1000) * shortest;
      if (layer.shapeType === 'circle') {
        ctx.beginPath();
        ctx.ellipse(lx + lw / 2, ly + lh / 2, lw / 2, lh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(lx, ly, lw, lh);
        ctx.strokeRect(lx, ly, lw, lh);
      }
    } else if (layer.kind === 'image' && layer.imageUrl && options.images) {
      const img = options.images.get(layer.imageUrl);
      if (img && img.naturalWidth > 0) {
        ctx.drawImage(img, lx, ly, lw, lh);
      }
    } else if (layer.kind === 'sticker') {
      const uri = stickerToDataUri(layer.stickerId, layer.color);
      const img = options.images?.get(uri);
      const size = Math.min(lw, lh);
      if (img && img.naturalWidth > 0) {
        ctx.drawImage(img, lx + (lw - size) / 2, ly + (lh - size) / 2, size, size);
      } else {
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.arc(lx + size / 2, ly + size / 2, size * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Brand Footer: musicposter.shop
  const fSize = Math.max(9, shortest * 0.0155);
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = monthData.theme.ink;
  ctx.font = `600 ${fSize}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(BRAND_FOOTER_TEXT, targetX + targetW / 2, targetY + targetH * 0.98);
  ctx.restore();

  // Tactile cotton paper texture overlay
  if (options.paperTexture !== false) {
    const pattern = getPaperGrainPattern(ctx);
    if (pattern) {
      ctx.save();
      ctx.fillStyle = pattern;
      ctx.fillRect(targetX, targetY, targetW, targetH);
      ctx.restore();
    }
  }

  // Soft studio glass reflection on framed sheets
  if (hasFrame) {
    ctx.save();
    const sheen = ctx.createLinearGradient(targetX, targetY, targetX + targetW, targetY + targetH);
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(0.35, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.03)');
    ctx.fillStyle = sheen;
    ctx.fillRect(targetX, targetY, targetW, targetH);
    ctx.restore();
  }

  ctx.restore(); // end clip
  ctx.restore(); // end save
}

/**
 * Renders a specific high-resolution 2000×2500 px mockup on an HTMLCanvasElement.
 */
export async function renderMockupCanvas(
  state: StudioState,
  def: MockupDefinition,
  monthOverride?: number,
  preloadedImages?: Map<string, HTMLImageElement>
): Promise<HTMLCanvasElement> {
  const images = preloadedImages ?? (await preloadStateImages(state));
  const activeMonth = monthOverride ?? state.mockupConfigs?.[def.id]?.monthIndex ?? def.monthIndex;
  const activeTheme = state.months[state.selectedMonth]?.theme || state.months[0].theme;
  const curLayers = state.months[state.selectedMonth]?.layers || [];
  const titleFontFamily =
    curLayers.find((l) => l.kind === 'monthTitle')?.fontFamily ||
    curLayers.find((l) => l.kind === 'yearlyGrid')?.yearlyMonthTitleFontFamily ||
    curLayers.find((l) => l.kind === 'yearLabel')?.fontFamily ||
    'Plus Jakarta Sans';
  const titleFontStack = getFontCssStack(titleFontFamily);
  const shopName = state.listingSettings?.shopName || BRAND_FOOTER_TEXT;

  const canvas = document.createElement('canvas');
  canvas.width = 2000;
  canvas.height = 2500;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not get 2D canvas context');

  const W = 2000;
  const H = 2500;
  const aspect = state.aspectRatio.w / state.aspectRatio.h;

  if (def.category === 'Hero') {
    // 01. Hero Cover Showcase: Calendar occupies ~60% of total image area (1200x1250 equivalent area)
    // Background: Warm architectural plaster wall with gentle spotlight and oak flooring
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.4, 100, W * 0.5, H * 0.45, W * 0.9);
    bgGrad.addColorStop(0, '#f2ece4');
    bgGrad.addColorStop(0.65, '#ded6cb');
    bgGrad.addColorStop(1, '#c5bcb0');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Warm wooden floor at bottom 14%
    const floorGrad = ctx.createLinearGradient(0, H * 0.86, 0, H);
    floorGrad.addColorStop(0, '#78563a');
    floorGrad.addColorStop(1, '#53371f');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, H * 0.86, W, H * 0.14);

    // Floor baseboard molding
    ctx.fillStyle = '#eae2d7';
    ctx.fillRect(0, H * 0.852, W, H * 0.008);

    // Calculate sheet size so width * height ≈ 60% of W * H
    // targetArea = 0.60 * 2000 * 2500 = 3,000,000 px^2
    // w * h = 3,000,000 => w * (w / aspect) = 3,000,000 => w = sqrt(3,000,000 * aspect)
    const targetArea = W * H * 0.6;
    let sheetW = Math.round(Math.sqrt(targetArea * aspect));
    let sheetH = Math.round(sheetW / aspect);

    // Constraint within canvas bounds with margin
    const maxW = W * 0.82;
    const maxH = H * 0.72;
    if (sheetW > maxW) {
      sheetW = maxW;
      sheetH = sheetW / aspect;
    }
    if (sheetH > maxH) {
      sheetH = maxH;
      sheetW = sheetH * aspect;
    }

    const sheetX = Math.round((W - sheetW) / 2);
    const sheetY = Math.round(H * 0.08);

    drawCalendarSheet(ctx, state, activeMonth, sheetX, sheetY, sheetW, sheetH, {
      dropShadow: true,
      shadowBlur: 75,
      shadowOffsetY: 40,
      images,
    });

    // Subtle centered studio floor contact shadow directly beneath the hanging hero sheet
    ctx.save();
    const contactShadow = ctx.createRadialGradient(
      W * 0.5,
      H * 0.875,
      20,
      W * 0.5,
      H * 0.875,
      sheetW * 0.56
    );
    contactShadow.addColorStop(0, 'rgba(30, 20, 12, 0.24)');
    contactShadow.addColorStop(1, 'rgba(30, 20, 12, 0)');
    ctx.fillStyle = contactShadow;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.875, sheetW * 0.52, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Brand headline label top-left
    ctx.fillStyle = '#635d55';
    ctx.font = `600 32px ${titleFontStack}`;
    ctx.fillText(`${shopName.toUpperCase()} · ${state.year} COLLECTION`, W * 0.08, H * 0.05);
    ctx.font = "400 24px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`${UI_MONTH_NAMES_EN[activeMonth]} · 40-INCH LARGE FORMAT PRINT · 300 DPI`, W * 0.08, H * 0.05 + 34);
  } else if (def.category === 'Rooms (Unframed)') {
    // 5 Distinct Unframed Rooms
    const roomTheme = def.id;
    let wallColor = '#eae6e1';
    let floorColor = '#805d3f';

    if (roomTheme.includes('scandi')) {
      wallColor = '#ecebe9';
      floorColor = '#c4b59d';
    } else if (roomTheme.includes('industrial')) {
      wallColor = '#5e6166';
      floorColor = '#3b3a39';
    } else if (roomTheme.includes('office')) {
      wallColor = '#f5efe8';
      floorColor = '#a08365';
    } else if (roomTheme.includes('dining')) {
      wallColor = '#d9cfc4';
      floorColor = '#694f3d';
    }

    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, W, H * 0.82);

    ctx.fillStyle = floorColor;
    ctx.fillRect(0, H * 0.82, W, H * 0.18);

    // Realistic Wooden Magnetic Poster Hanger Top and Bottom Bars
    const maxW = W * 0.65;
    const maxH = H * 0.62;
    let sw = maxW;
    let sh = sw / aspect;
    if (sh > maxH) {
      sh = maxH;
      sw = sh * aspect;
    }

    const sx = (W - sw) / 2;
    const sy = H * 0.12;

    drawCalendarSheet(ctx, state, activeMonth, sx, sy, sw, sh, {
      dropShadow: true,
      shadowBlur: 55,
      shadowOffsetY: 30,
      images,
    });

    // Hanging twine string triangle above poster
    ctx.strokeStyle = '#8a6c4c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + sw * 0.15, sy - 8);
    ctx.lineTo(sx + sw * 0.5, sy - 110);
    ctx.lineTo(sx + sw * 0.85, sy - 8);
    ctx.stroke();

    // Wooden poster bars (top & bottom)
    const barGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy);
    barGrad.addColorStop(0, '#caa278');
    barGrad.addColorStop(0.5, '#b08456');
    barGrad.addColorStop(1, '#8e6236');
    ctx.fillStyle = barGrad;
    ctx.fillRect(sx - 16, sy - 14, sw + 32, 22);
    ctx.fillRect(sx - 16, sy + sh - 8, sw + 32, 22);

    // Clean architectural baseboard molding and subtle floor ambient shadow
    ctx.fillStyle = roomTheme.includes('industrial') ? '#494b50' : '#f3efe9';
    ctx.fillRect(0, H * 0.812, W, H * 0.008);
    const seamGrad = ctx.createLinearGradient(0, H * 0.82, 0, H * 0.87);
    seamGrad.addColorStop(0, 'rgba(0, 0, 0, 0.14)');
    seamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = seamGrad;
    ctx.fillRect(0, H * 0.82, W, H * 0.05);

    // Room Label Caption
    ctx.fillStyle = roomTheme.includes('industrial') ? '#e5e7eb' : '#4b5563';
    ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(`${def.title.toUpperCase()}`, W / 2, H * 0.95);
    ctx.font = "400 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`Featured Month: ${UI_MONTH_NAMES_EN[activeMonth]} ${state.year} · Minimalist Poster Hanger`, W / 2, H * 0.95 + 32);
    ctx.textAlign = 'left';
  } else if (def.category === 'Rooms (Framed)') {
    // 5 Distinct Framed Rooms
    let frameType: 'black' | 'oak' | 'walnut' | 'brass' | 'white' = 'black';
    let wallBg = '#222328';

    if (def.id.includes('oak')) {
      frameType = 'oak';
      wallBg = '#ebe5dc';
    } else if (def.id.includes('walnut')) {
      frameType = 'walnut';
      wallBg = '#e3ded8';
    } else if (def.id.includes('brass')) {
      frameType = 'brass';
      wallBg = '#f4ede4';
    } else if (def.id.includes('white')) {
      frameType = 'white';
      wallBg = '#fbfbfa';
    }

    ctx.fillStyle = wallBg;
    ctx.fillRect(0, 0, W, H);

    // Soft spotlight on the framed art
    const spot = ctx.createRadialGradient(W * 0.5, H * 0.42, 100, W * 0.5, H * 0.42, W * 0.7);
    spot.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0.12)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    const maxW = W * 0.58;
    const maxH = H * 0.56;
    let sw = maxW;
    let sh = sw / aspect;
    if (sh > maxH) {
      sh = maxH;
      sw = sh * aspect;
    }

    const sx = (W - sw) / 2;
    const sy = H * 0.16;

    drawCalendarSheet(ctx, state, activeMonth, sx, sy, sw, sh, {
      dropShadow: true,
      shadowBlur: 80,
      shadowOffsetY: 45,
      frameStyle: frameType,
      matWidth: 0.05,
      images,
    });

    // Glass Reflection Sheen diagonally across frame
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx - 40, sy - 40);
    ctx.lineTo(sx + sw * 0.4, sy - 40);
    ctx.lineTo(sx - 40, sy + sh * 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.restore();

    // Bottom Caption
    ctx.fillStyle = def.id.includes('black') ? '#cbd5e1' : '#475569';
    ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(`${def.title.toUpperCase()}`, W / 2, H * 0.92);
    ctx.font = "400 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`Museum Glass · Beveled Acid-Free Mat Board · ${UI_MONTH_NAMES_EN[activeMonth]} ${state.year}`, W / 2, H * 0.92 + 32);
    ctx.textAlign = 'left';
  } else if (def.category === 'Close-ups') {
    // 3 Close-Up / Macro Shots (High Detail)
    ctx.fillStyle = '#141416';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    // Rotate and zoom into the calendar sheet for an immersive macro angle
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate((-8 * Math.PI) / 180);

    const macroW = W * 1.5;
    const macroH = macroW / aspect;
    const mx = -macroW * 0.35;
    const my = def.id.includes('grid') ? -macroH * 0.55 : -macroH * 0.25;

    drawCalendarSheet(ctx, state, activeMonth, mx, my, macroW, macroH, {
      dropShadow: true,
      shadowBlur: 90,
      shadowOffsetY: 50,
      images,
    });
    ctx.restore();

    // Dark vignette on edges to emphasize focal depth of field
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.3, W * 0.5, H * 0.5, W * 0.75);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Editorial overlay label
    ctx.fillStyle = '#f8fafc';
    ctx.font = "700 32px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(def.title.toUpperCase(), W * 0.08, H * 0.88);
    ctx.font = "400 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('ULTRA-HIGH DEFINITION MACRO DETAIL · 300 DPI PRINT TEXTURE', W * 0.08, H * 0.88 + 36);
  } else if (def.id === 'mockup-15-all-12-gallery-wall') {
    // 15. All 12 Months: Modern Gallery Wall Grid (4 columns × 3 rows)
    ctx.fillStyle = '#ebe7e0';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#5c432d';
    ctx.fillRect(0, H * 0.88, W, H * 0.12);

    // Wall header
    ctx.fillStyle = '#443d37';
    ctx.font = "700 36px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(`ALL 12 MONTHS GALLERY SPREAD — ${state.year} YEARLY CALENDAR`, W / 2, H * 0.06);

    const cols = 4;
    const rows = 3;
    const gapX = 36;
    const gapY = 32;
    const marginX = 120;
    const startY = H * 0.11;
    const availableW = W - marginX * 2 - gapX * (cols - 1);
    const cardW = availableW / cols;
    const cardH = cardW / aspect;

    for (let m = 0; m < 12; m++) {
      const col = m % cols;
      const row = Math.floor(m / cols);
      const cx = marginX + col * (cardW + gapX);
      const cy = startY + row * (cardH + gapY);

      drawCalendarSheet(ctx, state, m, cx, cy, cardW, cardH, {
        dropShadow: true,
        shadowBlur: 20,
        shadowOffsetY: 12,
        frameStyle: 'black',
        matWidth: 0.03,
        images,
      });
    }

    ctx.textAlign = 'left';
  } else if (def.id === 'mockup-16-all-12-cascade-spread') {
    // 16. All 12 Months: Fanned Cascade Spread
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#f8fafc';
    ctx.font = "700 36px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(`YEARLY COLORWAY EVOLUTION — 12 MONTHS CASCADE`, W / 2, H * 0.06);

    const cascadeW = W * 0.46;
    const cascadeH = cascadeW / aspect;

    for (let m = 0; m < 12; m++) {
      const offsetX = W * 0.06 + m * (W * 0.042);
      const offsetY = H * 0.14 + m * (H * 0.048);

      ctx.save();
      ctx.translate(offsetX + cascadeW / 2, offsetY + cascadeH / 2);
      ctx.rotate(((m - 5.5) * 2 * Math.PI) / 180);
      drawCalendarSheet(ctx, state, m, -cascadeW / 2, -cascadeH / 2, cascadeW, cascadeH, {
        dropShadow: true,
        shadowBlur: 26,
        shadowOffsetY: 15,
        images,
      });
      ctx.restore();
    }
    ctx.textAlign = 'left';
  } else if (def.id === 'mockup-17-infographic-dimensions') {
    // 17. Dimensions Infographic (styled dynamically with active theme & shop name)
    const targetDpi = state.listingSettings?.dpi || DEFAULT_LISTING_SETTINGS.dpi;
    const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, targetDpi);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = activeTheme.accent || '#3b82f6';
    ctx.font = "700 24px 'JetBrains Mono', monospace";
    ctx.fillText(`01 // PHYSICAL DIMENSION SPECIFICATIONS · ${shopName.toUpperCase()}`, W * 0.08, H * 0.07);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 52px ${titleFontStack}`;
    ctx.fillText('GUARANTEED 40" MINIMUM PRINT SIZE', W * 0.08, H * 0.11);

    ctx.fillStyle = '#94a3b8';
    ctx.font = "400 24px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`Shortest side locked at 40.0" (101.6 cm) @ ${targetDpi} DPI true print master.`, W * 0.08, H * 0.14);

    // Central Preview with Dimension Lines
    const pw = W * 0.48;
    const ph = pw / aspect;
    const px = W * 0.18;
    const py = H * 0.22;

    drawCalendarSheet(ctx, state, activeMonth, px, py, pw, ph, {
      dropShadow: true,
      shadowBlur: 50,
      shadowOffsetY: 25,
      frameStyle: 'black',
      images,
    });

    ctx.strokeStyle = activeTheme.accent || '#3b82f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py - 35);
    ctx.lineTo(px + pw, py - 35);
    ctx.stroke();

    ctx.fillStyle = activeTheme.accent || '#3b82f6';
    ctx.font = "700 26px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.fillText(`${dims.widthIn}" (${dims.widthCm} cm) — ${dims.widthPx.toLocaleString()} px`, px + pw / 2, py - 50);

    ctx.beginPath();
    ctx.moveTo(px + pw + 35, py);
    ctx.lineTo(px + pw + 35, py + ph);
    ctx.stroke();

    ctx.save();
    ctx.translate(px + pw + 65, py + ph / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(`${dims.heightIn}" (${dims.heightCm} cm) — ${dims.heightPx.toLocaleString()} px`, 0, 0);
    ctx.restore();

    const cards = [
      { label: 'Shortest Side', val: '40.0 Inches', sub: '101.6 Centimeters' },
      { label: 'Print Resolution', val: `${targetDpi} DPI`, sub: state.listingSettings?.fileFormats || 'PNG / JPEG / PDF / SVG' },
      { label: 'Aspect Ratio', val: state.aspectRatio.label, sub: `${state.aspectRatio.w}:${state.aspectRatio.h}` },
      { label: 'Studio Imprint', val: shopName, sub: 'Verified Print Specs' },
    ];
    const cw = W * 0.21;
    const startX = W * 0.08;
    for (let i = 0; i < 4; i++) {
      const cx = startX + i * (cw + W * 0.018);
      const cy = H * 0.78;
      ctx.fillStyle = '#18181c';
      ctx.fillRect(cx, cy, cw, H * 0.14);
      ctx.strokeStyle = activeTheme.accent || '#27272e';
      ctx.strokeRect(cx, cy, cw, H * 0.14);

      ctx.fillStyle = '#94a3b8';
      ctx.font = "600 18px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = 'left';
      ctx.fillText(cards[i].label, cx + 20, cy + 36);

      ctx.fillStyle = '#ffffff';
      ctx.font = "700 26px 'JetBrains Mono', monospace";
      ctx.fillText(cards[i].val, cx + 20, cy + 78, cw - 36);

      ctx.fillStyle = activeTheme.accent || '#3b82f6';
      ctx.font = "500 17px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(cards[i].sub, cx + 20, cy + 112, cw - 36);
    }
    ctx.textAlign = 'left';
  } else if (def.id === 'mockup-18-infographic-languages') {
    // 18. Languages Infographic (20 languages with native scripts)
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = activeTheme.accent || '#3b82f6';
    ctx.font = "700 24px 'JetBrains Mono', monospace";
    ctx.fillText(`02 // GLOBAL LOCALIZATION · ${shopName.toUpperCase()}`, W * 0.08, H * 0.06);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 48px ${titleFontStack}`;
    ctx.fillText('20 CALENDAR LANGUAGES & NATIVE SCRIPTS', W * 0.08, H * 0.1);

    ctx.fillStyle = '#94a3b8';
    ctx.font = "400 22px 'Plus Jakarta Sans', sans-serif";
    const activeLangObj = CALENDAR_LANGUAGES.find((l) => l.code === state.language) || CALENDAR_LANGUAGES[0];
    ctx.fillText(`Active Language: ${activeLangObj.label} (${activeLangObj.nativeName}) · Week Starts ${state.weekStart === 0 ? 'Sunday' : 'Monday'}`, W * 0.08, H * 0.13);

    const lcols = 4;
    const lrows = 5;
    const lcardW = (W * 0.84 - 3 * 24) / lcols;
    const lcardH = (H * 0.75 - 4 * 20) / lrows;
    const lstartX = W * 0.08;
    const lstartY = H * 0.17;

    for (let i = 0; i < 20; i++) {
      const lang = CALENDAR_LANGUAGES[i];
      const col = i % lcols;
      const row = Math.floor(i / lcols);
      const lcx = lstartX + col * (lcardW + 24);
      const lcy = lstartY + row * (lcardH + 20);

      const isActive = lang.code === state.language;

      ctx.fillStyle = isActive ? hexToRgba(activeTheme.accent || '#2563eb', 0.24) : '#18181c';
      ctx.fillRect(lcx, lcy, lcardW, lcardH);
      ctx.strokeStyle = isActive ? (activeTheme.accent || '#3b82f6') : '#27272e';
      ctx.lineWidth = isActive ? 3 : 1;
      ctx.strokeRect(lcx, lcy, lcardW, lcardH);

      ctx.fillStyle = isActive ? '#ffffff' : '#94a3b8';
      ctx.font = "700 18px 'JetBrains Mono', monospace";
      ctx.fillText(`${lang.code.toUpperCase()} · ${lang.rtl ? 'RTL SCRIPT' : 'NATIVE'}`, lcx + 18, lcy + 28);

      ctx.fillStyle = '#ffffff';
      ctx.font = "700 24px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(lang.label, lcx + 18, lcy + 58);

      ctx.fillStyle = activeTheme.accent || '#f59e0b';
      ctx.font = "600 22px system-ui, sans-serif";
      ctx.fillText(lang.nativeName, lcx + 18, lcy + 86);
    }
  } else if (def.id === 'mockup-19-infographic-palettes') {
    // 19. Palettes Infographic
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = activeTheme.accent || '#3b82f6';
    ctx.font = "700 24px 'JetBrains Mono', monospace";
    ctx.fillText(`03 // CURATED COLOR SCHEMES · ${shopName.toUpperCase()}`, W * 0.08, H * 0.06);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 48px ${titleFontStack}`;
    ctx.fillText('CURATED PALETTES & CUSTOM SWATCHES', W * 0.08, H * 0.1);

    ctx.fillStyle = '#94a3b8';
    ctx.font = "400 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`Active Swatches (${UI_MONTH_NAMES_EN[state.selectedMonth]}): BG ${activeTheme.bg} · Title ${activeTheme.title} · Ink ${activeTheme.ink} · Accent ${activeTheme.accent}`, W * 0.08, H * 0.13);

    const startY = H * 0.18;
    const cardH = (H * 0.72) / Math.min(6, COLOR_PALETTES.length);

    for (let p = 0; p < Math.min(6, COLOR_PALETTES.length); p++) {
      const pal = COLOR_PALETTES[p];
      const py = startY + p * cardH;

      ctx.fillStyle = '#18181c';
      ctx.fillRect(W * 0.08, py, W * 0.84, cardH - 24);
      ctx.strokeStyle = pal.id === state.activePaletteId ? (activeTheme.accent || '#3b82f6') : '#27272e';
      ctx.lineWidth = pal.id === state.activePaletteId ? 2.5 : 1;
      ctx.strokeRect(W * 0.08, py, W * 0.84, cardH - 24);

      ctx.fillStyle = '#ffffff';
      ctx.font = "700 26px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(pal.name, W * 0.11, py + 40);

      ctx.fillStyle = '#94a3b8';
      ctx.font = "400 18px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(`${pal.category} — ${pal.description}`, W * 0.11, py + 70);

      const sample = pal.months[state.selectedMonth] || pal.months[0];
      const colors = [sample.bg, sample.title, sample.ink, sample.accent];
      const swW = 80;
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = colors[c];
        ctx.fillRect(W * 0.64 + c * (swW + 12), py + 20, swW, cardH - 64);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.strokeRect(W * 0.64 + c * (swW + 12), py + 20, swW, cardH - 64);
      }
    }
  } else if (def.id === 'mockup-20-infographic-features') {
    // 20. General Features Infographic
    const customCount = state.customSpecialDays?.length ?? 0;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = activeTheme.accent || '#3b82f6';
    ctx.font = "700 24px 'JetBrains Mono', monospace";
    ctx.fillText(`04 // DESIGN ENGINE SPECIFICATIONS · ${shopName.toUpperCase()}`, W * 0.08, H * 0.06);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 48px ${titleFontStack}`;
    ctx.fillText(`PODSYPRO ${state.year} SYSTEM ARCHITECTURE`, W * 0.08, H * 0.1);

    const features = [
      {
        num: '01',
        title: 'Accurate 1900–2500 Calendar Math',
        desc: `Gregorian leap-year accuracy with ISO week numbers (${state.showWeekNumbers ? 'Enabled' : 'Optional'}) & astronomical moon phases.`,
      },
      {
        num: '02',
        title: 'True 40" Large Format Master at 300 DPI',
        desc: `Minimum shortest edge 40" (${state.aspectRatio.label}) exported in ${state.listingSettings?.fileFormats || 'PNG, JPEG, PDF & SVG'}.`,
      },
      {
        num: '03',
        title: '68+ Fonts, 12 Blend Modes & Drop Shadows',
        desc: `Active Display Font: ${titleFontFamily} with per-layer opacity histograms and canvas blend controls.`,
      },
      {
        num: '04',
        title: 'Unlimited Custom Special Days & .ICS Sync',
        desc: `${customCount} personal events currently configured alongside US & worldwide holidays and SVG stickers.`,
      },
      {
        num: '05',
        title: 'Smart Magnetic Guides & Layer Grouping',
        desc: 'Center on Canvas, Flip H/V, Distribute Evenly, Batch Rename, and Print Bleed/Crop Marks.',
      },
      {
        num: '06',
        title: `Studio Imprint: ${shopName}`,
        desc: 'Fixed permanent musicposter.shop imprint + Etsy listing description and technical sheet generator.',
      },
    ];

    const fStartY = H * 0.18;
    const fCardH = (H * 0.74) / 6;

    for (let f = 0; f < 6; f++) {
      const fy = fStartY + f * fCardH;
      ctx.fillStyle = '#18181c';
      ctx.fillRect(W * 0.08, fy, W * 0.84, fCardH - 18);
      ctx.strokeStyle = '#27272e';
      ctx.strokeRect(W * 0.08, fy, W * 0.84, fCardH - 18);

      ctx.fillStyle = activeTheme.accent || '#3b82f6';
      ctx.font = "700 36px 'JetBrains Mono', monospace";
      ctx.fillText(features[f].num, W * 0.11, fy + 58);

      ctx.fillStyle = '#ffffff';
      ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(features[f].title, W * 0.18, fy + 48);

      ctx.fillStyle = '#94a3b8';
      ctx.font = "400 20px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(features[f].desc, W * 0.18, fy + 82);
    }
  } else if (def.id === 'mockup-21-infographic-fonts') {
    // 21. Single-page white sheet listing ALL 78 fonts stacked vertically in black ink
    await ensureAllStudioFontsLoaded();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Subtle outer sheet margin hairline
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 40, W - 88, H - 80);

    // Header
    ctx.fillStyle = '#52525b';
    ctx.font = "700 20px 'JetBrains Mono', monospace";
    ctx.textAlign = 'left';
    ctx.fillText(`FONT OPTIONS · ${STUDIO_FONTS.length} TYPEFACES · ${shopName.toUpperCase()}`, 88, 80);

    ctx.fillStyle = '#000000';
    ctx.font = "800 44px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText('AVAILABLE CALENDAR FONTS', 88, 126);

    ctx.fillStyle = '#3f3f46';
    ctx.font = "600 20px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'right';
    ctx.fillText(`Select Font #01 – #${STUDIO_FONTS.length}`, W - 88, 126);

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(88, 146);
    ctx.lineTo(W - 88, 146);
    ctx.stroke();

    const listStartY = 154;
    const listEndY = 2436;
    const rowH = (listEndY - listStartY) / STUDIO_FONTS.length;

    for (let i = 0; i < STUDIO_FONTS.length; i++) {
      const f = STUDIO_FONTS[i];
      const ry = listStartY + i * rowH;
      const midY = ry + rowH * 0.54;
      const stack = getFontCssStack(f.family);

      if (i % 2 === 1) {
        ctx.fillStyle = '#f8f8fa';
        ctx.fillRect(88, ry, W - 176, rowH);
      }

      // Row divider
      ctx.strokeStyle = '#e4e4e7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(88, ry + rowH);
      ctx.lineTo(W - 88, ry + rowH);
      ctx.stroke();

      // Index number
      ctx.fillStyle = '#52525b';
      ctx.font = "700 16px 'JetBrains Mono', monospace";
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1).padStart(2, '0'), 96, midY);

      // Font Name rendered in its OWN actual font, pure black
      let nameSize = 21;
      ctx.font = `${f.weights[0] || 400} ${nameSize}px ${stack}`;
      const maxNameW = 860;
      const measuredNameW = ctx.measureText(f.family).width;
      if (measuredNameW > maxNameW && measuredNameW > 0) {
        nameSize = Math.max(13, Math.floor((nameSize * maxNameW) / measuredNameW));
        ctx.font = `${f.weights[0] || 400} ${nameSize}px ${stack}`;
      }
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'left';
      ctx.fillText(f.family, 152, midY);

      // Category tag (subtle dark gray)
      ctx.fillStyle = '#71717a';
      ctx.font = "600 13px 'JetBrains Mono', monospace";
      ctx.fillText(f.category.toUpperCase(), 1060, midY);

      // Live calendar preview sample rendered in its OWN actual font, pure black
      const sampleText = f.sample || 'JAN · JANUARY 2027';
      let sampleSize = 19;
      ctx.font = `${f.weights[0] || 400} ${sampleSize}px ${stack}`;
      const maxSampleW = 590;
      const measuredSampleW = ctx.measureText(sampleText).width;
      if (measuredSampleW > maxSampleW && measuredSampleW > 0) {
        sampleSize = Math.max(12, Math.floor((sampleSize * maxSampleW) / measuredSampleW));
        ctx.font = `${f.weights[0] || 400} ${sampleSize}px ${stack}`;
      }
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'right';
      ctx.fillText(sampleText, W - 96, midY);
    }

    // Bottom footer rule & caption
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, 2444);
    ctx.lineTo(W - 88, 2444);
    ctx.stroke();

    ctx.fillStyle = '#3f3f46';
    ctx.font = "600 17px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText(`All ${STUDIO_FONTS.length} fonts included · Specify your preferred font name or number (#01–#${STUDIO_FONTS.length}).`, 88, 2472);

    ctx.fillStyle = '#000000';
    ctx.font = "700 17px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    ctx.fillText(shopName, W - 88, 2472);
    ctx.textAlign = 'left';
  } else if (def.id === 'mockup-22-infographic-palettes') {
    // 22. Single-page white sheet listing ALL 16 color palettes stacked vertically in black ink
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Subtle outer sheet margin hairline
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 40, W - 88, H - 80);

    // Header
    ctx.fillStyle = '#52525b';
    ctx.font = "700 20px 'JetBrains Mono', monospace";
    ctx.textAlign = 'left';
    ctx.fillText(`COLOR PALETTES · ${COLOR_PALETTES.length} CURATED SCHEMES · ${shopName.toUpperCase()}`, 88, 84);

    ctx.fillStyle = '#000000';
    ctx.font = "800 46px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText('AVAILABLE COLOR PALETTES', 88, 134);

    ctx.fillStyle = '#3f3f46';
    ctx.font = "600 20px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'right';
    ctx.fillText('BG · Title · Ink · Accent Swatches', W - 88, 134);

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(88, 158);
    ctx.lineTo(W - 88, 158);
    ctx.stroke();

    const pStartY = 174;
    const pEndY = 2418;
    const pRowH = (pEndY - pStartY) / COLOR_PALETTES.length;
    const swatchRoles = ['BG', 'TITLE', 'INK', 'ACCENT'];

    for (let i = 0; i < COLOR_PALETTES.length; i++) {
      const pal = COLOR_PALETTES[i];
      const ry = pStartY + i * pRowH;
      const sample = pal.months[state.selectedMonth] || pal.months[0];
      const colors = [sample.bg, sample.title, sample.ink, sample.accent];

      if (i % 2 === 1) {
        ctx.fillStyle = '#fafafa';
        ctx.fillRect(88, ry, W - 176, pRowH);
      }

      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(88, ry + pRowH);
      ctx.lineTo(W - 88, ry + pRowH);
      ctx.stroke();

      // Index number
      ctx.fillStyle = '#000000';
      ctx.font = "700 24px 'JetBrains Mono', monospace";
      ctx.textAlign = 'left';
      ctx.fillText(String(i + 1).padStart(2, '0'), 100, ry + 50);

      // Palette name & category/description in pure black / dark charcoal on white
      ctx.fillStyle = '#000000';
      ctx.font = "700 30px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(pal.name, 174, ry + 48, 920);

      ctx.fillStyle = '#27272a';
      ctx.font = "500 18px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(`${pal.category} — ${pal.description}`, 174, ry + 82, 920);

      ctx.fillStyle = '#52525b';
      ctx.font = "600 15px 'JetBrains Mono', monospace";
      ctx.fillText(
        `BG ${sample.bg.toUpperCase()}  ·  TITLE ${sample.title.toUpperCase()}  ·  INK ${sample.ink.toUpperCase()}  ·  ACCENT ${sample.accent.toUpperCase()}`,
        174,
        ry + 114,
        920
      );

      // 4 crisp color swatches on right side
      const swW = 164;
      const swH = pRowH - 42;
      const swStartX = W - 88 - 14 - (4 * swW + 3 * 16);
      const swY = ry + 16;

      for (let c = 0; c < 4; c++) {
        const sx = swStartX + c * (swW + 16);
        ctx.fillStyle = colors[c];
        ctx.fillRect(sx, swY, swW, swH);

        // Crisp dark outline so light/white paper colors stand out cleanly on the white page
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, swY, swW, swH);

        // Role caption underneath swatch in black
        ctx.fillStyle = '#18181b';
        ctx.font = "700 13px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.fillText(swatchRoles[c], sx + swW / 2, swY + swH + 17);
      }
      ctx.textAlign = 'left';
    }

    // Bottom footer rule & caption
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, 2436);
    ctx.lineTo(W - 88, 2436);
    ctx.stroke();

    ctx.fillStyle = '#3f3f46';
    ctx.font = "600 17px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText(`All ${COLOR_PALETTES.length} palettes included · Specify your preferred palette number (#01–#${COLOR_PALETTES.length}) or name.`, 88, 2468);

    ctx.fillStyle = '#000000';
    ctx.font = "700 17px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    ctx.fillText(shopName, W - 88, 2468);
    ctx.textAlign = 'left';
  }

  return canvas;
}

/**
 * Packages selected (or all 20) mockups into a single high-resolution ZIP file (2000×2500 px each).
 */
export async function exportAllMockupsZip(
  state: StudioState,
  onProgress?: (percent: number) => void,
  configs?: Record<string, MockupCustomConfig>
): Promise<Blob> {
  const effectiveConfigs = configs ?? state.mockupConfigs;
  const selectedDefs = MOCKUP_DEFINITIONS.filter((def) => {
    const cfg = effectiveConfigs?.[def.id];
    return cfg ? cfg.included !== false : true;
  });
  const list = selectedDefs.length > 0 ? selectedDefs : MOCKUP_DEFINITIONS;

  const zip = new JSZip();
  const folder = zip.folder(`podsypro-${state.year}-${list.length}-mockups-2000x2500px`);
  const images = await preloadStateImages(state);

  const total = list.length;

  for (let i = 0; i < total; i++) {
    const def = list[i];
    const monthOverride = effectiveConfigs?.[def.id]?.monthIndex;
    const canvas = await renderMockupCanvas(state, def, monthOverride, images);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64Data = dataUrl.replace(/^data:image\/jpeg;base64,/, '');

    const shortSlug = def.id.replace(/^mockup-/, '');
    const filename = `${shortSlug}.jpg`;
    folder?.file(filename, base64Data, { base64: true });

    if (onProgress) {
      onProgress(Math.round(((i + 1) / total) * 100));
    }
  }

  return await zip.generateAsync({ type: 'blob' });
}
