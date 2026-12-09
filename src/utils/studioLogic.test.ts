import test from 'node:test';
import assert from 'node:assert/strict';
import { computePrintDimensions, swapAspectRatio } from './dimensions';
import {
  computeEaster,
  getCalendarRowCount,
  getDaysInMonth,
  getFirstColumnOffset,
  getHolidaysForYear,
  getMoonPhaseAt,
  getOffsetMonthYear,
} from './calendarMath';
import {
  BRAND_FOOTER_TEXT,
  alignLayers,
  computeSnapPosition,
  createDefaultLayers,
  createYearlyDefaultLayers,
  distributeLayers,
  getGroupBounds,
  reflowLayersForAspectRatio,
  reorderLayer,
  resizeGroupLayers,
  resolveYearlyGridColumns,
  rotateGroupLayers,
  switchCalendarMode,
  syncSystemicLayersAcrossMonths,
} from './layoutEngine';
import { createPhysChunk, injectPngDpi } from './pngEncoder';
import { STUDIO_FONTS } from './fonts';
import { COLOR_PALETTES, ORIGINAL_RETRO_MONTHS } from './palettes';
import { exportSingleHtml } from './exportEngine';
import type { MonthData, StudioState } from '../types/studio';

test('computePrintDimensions enforces 40-inch shortest side at 300 DPI', () => {
  // Portrait 611:805
  const retro = computePrintDimensions(611, 805);
  assert.equal(retro.widthIn, 40);
  assert.equal(retro.widthPx, 12000);
  assert.equal(retro.dpi, 300);
  assert.ok(retro.heightIn > 52 && retro.heightIn < 53);
  assert.equal(retro.heightPx, Math.round(40 * (805 / 611) * 300));

  // Square 1:1
  const sq = computePrintDimensions(1, 1);
  assert.equal(sq.widthIn, 40);
  assert.equal(sq.heightIn, 40);
  assert.equal(sq.widthPx, 12000);
  assert.equal(sq.heightPx, 12000);

  // Landscape 16:9
  const wide = computePrintDimensions(16, 9);
  assert.equal(wide.heightIn, 40);
  assert.equal(wide.heightPx, 12000);
  assert.equal(wide.widthIn, 71.11);
  assert.equal(wide.widthPx, 21333);

  // Swap orientation
  const swapped = swapAspectRatio({
    id: 'test',
    label: '16:9',
    w: 16,
    h: 9,
    category: 'Wide',
  });
  assert.equal(swapped.w, 9);
  assert.equal(swapped.h, 16);
});

test('calendarMath calculates leap years, week starts, US holidays, and moon phases', () => {
  assert.equal(getDaysInMonth(2024, 1), 29);
  assert.equal(getDaysInMonth(2027, 1), 28);

  // Jan 1, 2027 is Friday (jsDay = 5)
  assert.equal(getFirstColumnOffset(2027, 0, 0), 5); // Sun start -> col 5
  assert.equal(getFirstColumnOffset(2027, 0, 1), 4); // Mon start -> col 4
  assert.equal(getCalendarRowCount(2027, 0, 0), 6);

  const [em, ed] = computeEaster(2027);
  assert.equal(em, 2); // March (0-indexed)
  assert.equal(ed, 28);

  const usHolidays = getHolidaysForYear(2027, 'us');
  assert.equal(usHolidays['0-1'], 'New Year’s Day');
  assert.equal(usHolidays['6-4'], 'Independence Day');
  assert.equal(usHolidays['10-25'], 'Thanksgiving');
  assert.equal(usHolidays['11-25'], 'Christmas Day');

  const noHolidays = getHolidaysForYear(2027, 'none');
  assert.deepEqual(noHolidays, {});

  const next = getOffsetMonthYear(2027, 11, 1);
  assert.deepEqual(next, { year: 2028, month: 0 });

  const phases = Array.from({ length: 31 }, (_, i) =>
    getMoonPhaseAt(2027, 0, i + 1)
  ).filter((p) => p >= 0);
  assert.ok(phases.length >= 3 && phases.length <= 5);
});

