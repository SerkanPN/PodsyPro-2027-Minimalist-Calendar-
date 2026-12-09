import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import type {
  CanvasLayer,
  MonthData,
  PrintDimensions,
  StudioState,
} from '../types/studio';
import {
  MONTH_NAMES,
  UI_MONTH_NAMES_EN,
  getCalendarRowCount,
  getDaysInMonth,
  getFirstColumnOffset,
  getHolidaysForYear,
  getISOWeekNumber,
  getMoonPhaseAt,
  getOffsetMonthYear,
  getWeekdayLabels,
} from './calendarMath';
import { computePrintDimensions } from './dimensions';
import {
  buildGoogleFontsUrl,
  ensureFontLoaded,
  getFontCssStack,
  STUDIO_FONTS,
  type FontOption,
} from './fonts';
import { BRAND_FOOTER_TEXT, resolveYearlyGridColumns } from './layoutEngine';
import { encodeStripedPng } from './pngEncoder';
import { getStickerById, stickerToDataUri } from './stickers';

export interface ExportPrintOptions {
  includeBleed?: boolean;
  includeCropMarks?: boolean;
}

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

function applyCanvasLayerShadow(
  ctx: CanvasRenderingContext2D,
  layer: CanvasLayer,
  shortest: number
) {
  if (!layer.shadowEnabled) return;
  const scale = shortest / 1000;
  ctx.shadowColor = hexToRgba(layer.shadowColor || '#000000', layer.shadowOpacity ?? 0.35);
  ctx.shadowBlur = (layer.shadowBlur ?? 12) * scale;
  ctx.shadowOffsetX = (layer.shadowOffsetX ?? 0) * scale;
  ctx.shadowOffsetY = (layer.shadowOffsetY ?? 4) * scale;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getMonthTitleText(layer: CanvasLayer, state: StudioState, monthIndex: number): string {
  const raw =
    layer.customText && layer.customText.trim().length > 0
      ? layer.customText
      : MONTH_NAMES[state.language][state.titleFormat][monthIndex];
  if (layer.textTransform === 'uppercase') return raw.toUpperCase();
  if (layer.textTransform === 'lowercase') return raw.toLowerCase();
  return raw;
}

function getYearLabelText(layer: CanvasLayer, year: number): string {
  const raw =
    layer.customText && layer.customText.trim().length > 0
      ? layer.customText
      : String(year);
  if (layer.textTransform === 'uppercase') return raw.toUpperCase();
  if (layer.textTransform === 'lowercase') return raw.toLowerCase();
  return raw;
}

function applyTextTransform(text: string, mode: CanvasLayer['textTransform']): string {
  if (mode === 'uppercase') return text.toUpperCase();
  if (mode === 'lowercase') return text.toLowerCase();
  return text;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [];
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${line} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        line = test;
      } else {
        lines.push(line);
        line = words[i];
      }
    }
    lines.push(line);
  }
  return lines;
}

async function preloadMonthFontsAndImages(monthData: MonthData): Promise<Map<string, HTMLImageElement>> {
  const fontFamilies = new Set<string>();
  const imageUrls = new Set<string>();
  if (monthData.background.imageUrl) {
    imageUrls.add(monthData.background.imageUrl);
  }
  for (const layer of monthData.layers) {
    if (!layer.visible) continue;
    if (layer.fontFamily) fontFamilies.add(layer.fontFamily);
    if (layer.yearlyMonthTitleFontFamily) fontFamilies.add(layer.yearlyMonthTitleFontFamily);
    if (layer.imageUrl) imageUrls.add(layer.imageUrl);
    if (layer.kind === 'sticker') {
      imageUrls.add(stickerToDataUri(layer.stickerId, layer.color));
    }
  }

  if (typeof document === 'undefined') {
    return new Map<string, HTMLImageElement>();
  }

  await Promise.all(Array.from(fontFamilies).map((f) => ensureFontLoaded(f)));
  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }

  const imageMap = new Map<string, HTMLImageElement>();
  await Promise.all(
    Array.from(imageUrls).map(async (url) => {
      const img = await loadImageElement(url);
      if (img) imageMap.set(url, img);
    })
  );
  return imageMap;
}

function getSafeFontOption(family: string): FontOption {
  return (
    STUDIO_FONTS.find((o) => o.family === family) ?? {
      family,
      category: 'Heavy Display',
      weights: [400, 600, 700],
      fallback: 'sans-serif',
      sample: '',
    }
  );
}

export function collectUsedFontOptions(
  state: StudioState,
  monthIndices: number[]
): FontOption[] {
  const usedFamilies = new Set<string>(['Plus Jakarta Sans']);
  if (state.showWeekNumbers) usedFamilies.add('JetBrains Mono');

  for (const mIdx of monthIndices) {
    const monthData = state.months[mIdx];
    if (!monthData) continue;
    for (const l of monthData.layers) {
      if (!l.visible) continue;
      if (l.fontFamily) usedFamilies.add(l.fontFamily);
      if (l.yearlyMonthTitleFontFamily) usedFamilies.add(l.yearlyMonthTitleFontFamily);
    }
  }

  return Array.from(usedFamilies).map(getSafeFontOption);
}

export function buildExportGoogleFontUrls(fontOpts: FontOption[], language?: StudioState['language']): string[] {
  const urls: string[] = [];
  const chunkSize = 15;
  for (let i = 0; i < fontOpts.length; i += chunkSize) {
    const slice = fontOpts.slice(i, i + chunkSize);
    if (slice.length > 0) urls.push(buildGoogleFontsUrl(slice));
  }
  const scriptFamilies: string[] = ['Noto Sans'];
  if (language === 'ja') scriptFamilies.push('Noto Sans JP');
  else if (language === 'ko') scriptFamilies.push('Noto Sans KR');
  else if (language === 'zh') scriptFamilies.push('Noto Sans SC');
  else if (language === 'th') scriptFamilies.push('Noto Sans Thai');
  else if (language === 'hi') scriptFamilies.push('Noto Sans Devanagari');
  else if (language === 'ar') scriptFamilies.push('Noto Sans Arabic');
  else if (language === 'he') scriptFamilies.push('Noto Sans Hebrew');
  else if (language === 'bn') scriptFamilies.push('Noto Sans Bengali');

  const scriptQuery = scriptFamilies
    .map((f) => `family=${f.replace(/ /g, '+')}:wght@400;600;700`)
    .join('&');
  urls.push(`https://fonts.googleapis.com/css2?${scriptQuery}&display=swap`);
  return urls;
}

/**
 * Draws the entire calendar sheet onto a 2D canvas context representing a rectangular
 * tile slice [tileX, tileY, tileW, tileH] inside the full [widthPx, heightPx] print canvas.
 */
