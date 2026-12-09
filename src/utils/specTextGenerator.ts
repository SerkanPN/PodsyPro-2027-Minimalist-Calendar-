import type { ListingSettings, StudioState } from '../types/studio';
import {
  CALENDAR_LANGUAGES,
  UI_MONTH_NAMES_EN,
  getDaysInMonth,
  getHolidaysForYear,
} from './calendarMath';
import { ASPECT_RATIO_PRESETS, computePrintDimensions } from './dimensions';
import { COLOR_PALETTES } from './palettes';

export const LISTING_SETTINGS_KEY = 'podsypro_listing_settings_v1';

export const DEFAULT_LISTING_SETTINGS: ListingSettings = {
  shopName: 'musicposter.shop',
  licenseNote: 'For personal use only. Commercial redistribution or reselling is prohibited.',
  fileFormats: 'PNG, JPEG, PDF & SVG',
  dpi: 300,
};

export function loadListingSettings(): ListingSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_LISTING_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(LISTING_SETTINGS_KEY);
    if (!raw) return DEFAULT_LISTING_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      shopName:
        typeof parsed.shopName === 'string' && parsed.shopName.trim()
          ? parsed.shopName
          : DEFAULT_LISTING_SETTINGS.shopName,
      licenseNote:
        typeof parsed.licenseNote === 'string' && parsed.licenseNote.trim()
          ? parsed.licenseNote
          : DEFAULT_LISTING_SETTINGS.licenseNote,
      fileFormats:
        typeof parsed.fileFormats === 'string' && parsed.fileFormats.trim()
          ? parsed.fileFormats
          : DEFAULT_LISTING_SETTINGS.fileFormats,
      dpi: typeof parsed.dpi === 'number' ? parsed.dpi : 300,
    };
  } catch {
    return DEFAULT_LISTING_SETTINGS;
  }
}