test('layoutEngine aligns, distributes, reorders, reflows, and reserves bottom footer margin', () => {
  assert.equal(BRAND_FOOTER_TEXT, 'musicposter.shop');

  const baseLayers = createDefaultLayers(ORIGINAL_RETRO_MONTHS[0], 611, 805);
  assert.equal(baseLayers.length, 5);

  // Calendar grid leaves clean bottom margin (< 95%) for musicposter.shop
  const grid = baseLayers.find((l) => l.kind === 'calendarGrid')!;
  assert.ok(grid.y + grid.height <= 95);

  // Align to canvas centerX
  const centered = alignLayers(baseLayers, ['layer-year-label'], 'centerX', 'canvas');
  const yr = centered.find((l) => l.id === 'layer-year-label')!;
  assert.equal(yr.x, Math.round((50 - yr.width / 2) * 100) / 100);

  // Align selection left
  const alignedSel = alignLayers(
    baseLayers,
    ['layer-month-title', 'layer-mini-cal'],
    'left',
    'selection'
  );
  const t = alignedSel.find((l) => l.id === 'layer-month-title')!;
  const m = alignedSel.find((l) => l.id === 'layer-mini-cal')!;
  assert.equal(t.x, 3.4);
  assert.equal(m.x, 3.4);

  // Locked layer must not move
  const withLock = baseLayers.map((l) =>
    l.id === 'layer-year-label' ? { ...l, locked: true } : l
  );
  const afterLockAlign = alignLayers(withLock, ['layer-year-label'], 'left', 'canvas');
  assert.equal(
    afterLockAlign.find((l) => l.id === 'layer-year-label')!.x,
    withLock.find((l) => l.id === 'layer-year-label')!.x
  );

  // Distribute 3 layers horizontally
  const threeLayers = [
    { ...baseLayers[0], id: 'a', x: 0, width: 10 },
    { ...baseLayers[1], id: 'b', x: 20, width: 10 },
    { ...baseLayers[2], id: 'c', x: 90, width: 10 },
  ];
  const dist = distributeLayers(threeLayers, ['a', 'b', 'c'], 'horizontal');
  assert.equal(dist[1].x, 45);

  // Reorder layer to bottom / top
  const reordered = reorderLayer(baseLayers, 'layer-month-title', 'bottom');
  const sorted = [...reordered].sort((a, b) => a.zIndex - b.zIndex);
  assert.equal(sorted[0].id, 'layer-month-title');

  // Reflow to 16:9 wide puts calendarGrid on the right side (x >= 30)
  const wideReflow = reflowLayersForAspectRatio(
    baseLayers,
    ORIGINAL_RETRO_MONTHS[0],
    16,
    9
  );
  const wideGrid = wideReflow.find((l) => l.kind === 'calendarGrid')!;
  assert.ok(wideGrid.x >= 30);

  // Snap position snaps to canvas center (50%)
  const snap = computeSnapPosition(40.4, 20, 20, 10, [], 1.2);
  assert.equal(snap.x, 40);
  assert.ok(snap.guides.some((g) => g.axis === 'x' && g.position === 50));
});

test('group selection computes bounds, resizes proportionally, and rotates collectively', () => {
  const baseLayers = createDefaultLayers(ORIGINAL_RETRO_MONTHS[0], 1, 1);
  const boxA = { ...baseLayers[0], id: 'g1', x: 10, y: 10, width: 20, height: 10, rotation: 0 };
  const boxB = { ...baseLayers[1], id: 'g2', x: 30, y: 20, width: 20, height: 10, rotation: 15 };
  const lockedC = {
    ...baseLayers[2],
    id: 'g3',
    x: 60,
    y: 60,
    width: 10,
    height: 10,
    locked: true,
    rotation: 0,
  };
  const set = [boxA, boxB, lockedC];

  const bounds = getGroupBounds([boxA, boxB])!;
  assert.deepEqual(bounds, { x: 10, y: 10, width: 40, height: 20 });

  // Double width and height from x=10,y=10 -> width=80, height=40
  const resized = resizeGroupLayers(set, ['g1', 'g2', 'g3'], bounds, {
    x: 10,
    y: 10,
    width: 80,
    height: 40,
  });
  assert.equal(resized[0].x, 10);
  assert.equal(resized[0].width, 40);
  assert.equal(resized[0].height, 20);
  assert.equal(resized[1].x, 50);
  assert.equal(resized[1].y, 30);
  assert.equal(resized[1].width, 40);
  // Locked layer must stay untouched
  assert.equal(resized[2].x, 60);
  assert.equal(resized[2].width, 10);

  // Rotate g1 & g2 around group center (30, 20) by +90 deg on 1:1 square
  const rotated = rotateGroupLayers(set, ['g1', 'g2', 'g3'], { x: 30, y: 20 }, 90, 1);
  assert.equal(rotated[0].rotation, 90);
  assert.equal(rotated[1].rotation, 105);
  // g1 center was (20, 15) -> offset (-10, -5) -> rotated +90deg = (5, -10) -> new center (35, 10)
  assert.equal(rotated[0].x + rotated[0].width / 2, 35);
  assert.equal(rotated[0].y + rotated[0].height / 2, 10);
  // Locked layer stays untouched
  assert.equal(rotated[2].rotation, 0);
});

test('syncSystemicLayersAcrossMonths syncs typography and layout while keeping month colors and backgrounds', () => {
  const months: MonthData[] = [0, 1].map((i) => ({
    theme: { ...ORIGINAL_RETRO_MONTHS[i] },
    background: {
      color: ORIGINAL_RETRO_MONTHS[i].bg,
      imageFit: 'cover',
      imageOpacity: 1,
      imageBlur: 0,
      imageScale: 1,
      imageOffsetX: 0,
      imageOffsetY: 0,
      overlayColor: '#000000',
      overlayOpacity: 0,
      imageUrl: i === 1 ? 'data:image/png;base64,FEB' : undefined,
    },
    layers: createDefaultLayers(ORIGINAL_RETRO_MONTHS[i], 611, 805),
  }));

  // Change January's Month Title font, scale, and position
  const updatedJan = months[0].layers.map((l) =>
    l.id === 'layer-month-title'
      ? { ...l, fontFamily: 'Anton', fontSizeScale: 1.35, x: 8, y: 6 }
      : l
  );

  const synced = syncSystemicLayersAcrossMonths(months, 0, updatedJan);

  // February should inherit fontFamily, fontSizeScale, and x/y
  const febTitle = synced[1].layers.find((l) => l.id === 'layer-month-title')!;
  assert.equal(febTitle.fontFamily, 'Anton');
  assert.equal(febTitle.fontSizeScale, 1.35);
  assert.equal(febTitle.x, 8);
  assert.equal(febTitle.y, 6);

  // February MUST retain its distinct theme title color & background image
  assert.equal(febTitle.color, ORIGINAL_RETRO_MONTHS[1].title);
  assert.equal(synced[1].background.color, ORIGINAL_RETRO_MONTHS[1].bg);
  assert.equal(synced[1].background.imageUrl, 'data:image/png;base64,FEB');
});