function drawCalendarTile(
  ctx: CanvasRenderingContext2D,
  state: StudioState,
  monthIndex: number,
  dims: PrintDimensions,
  tileX: number,
  tileY: number,
  tileW: number,
  tileH: number,
  images: Map<string, HTMLImageElement>,
  printOptions?: ExportPrintOptions
): void {
  const monthData = state.months[monthIndex];
  const { widthPx: W, heightPx: H } = dims;
  const shortest = Math.min(W, H);

  ctx.save();
  ctx.clearRect(0, 0, tileW, tileH);
  ctx.translate(-tileX, -tileY);

  // 1. Background solid color
  ctx.fillStyle = monthData.background.color || monthData.theme.bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Background image
  if (monthData.background.imageUrl) {
    const bgImg = images.get(monthData.background.imageUrl);
    if (bgImg && bgImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = monthData.background.imageOpacity;
      if (monthData.background.imageBlur > 0) {
        const blurPx = (monthData.background.imageBlur / 1000) * shortest;
        ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      }

      const fit = monthData.background.imageFit;
      const scale = monthData.background.imageScale || 1;
      const offX = (monthData.background.imageOffsetX / 100) * W;
      const offY = (monthData.background.imageOffsetY / 100) * H;

      if (fit === 'tile') {
        const pat = ctx.createPattern(bgImg, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, W, H);
        }
      } else if (fit === 'fill') {
        ctx.drawImage(bgImg, offX, offY, W * scale, H * scale);
      } else {
        const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
        const canvasAspect = W / H;
        let drawW = W;
        let drawH = H;
        if (fit === 'cover') {
          if (imgAspect > canvasAspect) {
            drawH = H * scale;
            drawW = drawH * imgAspect;
          } else {
            drawW = W * scale;
            drawH = drawW / imgAspect;
          }
        } else {
          // contain
          if (imgAspect > canvasAspect) {
            drawW = W * scale;
            drawH = drawW / imgAspect;
          } else {
            drawH = H * scale;
            drawW = drawH * imgAspect;
          }
        }
        const dx = (W - drawW) / 2 + offX;
        const dy = (H - drawH) / 2 + offY;
        ctx.drawImage(bgImg, dx, dy, drawW, drawH);
      }
      ctx.restore();
    }
  }

  // 3. Background scrim overlay
  if (monthData.background.overlayOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = monthData.background.overlayOpacity;
    ctx.fillStyle = monthData.background.overlayColor || '#000000';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 4. Layers sorted by zIndex
  const sortedLayers = [...monthData.layers]
    .filter((l) => l.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  const holidays = getHolidaysForYear(state.year, state.holidayPreset);
  const weekdays = getWeekdayLabels(state.language, state.weekStart, state.weekdayFormat);

  for (const layer of sortedLayers) {
    const lx = (layer.x / 100) * W;
    const ly = (layer.y / 100) * H;
    const lw = (layer.width / 100) * W;
    const lh = (layer.height / 100) * H;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.globalCompositeOperation =
      layer.blendMode === 'normal'
        ? 'source-over'
        : (layer.blendMode as GlobalCompositeOperation);
    applyCanvasLayerShadow(ctx, layer, shortest);

    if (layer.rotation !== 0 || layer.flipX || layer.flipY) {
      const cx = lx + lw / 2;
      const cy = ly + lh / 2;
      ctx.translate(cx, cy);
      if (layer.rotation !== 0) {
        ctx.rotate((layer.rotation * Math.PI) / 180);
      }
      if (layer.flipX || layer.flipY) {
        ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
      }
      ctx.translate(-cx, -cy);
    }

    const fontStack = getFontCssStack(layer.fontFamily);

    if (layer.kind === 'monthTitle') {
      const text = getMonthTitleText(layer, state, monthIndex);
      const baseFontSize = lh * 0.92 * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 400} ${baseFontSize}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'top';

      const measured = Math.max(1, ctx.measureText(text).width);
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
      ctx.fillText(text, 0, 0);
      ctx.restore();
    } else if (layer.kind === 'yearLabel') {
      const text = getYearLabelText(layer, state.year);
      const fontSize = Math.min(lh * 0.86, lw * 0.28) * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 700} ${fontSize}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'middle';
      let anchorX = lx;
      if (layer.textAlign === 'center') {
        ctx.textAlign = 'center';
        anchorX = lx + lw / 2;
      } else if (layer.textAlign === 'right') {
        ctx.textAlign = 'right';
        anchorX = lx + lw;
      } else {
        ctx.textAlign = 'left';
      }
      ctx.fillText(text, anchorX, ly + lh / 2);
    } else if (layer.kind === 'weekdayHeader') {
      const colW = lw / 7;
      const fontSize = Math.min(lh * 0.72, colW * 0.32) * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 400} ${fontSize}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 7; i++) {
        const label = applyTextTransform(weekdays[i], layer.textTransform);
        ctx.fillText(label, lx + colW * (i + 0.5), ly + lh / 2);
      }
    } else if (layer.kind === 'miniCalendar') {
      const offset = layer.miniMonthOffset ?? 1;
      const { year: my, month: mm } = getOffsetMonthYear(state.year, monthIndex, offset);
      const mDays = getDaysInMonth(my, mm);
      const mFirst = getFirstColumnOffset(my, mm, state.weekStart);
      const mRows = Math.ceil((mFirst + mDays) / 7);
      const showHeader = layer.showMiniHeader !== false;
      const headerH = showHeader ? lh * 0.16 : 0;
      const bodyY = ly + headerH;
      const bodyH = lh - headerH;
      const totalGridRows = 1 + mRows;
      const colW = lw / 7;
      const rowH = bodyH / totalGridRows;
      const baseSize = Math.min(colW * 0.42, rowH * 0.54) * (layer.fontSizeScale || 1);

      ctx.fillStyle = layer.color;
      if (showHeader) {
        const mTitle = MONTH_NAMES[state.language].full[mm];
        ctx.font = `700 ${baseSize * 1.15}px ${fontStack}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`${mTitle} ${my}`, lx, ly);
      }

      const miniWk = getWeekdayLabels(state.language, state.weekStart, 'short');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${baseSize * 0.92}px ${fontStack}`;
      for (let c = 0; c < 7; c++) {
        ctx.fillText(miniWk[c], lx + colW * (c + 0.5), bodyY + rowH * 0.5);
      }

      ctx.font = `${layer.fontWeight || 600} ${baseSize}px ${fontStack}`;
      for (let d = 1; d <= mDays; d++) {
        const idx = mFirst + d - 1;
        const r = Math.floor(idx / 7) + 1;
        const c = idx % 7;
        ctx.fillText(String(d), lx + colW * (c + 0.5), bodyY + rowH * (r + 0.5));
      }
    } else if (layer.kind === 'calendarGrid') {
      const days = getDaysInMonth(state.year, monthIndex);
      const offset = getFirstColumnOffset(state.year, monthIndex, state.weekStart);
      const rows = getCalendarRowCount(state.year, monthIndex, state.weekStart);
      const colW = lw / 7;
      const rowH = lh / rows;
      const strokeW = ((layer.borderWidth ?? 1.4) / 1000) * W;
      const pad = ((layer.cellPadding ?? 8) / 1000) * shortest;
      const dayFontSize =
        Math.min(colW, rowH) * 0.19 * (layer.dayNumberSize ?? 1) * (layer.fontSizeScale || 1);
      const noteFontSize =
        Math.min(colW, rowH) * 0.125 * (layer.noteTextSize ?? 1) * (layer.fontSizeScale || 1);

      for (let i = 0; i < rows * 7; i++) {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const cx = lx + col * colW;
        const cy = ly + row * rowH;
        const d = i - offset + 1;

        // Cell fill
        if ((layer.cellFillOpacity ?? 0) > 0 && layer.cellFillColor) {
          ctx.save();
          ctx.globalAlpha *= layer.cellFillOpacity ?? 0;
          ctx.fillStyle = layer.cellFillColor;
          ctx.fillRect(cx, cy, colW, rowH);
          ctx.restore();
        }

        // Weekend tint
        const jsDay = (state.weekStart + col) % 7;
        if (layer.weekendTint && (jsDay === 0 || jsDay === 6)) {
          ctx.save();
          ctx.globalAlpha *= 0.1;
          ctx.fillStyle = layer.weekendTintColor || layer.color;
          ctx.fillRect(cx, cy, colW, rowH);
          ctx.restore();
        }

        // Cell border
        if (strokeW > 0) {
          ctx.strokeStyle = layer.color;
          ctx.lineWidth = strokeW;
          ctx.strokeRect(cx, cy, colW, rowH);
        }

        if (d < 1 || d > days) continue;

        // Day number
        ctx.fillStyle = layer.color;
        ctx.font = `700 ${dayFontSize}px ${fontStack}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const dayStr = String(d);
        ctx.fillText(dayStr, cx + pad, cy + pad);

        const customDay = state.customSpecialDays?.find(
          (sd) => sd.month === monthIndex && sd.day === d
        );

        // ISO Week Number on first column of each row
        if (state.showWeekNumbers && col === 0) {
          const wk = getISOWeekNumber(state.year, monthIndex, d);
          ctx.save();
          ctx.globalAlpha *= 0.5;
          ctx.font = `600 ${Math.max(8, dayFontSize * 0.52)}px 'JetBrains Mono', monospace`;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillText(`W${wk}`, cx + colW - pad, cy + pad);
          ctx.restore();
        }

        // Moon phase icon
        if (layer.showMoons !== false) {
          const moon = getMoonPhaseAt(state.year, monthIndex, d);
          if (moon >= 0) {
            const numW = ctx.measureText(dayStr).width;
            const radius = dayFontSize * 0.38;
            const mx = cx + pad + numW + radius * 1.9;
            const my = cy + pad + dayFontSize * 0.48;
            ctx.save();
            ctx.strokeStyle = layer.color;
            ctx.fillStyle = layer.color;
            ctx.lineWidth = Math.max(1, radius * 0.22);

            if (moon === 0) {
              // New moon (filled in original)
              ctx.beginPath();
              ctx.arc(mx, my, radius, 0, Math.PI * 2);
              if (layer.moonStyle === 'outline') ctx.stroke();
              else ctx.fill();
            } else if (moon === 2) {
              // Full moon (outline circle in original)
              ctx.beginPath();
              ctx.arc(mx, my, radius, 0, Math.PI * 2);
              ctx.stroke();
            } else {
              // Half moons
              ctx.beginPath();
              ctx.arc(mx, my, radius, 0, Math.PI * 2);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(
                mx,
                my,
                radius,
                moon === 1 ? Math.PI * 0.5 : -Math.PI * 0.5,
                moon === 1 ? Math.PI * 1.5 : Math.PI * 0.5
              );
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
        }

        // Day note / holiday / custom special day
        const noteKey = `${state.year}-${monthIndex}-${d}`;
        const rawNote =
          state.dayNotes[noteKey] !== undefined
            ? state.dayNotes[noteKey]
            : holidays[`${monthIndex}-${d}`] ?? '';
        const effectiveNote = rawNote
          ? rawNote
          : customDay
          ? `${customDay.emoji ? customDay.emoji + ' ' : ''}${customDay.title}`
          : '';
        const note = applyTextTransform(effectiveNote, layer.textTransform);
        if (note) {
          ctx.save();
          if (customDay && !rawNote && customDay.color) {
            ctx.fillStyle = customDay.color;
          }
          ctx.font = `600 ${noteFontSize}px ${fontStack}`;
          const lines = wrapTextLines(ctx, note, colW - pad * 2);
          const lineH = noteFontSize * 1.22;
          const startY = cy + pad + dayFontSize * 1.28;
          for (let li = 0; li < lines.length; li++) {
            const lyLine = startY + li * lineH;
            if (lyLine + lineH > cy + rowH - pad * 0.5) break;
            ctx.fillText(lines[li], cx + pad, lyLine);
          }
          ctx.restore();
        }
      }
    } else if (layer.kind === 'yearlyGrid') {
      const cols = resolveYearlyGridColumns(W, H, layer.yearlyColumns);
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
      const titleSize = Math.min(headerH * 0.66, cardW * 0.13) * (layer.fontSizeScale || 1);
      const wkChars = Math.max(1, ...wkLabels.map((w) => w.length));
      const wkSize = Math.min(dayRowH * 0.56, (dayColW * 0.85) / (wkChars * 0.58)) * dayScale;
      const daySize = Math.min(dayColW * 0.48, dayRowH * 0.62) * dayScale;

      for (let m = 0; m < 12; m++) {
        const mc = m % cols;
        const mr = Math.floor(m / cols);
        const mx = lx + mc * (cardW + gapX);
        const my = ly + mr * (cardH + gapY);

        const mTitle = applyTextTransform(
          MONTH_NAMES[state.language][state.titleFormat][m],
          layer.textTransform
        );
        ctx.fillStyle = headerTitleColor;
        ctx.font = `${titleFontWeight} ${titleSize}px ${titleFontStack}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(mTitle, mx, my + headerH - Math.max(2, shortest * 0.002), cardW);

        if (headerStyle === 'underline') {
          ctx.fillStyle = accentColor;
          ctx.fillRect(
            mx,
            my + headerH - Math.max(2, shortest * 0.0022),
            cardW,
            Math.max(2, shortest * 0.0022)
          );
        } else if (headerStyle === 'rule') {
          ctx.save();
          ctx.globalAlpha *= 0.28;
          ctx.fillStyle = layer.color;
          ctx.fillRect(
            mx,
            my + headerH - Math.max(1, shortest * 0.001),
            cardW,
            Math.max(1, shortest * 0.001)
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
          const wk = applyTextTransform(wkLabels[c], layer.textTransform);
          ctx.fillText(wk, mx + dayColW * (c + 0.5), bodyTop + dayRowH * 0.5, dayColW * 0.92);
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
            ctx.fillRect(cellX + 1, cellY + 1, dayColW - 2, dayRowH - 2);
            ctx.restore();
          }

          ctx.fillStyle = layer.color;
          ctx.font = `${isWeekend || hasSpecial ? 700 : layer.fontWeight || 500} ${daySize}px ${fontStack}`;
          ctx.fillText(
            String(d),
            cellX + dayColW * 0.5,
            cellY + dayRowH * (showDots && hasSpecial ? 0.44 : 0.5)
          );

          if (showDots && hasSpecial) {
            const dotR = Math.max(1.8, daySize * 0.12);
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
      if ((layer.textBgOpacity ?? 0) > 0 && layer.textBgColor) {
        ctx.save();
        ctx.globalAlpha *= layer.textBgOpacity ?? 0;
        ctx.fillStyle = layer.textBgColor;
        ctx.fillRect(lx, ly, lw, lh);
        ctx.restore();
      }
      const raw = layer.customText ?? 'Custom Text';
      const content = applyTextTransform(raw, layer.textTransform);
      const fontSize = shortest * 0.032 * (layer.fontSizeScale || 1);
      ctx.font = `${layer.fontWeight || 600} ${fontSize}px ${fontStack}`;
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'top';

      const pad = ((layer.textPadding ?? 8) / 1000) * shortest;
      const lines = wrapTextLines(ctx, content, Math.max(10, lw - pad * 2));
      const lineH = fontSize * (layer.lineHeight || 1.25);

      let anchorX = lx + pad;
      if (layer.textAlign === 'center') {
        ctx.textAlign = 'center';
        anchorX = lx + lw / 2;
      } else if (layer.textAlign === 'right') {
        ctx.textAlign = 'right';
        anchorX = lx + lw - pad;
      } else {
        ctx.textAlign = 'left';
      }

      for (let li = 0; li < lines.length; li++) {
        ctx.fillText(lines[li], anchorX, ly + pad + li * lineH);
      }
    } else if (layer.kind === 'shape') {
      const shapeType = layer.shapeType ?? 'rect';
      const sw = ((layer.strokeWidth ?? 2) / 1000) * shortest;
      const fillOpacity = layer.fillOpacity ?? 1;
      const fillColor = layer.fillColor ?? layer.color;
      const strokeColor = layer.strokeColor ?? layer.color;

      if (shapeType === 'line') {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = Math.max(1, sw);
        ctx.beginPath();
        ctx.moveTo(lx, ly + lh / 2);
        ctx.lineTo(lx + lw, ly + lh / 2);
        ctx.stroke();
      } else if (shapeType === 'circle') {
        ctx.beginPath();
        ctx.ellipse(lx + lw / 2, ly + lh / 2, lw / 2, lh / 2, 0, 0, Math.PI * 2);
        if (fillOpacity > 0) {
          ctx.save();
          ctx.globalAlpha *= fillOpacity;
          ctx.fillStyle = fillColor;
          ctx.fill();
          ctx.restore();
        }
        if (sw > 0) {
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = sw;
          ctx.stroke();
        }
      } else {
        const r = Math.min(
          lw / 2,
          lh / 2,
          ((layer.cornerRadius ?? 0) / 1000) * shortest
        );
        ctx.beginPath();
        ctx.roundRect(lx, ly, lw, lh, r);
        if (fillOpacity > 0) {
          ctx.save();
          ctx.globalAlpha *= fillOpacity;
          ctx.fillStyle = fillColor;
          ctx.fill();
          ctx.restore();
        }
        if (sw > 0) {
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = sw;
          ctx.stroke();
        }
      }
    } else if (layer.kind === 'image' && layer.imageUrl) {
      const img = images.get(layer.imageUrl);
      if (img && img.naturalWidth > 0) {
        const r = Math.min(
          lw / 2,
          lh / 2,
          ((layer.cornerRadiusImg ?? 0) / 1000) * shortest
        );
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(lx, ly, lw, lh, r);
        ctx.clip();

        const imgAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = lw / lh;
        let dw = lw;
        let dh = lh;
        if ((layer.imageFit ?? 'cover') === 'cover') {
          if (imgAspect > boxAspect) {
            dh = lh;
            dw = dh * imgAspect;
          } else {
            dw = lw;
            dh = dw / imgAspect;
          }
        } else {
          if (imgAspect > boxAspect) {
            dw = lw;
            dh = dw / imgAspect;
          } else {
            dh = lh;
            dw = dh * imgAspect;
          }
        }
        ctx.drawImage(img, lx + (lw - dw) / 2, ly + (lh - dh) / 2, dw, dh);
        ctx.restore();
      }
    } else if (layer.kind === 'sticker') {
      const uri = stickerToDataUri(layer.stickerId, layer.color);
      const img = images.get(uri);
      if (img && img.naturalWidth > 0) {
        const size = Math.min(lw, lh);
        const dx = lx + (lw - size) / 2;
        const dy = ly + (lh - size) / 2;
        ctx.drawImage(img, dx, dy, size, size);
      }
    }

    ctx.restore();
  }

  // Fixed uneditable brand footer on every printed sheet
  const footerSize = Math.max(10, shortest * 0.0155);
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = monthData.theme.ink;
  ctx.font = `600 ${footerSize}px 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(BRAND_FOOTER_TEXT, W / 2, H * 0.976);
  ctx.restore();

  // Optional Print Bleed & Crop Marks
  const useBleed = printOptions?.includeBleed ?? state.showBleed;
  const useCrop = printOptions?.includeCropMarks ?? state.showCropMarks;
  const trimMarginX = W * 0.015;
  const trimMarginY = H * 0.015;
  if (useBleed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.55)';
    ctx.lineWidth = Math.max(2, shortest * 0.0012);
    ctx.setLineDash([shortest * 0.008, shortest * 0.006]);
    ctx.strokeRect(trimMarginX, trimMarginY, W - trimMarginX * 2, H - trimMarginY * 2);
    ctx.restore();
  }
  if (useCrop) {
    ctx.save();
    ctx.strokeStyle = monthData.theme.ink || '#111111';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = Math.max(2, shortest * 0.0015);
    const tick = shortest * 0.012;
    const corners: [number, number, number, number][] = [
      [trimMarginX, trimMarginY, -1, -1],
      [W - trimMarginX, trimMarginY, 1, -1],
      [trimMarginX, H - trimMarginY, -1, 1],
      [W - trimMarginX, H - trimMarginY, 1, 1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * tick);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * tick, cy);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Generates a self-contained, exact-physical-dimension (40" shortest side) vector SVG string.
 */
export async function generateMonthSvg(
  state: StudioState,
  monthIndex: number,
  dpi: number = 300,
  printOptions?: ExportPrintOptions
): Promise<string> {
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const monthData = state.months[monthIndex];
  const { widthPx: W, heightPx: H, widthIn, heightIn } = dims;
  const shortest = Math.min(W, H);

  await preloadMonthFontsAndImages(monthData);

  // Measure text helper for monthTitle auto-fit and holiday wrapping (safe in browser & Node tests)
  const measureCtx: Pick<CanvasRenderingContext2D, 'font' | 'measureText'> =
    typeof document !== 'undefined'
      ? document.createElement('canvas').getContext('2d')!
      : {
          font: '400 16px sans-serif',
          measureText: (txt: string) => {
            const m = /(\d+(?:\.\d+)?)px/.exec(measureCtx.font);
            const px = m ? Number(m[1]) : 16;
            return { width: txt.length * px * 0.6 } as TextMetrics;
          },
        };

  const fontOpts = collectUsedFontOptions(state, [monthIndex]);
  const fontUrls = buildExportGoogleFontUrls(fontOpts, state.language);

  const defs: string[] = fontUrls.map(
    (u) => `<style>@import url('${escapeXml(u)}');</style>`
  );
  if (monthData.background.imageBlur > 0) {
    const stdDev = ((monthData.background.imageBlur / 1000) * shortest) / 2;
    defs.push(
      `<filter id="bg-blur"><feGaussianBlur stdDeviation="${stdDev.toFixed(2)}" /></filter>`
    );
  }

  const elements: string[] = [];
  // Background rect
  elements.push(
    `<rect x="0" y="0" width="${W}" height="${H}" fill="${escapeXml(
      monthData.background.color || monthData.theme.bg
    )}" />`
  );

  // Background image
  if (monthData.background.imageUrl) {
    const imgEl = await loadImageElement(monthData.background.imageUrl);
    if (imgEl) {
      const scale = monthData.background.imageScale || 1;
      const offX = (monthData.background.imageOffsetX / 100) * W;
      const offY = (monthData.background.imageOffsetY / 100) * H;
      const filterAttr =
        monthData.background.imageBlur > 0 ? ' filter="url(#bg-blur)"' : '';
      const preserve =
        monthData.background.imageFit === 'cover'
          ? 'xMidYMid slice'
          : monthData.background.imageFit === 'contain'
          ? 'xMidYMid meet'
          : 'none';
      const dw = W * scale;
      const dh = H * scale;
      const dx = (W - dw) / 2 + offX;
      const dy = (H - dh) / 2 + offY;
      elements.push(
        `<image href="${escapeXml(
          monthData.background.imageUrl
        )}" x="${dx.toFixed(1)}" y="${dy.toFixed(1)}" width="${dw.toFixed(
          1
        )}" height="${dh.toFixed(1)}" opacity="${
          monthData.background.imageOpacity
        }" preserveAspectRatio="${preserve}"${filterAttr} />`
      );
    }
  }

  if (monthData.background.overlayOpacity > 0) {
    elements.push(
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${escapeXml(
        monthData.background.overlayColor || '#000000'
      )}" opacity="${monthData.background.overlayOpacity}" />`
    );
  }

  const holidays = getHolidaysForYear(state.year, state.holidayPreset);
  const weekdays = getWeekdayLabels(state.language, state.weekStart, state.weekdayFormat);

  const sortedLayers = [...monthData.layers]
    .filter((l) => l.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const layer of sortedLayers) {
    const lx = (layer.x / 100) * W;
    const ly = (layer.y / 100) * H;
    const lw = (layer.width / 100) * W;
    const lh = (layer.height / 100) * H;
    const fontStack = getFontCssStack(layer.fontFamily);

    const transforms: string[] = [];
    if (layer.rotation !== 0) {
      transforms.push(
        `rotate(${layer.rotation} ${(lx + lw / 2).toFixed(1)} ${(ly + lh / 2).toFixed(1)})`
      );
    }
    if (layer.flipX || layer.flipY) {
      const cx = (lx + lw / 2).toFixed(1);
      const cy = (ly + lh / 2).toFixed(1);
      const sx = layer.flipX ? -1 : 1;
      const sy = layer.flipY ? -1 : 1;
      transforms.push(`translate(${cx} ${cy}) scale(${sx} ${sy}) translate(-${cx} -${cy})`);
    }
    let filterAttr = '';
    if (layer.shadowEnabled) {
      const fid = `shadow-${escapeXml(layer.id)}`;
      const scale = shortest / 1000;
      const dx = ((layer.shadowOffsetX ?? 0) * scale).toFixed(1);
      const dy = ((layer.shadowOffsetY ?? 4) * scale).toFixed(1);
      const blur = (((layer.shadowBlur ?? 12) * scale) / 2).toFixed(1);
      const col = layer.shadowColor || '#000000';
      const op = layer.shadowOpacity ?? 0.35;
      defs.push(
        `<filter id="${fid}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="${dx}" dy="${dy}" stdDeviation="${blur}" flood-color="${escapeXml(
          col
        )}" flood-opacity="${op}" /></filter>`
      );
      filterAttr = `filter="url(#${fid})"`;
    }

    const groupAttrs = [
      `opacity="${layer.opacity}"`,
      layer.blendMode !== 'normal' ? `style="mix-blend-mode:${layer.blendMode}"` : '',
      filterAttr,
      transforms.length > 0 ? `transform="${transforms.join(' ')}"` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const inner: string[] = [];

    if (layer.kind === 'monthTitle') {
      const text = getMonthTitleText(layer, state, monthIndex);
      const baseSize = lh * 0.92 * (layer.fontSizeScale || 1);
      measureCtx.font = `${layer.fontWeight || 400} ${baseSize}px ${fontStack}`;
      const measured = Math.max(1, measureCtx.measureText(text).width);
      const sx = layer.autoFitWidth !== false ? Math.min(1, lw / measured) : 1;
      const anchor =
        layer.textAlign === 'center'
          ? 'middle'
          : layer.textAlign === 'right'
          ? 'end'
          : 'start';
      const ax =
        layer.textAlign === 'center'
          ? lx + lw / 2
          : layer.textAlign === 'right'
          ? lx + lw
          : lx;
      inner.push(
        `<g transform="translate(${ax.toFixed(1)}, ${ly.toFixed(
          1
        )}) scale(${sx.toFixed(4)}, 1)"><text x="0" y="${(baseSize * 0.85).toFixed(
          1
        )}" font-family="${escapeXml(fontStack)}" font-size="${baseSize.toFixed(
          1
        )}" font-weight="${layer.fontWeight || 400}" letter-spacing="${
          layer.letterSpacing
        }em" fill="${escapeXml(
          layer.color
        )}" text-anchor="${anchor}">${escapeXml(text)}</text></g>`
      );
    } else if (layer.kind === 'yearLabel') {
      const text = getYearLabelText(layer, state.year);
      const fontSize = Math.min(lh * 0.86, lw * 0.28) * (layer.fontSizeScale || 1);
      const anchor =
        layer.textAlign === 'center'
          ? 'middle'
          : layer.textAlign === 'right'
          ? 'end'
          : 'start';
      const ax =
        layer.textAlign === 'center'
          ? lx + lw / 2
          : layer.textAlign === 'right'
          ? lx + lw
          : lx;
      inner.push(
        `<text x="${ax.toFixed(1)}" y="${(ly + lh / 2 + fontSize * 0.35).toFixed(
          1
        )}" font-family="${escapeXml(fontStack)}" font-size="${fontSize.toFixed(
          1
        )}" font-weight="${layer.fontWeight || 700}" letter-spacing="${
          layer.letterSpacing
        }em" fill="${escapeXml(
          layer.color
        )}" text-anchor="${anchor}">${escapeXml(text)}</text>`
      );
    } else if (layer.kind === 'weekdayHeader') {
      const colW = lw / 7;
      const fontSize = Math.min(lh * 0.72, colW * 0.32) * (layer.fontSizeScale || 1);
      for (let i = 0; i < 7; i++) {
        const label = applyTextTransform(weekdays[i], layer.textTransform);
        inner.push(
          `<text x="${(lx + colW * (i + 0.5)).toFixed(1)}" y="${(
            ly +
            lh / 2 +
            fontSize * 0.35
          ).toFixed(1)}" font-family="${escapeXml(
            fontStack
          )}" font-size="${fontSize.toFixed(1)}" font-weight="${
            layer.fontWeight || 400
          }" letter-spacing="${layer.letterSpacing}em" fill="${escapeXml(
            layer.color
          )}" text-anchor="middle">${escapeXml(label)}</text>`
        );
      }
    } else if (layer.kind === 'miniCalendar') {
      const offset = layer.miniMonthOffset ?? 1;
      const { year: my, month: mm } = getOffsetMonthYear(state.year, monthIndex, offset);
      const mDays = getDaysInMonth(my, mm);
      const mFirst = getFirstColumnOffset(my, mm, state.weekStart);
      const mRows = Math.ceil((mFirst + mDays) / 7);
      const showHeader = layer.showMiniHeader !== false;
      const headerH = showHeader ? lh * 0.16 : 0;
      const bodyY = ly + headerH;
      const bodyH = lh - headerH;
      const colW = lw / 7;
      const rowH = bodyH / (1 + mRows);
      const baseSize = Math.min(colW * 0.42, rowH * 0.54) * (layer.fontSizeScale || 1);

      if (showHeader) {
        const mTitle = MONTH_NAMES[state.language].full[mm];
        inner.push(
          `<text x="${lx.toFixed(1)}" y="${(ly + baseSize).toFixed(
            1
          )}" font-family="${escapeXml(fontStack)}" font-size="${(
            baseSize * 1.15
          ).toFixed(1)}" font-weight="700" fill="${escapeXml(
            layer.color
          )}">${escapeXml(`${mTitle} ${my}`)}</text>`
        );
      }

      const miniWk = getWeekdayLabels(state.language, state.weekStart, 'short');
      for (let c = 0; c < 7; c++) {
        inner.push(
          `<text x="${(lx + colW * (c + 0.5)).toFixed(1)}" y="${(
            bodyY +
            rowH * 0.5 +
            baseSize * 0.32
          ).toFixed(1)}" font-family="${escapeXml(fontStack)}" font-size="${(
            baseSize * 0.92
          ).toFixed(1)}" font-weight="700" fill="${escapeXml(
            layer.color
          )}" text-anchor="middle">${escapeXml(miniWk[c])}</text>`
        );
      }

      for (let d = 1; d <= mDays; d++) {
        const idx = mFirst + d - 1;
        const r = Math.floor(idx / 7) + 1;
        const c = idx % 7;
        inner.push(
          `<text x="${(lx + colW * (c + 0.5)).toFixed(1)}" y="${(
            bodyY +
            rowH * (r + 0.5) +
            baseSize * 0.34
          ).toFixed(1)}" font-family="${escapeXml(
            fontStack
          )}" font-size="${baseSize.toFixed(1)}" font-weight="${
            layer.fontWeight || 600
          }" fill="${escapeXml(
            layer.color
          )}" text-anchor="middle">${d}</text>`
        );
      }
    } else if (layer.kind === 'calendarGrid') {
      const days = getDaysInMonth(state.year, monthIndex);
      const offset = getFirstColumnOffset(state.year, monthIndex, state.weekStart);
      const rows = getCalendarRowCount(state.year, monthIndex, state.weekStart);
      const colW = lw / 7;
      const rowH = lh / rows;
      const strokeW = ((layer.borderWidth ?? 1.4) / 1000) * W;
      const pad = ((layer.cellPadding ?? 8) / 1000) * shortest;
      const dayFontSize =
        Math.min(colW, rowH) * 0.19 * (layer.dayNumberSize ?? 1) * (layer.fontSizeScale || 1);
      const noteFontSize =
        Math.min(colW, rowH) * 0.125 * (layer.noteTextSize ?? 1) * (layer.fontSizeScale || 1);

      for (let i = 0; i < rows * 7; i++) {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const cx = lx + col * colW;
        const cy = ly + row * rowH;
        const d = i - offset + 1;

        if ((layer.cellFillOpacity ?? 0) > 0 && layer.cellFillColor) {
          inner.push(
            `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${colW.toFixed(
              1
            )}" height="${rowH.toFixed(1)}" fill="${escapeXml(
              layer.cellFillColor
            )}" opacity="${layer.cellFillOpacity}" />`
          );
        }

        const jsDay = (state.weekStart + col) % 7;
        if (layer.weekendTint && (jsDay === 0 || jsDay === 6)) {
          inner.push(
            `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${colW.toFixed(
              1
            )}" height="${rowH.toFixed(1)}" fill="${escapeXml(
              layer.weekendTintColor || layer.color
            )}" opacity="0.1" />`
          );
        }

        if (strokeW > 0) {
          inner.push(
            `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${colW.toFixed(
              1
            )}" height="${rowH.toFixed(1)}" fill="none" stroke="${escapeXml(
              layer.color
            )}" stroke-width="${strokeW.toFixed(2)}" />`
          );
        }

        if (d < 1 || d > days) continue;

        inner.push(
          `<text x="${(cx + pad).toFixed(1)}" y="${(
            cy +
            pad +
            dayFontSize * 0.85
          ).toFixed(1)}" font-family="${escapeXml(
            fontStack
          )}" font-size="${dayFontSize.toFixed(
            1
          )}" font-weight="700" fill="${escapeXml(layer.color)}">${d}</text>`
        );

        if (layer.showMoons !== false) {
          const moon = getMoonPhaseAt(state.year, monthIndex, d);
          if (moon >= 0) {
            measureCtx.font = `700 ${dayFontSize}px ${fontStack}`;
            const numW = measureCtx.measureText(String(d)).width;
            const r = dayFontSize * 0.38;
            const mx = cx + pad + numW + r * 1.9;
            const my = cy + pad + dayFontSize * 0.48;
            const sw = Math.max(1, r * 0.22);
            if (moon === 0) {
              inner.push(
                `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${r.toFixed(
                  1
                )}" ${
                  layer.moonStyle === 'outline'
                    ? `fill="none" stroke="${escapeXml(layer.color)}" stroke-width="${sw.toFixed(1)}"`
                    : `fill="${escapeXml(layer.color)}"`
                } />`
              );
            } else if (moon === 2) {
              inner.push(
                `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${r.toFixed(
                  1
                )}" fill="none" stroke="${escapeXml(
                  layer.color
                )}" stroke-width="${sw.toFixed(1)}" />`
              );
            } else {
              const sweep = moon === 1 ? 0 : 1;
              inner.push(
                `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${r.toFixed(
                  1
                )}" fill="none" stroke="${escapeXml(
                  layer.color
                )}" stroke-width="${sw.toFixed(1)}" />`
              );
              inner.push(
                `<path d="M ${mx.toFixed(1)} ${(my - r).toFixed(
                  1
                )} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${mx.toFixed(1)} ${(
                  my + r
                ).toFixed(1)} Z" fill="${escapeXml(layer.color)}" />`
              );
            }
          }
        }

        const customDay = state.customSpecialDays?.find(
          (sd) => sd.month === monthIndex && sd.day === d
        );

        if (state.showWeekNumbers && col === 0) {
          const wk = getISOWeekNumber(state.year, monthIndex, d);
          inner.push(
            `<text x="${(cx + colW - pad).toFixed(1)}" y="${(
              cy +
              pad +
              dayFontSize * 0.55
            ).toFixed(1)}" font-family="'JetBrains Mono', monospace" font-size="${Math.max(
              8,
              dayFontSize * 0.52
            ).toFixed(1)}" font-weight="600" opacity="0.5" fill="${escapeXml(
              layer.color
            )}" text-anchor="end">W${wk}</text>`
          );
        }

        const noteKey = `${state.year}-${monthIndex}-${d}`;
        const rawNote =
          state.dayNotes[noteKey] !== undefined
            ? state.dayNotes[noteKey]
            : holidays[`${monthIndex}-${d}`] ?? '';
        const effectiveNote = rawNote
          ? rawNote
          : customDay
          ? `${customDay.emoji ? customDay.emoji + ' ' : ''}${customDay.title}`
          : '';
        const note = applyTextTransform(effectiveNote, layer.textTransform);
        if (note) {
          const noteColor =
            customDay && !rawNote && customDay.color ? customDay.color : layer.color;
          measureCtx.font = `600 ${noteFontSize}px ${fontStack}`;
          const lines = wrapTextLines(
            measureCtx as CanvasRenderingContext2D,
            note,
            colW - pad * 2
          );
          const lineH = noteFontSize * 1.22;
          const startY = cy + pad + dayFontSize * 1.28;
          for (let li = 0; li < lines.length; li++) {
            const yPos = startY + li * lineH + noteFontSize * 0.85;
            if (yPos > cy + rowH - pad * 0.3) break;
            inner.push(
              `<text x="${(cx + pad).toFixed(1)}" y="${yPos.toFixed(
                1
              )}" font-family="${escapeXml(
                fontStack
              )}" font-size="${noteFontSize.toFixed(
                1
              )}" font-weight="600" fill="${escapeXml(noteColor)}">${escapeXml(
                lines[li]
              )}</text>`
            );
          }
        }
      }
    } else if (layer.kind === 'yearlyGrid') {
      const cols = resolveYearlyGridColumns(W, H, layer.yearlyColumns);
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
      const titleSize = Math.min(headerH * 0.66, cardW * 0.13) * (layer.fontSizeScale || 1);
      const wkChars = Math.max(1, ...wkLabels.map((w) => w.length));
      const wkSize = Math.min(dayRowH * 0.56, (dayColW * 0.85) / (wkChars * 0.58)) * dayScale;
      const daySize = Math.min(dayColW * 0.48, dayRowH * 0.62) * dayScale;

      for (let m = 0; m < 12; m++) {
        const mc = m % cols;
        const mr = Math.floor(m / cols);
        const mx = lx + mc * (cardW + gapX);
        const my = ly + mr * (cardH + gapY);

        const mTitle = applyTextTransform(
          MONTH_NAMES[state.language][state.titleFormat][m],
          layer.textTransform
        );
        inner.push(
          `<text x="${mx.toFixed(1)}" y="${(my + headerH - titleSize * 0.2).toFixed(
            1
          )}" font-family="${escapeXml(titleFontStack)}" font-size="${titleSize.toFixed(
            1
          )}" font-weight="${titleFontWeight}" fill="${escapeXml(headerTitleColor)}">${escapeXml(
            mTitle
          )}</text>`
        );

        if (headerStyle === 'underline') {
          const barH = Math.max(2, shortest * 0.0022);
          inner.push(
            `<rect x="${mx.toFixed(1)}" y="${(my + headerH - barH).toFixed(
              1
            )}" width="${cardW.toFixed(1)}" height="${barH.toFixed(1)}" fill="${escapeXml(
              accentColor
            )}" />`
          );
        } else if (headerStyle === 'rule') {
          const barH = Math.max(1, shortest * 0.001);
          inner.push(
            `<rect x="${mx.toFixed(1)}" y="${(my + headerH - barH).toFixed(
              1
            )}" width="${cardW.toFixed(1)}" height="${barH.toFixed(1)}" fill="${escapeXml(
              layer.color
            )}" opacity="0.28" />`
          );
        }

        const bodyTop = my + headerH;
        for (let c = 0; c < 7; c++) {
          const wk = applyTextTransform(wkLabels[c], layer.textTransform);
          inner.push(
            `<text x="${(mx + dayColW * (c + 0.5)).toFixed(1)}" y="${(
              bodyTop +
              dayRowH * 0.5 +
              wkSize * 0.34
            ).toFixed(1)}" font-family="${escapeXml(fontStack)}" font-size="${wkSize.toFixed(
              1
            )}" font-weight="700" opacity="0.68" fill="${escapeXml(
              layer.color
            )}" text-anchor="middle">${escapeXml(wk)}</text>`
          );
        }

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
            inner.push(
              `<rect x="${(cellX + 1).toFixed(1)}" y="${(cellY + 1).toFixed(
                1
              )}" width="${Math.max(1, dayColW - 2).toFixed(1)}" height="${Math.max(
                1,
                dayRowH - 2
              ).toFixed(1)}" fill="${escapeXml(accentColor)}" opacity="0.14" />`
            );
          }

          inner.push(
            `<text x="${(cellX + dayColW * 0.5).toFixed(1)}" y="${(
              cellY +
              dayRowH * (showDots && hasSpecial ? 0.44 : 0.5) +
              daySize * 0.34
            ).toFixed(1)}" font-family="${escapeXml(fontStack)}" font-size="${daySize.toFixed(
              1
            )}" font-weight="${isWeekend || hasSpecial ? 700 : layer.fontWeight || 500}" fill="${escapeXml(
              layer.color
            )}" text-anchor="middle">${d}</text>`
          );

          if (showDots && hasSpecial) {
            const dotR = Math.max(1.8, daySize * 0.12);
            inner.push(
              `<circle cx="${(cellX + dayColW * 0.5).toFixed(1)}" cy="${(
                cellY +
                dayRowH * 0.78
              ).toFixed(1)}" r="${dotR.toFixed(1)}" fill="${escapeXml(
                customDay?.color || accentColor
              )}" />`
            );
          }
        }
      }
    } else if (layer.kind === 'text') {
      if ((layer.textBgOpacity ?? 0) > 0 && layer.textBgColor) {
        inner.push(
          `<rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${lw.toFixed(
            1
          )}" height="${lh.toFixed(1)}" fill="${escapeXml(
            layer.textBgColor
          )}" opacity="${layer.textBgOpacity}" />`
        );
      }
      const raw = layer.customText ?? 'Custom Text';
      const content = applyTextTransform(raw, layer.textTransform);
      const fontSize = shortest * 0.032 * (layer.fontSizeScale || 1);
      measureCtx.font = `${layer.fontWeight || 600} ${fontSize}px ${fontStack}`;
      const pad = ((layer.textPadding ?? 8) / 1000) * shortest;
      const lines = wrapTextLines(
        measureCtx as CanvasRenderingContext2D,
        content,
        Math.max(10, lw - pad * 2)
      );
      const lineH = fontSize * (layer.lineHeight || 1.25);
      const anchor =
        layer.textAlign === 'center'
          ? 'middle'
          : layer.textAlign === 'right'
          ? 'end'
          : 'start';
      const ax =
        layer.textAlign === 'center'
          ? lx + lw / 2
          : layer.textAlign === 'right'
          ? lx + lw - pad
          : lx + pad;
      for (let li = 0; li < lines.length; li++) {
        inner.push(
          `<text x="${ax.toFixed(1)}" y="${(
            ly +
            pad +
            li * lineH +
            fontSize * 0.85
          ).toFixed(1)}" font-family="${escapeXml(
            fontStack
          )}" font-size="${fontSize.toFixed(1)}" font-weight="${
            layer.fontWeight || 600
          }" fill="${escapeXml(
            layer.color
          )}" text-anchor="${anchor}">${escapeXml(lines[li])}</text>`
        );
      }
    } else if (layer.kind === 'shape') {
      const shapeType = layer.shapeType ?? 'rect';
      const sw = ((layer.strokeWidth ?? 2) / 1000) * shortest;
      const fillOpacity = layer.fillOpacity ?? 1;
      const fillColor = layer.fillColor ?? layer.color;
      const strokeColor = layer.strokeColor ?? layer.color;

      if (shapeType === 'line') {
        inner.push(
          `<line x1="${lx.toFixed(1)}" y1="${(ly + lh / 2).toFixed(
            1
          )}" x2="${(lx + lw).toFixed(1)}" y2="${(ly + lh / 2).toFixed(
            1
          )}" stroke="${escapeXml(strokeColor)}" stroke-width="${Math.max(
            1,
            sw
          ).toFixed(1)}" />`
        );
      } else if (shapeType === 'circle') {
        inner.push(
          `<ellipse cx="${(lx + lw / 2).toFixed(1)}" cy="${(
            ly +
            lh / 2
          ).toFixed(1)}" rx="${(lw / 2).toFixed(1)}" ry="${(lh / 2).toFixed(
            1
          )}" fill="${escapeXml(fillColor)}" fill-opacity="${fillOpacity}" stroke="${escapeXml(
            strokeColor
          )}" stroke-width="${sw.toFixed(1)}" />`
        );
      } else {
        const r = Math.min(
          lw / 2,
          lh / 2,
          ((layer.cornerRadius ?? 0) / 1000) * shortest
        );
        inner.push(
          `<rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${lw.toFixed(
            1
          )}" height="${lh.toFixed(1)}" rx="${r.toFixed(1)}" ry="${r.toFixed(
            1
          )}" fill="${escapeXml(
            fillColor
          )}" fill-opacity="${fillOpacity}" stroke="${escapeXml(
            strokeColor
          )}" stroke-width="${sw.toFixed(1)}" />`
        );
      }
    } else if (layer.kind === 'image' && layer.imageUrl) {
      const preserve =
        (layer.imageFit ?? 'cover') === 'cover'
          ? 'xMidYMid slice'
          : 'xMidYMid meet';
      const clipId = `clip-${escapeXml(layer.id)}`;
      const r = Math.min(
        lw / 2,
        lh / 2,
        ((layer.cornerRadiusImg ?? 0) / 1000) * shortest
      );
      defs.push(
        `<clipPath id="${clipId}"><rect x="${lx.toFixed(1)}" y="${ly.toFixed(
          1
        )}" width="${lw.toFixed(1)}" height="${lh.toFixed(1)}" rx="${r.toFixed(
          1
        )}" ry="${r.toFixed(1)}" /></clipPath>`
      );
      inner.push(
        `<image href="${escapeXml(layer.imageUrl)}" x="${lx.toFixed(
          1
        )}" y="${ly.toFixed(1)}" width="${lw.toFixed(1)}" height="${lh.toFixed(
          1
        )}" preserveAspectRatio="${preserve}" clip-path="url(#${clipId})" />`
      );
    } else if (layer.kind === 'sticker') {
      const def = getStickerById(layer.stickerId);
      const coloredInner = def.svgInner.replace(/currentColor/g, escapeXml(layer.color || '#111111'));
      const size = Math.min(lw, lh);
      const dx = lx + (lw - size) / 2;
      const dy = ly + (lh - size) / 2;
      inner.push(
        `<svg x="${dx.toFixed(1)}" y="${dy.toFixed(1)}" width="${size.toFixed(
          1
        )}" height="${size.toFixed(1)}" viewBox="${def.viewBox}">${coloredInner}</svg>`
      );
    }

    elements.push(`<g ${groupAttrs}>${inner.join('')}</g>`);
  }

  const footerSize = Math.max(10, shortest * 0.0155);
  elements.push(
    `<text x="${(W / 2).toFixed(1)}" y="${(H * 0.978).toFixed(
      1
    )}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="${footerSize.toFixed(
      1
    )}" font-weight="600" letter-spacing="0.14em" fill="${escapeXml(
      monthData.theme.ink
    )}" opacity="0.72" text-anchor="middle">${escapeXml(BRAND_FOOTER_TEXT)}</text>`
  );

  const useBleed = printOptions?.includeBleed ?? state.showBleed;
  const useCrop = printOptions?.includeCropMarks ?? state.showCropMarks;
  const trimMarginX = W * 0.015;
  const trimMarginY = H * 0.015;
  if (useBleed) {
    elements.push(
      `<rect x="${trimMarginX.toFixed(1)}" y="${trimMarginY.toFixed(1)}" width="${(
        W -
        trimMarginX * 2
      ).toFixed(1)}" height="${(H - trimMarginY * 2).toFixed(
        1
      )}" fill="none" stroke="#ec4899" stroke-opacity="0.55" stroke-width="${Math.max(
        2,
        shortest * 0.0012
      ).toFixed(1)}" stroke-dasharray="${(shortest * 0.008).toFixed(1)} ${(
        shortest * 0.006
      ).toFixed(1)}" />`
    );
  }
  if (useCrop) {
    const tick = shortest * 0.012;
    const sw = Math.max(2, shortest * 0.0015).toFixed(1);
    const col = escapeXml(monthData.theme.ink || '#111111');
    const corners: [number, number, number, number][] = [
      [trimMarginX, trimMarginY, -1, -1],
      [W - trimMarginX, trimMarginY, 1, -1],
      [trimMarginX, H - trimMarginY, -1, 1],
      [W - trimMarginX, H - trimMarginY, 1, 1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      elements.push(
        `<polyline points="${cx.toFixed(1)},${(cy + sy * tick).toFixed(1)} ${cx.toFixed(
          1
        )},${cy.toFixed(1)} ${(cx + sx * tick).toFixed(
          1
        )},${cy.toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="0.7" stroke-width="${sw}" />`
      );
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${widthIn}in" height="${heightIn}in" viewBox="0 0 ${W} ${H}">
  <defs>${defs.join('\n  ')}</defs>
  ${elements.join('\n  ')}
</svg>`;
}

/**
 * Renders a single month at full 300 DPI (shortest side = 40") using tiled strips
 * so even 28,000px panoramas export reliably with true 300 DPI PNG pHYs metadata.
 */
export async function exportMonthPng(
  state: StudioState,
  monthIndex: number,
  dpi: number = 300,
  onProgress?: (pct: number) => void,
  printOptions?: ExportPrintOptions
): Promise<Blob> {
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const monthData = state.months[monthIndex];
  const images = await preloadMonthFontsAndImages(monthData);

  const W = dims.widthPx;
  const H = dims.heightPx;
  const stripHeight = 512;
  const maxTileW = 8192;

  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = Math.min(W, maxTileW);
  tileCanvas.height = stripHeight;
  const ctx = tileCanvas.getContext('2d', { willReadFrequently: true })!;

  return encodeStripedPng(
    W,
    H,
    dpi,
    stripHeight,
    async (yStart, rows) => {
      if (W <= maxTileW) {
        if (tileCanvas.width !== W || tileCanvas.height !== rows) {
          tileCanvas.width = W;
          tileCanvas.height = rows;
        }
        drawCalendarTile(ctx, state, monthIndex, dims, 0, yStart, W, rows, images, printOptions);
        const imgData = ctx.getImageData(0, 0, W, rows);
        return new Uint8Array(
          imgData.data.buffer,
          imgData.data.byteOffset,
          imgData.data.byteLength
        );
      }

      // Multi-tile horizontal assembly for ultra-wide canvases (> 8192px)
      const stripRgba = new Uint8Array(W * rows * 4);
      for (let xStart = 0; xStart < W; xStart += maxTileW) {
        const tw = Math.min(maxTileW, W - xStart);
        if (tileCanvas.width !== tw || tileCanvas.height !== rows) {
          tileCanvas.width = tw;
          tileCanvas.height = rows;
        }
        drawCalendarTile(ctx, state, monthIndex, dims, xStart, yStart, tw, rows, images, printOptions);
        const imgData = ctx.getImageData(0, 0, tw, rows).data;
        for (let r = 0; r < rows; r++) {
          const srcOffset = r * tw * 4;
          const dstOffset = (r * W + xStart) * 4;
          stripRgba.set(imgData.subarray(srcOffset, srcOffset + tw * 4), dstOffset);
        }
      }
      return stripRgba;
    },
    onProgress
  );
}

/**
 * Exports a single month as high-quality JPEG at exact target DPI (respecting Chromium canvas bounds).
 */
export async function exportMonthJpeg(
  state: StudioState,
  monthIndex: number,
  dpi: number = 300,
  quality: number = 0.92,
  onProgress?: (pct: number) => void,
  printOptions?: ExportPrintOptions
): Promise<Blob> {
  const rawDims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const monthData = state.months[monthIndex];
  const images = await preloadMonthFontsAndImages(monthData);

  const MAX_CANVAS_DIM = 16000;
  const maxDim = Math.max(rawDims.widthPx, rawDims.heightPx);
  const scale = maxDim > MAX_CANVAS_DIM ? MAX_CANVAS_DIM / maxDim : 1;
  const dims: PrintDimensions =
    scale < 1
      ? {
          ...rawDims,
          widthPx: Math.round(rawDims.widthPx * scale),
          heightPx: Math.round(rawDims.heightPx * scale),
        }
      : rawDims;

  const canvas = document.createElement('canvas');
  canvas.width = dims.widthPx;
  canvas.height = dims.heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create JPEG canvas context');

  if (onProgress) onProgress(30);
  drawCalendarTile(ctx, state, monthIndex, dims, 0, 0, dims.widthPx, dims.heightPx, images, printOptions);
  if (onProgress) onProgress(75);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (onProgress) onProgress(100);
        if (blob) resolve(blob);
        else reject(new Error('JPEG encoding failed'));
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Exports 1 month or selected months into an exact physical-inch PDF (shortest side 40")
 * rendered at the requested DPI (default 300 DPI) via tiled JPEG strips for fast, crisp output.
 */
export async function exportCalendarPdf(
  state: StudioState,
  monthIndices: number[],
  dpi: number = 300,
  onProgress?: (pct: number) => void,
  printOptions?: ExportPrintOptions
): Promise<Blob> {
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const { widthIn, heightIn, widthPx: W, heightPx: H } = dims;
  const orientation = widthIn > heightIn ? 'landscape' : 'portrait';

  const doc = new jsPDF({
    orientation,
    unit: 'in',
    format: [widthIn, heightIn],
    compress: true,
  });

  // Render in strips of <= 4096px height and <= 8192px width so Chromium never hits canvas limits
  const stripPxH = 2048;
  const maxTileW = 8192;
  const tileCanvas = document.createElement('canvas');
  const ctx = tileCanvas.getContext('2d')!;

  const totalSteps = monthIndices.length * Math.ceil(H / stripPxH);
  let completedSteps = 0;

  for (let mIdx = 0; mIdx < monthIndices.length; mIdx++) {
    const monthIndex = monthIndices[mIdx];
    if (mIdx > 0) {
      doc.addPage([widthIn, heightIn], orientation);
    }

    const images = await preloadMonthFontsAndImages(state.months[monthIndex]);

    for (let yStart = 0; yStart < H; yStart += stripPxH) {
      const rows = Math.min(stripPxH, H - yStart);
      const yIn = (yStart / H) * heightIn;
      const hIn = (rows / H) * heightIn;

      for (let xStart = 0; xStart < W; xStart += maxTileW) {
        const tw = Math.min(maxTileW, W - xStart);
        const xIn = (xStart / W) * widthIn;
        const wIn = (tw / W) * widthIn;

        tileCanvas.width = tw;
        tileCanvas.height = rows;
        drawCalendarTile(ctx, state, monthIndex, dims, xStart, yStart, tw, rows, images, printOptions);
        const dataUrl = tileCanvas.toDataURL('image/jpeg', 0.94);
        doc.addImage(dataUrl, 'JPEG', xIn, yIn, wIn, hIn, undefined, 'FAST');
      }

      completedSteps += 1;
      if (onProgress) {
        onProgress(Math.round((completedSteps / totalSteps) * 100));
      }
      // Yield to UI thread so progress updates smoothly
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  return doc.output('blob');
}

/**
 * Bundles multiple SVG, PNG, or JPEG files (selected months or all 12) into a single ZIP download.
 */
export async function exportAllMonthsZip(
  state: StudioState,
  format: 'svg' | 'png' | 'jpeg',
  dpi: number = 300,
  onProgress?: (pct: number) => void,
  monthIndices: number[] = Array.from({ length: 12 }, (_, i) => i),
  printOptions?: ExportPrintOptions
): Promise<Blob> {
  const zip = new JSZip();
  const total = Math.max(1, monthIndices.length);
  for (let i = 0; i < monthIndices.length; i++) {
    const m = monthIndices[i];
    const slug = `${String(m + 1).padStart(2, '0')}-${UI_MONTH_NAMES_EN[m].toLowerCase()}`;
    if (format === 'svg') {
      const svg = await generateMonthSvg(state, m, dpi, printOptions);
      zip.file(`podsypro-${state.year}-${slug}.svg`, svg);
    } else if (format === 'jpeg') {
      const jpgBlob = await exportMonthJpeg(state, m, dpi, 0.92, undefined, printOptions);
      zip.file(`podsypro-${state.year}-${slug}-${dpi}dpi.jpg`, jpgBlob);
    } else {
      const pngBlob = await exportMonthPng(state, m, dpi, undefined, printOptions);
      zip.file(`podsypro-${state.year}-${slug}-${dpi}dpi.png`, pngBlob);
    }
    if (onProgress) onProgress(Math.round(((i + 1) / total) * 90));
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  if (onProgress) onProgress(100);
  return blob;
}

/**
 * Exports 1 month, selected months, or all 12 months as a self-contained single HTML file
 * embedding the exact vector SVGs and verified Google Fonts <link> stylesheets so it matches
 * the live studio preview pixel-for-pixel in any browser.
 */
export async function exportSingleHtml(
  state: StudioState,
  monthIndices: number[],
  dpi: number = 300,
  printOptions?: ExportPrintOptions,
  onProgress?: (pct: number) => void
): Promise<string> {
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const safeIndices = monthIndices.length > 0 ? monthIndices : [state.selectedMonth];
  const fontOpts = collectUsedFontOptions(state, safeIndices);
  const fontUrls = buildExportGoogleFontUrls(fontOpts, state.language);

  const fontLinksHtml = fontUrls
    .map((u) => `  <link rel="stylesheet" href="${escapeXml(u)}" />`)
    .join('\n');

  const isYearly = state.calendarMode === 'yearly';
  const sections: string[] = [];

  for (let i = 0; i < safeIndices.length; i++) {
    const mIdx = safeIndices[i];
    const svgRaw = await generateMonthSvg(state, mIdx, dpi, printOptions);
    // Strip XML prolog and inline @import inside SVG since <head> links load Google Fonts cleanly
    const svgClean = svgRaw
      .replace(/^<\?xml[^>]*>\s*/i, '')
      .replace(/<style>@import url\([^)]+\);<\/style>\s*/g, '')
      .replace(
        /<svg /,
        `<svg style="width:100%;height:auto;display:block;" `
      );
    const label = isYearly
      ? `${state.year} All 12 Months`
      : `${UI_MONTH_NAMES_EN[mIdx]} ${state.year}`;
    sections.push(
      `  <section class="calendar-sheet" data-month="${mIdx}" aria-label="${escapeXml(label)}">\n${svgClean}\n  </section>`
    );
    if (onProgress) onProgress(Math.round(((i + 1) / safeIndices.length) * 100));
  }

  const title = isYearly
    ? `PodsyPro ${state.year} Single Page 12-Month Calendar`
    : `PodsyPro ${state.year} Calendar Minimal (${safeIndices.length === 1 ? UI_MONTH_NAMES_EN[safeIndices[0]] : `${safeIndices.length} Months`})`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
${fontLinksHtml}
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #09090b;
      color: #f4f4f5;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    }
    .export-bar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 18px;
      background: rgba(17, 17, 20, 0.92);
      border-bottom: 1px solid #27272e;
      backdrop-filter: blur(8px);
      font-size: 12px;
    }
    .export-bar-meta { color: #a1a1aa; font-variant-numeric: tabular-nums; }
    .print-btn {
      padding: 6px 14px;
      border-radius: 7px;
      border: none;
      background: #2563eb;
      color: #ffffff;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
    }
    .print-btn:hover { background: #1d4ed8; }
    .sheets {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 28px;
      padding: 24px 16px 40px;
    }
    .calendar-sheet {
      width: min(92vw, ${dims.widthIn >= dims.heightIn ? '1080px' : '780px'});
      aspect-ratio: ${dims.widthIn} / ${dims.heightIn};
      box-shadow: 0 22px 60px rgba(0, 0, 0, 0.55);
      overflow: hidden;
      background: #ffffff;
    }
    @page {
      size: ${dims.widthIn}in ${dims.heightIn}in;
      margin: 0;
    }
    @media print {
      html, body { background: #ffffff; }
      .export-bar { display: none !important; }
      .sheets { padding: 0; gap: 0; display: block; }
      .calendar-sheet {
        width: 100%;
        box-shadow: none;
        page-break-after: always;
        break-after: page;
      }
      .calendar-sheet:last-child {
        page-break-after: auto;
        break-after: auto;
      }
    }
  </style>
</head>
<body>
  <div class="export-bar">
    <div>
      <strong>${escapeXml(title)}</strong>
      <span class="export-bar-meta"> · ${dims.widthIn}&quot; × ${dims.heightIn}&quot; · ${escapeXml(BRAND_FOOTER_TEXT)}</span>
    </div>
    <button type="button" class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <main class="sheets">
${sections.join('\n')}
  </main>
</body>
</html>`;
}

export function triggerDownload(blob: Blob | string, filename: string): void {
  const mime = filename.toLowerCase().endsWith('.html')
    ? 'text/html;charset=utf-8'
    : filename.toLowerCase().endsWith('.txt')
    ? 'text/plain;charset=utf-8'
    : 'image/svg+xml;charset=utf-8';
  const url =
    typeof blob === 'string'
      ? URL.createObjectURL(new Blob([blob], { type: mime }))
      : URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