export function saveListingSettings(settings: ListingSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LISTING_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

/**
 * Generates the Etsy Listing Description + Technical Design Configuration (.txt).
 * Includes per-month theme, hex colors, full layer specifications (type, pos, size,
 * rotation, opacity, blend mode, font) AND the Etsy listing template from Eklenecekler.txt.
 */
export function generateCalendarSpecText(
  state: StudioState,
  overrideSettings?: Partial<ListingSettings>
): string {
  const settings: ListingSettings = {
    ...DEFAULT_LISTING_SETTINGS,
    ...(state.listingSettings || {}),
    ...(overrideSettings || {}),
  };

  const activePalette =
    COLOR_PALETTES.find((p) => p.id === state.activePaletteId) || COLOR_PALETTES[0];
  const langInfo =
    CALENDAR_LANGUAGES.find((l) => l.code === state.language) || CALENDAR_LANGUAGES[0];
  const dims300 = computePrintDimensions(
    state.aspectRatio.w,
    state.aspectRatio.h,
    40,
    settings.dpi || 300
  );

  const holidays = getHolidaysForYear(state.year, state.holidayPreset);
  const customDaysCount = state.customSpecialDays?.length ?? 0;

  const currentLayers = state.months[state.selectedMonth].layers;
  const isYearly = state.calendarMode === 'yearly';
  const monthTitleLayer = currentLayers.find(
    (l) => l.kind === (isYearly ? 'yearLabel' : 'monthTitle')
  );
  const yearlyGridLayer = currentLayers.find((l) => l.kind === 'yearlyGrid');
  const primaryFont =
    monthTitleLayer?.fontFamily ||
    yearlyGridLayer?.yearlyMonthTitleFontFamily ||
    'Dela Gothic One';

  // Unique hex colors across all 12 months of the active design
  const hexSet = new Set<string>();
  state.months.forEach((m) => {
    hexSet.add(m.theme.bg.toUpperCase());
    hexSet.add(m.theme.title.toUpperCase());
    hexSet.add(m.theme.ink.toUpperCase());
    hexSet.add(m.theme.accent.toUpperCase());
  });
  const paletteHexList = Array.from(hexSet).slice(0, 12).join(', ');

  const languageList = CALENDAR_LANGUAGES.map((l) => l.label).join(', ');
  const sizeLabels = ASPECT_RATIO_PRESETS.slice(0, 6)
    .map((p) => {
      const d = computePrintDimensions(p.w, p.h, 40, 300);
      return `${p.label} (${d.widthIn}"×${d.heightIn}")`;
    })
    .join(', ');

  const monthByMonthEtsyLines = state.months.map((m, idx) => {
    const name = UI_MONTH_NAMES_EN[idx];
    const themeLabel = `${activePalette.name} — ${name}`;
    const colors = `BG ${m.theme.bg.toUpperCase()} · Title ${m.theme.title.toUpperCase()} · Ink ${m.theme.ink.toUpperCase()} · Accent ${m.theme.accent.toUpperCase()}`;
    return `${name} — ${themeLabel} — ${colors}`;
  });

  const tags = [
    `${state.year} calendar`,
    'printable calendar',
    'wall calendar',
    'minimalist calendar',
    isYearly ? 'year at a glance' : 'monthly planner',
    'digital download',
    `${activePalette.name.toLowerCase()}`,
    'large print calendar',
    '40 inch poster',
    'office wall art',
    'modern calendar',
    'instant download',
    isYearly ? 'one page 12 month' : 'yearly wall planner',
  ]
    .slice(0, 13)
    .join(', ');

  const etsySection: string[] = [
    'TITLE:',
    isYearly
      ? `${state.year} Year at a Glance Wall Calendar | ${activePalette.name} | Single Page All 12 Months Minimalist Poster | Instant Download`
      : `${state.year} Printable Wall Calendar | ${activePalette.name} | Minimalist Monthly Planner | Instant Download`,
    '',
    'TAGS (13):',
    tags,
    '',
    '✦ WHAT YOU GET ✦',
    isYearly
      ? `• 1 single-page year-at-a-glance poster with all 12 months of ${state.year} (compact date matrix — no planner boxes)`
      : `• 12 monthly pages for ${state.year}`,
    `• ${CALENDAR_LANGUAGES.length} languages: ${languageList}`,
    `• ${ASPECT_RATIO_PRESETS.length} print sizes: ${state.aspectRatio.label} (${dims300.widthIn}"×${dims300.heightIn}"), ${sizeLabels}`,
    `• File formats: ${settings.fileFormats} at ${settings.dpi} DPI`,
    `• Weeks start on ${state.weekStart === 0 ? 'Sunday' : 'Monday'}`,
    '• US & worldwide holidays included',
    `• ${customDaysCount} personal special days added`,
    '',
    '✦ DESIGN DETAILS ✦',
    `Theme: ${activePalette.name} (${activePalette.category}) / Font: ${primaryFont} / Palette: ${paletteHexList}`,
    '',
    isYearly ? '✦ CALENDAR THEME PALETTE ✦' : '✦ MONTH BY MONTH ✦',
    ...monthByMonthEtsyLines,
    '',
    '✦ HOW IT WORKS ✦',
    '1. Purchase and download your files instantly.',
    '2. Print at home, at a local print shop, or online.',
    '3. Trim if needed, hang it up, and enjoy!',
    '',
    '✦ PRINTING TIPS ✦',
    '• Print at 100% / "Actual size" (no scaling).',
    '• Matte paper, 100–170 gsm, works best.',
    '• Colors may vary slightly between screens and printers.',
    '',
    '✦ PLEASE NOTE ✦',
    '• This is a digital product. No physical item will be shipped.',
    '• Mockups are for display only. Frames and props are not included.',
    `• ${settings.licenseNote}`,
    '• Due to the nature of digital files, refunds are not available. If you have any issue, message me and I will help.',
    '',
    '✦ NEED YOUR OWN DATES? ✦',
    'Message me with the special days you\'d like added.',
    `Thank you for supporting ${settings.shopName}! 💛`,
    '',
    '',
    '================================================================================',
    `TECHNICAL CONFIGURATION & LAYER SPECIFICATION — PODSYPRO ${state.year}`,
    '================================================================================',
    `Project Name: PodsyPro ${state.year} Calendar Minimal`,
    `Calendar Edition: ${isYearly ? 'Single-Page 12-Month Calendar Poster (No Planner Cells)' : 'Monthly Wall Planner (12 Pages)'}`,
    `Shop / Studio: ${settings.shopName}`,
    `Permanent Print Footer: musicposter.shop`,
    `Generated Date: ${new Date().toISOString().split('T')[0]}`,
    `Active Language: ${langInfo.label} (${langInfo.nativeName})`,
    `Aspect Ratio & Dimensions: ${state.aspectRatio.label} -> ${dims300.widthIn}" × ${dims300.heightIn}" (${dims300.widthPx.toLocaleString()} × ${dims300.heightPx.toLocaleString()} px @ ${settings.dpi} DPI)`,
    `Week Numbers: ${state.showWeekNumbers ? 'Enabled' : 'Disabled'} | Moon Phases: ${currentLayers.find((l) => l.kind === 'calendarGrid')?.showMoons !== false ? 'Enabled' : 'Disabled'}`,
    '',
  ];

  // Detailed Month-by-Month technical configuration + layer properties
  for (let m = 0; m < 12; m++) {
    const monthName = UI_MONTH_NAMES_EN[m];
    const md = state.months[m];
    const daysCount = getDaysInMonth(state.year, m);

    const specialDayItems: string[] = [];
    for (let d = 1; d <= daysCount; d++) {
      const h = holidays[`${m}-${d}`];
      if (h) specialDayItems.push(`Day ${d}: ${h}`);
      const note = state.dayNotes[`${state.year}-${m}-${d}`];
      if (note) specialDayItems.push(`Day ${d}: ${note} (Note)`);
    }
    state.customSpecialDays
      ?.filter((sd) => sd.month === m)
      .forEach((sd) => {
        specialDayItems.push(
          `Day ${sd.day}: ${sd.emoji ? sd.emoji + ' ' : ''}${sd.title} (${sd.isAnnual !== false ? 'Annual' : state.year})`
        );
      });

    etsySection.push(`--- ${monthName.toUpperCase()} ${state.year} (${daysCount} Days) ---`);
    etsySection.push(
      `Theme: ${activePalette.name} | BG: ${md.theme.bg} | Title: ${md.theme.title} | Ink: ${md.theme.ink} | Accent: ${md.theme.accent}`
    );
    etsySection.push(
      `Background: Color=${md.background.color}${md.background.imageUrl ? `, CustomImage(fit=${md.background.imageFit}, opacity=${Math.round(md.background.imageOpacity * 100)}%, blur=${md.background.imageBlur}px)` : ', Solid'}`
    );
    etsySection.push(`Special Days (${specialDayItems.length}): ${specialDayItems.length > 0 ? specialDayItems.join(' | ') : 'None'}`);
    etsySection.push(`Layers (${md.layers.length}):`);
    for (const layer of md.layers) {
      etsySection.push(
        `  • [${layer.kind}] "${layer.name}" | pos=(${layer.x.toFixed(1)}%, ${layer.y.toFixed(1)}%) | size=(${layer.width.toFixed(1)}% × ${layer.height.toFixed(1)}%) | rot=${layer.rotation}° | opacity=${Math.round(layer.opacity * 100)}% | blend=${layer.blendMode} | font="${layer.fontFamily}" (${layer.fontWeight})${layer.shadowEnabled ? ' | shadow=on' : ''}${layer.visible ? '' : ' | HIDDEN'}`
      );
    }
    etsySection.push('');
  }

  return etsySection.join('\n');
}

/**
 * Triggers a browser download of text data as a .txt file.
 */
export function downloadTextFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