test('pngEncoder encodes 300 DPI pHYs chunk accurately', () => {
  const phys = createPhysChunk(300);
  assert.equal(phys.length, 21);
  const view = new DataView(phys.buffer);
  assert.equal(view.getUint32(8, false), 11811);
  assert.equal(view.getUint32(12, false), 11811);
  assert.equal(phys[16], 1);

  const fakePng = new Uint8Array(45);
  fakePng.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  const injected = injectPngDpi(fakePng, 300);
  assert.equal(injected.length, fakePng.length + 21);
});

test('catalogs meet font count (68+) and palette category requirements', () => {
  assert.ok(STUDIO_FONTS.length >= 68, `Expected >= 68 fonts, got ${STUDIO_FONTS.length}`);
  const categories = new Set(COLOR_PALETTES.map((p) => p.category));
  assert.ok(categories.has('Retro Vintage'));
  assert.ok(categories.has('Dark Modern'));
  assert.ok(categories.has('Botanical'));
});

import {
  CALENDAR_LANGUAGES,
  MAX_CALENDAR_YEAR,
  MIN_CALENDAR_YEAR,
  MONTH_NAMES,
  clampCalendarYear,
  getWeekdayLabels,
} from './calendarMath';
import { getAspectOrientation } from './dimensions';
import {
  cycleAlignSelectedLayers,
  toggleGridVisibility,
  toggleLayersLock,
} from './layoutEngine';
import {
  SPECIAL_DAY_STICKERS,
  renderStickerSvgMarkup,
  stickerToDataUri,
} from './stickers';

test('calendarMath accurately spans 1900 through 2500 with Gregorian leap-year rules', () => {
  assert.equal(MIN_CALENDAR_YEAR, 1900);
  assert.equal(MAX_CALENDAR_YEAR, 2500);
  assert.equal(clampCalendarYear(1850), 1900);
  assert.equal(clampCalendarYear(2600), 2500);
  assert.equal(clampCalendarYear(2027), 2027);

  // Gregorian century leap rules: 1900 & 2100 = 28 days, 2000 & 2400 = 29 days
  assert.equal(getDaysInMonth(1900, 1), 28);
  assert.equal(getDaysInMonth(2000, 1), 29);
  assert.equal(getDaysInMonth(2100, 1), 28);
  assert.equal(getDaysInMonth(2400, 1), 29);

  // Jan 1, 1900 was Monday (jsDay = 1); Jan 1, 2500 is Friday (jsDay = 5)
  assert.equal(getFirstColumnOffset(1900, 0, 0), 1);
  assert.equal(getFirstColumnOffset(2500, 0, 0), 5);
});

test('20 calendar languages provide full month/weekday labels in native alphabets', () => {
  assert.equal(CALENDAR_LANGUAGES.length, 20);
  const codes = new Set(CALENDAR_LANGUAGES.map((l) => l.code));
  for (const required of ['en', 'ja', 'ru', 'ko', 'zh', 'th', 'id', 'hi', 'ar', 'he', 'el', 'bn', 'uk']) {
    assert.ok(codes.has(required as never), `Missing language ${required}`);
  }
  for (const lang of CALENDAR_LANGUAGES) {
    assert.equal(MONTH_NAMES[lang.code].short.length, 12);
    assert.equal(MONTH_NAMES[lang.code].full.length, 12);
    assert.equal(getWeekdayLabels(lang.code, 0, 'short').length, 7);
    assert.equal(getWeekdayLabels(lang.code, 1, 'full').length, 7);
  }
  // Verify native non-Latin scripts
  assert.ok(/[\u3040-\u30ff\u4e00-\u9faf]/.test(MONTH_NAMES.ja.full[0]));
  assert.ok(/[А-ЯЁ]/.test(MONTH_NAMES.ru.full[0]));
  assert.ok(/[\uac00-\ud7af]/.test(MONTH_NAMES.ko.full[0]));
  assert.ok(/[\u0e00-\u0e7f]/.test(MONTH_NAMES.th.full[0]));
  assert.ok(/[\u0900-\u097f]/.test(MONTH_NAMES.hi.full[0]));
});

test('special-day sticker catalog and aspect orientation categories work accurately', () => {
  assert.ok(SPECIAL_DAY_STICKERS.length >= 20);
  const svg = renderStickerSvgMarkup(SPECIAL_DAY_STICKERS[0].id, '#ffffff');
  assert.ok(svg.startsWith('<svg') && svg.includes('viewBox="0 0 64 64"'));
  assert.ok(stickerToDataUri(SPECIAL_DAY_STICKERS[0].id, '#ff0000').startsWith('data:image/svg+xml'));

  assert.equal(getAspectOrientation(2, 3), 'Portrait');
  assert.equal(getAspectOrientation(16, 9), 'Landscape');
  assert.equal(getAspectOrientation(1, 1), 'Square');
});

