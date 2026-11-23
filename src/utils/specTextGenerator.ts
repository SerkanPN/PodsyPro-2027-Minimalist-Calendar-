import type { StudioState } from '../types/studio';
import {
  CALENDAR_LANGUAGES,
  UI_MONTH_NAMES_EN,
  getDaysInMonth,
  getHolidaysForYear,
} from './calendarMath';
import { computePrintDimensions } from './dimensions';
import { COLOR_PALETTES } from './palettes';

/**
 * Generates a clean, comprehensive English plain text specification sheet (.txt)
 * detailing all overall design properties, print dimensions, and a month-by-month breakdown.
 */
export function generateCalendarSpecText(state: StudioState): string {
  const activePalette =
    COLOR_PALETTES.find((p) => p.id === state.activePaletteId) || COLOR_PALETTES[0];
  const langInfo =
    CALENDAR_LANGUAGES.find((l) => l.code === state.language) || CALENDAR_LANGUAGES[0];
  const dims300 = computePrintDimensions(
    state.aspectRatio.w,
    state.aspectRatio.h,
    40,
    300
  );
  const dims150 = computePrintDimensions(
    state.aspectRatio.w,
    state.aspectRatio.h,
    40,
    150
  );

  const holidays = getHolidaysForYear(state.year, state.holidayPreset);
  const holidayCount = Object.keys(holidays).length;
  const customDaysCount = state.customSpecialDays?.length ?? 0;

  const currentLayers = state.months[state.selectedMonth].layers;
  const monthTitleLayer = currentLayers.find((l) => l.kind === 'monthTitle');
  const yearLabelLayer = currentLayers.find((l) => l.kind === 'yearLabel');
  const gridLayer = currentLayers.find((l) => l.kind === 'calendarGrid');

  const lines: string[] = [
    '================================================================================',
    `PODSYPRO ${state.year} CALENDAR MINIMAL - DESIGN & PRINT SPECIFICATION`,
    'Attribution / Brand Footer: musicposter.shop (Fixed & Non-removable)',
    `Generated: ${new Date().toISOString().split('T')[0]}`,
    '================================================================================',
    '',
    '1. CALENDAR SPECIFICATIONS & GENERAL INFORMATION',
    '--------------------------------------------------------------------------------',
    `- Project Name: PodsyPro ${state.year} Calendar Minimal`,
    `- Year: ${state.year} (True Gregorian calendar calculation across 1900–2500)`,
    `- Duration: 12 Months Full Yearly Calendar (January – December ${state.year})`,
    `- Selected Color Palette: ${activePalette.name} (${activePalette.category})`,
    `- Palette Description: ${activePalette.description}`,
    `- Aspect Ratio: ${state.aspectRatio.label} (${state.aspectRatio.w}:${state.aspectRatio.h})`,
    `- Guaranteed Physical Size: ${dims300.widthIn}" × ${dims300.heightIn}" (${dims300.widthCm} × ${dims300.heightCm} cm)`,
    `- Minimum Shortest Edge: 40.0" guaranteed print baseline`,
    `- High-Resolution Raster Output: ${dims300.widthPx.toLocaleString()} × ${dims300.heightPx.toLocaleString()} pixels @ 300 DPI`,
    `- Medium Proof Output: ${dims150.widthPx.toLocaleString()} × ${dims150.heightPx.toLocaleString()} pixels @ 150 DPI`,
    `- Vector Output: Infinite resolution Scalable Vector Graphics (SVG, 40" viewBox)`,
    `- Calendar Language: ${langInfo.label} — ${langInfo.nativeName} (${langInfo.script} script)`,
    `- Week Start Day: ${state.weekStart === 0 ? 'Sunday (US Standard)' : 'Monday (ISO 8601)'}`,
    `- Weekday Label Format: ${state.weekdayFormat.toUpperCase()} (${state.weekdayFormat === 'short' ? '3-Letter' : state.weekdayFormat === 'letter' ? '1-Letter' : 'Full Name'})`,
    `- Public Holiday Preset: ${state.holidayPreset === 'us' ? 'US Federal Holidays' : 'No Automatic Public Holidays (Custom Only)'}`,
    `- Total Pre-set Holidays: ${holidayCount} holidays throughout ${state.year}`,
    `- Total Custom Special Days: ${customDaysCount} user-added custom events/anniversaries`,
    `- Moon Phase Icons: ${gridLayer?.showMoons !== false ? 'Enabled (Astronomical New, First Qtr, Full, Third Qtr)' : 'Disabled'}`,
    `- Interactive Mockup Suite: 20 High-Resolution Ready Mockups (2000×2500 px)`,
    '',
    '2. TYPOGRAPHY & SYSTEMIC DESIGN SYSTEM',
    '--------------------------------------------------------------------------------',
    `- Primary Month Title Font: ${monthTitleLayer?.fontFamily || 'Dela Gothic One'} (Weight: ${monthTitleLayer?.fontWeight || 400})`,
    `- Year Label Font: ${yearLabelLayer?.fontFamily || 'Chakra Petch'} (Weight: ${yearLabelLayer?.fontWeight || 700})`,
    `- Calendar Grid Font: ${gridLayer?.fontFamily || 'Chakra Petch'} (Weight: ${gridLayer?.fontWeight || 700})`,
    `- Active Month Title Format: ${state.titleFormat === 'short' ? 'Short (e.g. JAN)' : 'Full (e.g. JANUARY)'}`,
    `- Custom Color Swatches Added: ${state.customSwatches?.length || 0} custom color swatches`,
    `- Alignment & Snapping: Magnetic Smart Alignment Guides enabled`,
    `- Transform Operations Supported: Center on Canvas, Flip Horizontally, Flip Vertically, Group Transform`,
    '',
    '3. MONTH-BY-MONTH SPECIFICATIONS (12 MONTHS BREAKDOWN)',
    '--------------------------------------------------------------------------------',
  ];

  for (let m = 0; m < 12; m++) {
    const monthName = UI_MONTH_NAMES_EN[m];
    const monthData = state.months[m];
    const theme = monthData.theme;
    const daysInMonth = getDaysInMonth(state.year, m);

    // Collect special days for this month
    const monthHolidays: string[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${m}-${d}`;
      if (holidays[key]) {
        monthHolidays.push(`Day ${d}: ${holidays[key]} (Federal Holiday)`);
      }
      const noteKey = `${state.year}-${m}-${d}`;
      if (state.dayNotes[noteKey]) {
        monthHolidays.push(`Day ${d}: ${state.dayNotes[noteKey]} (Day Note)`);
      }
    }

    if (state.customSpecialDays) {
      state.customSpecialDays
        .filter((sd) => sd.month === m)
        .forEach((sd) => {
          monthHolidays.push(`Day ${sd.day}: ${sd.title} (Custom Special Day)`);
        });
    }

    lines.push(`--- ${monthName.toUpperCase()} ${state.year} ---`);
    lines.push(`- Month Index: ${m + 1} of 12`);
    lines.push(`- Total Planning Area: ${daysInMonth} daily planning calendar cells`);
    lines.push(`- Background Color: ${theme.bg}`);
    lines.push(`- Month Title Color: ${theme.title}`);
    lines.push(`- Line, Ink & Text Color: ${theme.ink}`);
    lines.push(`- Accent Highlight Color: ${theme.accent}`);
    if (monthData.background.imageUrl) {
      lines.push(
        `- Background Image: Applied (Fit: ${monthData.background.imageFit}, Opacity: ${Math.round(monthData.background.imageOpacity * 100)}%, Blur: ${monthData.background.imageBlur}px)`
      );
    } else {
      lines.push('- Background Image: None (Clean Solid Color Background)');
    }
    lines.push(`- Total Special Days & Holidays for ${monthName}: ${monthHolidays.length}`);
    if (monthHolidays.length > 0) {
      monthHolidays.forEach((h) => lines.push(`  * ${h}`));
    } else {
      lines.push('  * No specific holidays listed for this month');
    }
    lines.push(`- Layer Count: ${monthData.layers.length} active canvas layers`);
    lines.push('');
  }

  lines.push('================================================================================');
  lines.push('END OF SPECIFICATION FILE - PODSYPRO 2027 CALENDAR MINIMAL');
  lines.push('Watermark & Publisher Attribution: musicposter.shop');
  lines.push('================================================================================');

  return lines.join('\n');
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