test('keyboard shortcut helpers toggle grid visibility, lock state, and cycle H/V alignment', () => {
  const base = createDefaultLayers(ORIGINAL_RETRO_MONTHS[0], 611, 805);

  // G toggles grid visibility
  const hiddenGrid = toggleGridVisibility(base);
  assert.equal(hiddenGrid.find((l) => l.kind === 'calendarGrid')!.visible, false);
  const shownGrid = toggleGridVisibility(hiddenGrid);
  assert.equal(shownGrid.find((l) => l.kind === 'calendarGrid')!.visible, true);

  // L toggles lock on selected layers
  const locked = toggleLayersLock(base, ['layer-month-title']);
  assert.equal(locked.find((l) => l.id === 'layer-month-title')!.locked, true);
  const unlocked = toggleLayersLock(locked, ['layer-month-title']);
  assert.equal(unlocked.find((l) => l.id === 'layer-month-title')!.locked, false);

  // H cycles horizontal align centerX -> left -> right -> centerX
  const s1 = cycleAlignSelectedLayers(base, ['layer-year-label'], 'horizontal', 'canvas');
  assert.equal(s1.mode, 'centerX');
  const yrW = s1.layers.find((l) => l.id === 'layer-year-label')!.width;
  assert.equal(s1.layers.find((l) => l.id === 'layer-year-label')!.x, Math.round((50 - yrW / 2) * 100) / 100);
  const s2 = cycleAlignSelectedLayers(s1.layers, ['layer-year-label'], 'horizontal', 'canvas');
  assert.equal(s2.mode, 'left');
  assert.equal(s2.layers.find((l) => l.id === 'layer-year-label')!.x, 0);
  const s3 = cycleAlignSelectedLayers(s2.layers, ['layer-year-label'], 'horizontal', 'canvas');
  assert.equal(s3.mode, 'right');
  assert.equal(s3.layers.find((l) => l.id === 'layer-year-label')!.x, Math.round((100 - yrW) * 100) / 100);

  // V cycles vertical align centerY -> top -> bottom -> centerY
  const v1 = cycleAlignSelectedLayers(base, ['layer-year-label'], 'vertical', 'canvas');
  assert.equal(v1.mode, 'centerY');
  const yrH = v1.layers.find((l) => l.id === 'layer-year-label')!.height;
  assert.equal(v1.layers.find((l) => l.id === 'layer-year-label')!.y, Math.round((50 - yrH / 2) * 100) / 100);
  const v2 = cycleAlignSelectedLayers(v1.layers, ['layer-year-label'], 'vertical', 'canvas');
  assert.equal(v2.mode, 'top');
  assert.equal(v2.layers.find((l) => l.id === 'layer-year-label')!.y, 0);
  const v3 = cycleAlignSelectedLayers(v2.layers, ['layer-year-label'], 'vertical', 'canvas');
  assert.equal(v3.mode, 'bottom');
  assert.equal(v3.layers.find((l) => l.id === 'layer-year-label')!.y, Math.round((100 - yrH) * 100) / 100);
});

import { getISOWeekNumber } from './calendarMath';
import {
  bulkDeleteSpecialDays,
  bulkUpdateSpecialDays,
  exportSpecialDaysCsv,
  exportSpecialDaysIcs,
  exportSpecialDaysJson,
  importSpecialDaysCsv,
  importSpecialDaysJson,
} from './specialDays';
import {
  batchRenameLayers,
  centerLayersOnCanvas,
  expandGroupSelection,
  flipSelectedLayers,
  groupSelectedLayers,
  ungroupSelectedLayers,
} from './layoutEngine';
import { extractPaletteFromImageData } from './paletteExtractor';
import { generateCalendarSpecText } from './specTextGenerator';
import type { CustomSpecialDay } from '../types/studio';

test('ISO week numbers and worldwide holidays compute accurately', () => {
  // Jan 4, 2027 is Monday of ISO Week 1; Jan 1, 2027 (Fri) is Week 53 of 2026
  assert.equal(getISOWeekNumber(2027, 0, 1), 53);
  assert.equal(getISOWeekNumber(2027, 0, 4), 1);
  assert.equal(getISOWeekNumber(2027, 11, 30), 52);

  const usPlusWorld = getHolidaysForYear(2027, 'us');
  assert.equal(usPlusWorld['1-14'], 'Valentine’s Day');
  assert.equal(usPlusWorld['2-8'], 'International Women’s Day');
  assert.equal(usPlusWorld['3-22'], 'Earth Day');
  assert.equal(usPlusWorld['4-1'], 'International Workers’ Day');
  assert.equal(usPlusWorld['11-31'], 'New Year’s Eve');
});

test('specialDays supports bulk edit/delete, CSV, JSON, and ICS roundtrips', () => {
  const days: CustomSpecialDay[] = [
    { id: 'd1', month: 0, day: 15, title: 'Mom Birthday', emoji: '🎂', color: '#ec4899', isAnnual: true },
    { id: 'd2', month: 5, day: 20, title: 'Summer Gala, VIP', emoji: '🎉', color: '#3b82f6', isAnnual: false },
    { id: 'd3', month: 11, day: 1, title: 'Studio Launch', emoji: '🏆', color: '#f59e0b', isAnnual: true },
  ];

  const updated = bulkUpdateSpecialDays(days, ['d1', 'd2'], { color: '#10b981', isAnnual: true });
  assert.equal(updated[0].color, '#10b981');
  assert.equal(updated[1].isAnnual, true);
  assert.equal(updated[2].color, '#f59e0b');

  const remaining = bulkDeleteSpecialDays(updated, ['d2']);
  assert.equal(remaining.length, 2);
  assert.deepEqual(remaining.map((d) => d.id), ['d1', 'd3']);

  const csv = exportSpecialDaysCsv(days);
  const parsedCsv = importSpecialDaysCsv(csv);
  assert.equal(parsedCsv.length, 3);
  assert.equal(parsedCsv[1].title, 'Summer Gala, VIP');
  assert.equal(parsedCsv[1].month, 5);
  assert.equal(parsedCsv[1].isAnnual, false);

  const json = exportSpecialDaysJson(days);
  const parsedJson = importSpecialDaysJson(json);
  assert.equal(parsedJson.length, 3);
  assert.equal(parsedJson[0].emoji, '🎂');

  const ics = exportSpecialDaysIcs(days, 2027);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270115'));
  assert.ok(ics.includes('RRULE:FREQ=YEARLY'));
  assert.ok(ics.includes('SUMMARY:🎂 Mom Birthday'));
});

test('layoutEngine supports group/ungroup/expand, batch rename, center, flip, and canvas distribute', () => {
  const base = createDefaultLayers(ORIGINAL_RETRO_MONTHS[0], 611, 805);
  const { layers: grouped, groupId } = groupSelectedLayers(base, ['layer-month-title', 'layer-year-label']);
  assert.ok(groupId);
  const expanded = expandGroupSelection(grouped, 'layer-month-title');
  assert.deepEqual(expanded.sort(), ['layer-month-title', 'layer-year-label']);

  const ungrouped = ungroupSelectedLayers(grouped, ['layer-month-title']);
  assert.deepEqual(expandGroupSelection(ungrouped, 'layer-month-title'), ['layer-month-title']);

  const renamed = batchRenameLayers(base, ['layer-month-title', 'layer-year-label'], 'Header - ', ' v2', true);
  assert.equal(renamed.find((l) => l.id === 'layer-month-title')!.name, 'Header - Month Title v2 1');
  assert.equal(renamed.find((l) => l.id === 'layer-year-label')!.name, 'Header - Year Label v2 2');

  const centered = centerLayersOnCanvas(base, ['layer-year-label'], 'both');
  const yr = centered.find((l) => l.id === 'layer-year-label')!;
  assert.equal(yr.x, Math.round(((100 - yr.width) / 2) * 100) / 100);
  assert.equal(yr.y, Math.round(((100 - yr.height) / 2) * 100) / 100);

  const flippedH = flipSelectedLayers(base, ['layer-year-label'], 'horizontal');
  assert.equal(flippedH.find((l) => l.id === 'layer-year-label')!.flipX, true);
  const flippedV = flipSelectedLayers(flippedH, ['layer-year-label'], 'vertical');
  assert.equal(flippedV.find((l) => l.id === 'layer-year-label')!.flipY, true);

  const canvasDist = distributeLayers(
    [
      { ...base[0], id: 'x1', x: 5, width: 10 },
      { ...base[1], id: 'x2', x: 60, width: 10 },
    ],
    ['x1', 'x2'],
    'horizontal',
    'canvas'
  );
  // Available space across 3.5..96.5 is 93, minus 20 = 73, gap = 73/3 = 24.333...
  assert.ok(canvasDist[0].x > 27 && canvasDist[0].x < 28);
  assert.ok(canvasDist[1].x > 62 && canvasDist[1].x < 63);
});

test('paletteExtractor extracts cohesive bg, title, ink, and accent colors from RGBA buffer', () => {
  // Construct 40 pixels: 25 warm cream, 10 crimson, 5 deep charcoal
  const rgba = new Uint8ClampedArray(40 * 4);
  for (let i = 0; i < 40; i++) {
    const off = i * 4;
    if (i < 25) {
      rgba[off] = 242; rgba[off + 1] = 232; rgba[off + 2] = 213; rgba[off + 3] = 255;
    } else if (i < 35) {
      rgba[off] = 185; rgba[off + 1] = 52; rgba[off + 2] = 41; rgba[off + 3] = 255;
    } else {
      rgba[off] = 30; rgba[off + 1] = 28; rgba[off + 2] = 26; rgba[off + 3] = 255;
    }
  }
  const { theme, swatches } = extractPaletteFromImageData(rgba);
  assert.ok(theme.bg.startsWith('#'));
  assert.ok(theme.title.startsWith('#'));
  assert.ok(theme.ink.startsWith('#'));
  assert.ok(theme.accent.startsWith('#'));
  assert.ok(swatches.length >= 2);
});

test('specTextGenerator includes Etsy template, 12 month lines, shop name, and layer specs', () => {
  const mockState: StudioState = {
    year: 2027,
    selectedMonth: 0,
    viewMode: 'editor',
    language: 'en',
    weekStart: 0,
    weekdayFormat: 'short',
    holidayPreset: 'us',
    aspectRatio: { id: '2-3', label: 'Poster 2:3', w: 2, h: 3, category: 'Poster' },
    autoReflow: true,
    snapEnabled: true,
    showWeekNumbers: true,
    activePaletteId: COLOR_PALETTES[0].id,
    titleFormat: 'short',
    dayNotes: {},
    customSpecialDays: [
      { id: 's1', month: 2, day: 10, title: 'Studio Gala', emoji: '🎉', color: '#ec4899', isAnnual: true },
    ],
    listingSettings: {
      shopName: 'podsy.etsy.com',
      licenseNote: 'Personal print license only.',
      fileFormats: 'PNG, JPEG, PDF & SVG',
      dpi: 300,
    },
    months: ORIGINAL_RETRO_MONTHS.map((t) => ({
      theme: { ...t },
      background: {
        color: t.bg,
        imageFit: 'cover',
        imageOpacity: 1,
        imageBlur: 0,
        imageScale: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
        overlayColor: '#000000',
        overlayOpacity: 0,
      },
      layers: createDefaultLayers(t, 2, 3),
    })),
  };

  const txt = generateCalendarSpecText(mockState);
  assert.ok(txt.includes('TITLE:'));
  assert.ok(txt.includes('TAGS (13):'));
  assert.ok(txt.includes('✦ MONTH BY MONTH ✦'));
  assert.ok(txt.includes('Thank you for supporting podsy.etsy.com!'));
  assert.ok(txt.includes('Personal print license only.'));
  assert.ok(txt.includes('1 personal special days added'));
  assert.ok(txt.includes('JANUARY 2027 (31 Days)'));
  assert.ok(txt.includes('DECEMBER 2027 (31 Days)'));
  assert.ok(txt.includes('blend=normal'));
  assert.ok(txt.includes('musicposter.shop'));
});

import { computeSnapResize, setAllLayersLock } from './layoutEngine';
import {
  MAX_SESSION_SNAPSHOTS,
  clearSessionSnapshots,
  loadSessionSnapshots,
  saveSessionSnapshot,
} from './sessionRecovery';

test('setAllLayersLock locks and unlocks every layer cleanly', () => {
  const base = createDefaultLayers(ORIGINAL_RETRO_MONTHS[0], 2, 3);
  const lockedAll = setAllLayersLock(base, true);
  assert.ok(lockedAll.every((l) => l.locked === true));
  const unlockedAll = setAllLayersLock(lockedAll, false);
  assert.ok(unlockedAll.every((l) => l.locked === false));
  // Calling when already unlocked returns same reference
  assert.equal(setAllLayersLock(unlockedAll, false), unlockedAll);
});

test('smart snapping guides emit sibling labels/spans, spacing guides, and snap resize edges', () => {
  const base = createDefaultLayers(ORIGINAL_RETRO_MONTHS[0], 2, 3);
  const leftBox = { ...base[0], id: 'left-box', name: 'Left Box', x: 10, y: 20, width: 10, height: 15, visible: true };
  const rightBox = { ...base[1], id: 'right-box', name: 'Right Box', x: 60, y: 20, width: 10, height: 15, visible: true };

  // Snap to left-box left edge & top edge with spans and labels
  const edgeSnap = computeSnapPosition(10.4, 20.5, 12, 10, [leftBox, rightBox], 1.2);
  assert.equal(edgeSnap.x, 10);
  assert.equal(edgeSnap.y, 20);
  const xGuide = edgeSnap.guides.find((g) => g.axis === 'x' && g.kind === 'edge');
  assert.ok(xGuide);
  assert.ok(xGuide!.label?.includes('Left Box'));
  assert.equal(xGuide!.spanStart, 20);
  assert.equal(xGuide!.spanEnd, 35);

  // Spacing between leftBox (ends at 20) and rightBox (starts at 60) is 40.
  // For width 10, equal gap on each side = (40 - 10) / 2 = 15 -> candidateX = 35.
  const spaceSnap = computeSnapPosition(35.3, 20, 10, 10, [leftBox, rightBox], 1.2);
  assert.equal(spaceSnap.x, 35);
  const spacingGuides = spaceSnap.guides.filter((g) => g.kind === 'spacing');
  assert.equal(spacingGuides.length, 2);
  assert.equal(spacingGuides[0].label, '15.0%');

  // Resize east handle near rightBox.x (60)
  const resizeSnap = computeSnapResize(
    { x: 20, y: 20, width: 39.4, height: 15 },
    'e',
    [leftBox, rightBox],
    1.2
  );
  assert.equal(resizeSnap.box.width, 40);
  assert.ok(resizeSnap.guides.some((g) => g.axis === 'x' && g.position === 60));
});

test('sessionRecovery maintains rolling 5-state cap, deduplicates identical states, and compacts on quota errors', () => {
  const mem = new Map<string, string>();
  const mockStorage: Storage = {
    get length() { return mem.size; },
    clear() { mem.clear(); },
    key(i) { return Array.from(mem.keys())[i] ?? null; },
    getItem(k) { return mem.get(k) ?? null; },
    setItem(k, v) { mem.set(k, v); },
    removeItem(k) { mem.delete(k); },
  };

  const makeState = (year: number): StudioState => ({
    year,
    selectedMonth: 0,
    viewMode: 'editor',
    language: 'en',
    weekStart: 0,
    weekdayFormat: 'short',
    holidayPreset: 'us',
    aspectRatio: { id: '2-3', label: 'Poster 2:3', w: 2, h: 3, category: 'Poster' },
    autoReflow: true,
    snapEnabled: true,
    showWeekNumbers: true,
    activePaletteId: COLOR_PALETTES[0].id,
    titleFormat: 'short',
    dayNotes: {},
    customSpecialDays: [],
    listingSettings: { shopName: 'musicposter.shop', licenseNote: 'Personal', fileFormats: 'PNG', dpi: 300 },
    months: ORIGINAL_RETRO_MONTHS.map((t) => ({
      theme: { ...t },
      background: {
        color: t.bg,
        imageFit: 'cover',
        imageOpacity: 1,
        imageBlur: 0,
        imageScale: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
        overlayColor: '#000000',
        overlayOpacity: 0,
      },
      layers: createDefaultLayers(t, 2, 3),
    })),
  });

  // Deduplicates identical consecutive state unless forceDuplicate = true
  saveSessionSnapshot(makeState(2027), 'First', mockStorage, false);
  saveSessionSnapshot(makeState(2027), 'Duplicate Ignored', mockStorage, false);
  assert.equal(loadSessionSnapshots(mockStorage).length, 1);

  saveSessionSnapshot(makeState(2027), 'Forced Manual', mockStorage, true);
  assert.equal(loadSessionSnapshots(mockStorage).length, 2);

  // Rolling cap at MAX_SESSION_SNAPSHOTS (5)
  for (let y = 2028; y <= 2033; y++) {
    saveSessionSnapshot(makeState(y), `Year ${y}`, mockStorage, false);
  }
  const saved = loadSessionSnapshots(mockStorage);
  assert.equal(saved.length, MAX_SESSION_SNAPSHOTS);
  assert.equal(saved[0].year, 2033);
  assert.equal(saved[4].year, 2029);

  // Quota error fallback compacts large inline imageUrls
  const bigState = makeState(2034);
  bigState.months[0].background.imageUrl = 'data:image/png;base64,' + 'A'.repeat(45000);
  let throwsFirst = true;
  const quotaStorage: Pick<Storage, 'getItem' | 'setItem'> = {
    getItem: (k) => mockStorage.getItem(k),
    setItem: (k, v) => {
      if (throwsFirst && v.includes('AAAA')) {
        throwsFirst = false;
        throw new Error('QuotaExceededError');
      }
      mockStorage.setItem(k, v);
    },
  };
  const afterQuota = saveSessionSnapshot(bigState, 'Large Bg', quotaStorage, false);
  assert.equal(afterQuota[0].state.months[0].background.imageUrl, undefined);

  clearSessionSnapshots(mockStorage);
  assert.equal(loadSessionSnapshots(mockStorage).length, 0);
});

test('single-page 12-month poster mode builds non-planner yearlyGrid, reflows, toggles visibility, and roundtrips state cleanly', () => {
  assert.equal(resolveYearlyGridColumns(2, 3, 'auto'), 3);
  assert.equal(resolveYearlyGridColumns(1, 1, 'auto'), 4);
  assert.equal(resolveYearlyGridColumns(4, 3, 'auto'), 4);
  assert.equal(resolveYearlyGridColumns(16, 9, 'auto'), 6);
  assert.equal(resolveYearlyGridColumns(2, 3, 2), 2);

  const yLayers = createYearlyDefaultLayers(ORIGINAL_RETRO_MONTHS[0], 2, 3);
  assert.ok(yLayers.some((l) => l.kind === 'yearlyGrid'));
  assert.ok(!yLayers.some((l) => l.kind === 'calendarGrid'));
  const yGrid = yLayers.find((l) => l.kind === 'yearlyGrid')!;
  assert.ok(yGrid.y + yGrid.height < 95);

  // Toggle grid visibility supports yearlyGrid
  const hiddenY = toggleGridVisibility(yLayers);
  assert.equal(hiddenY.find((l) => l.kind === 'yearlyGrid')!.visible, false);
  const shownY = toggleGridVisibility(hiddenY);
  assert.equal(shownY.find((l) => l.kind === 'yearlyGrid')!.visible, true);

  // Reflow keeps yearlyGrid without reverting to planner calendarGrid
  const wideY = reflowLayersForAspectRatio(yLayers, ORIGINAL_RETRO_MONTHS[0], 16, 9);
  assert.ok(wideY.some((l) => l.kind === 'yearlyGrid'));
  assert.ok(!wideY.some((l) => l.kind === 'calendarGrid'));

  // switchCalendarMode preserves edits across monthly <-> yearly roundtrip
  const initialState: StudioState = {
    year: 2027,
    selectedMonth: 0,
    calendarMode: 'monthly',
    viewMode: 'editor',
    language: 'en',
    weekStart: 0,
    weekdayFormat: 'short',
    holidayPreset: 'us',
    aspectRatio: { id: '2-3', label: 'Poster 2:3', w: 2, h: 3, category: 'Poster' },
    autoReflow: true,
    snapEnabled: true,
    showWeekNumbers: false,
    activePaletteId: COLOR_PALETTES[0].id,
    titleFormat: 'short',
    dayNotes: {},
    customSpecialDays: [],
    listingSettings: {
      shopName: 'musicposter.shop',
      licenseNote: 'Personal use only.',
      fileFormats: 'PNG, JPEG, PDF & SVG',
      dpi: 300,
    },
    months: ORIGINAL_RETRO_MONTHS.map((t, idx) => ({
      theme: { ...t },
      background: {
        color: t.bg,
        imageFit: 'cover',
        imageOpacity: 1,
        imageBlur: 0,
        imageScale: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
        overlayColor: '#000000',
        overlayOpacity: 0,
      },
      layers: createDefaultLayers(t, 2, 3).map((l) =>
        idx === 0 && l.kind === 'monthTitle' ? { ...l, customText: 'JAN CUSTOM' } : l
      ),
    })),
  };

  const inYearly = switchCalendarMode(initialState, 'yearly');
  assert.equal(inYearly.calendarMode, 'yearly');
  assert.ok(inYearly.months[0].layers.some((l) => l.kind === 'yearlyGrid'));
  assert.ok(!inYearly.months[0].layers.some((l) => l.kind === 'calendarGrid'));

  const customizedYearly: StudioState = {
    ...inYearly,
    months: inYearly.months.map((m) => ({
      ...m,
      layers: m.layers.map((l) =>
        l.kind === 'yearlyGrid' ? { ...l, yearlyHeaderStyle: 'underline' as const } : l
      ),
    })),
  };

  const backToMonthly = switchCalendarMode(customizedYearly, 'monthly');
  assert.equal(backToMonthly.calendarMode, 'monthly');
  assert.equal(
    backToMonthly.months[0].layers.find((l) => l.kind === 'monthTitle')?.customText,
    'JAN CUSTOM'
  );

  const backToYearly = switchCalendarMode(backToMonthly, 'yearly');
  assert.equal(
    backToYearly.months[0].layers.find((l) => l.kind === 'yearlyGrid')?.yearlyHeaderStyle,
    'underline'
  );

  const yearlySpec = generateCalendarSpecText(customizedYearly);
  assert.ok(yearlySpec.includes('Single Page All 12 Months'));
  assert.ok(yearlySpec.includes('compact date matrix — no planner boxes'));
  assert.ok(!yearlySpec.includes('12 monthly pages'));
});

test('single-page 12-month poster preserves and syncs exact active theme fonts both ways', () => {
  const customMonthly: StudioState = {
    year: 2027,
    selectedMonth: 0,
    calendarMode: 'monthly',
    viewMode: 'editor',
    language: 'en',
    weekStart: 0,
    weekdayFormat: 'short',
    holidayPreset: 'us',
    aspectRatio: { id: '2-3', label: 'Poster 2:3', w: 2, h: 3, category: 'Poster' },
    autoReflow: true,
    snapEnabled: true,
    showWeekNumbers: false,
    activePaletteId: COLOR_PALETTES[0].id,
    titleFormat: 'short',
    dayNotes: {},
    customSpecialDays: [],
    months: ORIGINAL_RETRO_MONTHS.map((t) => ({
      theme: { ...t },
      background: {
        color: t.bg,
        imageFit: 'cover',
        imageOpacity: 1,
        imageBlur: 0,
        imageScale: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
        overlayColor: '#000000',
        overlayOpacity: 0,
      },
      layers: createDefaultLayers(t, 2, 3).map((l) => {
        if (l.kind === 'monthTitle') return { ...l, fontFamily: 'Playfair Display', fontWeight: 700 };
        if (l.kind === 'calendarGrid') return { ...l, fontFamily: 'Space Mono', fontWeight: 700 };
        return l;
      }),
    })),
  };

  const toYearly = switchCalendarMode(customMonthly, 'yearly');
  const yYear = toYearly.months[0].layers.find((l) => l.kind === 'yearLabel');
  const yGrid = toYearly.months[0].layers.find((l) => l.kind === 'yearlyGrid');
  assert.equal(yYear?.fontFamily, 'Playfair Display');
  assert.equal(yGrid?.yearlyMonthTitleFontFamily, 'Playfair Display');
  assert.equal(yGrid?.fontFamily, 'Space Mono');

  const specTxt = generateCalendarSpecText(toYearly);
  assert.ok(specTxt.includes('Font: Playfair Display'));

  const editedYearly: StudioState = {
    ...toYearly,
    months: toYearly.months.map((m) => ({
      ...m,
      layers: m.layers.map((l) => {
        if (l.kind === 'yearLabel') return { ...l, fontFamily: 'Anton' };
        if (l.kind === 'yearlyGrid') {
          return {
            ...l,
            yearlyMonthTitleFontFamily: 'Anton',
            fontFamily: 'JetBrains Mono',
          };
        }
        return l;
      }),
    })),
  };

  const backMonthly = switchCalendarMode(editedYearly, 'monthly');
  assert.equal(
    backMonthly.months[0].layers.find((l) => l.kind === 'monthTitle')?.fontFamily,
    'Anton'
  );
  assert.equal(
    backMonthly.months[0].layers.find((l) => l.kind === 'calendarGrid')?.fontFamily,
    'JetBrains Mono'
  );
});

test('exportSingleHtml embeds exact Google Fonts without invalid weights and includes musicposter.shop', async () => {
  const customState: StudioState = {
    year: 2027,
    selectedMonth: 0,
    calendarMode: 'yearly',
    viewMode: 'editor',
    language: 'en',
    weekStart: 0,
    weekdayFormat: 'short',
    holidayPreset: 'us',
    aspectRatio: { id: '2-3', label: 'Poster 2:3', w: 2, h: 3, category: 'Poster' },
    autoReflow: true,
    snapEnabled: true,
    showWeekNumbers: false,
    activePaletteId: COLOR_PALETTES[0].id,
    titleFormat: 'short',
    dayNotes: {},
    customSpecialDays: [],
    months: ORIGINAL_RETRO_MONTHS.map((t) => ({
      theme: { ...t },
      background: {
        color: t.bg,
        imageFit: 'cover',
        imageOpacity: 1,
        imageBlur: 0,
        imageScale: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
        overlayColor: '#000000',
        overlayOpacity: 0,
      },
      layers: createYearlyDefaultLayers(t, 2, 3).map((l) => {
        if (l.kind === 'yearLabel') return { ...l, fontFamily: 'Playfair Display' };
        if (l.kind === 'yearlyGrid') {
          return {
            ...l,
            fontFamily: 'Space Mono',
            yearlyMonthTitleFontFamily: 'Anton',
          };
        }
        return l;
      }),
    })),
  };

  const html = await exportSingleHtml(customState, [0], 72);
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('https://fonts.googleapis.com/css2?'));
  assert.ok(html.includes('Playfair+Display'));
  assert.ok(html.includes('family=Anton'));
  assert.ok(!html.includes('Anton:wght@'), 'Single-weight Google Font Anton must not carry :wght@');
  assert.ok(html.includes('Space+Mono'));
  assert.ok(html.includes('musicposter.shop'));
});
