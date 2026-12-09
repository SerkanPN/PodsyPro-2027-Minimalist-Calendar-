import type {
  AlignMode,
  BoundingBox,
  CalendarMode,
  CanvasLayer,
  DistributeAxis,
  LayerKind,
  MonthData,
  MonthTheme,
  SnapGuide,
  StudioState,
} from '../types/studio';

export const BRAND_FOOTER_TEXT = 'musicposter.shop';

let layerCounter = 100;
export function nextLayerId(prefix: string): string {
  layerCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${layerCounter}`;
}

/**
 * Generates a balanced default layer layout adapted to any aspect ratio.
 * Leaves clean bottom margin for the fixed `musicposter.shop` brand footer.
 */
export function createDefaultLayers(
  theme: MonthTheme,
  ratioW: number = 611,
  ratioH: number = 805
): CanvasLayer[] {
  const aspect = ratioW / Math.max(0.1, ratioH);
  const isLandscape = aspect > 1.15;
  const isWide = aspect >= 1.6;
  const isSquare = aspect >= 0.85 && aspect <= 1.15;

  if (isWide) {
    return [
      {
        id: 'layer-month-title',
        kind: 'monthTitle',
        name: 'Month Title',
        x: 3.5,
        y: 5,
        width: 26,
        height: 22,
        rotation: 0,
        zIndex: 5,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: -0.02,
        lineHeight: 0.82,
        textAlign: 'left',
        textTransform: 'uppercase',
        autoFitWidth: true,
      },
      {
        id: 'layer-year-label',
        kind: 'yearLabel',
        name: 'Year Label',
        x: 3.5,
        y: 28,
        width: 26,
        height: 8,
        rotation: 0,
        zIndex: 4,
        visible: true,
        locked: false,
        opacity: 0.9,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0.14,
        lineHeight: 1,
        textAlign: 'left',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-mini-cal',
        kind: 'miniCalendar',
        name: 'Next Month Mini',
        x: 3.5,
        y: 50,
        width: 25,
        height: 41,
        rotation: 0,
        zIndex: 3,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 600,
        fontSizeScale: 1,
        letterSpacing: 0.02,
        lineHeight: 1.4,
        textAlign: 'center',
        textTransform: 'uppercase',
        miniMonthOffset: 1,
        showMiniHeader: true,
      },
      {
        id: 'layer-weekday-header',
        kind: 'weekdayHeader',
        name: 'Weekday Header',
        x: 32,
        y: 5.5,
        width: 64.5,
        height: 6.5,
        rotation: 0,
        zIndex: 2,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: 0.03,
        lineHeight: 1,
        textAlign: 'center',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-calendar-grid',
        kind: 'calendarGrid',
        name: 'Calendar Grid',
        x: 32,
        y: 13.5,
        width: 64.5,
        height: 79.5,
        rotation: 0,
        zIndex: 1,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0,
        lineHeight: 1.2,
        textAlign: 'left',
        textTransform: 'uppercase',
        borderWidth: 1.4,
        borderRadius: 0,
        cellPadding: 8,
        showMoons: true,
        moonStyle: 'filled',
        dayNumberSize: 1,
        noteTextSize: 1,
        weekendTint: false,
        weekendTintColor: theme.accent,
        cellFillColor: theme.bg,
        cellFillOpacity: 0,
      },
    ];
  }

  if (isLandscape) {
    return [
      {
        id: 'layer-month-title',
        kind: 'monthTitle',
        name: 'Month Title',
        x: 3.5,
        y: 3.5,
        width: 48,
        height: 22,
        rotation: 0,
        zIndex: 5,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: -0.02,
        lineHeight: 0.8,
        textAlign: 'left',
        textTransform: 'uppercase',
        autoFitWidth: true,
      },
      {
        id: 'layer-year-label',
        kind: 'yearLabel',
        name: 'Year Label',
        x: 53,
        y: 5,
        width: 14,
        height: 7,
        rotation: 0,
        zIndex: 4,
        visible: true,
        locked: false,
        opacity: 0.9,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0.14,
        lineHeight: 1,
        textAlign: 'left',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-mini-cal',
        kind: 'miniCalendar',
        name: 'Next Month Mini',
        x: 69,
        y: 3.5,
        width: 27.5,
        height: 22,
        rotation: 0,
        zIndex: 3,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 600,
        fontSizeScale: 1,
        letterSpacing: 0.02,
        lineHeight: 1.4,
        textAlign: 'center',
        textTransform: 'uppercase',
        miniMonthOffset: 1,
        showMiniHeader: true,
      },
      {
        id: 'layer-weekday-header',
        kind: 'weekdayHeader',
        name: 'Weekday Header',
        x: 3.5,
        y: 26.8,
        width: 93,
        height: 5.5,
        rotation: 0,
        zIndex: 2,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: 0.03,
        lineHeight: 1,
        textAlign: 'center',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-calendar-grid',
        kind: 'calendarGrid',
        name: 'Calendar Grid',
        x: 3.5,
        y: 33.2,
        width: 93,
        height: 60.5,
        rotation: 0,
        zIndex: 1,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0,
        lineHeight: 1.2,
        textAlign: 'left',
        textTransform: 'uppercase',
        borderWidth: 1.4,
        borderRadius: 0,
        cellPadding: 8,
        showMoons: true,
        moonStyle: 'filled',
        dayNumberSize: 1,
        noteTextSize: 1,
        weekendTint: false,
        weekendTintColor: theme.accent,
        cellFillColor: theme.bg,
        cellFillOpacity: 0,
      },
    ];
  }

  // Portrait or Square layout (leaves bottom ~4.8% clean for musicposter.shop)
  const titleH = isSquare ? 22.5 : 24;
  const wkY = isSquare ? 29 : 30;
  const wkH = isSquare ? 5 : 4.5;
  const gridY = isSquare ? 35.2 : 35.5;
  const gridH = isSquare ? 59 : 59.2;

  return [
    {
      id: 'layer-month-title',
      kind: 'monthTitle',
      name: 'Month Title',
      x: 3.4,
      y: 3.2,
      width: 63,
      height: titleH,
      rotation: 0,
      zIndex: 5,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'title',
      color: theme.title,
      fontFamily: 'Dela Gothic One',
      fontWeight: 400,
      fontSizeScale: 1,
      letterSpacing: -0.02,
      lineHeight: 0.78,
      textAlign: 'left',
      textTransform: 'uppercase',
      autoFitWidth: true,
    },
    {
      id: 'layer-year-label',
      kind: 'yearLabel',
      name: 'Year Label',
      x: 69.5,
      y: 3.4,
      width: 27,
      height: 3.6,
      rotation: 0,
      zIndex: 4,
      visible: true,
      locked: false,
      opacity: 0.92,
      blendMode: 'normal',
      colorRole: 'ink',
      color: theme.ink,
      fontFamily: 'Chakra Petch',
      fontWeight: 700,
      fontSizeScale: 1,
      letterSpacing: 0.16,
      lineHeight: 1,
      textAlign: 'right',
      textTransform: 'uppercase',
    },
    {
      id: 'layer-mini-cal',
      kind: 'miniCalendar',
      name: 'Next Month Mini',
      x: 69.5,
      y: 8,
      width: 27,
      height: isSquare ? 17.5 : 18,
      rotation: 0,
      zIndex: 3,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'ink',
      color: theme.ink,
      fontFamily: 'Chakra Petch',
      fontWeight: 600,
      fontSizeScale: 1,
      letterSpacing: 0.02,
      lineHeight: 1.5,
      textAlign: 'center',
      textTransform: 'uppercase',
      miniMonthOffset: 1,
      showMiniHeader: true,
    },
    {
      id: 'layer-weekday-header',
      kind: 'weekdayHeader',
      name: 'Weekday Header',
      x: 3.4,
      y: wkY,
      width: 93.2,
      height: wkH,
      rotation: 0,
      zIndex: 2,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'title',
      color: theme.title,
      fontFamily: 'Dela Gothic One',
      fontWeight: 400,
      fontSizeScale: 1,
      letterSpacing: 0.03,
      lineHeight: 1,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    {
      id: 'layer-calendar-grid',
      kind: 'calendarGrid',
      name: 'Calendar Grid',
      x: 3.4,
      y: gridY,
      width: 93.2,
      height: gridH,
      rotation: 0,
      zIndex: 1,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'ink',
      color: theme.ink,
      fontFamily: 'Chakra Petch',
      fontWeight: 700,
      fontSizeScale: 1,
      letterSpacing: 0,
      lineHeight: 1.2,
      textAlign: 'left',
      textTransform: 'uppercase',
      borderWidth: 1.4,
      borderRadius: 0,
      cellPadding: 8,
      showMoons: true,
      moonStyle: 'filled',
      dayNumberSize: 1,
      noteTextSize: 1,
      weekendTint: false,
      weekendTintColor: theme.accent,
      cellFillColor: theme.bg,
      cellFillOpacity: 0,
    },
  ];
}

/**
 * Resolves how many columns the 12-month single-page yearly grid should use.
 */
export function resolveYearlyGridColumns(
  ratioW: number = 611,
  ratioH: number = 805,
  pref?: 'auto' | 2 | 3 | 4 | 6
): number {
  if (pref && pref !== 'auto') return pref;
  const aspect = ratioW / Math.max(0.1, ratioH);
  if (aspect >= 1.65) return 6; // 6x2 wide banner
  if (aspect >= 0.96) return 4; // 4x3 landscape or square
  return 3; // 3x4 portrait poster
}

export interface YearlyTypographyProfile {
  titleFontFamily: string;
  titleFontWeight: number;
  bodyFontFamily: string;
  bodyFontWeight: number;
  subtitleFontFamily?: string;
  subtitleFontWeight?: number;
}

/**
 * Generates a balanced single-page 12-month wall calendar layout (no planner cells)
 * adapted to any aspect ratio, leaving bottom clearance for `musicposter.shop`.
 */
export function createYearlyDefaultLayers(
  theme: MonthTheme,
  ratioW: number = 611,
  ratioH: number = 805,
  typography?: Partial<YearlyTypographyProfile>
): CanvasLayer[] {
  const aspect = ratioW / Math.max(0.1, ratioH);
  const isWide = aspect >= 1.65;
  const isLandscape = aspect > 1.15;
  const titleFont = typography?.titleFontFamily || 'Dela Gothic One';
  const titleWeight = typography?.titleFontWeight ?? 400;
  const bodyFont = typography?.bodyFontFamily || 'Chakra Petch';
  const bodyWeight = typography?.bodyFontWeight ?? 600;
  const subtitleFont = typography?.subtitleFontFamily || bodyFont;
  const subtitleWeight = typography?.subtitleFontWeight ?? 700;

  if (isWide) {
    return [
      {
        id: 'layer-yearly-year',
        kind: 'yearLabel',
        name: 'Year Title',
        x: 3.5,
        y: 3.5,
        width: 28,
        height: 14,
        rotation: 0,
        zIndex: 4,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: titleFont,
        fontWeight: titleWeight,
        fontSizeScale: 1,
        letterSpacing: 0.04,
        lineHeight: 0.9,
        textAlign: 'left',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-yearly-subtitle',
        kind: 'text',
        name: 'Year Subtitle',
        x: 33,
        y: 7.5,
        width: 63.5,
        height: 7.5,
        rotation: 0,
        zIndex: 3,
        visible: true,
        locked: false,
        opacity: 0.85,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: subtitleFont,
        fontWeight: subtitleWeight,
        fontSizeScale: 0.78,
        letterSpacing: 0.16,
        lineHeight: 1.1,
        textAlign: 'right',
        textTransform: 'uppercase',
        customText: 'TWELVE MONTHS AT A GLANCE · JANUARY – DECEMBER',
        textPadding: 0,
      },
      {
        id: 'layer-yearly-rule',
        kind: 'shape',
        name: 'Header Divider',
        x: 3.5,
        y: 19.5,
        width: 93,
        height: 1,
        rotation: 0,
        zIndex: 2,
        visible: true,
        locked: false,
        opacity: 0.65,
        blendMode: 'normal',
        colorRole: 'accent',
        color: theme.accent,
        fontFamily: bodyFont,
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: 0,
        lineHeight: 1,
        textAlign: 'center',
        textTransform: 'none',
        shapeType: 'line',
        fillColor: theme.accent,
        fillOpacity: 1,
        strokeColor: theme.accent,
        strokeWidth: 1.8,
      },
      {
        id: 'layer-yearly-grid',
        kind: 'yearlyGrid',
        name: '12-Month Calendar Grid',
        x: 3.5,
        y: 22.5,
        width: 93,
        height: 71,
        rotation: 0,
        zIndex: 1,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: bodyFont,
        fontWeight: bodyWeight,
        fontSizeScale: 1,
        letterSpacing: 0.01,
        lineHeight: 1.15,
        textAlign: 'left',
        textTransform: 'uppercase',
        dayNumberSize: 1,
        weekendTint: true,
        weekendTintColor: theme.accent,
        yearlyColumns: 'auto',
        yearlyHeaderStyle: 'rule',
        yearlyShowSpecialDots: true,
        yearlyMonthTitleColor: theme.title,
        yearlyMonthTitleFontFamily: titleFont,
        yearlyMonthTitleFontWeight: titleWeight,
      },
    ];
  }

  const yearH = isLandscape ? 11.5 : 10.5;
  const subY = isLandscape ? 15.2 : 14.2;
  const ruleY = isLandscape ? 19.6 : 18.4;
  const gridY = isLandscape ? 21.8 : 20.6;
  const gridH = isLandscape ? 71.8 : 73.2;

  return [
    {
      id: 'layer-yearly-year',
      kind: 'yearLabel',
      name: 'Year Title',
      x: 5,
      y: 3.4,
      width: 90,
      height: yearH,
      rotation: 0,
      zIndex: 4,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'title',
      color: theme.title,
      fontFamily: titleFont,
      fontWeight: titleWeight,
      fontSizeScale: 1.45,
      letterSpacing: 0.06,
      lineHeight: 0.9,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    {
      id: 'layer-yearly-subtitle',
      kind: 'text',
      name: 'Year Subtitle',
      x: 10,
      y: subY,
      width: 80,
      height: 3.8,
      rotation: 0,
      zIndex: 3,
      visible: true,
      locked: false,
      opacity: 0.82,
      blendMode: 'normal',
      colorRole: 'ink',
      color: theme.ink,
      fontFamily: subtitleFont,
      fontWeight: subtitleWeight,
      fontSizeScale: 0.68,
      letterSpacing: 0.18,
      lineHeight: 1.1,
      textAlign: 'center',
      textTransform: 'uppercase',
      customText: 'ANNUAL CALENDAR · ALL 12 MONTHS',
      textPadding: 0,
    },
    {
      id: 'layer-yearly-rule',
      kind: 'shape',
      name: 'Header Divider',
      x: 4,
      y: ruleY,
      width: 92,
      height: 0.8,
      rotation: 0,
      zIndex: 2,
      visible: true,
      locked: false,
      opacity: 0.65,
      blendMode: 'normal',
      colorRole: 'accent',
      color: theme.accent,
      fontFamily: bodyFont,
      fontWeight: 400,
      fontSizeScale: 1,
      letterSpacing: 0,
      lineHeight: 1,
      textAlign: 'center',
      textTransform: 'none',
      shapeType: 'line',
      fillColor: theme.accent,
      fillOpacity: 1,
      strokeColor: theme.accent,
      strokeWidth: 1.6,
    },
    {
      id: 'layer-yearly-grid',
      kind: 'yearlyGrid',
      name: '12-Month Calendar Grid',
      x: 4,
      y: gridY,
      width: 92,
      height: gridH,
      rotation: 0,
      zIndex: 1,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'ink',
      color: theme.ink,
      fontFamily: bodyFont,
      fontWeight: bodyWeight,
      fontSizeScale: 1,
      letterSpacing: 0.01,
      lineHeight: 1.15,
      textAlign: 'left',
      textTransform: 'uppercase',
      dayNumberSize: 1,
      weekendTint: true,
      weekendTintColor: theme.accent,
      yearlyColumns: 'auto',
      yearlyHeaderStyle: 'rule',
      yearlyShowSpecialDots: true,
      yearlyMonthTitleColor: theme.title,
      yearlyMonthTitleFontFamily: titleFont,
      yearlyMonthTitleFontWeight: titleWeight,
    },
  ];
}

function resolveLayersThemeColors(
  layers: CanvasLayer[],
  theme: MonthTheme,
  previousById?: Map<string, CanvasLayer>
): CanvasLayer[] {
  return layers.map((src) => {
    const prev = previousById?.get(src.id);
    let resolvedColor = src.color;
    if (src.colorRole === 'title') resolvedColor = theme.title;
    else if (src.colorRole === 'ink') resolvedColor = theme.ink;
    else if (src.colorRole === 'accent') resolvedColor = theme.accent;
    else if (prev && prev.colorRole === 'custom') resolvedColor = prev.color;

    return {
      ...src,
      color: resolvedColor,
      imageUrl: src.kind === 'image' && prev?.imageUrl ? prev.imageUrl : src.imageUrl,
      weekendTintColor: src.colorRole === 'custom' ? src.weekendTintColor || theme.accent : theme.accent,
      cellFillColor: theme.bg,
      yearlyMonthTitleColor:
        src.kind === 'yearlyGrid' && src.colorRole !== 'custom'
          ? theme.title
          : src.yearlyMonthTitleColor,
    };
  });
}

/**
 * Syncs systemic/structural/layout/typographic changes from the active month
 * across ALL 12 months while preserving each month's own theme colors, background
 * image, and any month-specific custom color overrides.
 */
export function syncSystemicLayersAcrossMonths(
  months: MonthData[],
  sourceMonthIndex: number,
  updatedSourceLayers: CanvasLayer[]
): MonthData[] {
  return months.map((m, idx) => {
    if (idx === sourceMonthIndex) {
      return { ...m, layers: updatedSourceLayers };
    }

    const existingById = new Map(m.layers.map((l) => [l.id, l]));
    return {
      ...m,
      layers: resolveLayersThemeColors(updatedSourceLayers, m.theme, existingById),
    };
  });
}

function applyMonthlyFontsToYearly(
  yearlyLayers: CanvasLayer[],
  monthlyLayers: CanvasLayer[]
): CanvasLayer[] {
  const mTitle = monthlyLayers.find((l) => l.kind === 'monthTitle');
  const mGrid = monthlyLayers.find((l) => l.kind === 'calendarGrid');
  const mYear = monthlyLayers.find((l) => l.kind === 'yearLabel');
  const mMini = monthlyLayers.find((l) => l.kind === 'miniCalendar');

  const titleFont = mTitle?.fontFamily;
  const titleWeight = mTitle?.fontWeight;
  const bodyFont = mGrid?.fontFamily || mMini?.fontFamily || mYear?.fontFamily;
  const bodyWeight = mGrid?.fontWeight;
  const subFont = mYear?.fontFamily || bodyFont;

  return yearlyLayers.map((l) => {
    if (l.kind === 'yearLabel' && titleFont) {
      return {
        ...l,
        fontFamily: titleFont,
        fontWeight: titleWeight ?? l.fontWeight,
      };
    }
    if (l.kind === 'yearlyGrid') {
      return {
        ...l,
        fontFamily: bodyFont || l.fontFamily,
        fontWeight: bodyWeight ?? l.fontWeight,
        yearlyMonthTitleFontFamily: titleFont || l.yearlyMonthTitleFontFamily || l.fontFamily,
        yearlyMonthTitleFontWeight: titleWeight ?? l.yearlyMonthTitleFontWeight ?? 400,
      };
    }
    if (l.id === 'layer-yearly-subtitle' && subFont) {
      return { ...l, fontFamily: subFont };
    }
    return l;
  });
}

function applyYearlyFontsToMonthly(
  monthlyLayers: CanvasLayer[],
  yearlyLayers: CanvasLayer[]
): CanvasLayer[] {
  const yTitle = yearlyLayers.find((l) => l.id === 'layer-yearly-year' || l.kind === 'yearLabel');
  const yGrid = yearlyLayers.find((l) => l.kind === 'yearlyGrid');
  const ySub = yearlyLayers.find((l) => l.id === 'layer-yearly-subtitle');

  const titleFont = yGrid?.yearlyMonthTitleFontFamily || yTitle?.fontFamily;
  const titleWeight = yGrid?.yearlyMonthTitleFontWeight ?? yTitle?.fontWeight;
  const bodyFont = yGrid?.fontFamily;
  const bodyWeight = yGrid?.fontWeight;

  return monthlyLayers.map((l) => {
    if (l.kind === 'monthTitle' && titleFont) {
      return { ...l, fontFamily: titleFont, fontWeight: titleWeight ?? l.fontWeight };
    }
    if (l.kind === 'weekdayHeader' && titleFont) {
      return { ...l, fontFamily: titleFont };
    }
    if ((l.kind === 'calendarGrid' || l.kind === 'miniCalendar') && bodyFont) {
      return { ...l, fontFamily: bodyFont, fontWeight: bodyWeight ?? l.fontWeight };
    }
    if (l.kind === 'yearLabel' && (ySub?.fontFamily || bodyFont)) {
      return { ...l, fontFamily: ySub?.fontFamily || bodyFont || l.fontFamily };
    }
    return l;
  });
}

/**
 * Switches cleanly between 12-Page Monthly Planner and Single-Page 12-Month Yearly Poster,
 * preserving each mode's custom layers and keeping active theme fonts synchronized.
 */
export function switchCalendarMode(
  state: StudioState,
  nextMode: CalendarMode
): StudioState {
  const currentMode: CalendarMode = state.calendarMode ?? 'monthly';
  if (currentMode === nextMode) return state;

  const activeMonth = state.months[state.selectedMonth] || state.months[0];
  const { w, h } = state.aspectRatio;

  if (nextMode === 'yearly') {
    const savedMonthlyLayers = state.months.map((m) => m.layers);
    const mTitle = activeMonth.layers.find((l) => l.kind === 'monthTitle');
    const mGrid = activeMonth.layers.find((l) => l.kind === 'calendarGrid');
    const mYear = activeMonth.layers.find((l) => l.kind === 'yearLabel');
    const mMini = activeMonth.layers.find((l) => l.kind === 'miniCalendar');

    const baseYearly =
      state.savedYearlyLayers && state.savedYearlyLayers.length > 0
        ? applyMonthlyFontsToYearly(
            reflowLayersForAspectRatio(state.savedYearlyLayers, activeMonth.theme, w, h),
            activeMonth.layers
          )
        : createYearlyDefaultLayers(activeMonth.theme, w, h, {
            titleFontFamily: mTitle?.fontFamily || 'Dela Gothic One',
            titleFontWeight: mTitle?.fontWeight ?? 400,
            bodyFontFamily: mGrid?.fontFamily || mMini?.fontFamily || mYear?.fontFamily || 'Chakra Petch',
            bodyFontWeight: mGrid?.fontWeight ?? 600,
            subtitleFontFamily: mYear?.fontFamily || mGrid?.fontFamily || 'Chakra Petch',
            subtitleFontWeight: mYear?.fontWeight ?? 700,
          });

    const nextMonths = state.months.map((m) => ({
      ...m,
      layers: resolveLayersThemeColors(baseYearly, m.theme),
    }));

    return {
      ...state,
      calendarMode: 'yearly',
      savedMonthlyLayers,
      savedYearlyLayers: baseYearly,
      months: nextMonths,
    };
  }

  // Returning to 'monthly'
  const savedYearlyLayers = activeMonth.layers;
  const restoredMonthly = state.savedMonthlyLayers;
  const nextMonths = state.months.map((m, idx) => {
    const rawLayers =
      restoredMonthly && restoredMonthly[idx] && restoredMonthly[idx].length > 0
        ? reflowLayersForAspectRatio(restoredMonthly[idx], m.theme, w, h)
        : createDefaultLayers(m.theme, w, h);
    const syncedFonts = applyYearlyFontsToMonthly(rawLayers, savedYearlyLayers);
    return {
      ...m,
      layers: resolveLayersThemeColors(syncedFonts, m.theme),
    };
  });

  return {
    ...state,
    calendarMode: 'monthly',
    savedYearlyLayers,
    months: nextMonths,
  };
}

/**
 * Computes the collective bounding box of a set of layers (% coordinates).
 */
export function getGroupBounds(layers: CanvasLayer[]): BoundingBox | null {
  if (layers.length === 0) return null;
  const minX = Math.min(...layers.map((l) => l.x));
  const minY = Math.min(...layers.map((l) => l.y));
  const maxX = Math.max(...layers.map((l) => l.x + l.width));
  const maxY = Math.max(...layers.map((l) => l.y + l.height));
  return {
    x: Math.round(minX * 100) / 100,
    y: Math.round(minY * 100) / 100,
    width: Math.round(Math.max(1, maxX - minX) * 100) / 100,
    height: Math.round(Math.max(1, maxY - minY) * 100) / 100,
  };
}

/**
 * Scales & repositions a multi-selected group of unlocked layers proportionally
 * from `initialBounds` to `newBounds`.
 */
export function resizeGroupLayers(
  initialLayers: CanvasLayer[],
  selectedIds: string[],
  initialBounds: BoundingBox,
  newBounds: BoundingBox
): CanvasLayer[] {
  const selectedSet = new Set(selectedIds);
  const scaleX = newBounds.width / Math.max(0.01, initialBounds.width);
  const scaleY = newBounds.height / Math.max(0.01, initialBounds.height);

  return initialLayers.map((l) => {
    if (!selectedSet.has(l.id) || l.locked) return l;
    const nx = newBounds.x + (l.x - initialBounds.x) * scaleX;
    const ny = newBounds.y + (l.y - initialBounds.y) * scaleY;
    const nw = Math.max(1, l.width * scaleX);
    const nh = Math.max(1, l.height * scaleY);
    return {
      ...l,
      x: Math.round(nx * 100) / 100,
      y: Math.round(ny * 100) / 100,
      width: Math.round(nw * 100) / 100,
      height: Math.round(nh * 100) / 100,
    };
  });
}

function normalizeDegrees(deg: number): number {
  let d = Math.round(deg);
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/**
 * Rotates a multi-selected group of unlocked layers collectively around the group's
 * center, correcting for canvas aspect ratio so orbits remain circular.
 */
export function rotateGroupLayers(
  initialLayers: CanvasLayer[],
  selectedIds: string[],
  groupCenterPct: { x: number; y: number },
  deltaDeg: number,
  canvasAspect: number = 1
): CanvasLayer[] {
  const selectedSet = new Set(selectedIds);
  const rad = (deltaDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const aspect = Math.max(0.1, canvasAspect);
  const gcX = groupCenterPct.x * aspect;
  const gcY = groupCenterPct.y;

  return initialLayers.map((l) => {
    if (!selectedSet.has(l.id) || l.locked) return l;
    const lcX = (l.x + l.width / 2) * aspect;
    const lcY = l.y + l.height / 2;
    const ox = lcX - gcX;
    const oy = lcY - gcY;
    const rx = ox * cos - oy * sin;
    const ry = ox * sin + oy * cos;
    const nextCenterX = (gcX + rx) / aspect;
    const nextCenterY = gcY + ry;

    return {
      ...l,
      x: Math.round((nextCenterX - l.width / 2) * 100) / 100,
      y: Math.round((nextCenterY - l.height / 2) * 100) / 100,
      rotation: normalizeDegrees(l.rotation + deltaDeg),
    };
  });
}

/**
 * Automatically adjusts all layers to fit harmoniously into a new aspect ratio
 * while preserving user fonts, colors, custom texts, visibility, and z-order.
 */
export function reflowLayersForAspectRatio(
  layers: CanvasLayer[],
  theme: MonthTheme,
  newRatioW: number,
  newRatioH: number
): CanvasLayer[] {
  const isYearly = layers.some((l) => l.kind === 'yearlyGrid');
  const template = isYearly
    ? createYearlyDefaultLayers(theme, newRatioW, newRatioH)
    : createDefaultLayers(theme, newRatioW, newRatioH);
  const byId = new Map<string, CanvasLayer>();
  const byKind = new Map<LayerKind, CanvasLayer>();
  template.forEach((t) => {
    byId.set(t.id, t);
    byKind.set(t.kind, t);
  });

  return layers.map((layer) => {
    const matched = byId.get(layer.id) || byKind.get(layer.kind);
    if (matched) {
      return {
        ...layer,
        x: matched.x,
        y: matched.y,
        width: matched.width,
        height: matched.height,
        rotation: 0,
        textAlign:
          layer.kind === 'yearLabel' && (isYearly || newRatioW / newRatioH >= 1.6)
            ? matched.textAlign
            : layer.textAlign,
      };
    }

    const clampedW = Math.min(92, Math.max(4, layer.width));
    const clampedH = Math.min(90, Math.max(2, layer.height));
    const clampedX = Math.min(100 - clampedW, Math.max(0, layer.x));
    const clampedY = Math.min(94 - clampedH, Math.max(0, layer.y));
    return {
      ...layer,
      x: Math.round(clampedX * 100) / 100,
      y: Math.round(clampedY * 100) / 100,
      width: Math.round(clampedW * 100) / 100,
      height: Math.round(clampedH * 100) / 100,
    };
  });
}

export function alignLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  mode: AlignMode,
  target: 'canvas' | 'selection'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (selected.length === 0) return layers;

  const useCanvas = target === 'canvas' || selected.length < 2;

  const bounds = useCanvas
    ? { minX: 0, maxX: 100, minY: 0, maxY: 100 }
    : {
        minX: Math.min(...selected.map((l) => l.x)),
        maxX: Math.max(...selected.map((l) => l.x + l.width)),
        minY: Math.min(...selected.map((l) => l.y)),
        maxY: Math.max(...selected.map((l) => l.y + l.height)),
      };

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  const selectedSet = new Set(selected.map((l) => l.id));

  return layers.map((layer) => {
    if (!selectedSet.has(layer.id)) return layer;
    let nextX = layer.x;
    let nextY = layer.y;

    switch (mode) {
      case 'left':
        nextX = bounds.minX;
        break;
      case 'centerX':
        nextX = centerX - layer.width / 2;
        break;
      case 'right':
        nextX = bounds.maxX - layer.width;
        break;
      case 'top':
        nextY = bounds.minY;
        break;
      case 'centerY':
        nextY = centerY - layer.height / 2;
        break;
      case 'bottom':
        nextY = bounds.maxY - layer.height;
        break;
    }

    return {
      ...layer,
      x: Math.round(nextX * 100) / 100,
      y: Math.round(nextY * 100) / 100,
    };
  });
}

export function distributeLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  axis: DistributeAxis,
  target: 'selection' | 'canvas' = 'selection'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (target === 'selection' && selected.length < 3) return layers;
  if (target === 'canvas' && selected.length < 1) return layers;

  const sorted = [...selected].sort((a, b) =>
    axis === 'horizontal' ? a.x - b.x : a.y - b.y
  );

  const sumSizes = sorted.reduce(
    (sum, l) => sum + (axis === 'horizontal' ? l.width : l.height),
    0
  );

  const updatedPositions = new Map<string, number>();

  if (target === 'canvas') {
    const startBound = 3.5;
    const endBound = axis === 'horizontal' ? 96.5 : 94.0;
    const availableSpace = Math.max(0, endBound - startBound - sumSizes);
    const gap = availableSpace / (sorted.length + 1);

    let cursor = startBound + gap;
    for (const item of sorted) {
      updatedPositions.set(item.id, Math.round(cursor * 100) / 100);
      cursor += (axis === 'horizontal' ? item.width : item.height) + gap;
    }
  } else {
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan =
      axis === 'horizontal'
        ? last.x + last.width - first.x
        : last.y + last.height - first.y;

    const gap = (totalSpan - sumSizes) / (sorted.length - 1);
    let cursor = axis === 'horizontal' ? first.x : first.y;

    for (const item of sorted) {
      updatedPositions.set(item.id, Math.round(cursor * 100) / 100);
      cursor += (axis === 'horizontal' ? item.width : item.height) + gap;
    }
  }

  return layers.map((layer) => {
    const pos = updatedPositions.get(layer.id);
    if (pos === undefined) return layer;
    return axis === 'horizontal' ? { ...layer, x: pos } : { ...layer, y: pos };
  });
}

/**
 * Centers single or multi-layer group selections accurately on the canvas.
 */
export function centerLayersOnCanvas(
  layers: CanvasLayer[],
  selectedIds: string[],
  axis: 'both' | 'horizontal' | 'vertical' = 'both'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (selected.length === 0) return layers;

  const selSet = new Set(selected.map((l) => l.id));

  if (selected.length === 1) {
    const target = selected[0];
    const targetX = (100 - target.width) / 2;
    const targetY = (100 - target.height) / 2;
    return layers.map((l) => {
      if (l.id !== target.id) return l;
      return {
        ...l,
        x: axis === 'vertical' ? l.x : Math.round(targetX * 100) / 100,
        y: axis === 'horizontal' ? l.y : Math.round(targetY * 100) / 100,
      };
    });
  }

  const minX = Math.min(...selected.map((l) => l.x));
  const maxX = Math.max(...selected.map((l) => l.x + l.width));
  const minY = Math.min(...selected.map((l) => l.y));
  const maxY = Math.max(...selected.map((l) => l.y + l.height));
  const groupW = maxX - minX;
  const groupH = maxY - minY;

  const targetGroupX = (100 - groupW) / 2;
  const targetGroupY = (100 - groupH) / 2;
  const deltaX = targetGroupX - minX;
  const deltaY = targetGroupY - minY;

  return layers.map((l) => {
    if (!selSet.has(l.id)) return l;
    return {
      ...l,
      x: axis === 'vertical' ? l.x : Math.round((l.x + deltaX) * 100) / 100,
      y: axis === 'horizontal' ? l.y : Math.round((l.y + deltaY) * 100) / 100,
    };
  });
}

/**
 * Flips single or multi-layer selection horizontally or vertically.
 */
export function flipSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  direction: 'horizontal' | 'vertical'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (selected.length === 0) return layers;

  const selSet = new Set(selected.map((l) => l.id));

  if (selected.length === 1) {
    return layers.map((l) => {
      if (!selSet.has(l.id)) return l;
      return direction === 'horizontal'
        ? { ...l, flipX: !l.flipX }
        : { ...l, flipY: !l.flipY };
    });
  }

  const minX = Math.min(...selected.map((l) => l.x));
  const maxX = Math.max(...selected.map((l) => l.x + l.width));
  const minY = Math.min(...selected.map((l) => l.y));
  const maxY = Math.max(...selected.map((l) => l.y + l.height));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  return layers.map((l) => {
    if (!selSet.has(l.id)) return l;
    if (direction === 'horizontal') {
      const layerCenterX = l.x + l.width / 2;
      const mirroredCenterX = centerX - (layerCenterX - centerX);
      const newX = mirroredCenterX - l.width / 2;
      return {
        ...l,
        x: Math.round(newX * 100) / 100,
        flipX: !l.flipX,
      };
    } else {
      const layerCenterY = l.y + l.height / 2;
      const mirroredCenterY = centerY - (layerCenterY - centerY);
      const newY = mirroredCenterY - l.height / 2;
      return {
        ...l,
        y: Math.round(newY * 100) / 100,
        flipY: !l.flipY,
      };
    }
  });
}

export function reorderLayer(
  layers: CanvasLayer[],
  layerId: string,
  direction: 'up' | 'down' | 'top' | 'bottom'
): CanvasLayer[] {
  const sorted = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((l) => l.id === layerId);
  if (idx === -1) return layers;

  let targetIdx = idx;
  if (direction === 'up') targetIdx = Math.min(sorted.length - 1, idx + 1);
  if (direction === 'down') targetIdx = Math.max(0, idx - 1);
  if (direction === 'top') targetIdx = sorted.length - 1;
  if (direction === 'bottom') targetIdx = 0;

  if (targetIdx === idx) return layers;

  const [moved] = sorted.splice(idx, 1);
  sorted.splice(targetIdx, 0, moved);

  const newZ = new Map<string, number>();
  sorted.forEach((l, i) => newZ.set(l.id, i + 1));

  return layers.map((l) => ({
    ...l,
    zIndex: newZ.get(l.id) ?? l.zIndex,
  }));
}

export function computeSnapPosition(
  rawX: number,
  rawY: number,
  width: number,
  height: number,
  otherLayers: CanvasLayer[],
  thresholdPct: number = 1.1
): { x: number; y: number; guides: SnapGuide[] } {
  interface SnapTarget {
    pos: number;
    kind: SnapGuide['kind'];
    label?: string;
    otherStart?: number;
    otherEnd?: number;
  }

  const xTargets: SnapTarget[] = [
    { pos: 0, kind: 'margin', label: 'Left Edge', otherStart: 0, otherEnd: 100 },
    { pos: 3.4, kind: 'margin', label: 'Safe Margin', otherStart: 0, otherEnd: 100 },
    { pos: 50, kind: 'center', label: 'Canvas Center', otherStart: 0, otherEnd: 100 },
    { pos: 96.6, kind: 'margin', label: 'Safe Margin', otherStart: 0, otherEnd: 100 },
    { pos: 100, kind: 'margin', label: 'Right Edge', otherStart: 0, otherEnd: 100 },
  ];
  const yTargets: SnapTarget[] = [
    { pos: 0, kind: 'margin', label: 'Top Edge', otherStart: 0, otherEnd: 100 },
    { pos: 3.4, kind: 'margin', label: 'Safe Margin', otherStart: 0, otherEnd: 100 },
    { pos: 50, kind: 'center', label: 'Canvas Center', otherStart: 0, otherEnd: 100 },
    { pos: 95, kind: 'margin', label: 'Footer Margin', otherStart: 0, otherEnd: 100 },
    { pos: 100, kind: 'margin', label: 'Bottom Edge', otherStart: 0, otherEnd: 100 },
  ];

  const visibleOthers = otherLayers.filter((o) => o.visible);

  for (const other of visibleOthers) {
    xTargets.push(
      {
        pos: other.x,
        kind: 'edge',
        label: `Left · ${other.name}`,
        otherStart: other.y,
        otherEnd: other.y + other.height,
      },
      {
        pos: other.x + other.width / 2,
        kind: 'center',
        label: `Center · ${other.name}`,
        otherStart: other.y,
        otherEnd: other.y + other.height,
      },
      {
        pos: other.x + other.width,
        kind: 'edge',
        label: `Right · ${other.name}`,
        otherStart: other.y,
        otherEnd: other.y + other.height,
      }
    );
    yTargets.push(
      {
        pos: other.y,
        kind: 'edge',
        label: `Top · ${other.name}`,
        otherStart: other.x,
        otherEnd: other.x + other.width,
      },
      {
        pos: other.y + other.height / 2,
        kind: 'center',
        label: `Center · ${other.name}`,
        otherStart: other.x,
        otherEnd: other.x + other.width,
      },
      {
        pos: other.y + other.height,
        kind: 'edge',
        label: `Bottom · ${other.name}`,
        otherStart: other.x,
        otherEnd: other.x + other.width,
      }
    );
  }

  // Equal horizontal/vertical spacing between pairs of visible sibling layers
  const spacingXTolerances: { x: number; gap: number; midY: number; g1Start: number; g1End: number; g2Start: number; g2End: number }[] = [];
  const spacingYTolerances: { y: number; gap: number; midX: number; g1Start: number; g1End: number; g2Start: number; g2End: number }[] = [];

  if (visibleOthers.length >= 2) {
    const byX = [...visibleOthers].sort((a, b) => a.x - b.x);
    for (let i = 0; i < byX.length - 1; i++) {
      const left = byX[i];
      const right = byX[i + 1];
      const betweenSpace = right.x - (left.x + left.width);
      if (betweenSpace > width + 1) {
        // Equal gap on both sides when placed between left and right
        const equalGap = (betweenSpace - width) / 2;
        const candidateX = left.x + left.width + equalGap;
        const midY =
          (Math.max(left.y, right.y, rawY) +
            Math.min(left.y + left.height, right.y + right.height, rawY + height)) /
          2;
        spacingXTolerances.push({
          x: candidateX,
          gap: equalGap,
          midY: Number.isFinite(midY) ? midY : rawY + height / 2,
          g1Start: left.x + left.width,
          g1End: candidateX,
          g2Start: candidateX + width,
          g2End: right.x,
        });
      }
    }

    const byY = [...visibleOthers].sort((a, b) => a.y - b.y);
    for (let i = 0; i < byY.length - 1; i++) {
      const top = byY[i];
      const bottom = byY[i + 1];
      const betweenSpace = bottom.y - (top.y + top.height);
      if (betweenSpace > height + 1) {
        const equalGap = (betweenSpace - height) / 2;
        const candidateY = top.y + top.height + equalGap;
        const midX =
          (Math.max(top.x, bottom.x, rawX) +
            Math.min(top.x + top.width, bottom.x + bottom.width, rawX + width)) /
          2;
        spacingYTolerances.push({
          y: candidateY,
          gap: equalGap,
          midX: Number.isFinite(midX) ? midX : rawX + width / 2,
          g1Start: top.y + top.height,
          g1End: candidateY,
          g2Start: candidateY + height,
          g2End: bottom.y,
        });
      }
    }
  }

  let bestX = rawX;
  let bestDx = thresholdPct;
  let snappedX = false;

  const boxXPoints = [
    { offset: 0, val: rawX },
    { offset: width / 2, val: rawX + width / 2 },
    { offset: width, val: rawX + width },
  ];

  for (const pt of boxXPoints) {
    for (const t of xTargets) {
      const diff = Math.abs(pt.val - t.pos);
      if (diff < bestDx) {
        bestDx = diff;
        bestX = t.pos - pt.offset;
        snappedX = true;
      }
    }
  }

  let matchedSpacingX: (typeof spacingXTolerances)[number] | null = null;
  for (const sp of spacingXTolerances) {
    const diff = Math.abs(rawX - sp.x);
    if (diff < bestDx) {
      bestDx = diff;
      bestX = sp.x;
      snappedX = true;
      matchedSpacingX = sp;
    }
  }

  let bestY = rawY;
  let bestDy = thresholdPct;
  let snappedY = false;

  const boxYPoints = [
    { offset: 0, val: rawY },
    { offset: height / 2, val: rawY + height / 2 },
    { offset: height, val: rawY + height },
  ];

  for (const pt of boxYPoints) {
    for (const t of yTargets) {
      const diff = Math.abs(pt.val - t.pos);
      if (diff < bestDy) {
        bestDy = diff;
        bestY = t.pos - pt.offset;
        snappedY = true;
      }
    }
  }

  let matchedSpacingY: (typeof spacingYTolerances)[number] | null = null;
  for (const sp of spacingYTolerances) {
    const diff = Math.abs(rawY - sp.y);
    if (diff < bestDy) {
      bestDy = diff;
      bestY = sp.y;
      snappedY = true;
      matchedSpacingY = sp;
    }
  }

  const finalX = Math.round(bestX * 100) / 100;
  const finalY = Math.round(bestY * 100) / 100;
  const guides: SnapGuide[] = [];
  const matchEps = 0.08;

  if (snappedX) {
    const finalXPoints = [finalX, finalX + width / 2, finalX + width];
    const seenPositions = new Set<string>();
    for (const t of xTargets) {
      if (finalXPoints.some((p) => Math.abs(p - t.pos) <= matchEps)) {
        const key = `${t.kind}:${t.pos.toFixed(2)}`;
        if (seenPositions.has(key)) continue;
        seenPositions.add(key);
        guides.push({
          axis: 'x',
          position: t.pos,
          kind: t.kind,
          label: t.label,
          spanStart:
            t.otherStart !== undefined
              ? Math.min(finalY, t.otherStart)
              : undefined,
          spanEnd:
            t.otherEnd !== undefined
              ? Math.max(finalY + height, t.otherEnd)
              : undefined,
        });
      }
    }
    if (matchedSpacingX && Math.abs(finalX - matchedSpacingX.x) <= matchEps) {
      const gapStr = `${matchedSpacingX.gap.toFixed(1)}%`;
      guides.push({
        axis: 'y',
        position: Math.max(2, Math.min(98, matchedSpacingX.midY)),
        kind: 'spacing',
        label: gapStr,
        spanStart: matchedSpacingX.g1Start,
        spanEnd: matchedSpacingX.g1End,
      });
      guides.push({
        axis: 'y',
        position: Math.max(2, Math.min(98, matchedSpacingX.midY)),
        kind: 'spacing',
        label: gapStr,
        spanStart: matchedSpacingX.g2Start,
        spanEnd: matchedSpacingX.g2End,
      });
    }
  }

  if (snappedY) {
    const finalYPoints = [finalY, finalY + height / 2, finalY + height];
    const seenPositions = new Set<string>();
    for (const t of yTargets) {
      if (finalYPoints.some((p) => Math.abs(p - t.pos) <= matchEps)) {
        const key = `${t.kind}:${t.pos.toFixed(2)}`;
        if (seenPositions.has(key)) continue;
        seenPositions.add(key);
        guides.push({
          axis: 'y',
          position: t.pos,
          kind: t.kind,
          label: t.label,
          spanStart:
            t.otherStart !== undefined
              ? Math.min(finalX, t.otherStart)
              : undefined,
          spanEnd:
            t.otherEnd !== undefined
              ? Math.max(finalX + width, t.otherEnd)
              : undefined,
        });
      }
    }
    if (matchedSpacingY && Math.abs(finalY - matchedSpacingY.y) <= matchEps) {
      const gapStr = `${matchedSpacingY.gap.toFixed(1)}%`;
      guides.push({
        axis: 'x',
        position: Math.max(2, Math.min(98, matchedSpacingY.midX)),
        kind: 'spacing',
        label: gapStr,
        spanStart: matchedSpacingY.g1Start,
        spanEnd: matchedSpacingY.g1End,
      });
      guides.push({
        axis: 'x',
        position: Math.max(2, Math.min(98, matchedSpacingY.midX)),
        kind: 'spacing',
        label: gapStr,
        spanStart: matchedSpacingY.g2Start,
        spanEnd: matchedSpacingY.g2End,
      });
    }
  }

  return {
    x: finalX,
    y: finalY,
    guides,
  };
}

/**
 * Snaps active resize edges against sibling layers and canvas guides.
 */
export function computeSnapResize(
  box: BoundingBox,
  handle: string,
  otherLayers: CanvasLayer[],
  thresholdPct: number = 1.0
): { box: BoundingBox; guides: SnapGuide[] } {
  const xTargets: { pos: number; kind: SnapGuide['kind']; label?: string }[] = [
    { pos: 0, kind: 'margin', label: 'Left Edge' },
    { pos: 3.4, kind: 'margin', label: 'Safe Margin' },
    { pos: 50, kind: 'center', label: 'Canvas Center' },
    { pos: 96.6, kind: 'margin', label: 'Safe Margin' },
    { pos: 100, kind: 'margin', label: 'Right Edge' },
  ];
  const yTargets: { pos: number; kind: SnapGuide['kind']; label?: string }[] = [
    { pos: 0, kind: 'margin', label: 'Top Edge' },
    { pos: 3.4, kind: 'margin', label: 'Safe Margin' },
    { pos: 50, kind: 'center', label: 'Canvas Center' },
    { pos: 95, kind: 'margin', label: 'Footer Margin' },
    { pos: 100, kind: 'margin', label: 'Bottom Edge' },
  ];

  for (const other of otherLayers) {
    if (!other.visible) continue;
    xTargets.push(
      { pos: other.x, kind: 'edge', label: `Left · ${other.name}` },
      { pos: other.x + other.width / 2, kind: 'center', label: `Center · ${other.name}` },
      { pos: other.x + other.width, kind: 'edge', label: `Right · ${other.name}` }
    );
    yTargets.push(
      { pos: other.y, kind: 'edge', label: `Top · ${other.name}` },
      { pos: other.y + other.height / 2, kind: 'center', label: `Center · ${other.name}` },
      { pos: other.y + other.height, kind: 'edge', label: `Bottom · ${other.name}` }
    );
  }

  let { x, y, width, height } = box;
  const guides: SnapGuide[] = [];
  const minSize = 2;

  if (handle.includes('e')) {
    const rightEdge = x + width;
    let bestDiff = thresholdPct;
    let bestTarget: (typeof xTargets)[number] | null = null;
    for (const t of xTargets) {
      const diff = Math.abs(rightEdge - t.pos);
      if (diff < bestDiff && t.pos - x >= minSize) {
        bestDiff = diff;
        bestTarget = t;
      }
    }
    if (bestTarget) {
      width = bestTarget.pos - x;
      guides.push({ axis: 'x', position: bestTarget.pos, kind: bestTarget.kind, label: bestTarget.label });
    }
  } else if (handle.includes('w')) {
    const rightFixed = x + width;
    let bestDiff = thresholdPct;
    let bestTarget: (typeof xTargets)[number] | null = null;
    for (const t of xTargets) {
      const diff = Math.abs(x - t.pos);
      if (diff < bestDiff && rightFixed - t.pos >= minSize) {
        bestDiff = diff;
        bestTarget = t;
      }
    }
    if (bestTarget) {
      x = bestTarget.pos;
      width = rightFixed - x;
      guides.push({ axis: 'x', position: bestTarget.pos, kind: bestTarget.kind, label: bestTarget.label });
    }
  }

  if (handle.includes('s')) {
    const bottomEdge = y + height;
    let bestDiff = thresholdPct;
    let bestTarget: (typeof yTargets)[number] | null = null;
    for (const t of yTargets) {
      const diff = Math.abs(bottomEdge - t.pos);
      if (diff < bestDiff && t.pos - y >= minSize) {
        bestDiff = diff;
        bestTarget = t;
      }
    }
    if (bestTarget) {
      height = bestTarget.pos - y;
      guides.push({ axis: 'y', position: bestTarget.pos, kind: bestTarget.kind, label: bestTarget.label });
    }
  } else if (handle.includes('n')) {
    const bottomFixed = y + height;
    let bestDiff = thresholdPct;
    let bestTarget: (typeof yTargets)[number] | null = null;
    for (const t of yTargets) {
      const diff = Math.abs(y - t.pos);
      if (diff < bestDiff && bottomFixed - t.pos >= minSize) {
        bestDiff = diff;
        bestTarget = t;
      }
    }
    if (bestTarget) {
      y = bestTarget.pos;
      height = bottomFixed - y;
      guides.push({ axis: 'y', position: bestTarget.pos, kind: bestTarget.kind, label: bestTarget.label });
    }
  }

  return {
    box: {
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      width: Math.round(width * 100) / 100,
      height: Math.round(height * 100) / 100,
    },
    guides,
  };
}

/**
 * Toggles visibility of calendarGrid / yearlyGrid layers (used by 'G' shortcut).
 */
export function toggleGridVisibility(layers: CanvasLayer[]): CanvasLayer[] {
  const grids = layers.filter(
    (l) => l.kind === 'calendarGrid' || l.kind === 'yearlyGrid'
  );
  if (grids.length === 0) return layers;
  const anyVisible = grids.some((l) => l.visible);
  return layers.map((l) =>
    l.kind === 'calendarGrid' || l.kind === 'yearlyGrid'
      ? { ...l, visible: !anyVisible }
      : l
  );
}

/**
 * Toggles lock state on all currently selected layers (used by 'L' shortcut).
 */
export function toggleLayersLock(
  layers: CanvasLayer[],
  selectedIds: string[]
): CanvasLayer[] {
  if (selectedIds.length === 0) return layers;
  const selSet = new Set(selectedIds);
  const selected = layers.filter((l) => selSet.has(l.id));
  if (selected.length === 0) return layers;
  const anyUnlocked = selected.some((l) => !l.locked);
  return layers.map((l) =>
    selSet.has(l.id) ? { ...l, locked: anyUnlocked } : l
  );
}

/**
 * Explicitly locks or unlocks every layer in the composition.
 */
export function setAllLayersLock(
  layers: CanvasLayer[],
  locked: boolean
): CanvasLayer[] {
  if (layers.length === 0) return layers;
  if (layers.every((l) => l.locked === locked)) return layers;
  return layers.map((l) => (l.locked === locked ? l : { ...l, locked }));
}

/**
 * Cycles horizontal ('centerX' -> 'left' -> 'right') or vertical ('centerY' -> 'top' -> 'bottom')
 * alignment for selected unlocked layers (used by 'H' and 'V' shortcuts).
 */
export function cycleAlignSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  axis: 'horizontal' | 'vertical',
  target: 'canvas' | 'selection'
): { layers: CanvasLayer[]; mode: AlignMode } {
  const unlockedSelected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (unlockedSelected.length === 0) {
    return {
      layers,
      mode: axis === 'horizontal' ? 'centerX' : 'centerY',
    };
  }

  const useCanvas = target === 'canvas' || unlockedSelected.length < 2;
  const bounds = useCanvas
    ? { minX: 0, maxX: 100, minY: 0, maxY: 100 }
    : {
        minX: Math.min(...unlockedSelected.map((l) => l.x)),
        maxX: Math.max(...unlockedSelected.map((l) => l.x + l.width)),
        minY: Math.min(...unlockedSelected.map((l) => l.y)),
        maxY: Math.max(...unlockedSelected.map((l) => l.y + l.height)),
      };

  const eps = 0.25;
  let nextMode: AlignMode;

  if (axis === 'horizontal') {
    const cx = (bounds.minX + bounds.maxX) / 2;
    const isCenter = unlockedSelected.every(
      (l) => Math.abs(l.x + l.width / 2 - cx) < eps
    );
    const isLeft = unlockedSelected.every((l) => Math.abs(l.x - bounds.minX) < eps);
    if (isCenter) nextMode = 'left';
    else if (isLeft) nextMode = 'right';
    else nextMode = 'centerX';
  } else {
    const cy = (bounds.minY + bounds.maxY) / 2;
    const isCenter = unlockedSelected.every(
      (l) => Math.abs(l.y + l.height / 2 - cy) < eps
    );
    const isTop = unlockedSelected.every((l) => Math.abs(l.y - bounds.minY) < eps);
    if (isCenter) nextMode = 'top';
    else if (isTop) nextMode = 'bottom';
    else nextMode = 'centerY';
  }

  return {
    layers: alignLayers(layers, selectedIds, nextMode, target),
    mode: nextMode,
  };
}

/**
 * Assigns a shared groupId to multiple selected layers.
 */
export function groupSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[]
): { layers: CanvasLayer[]; groupId: string | null } {
  if (selectedIds.length < 2) return { layers, groupId: null };
  const gid = nextLayerId('group');
  const selSet = new Set(selectedIds);
  return {
    layers: layers.map((l) => (selSet.has(l.id) ? { ...l, groupId: gid } : l)),
    groupId: gid,
  };
}

/**
 * Removes groupId from any layers in the current selection.
 */
export function ungroupSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[]
): CanvasLayer[] {
  const selSet = new Set(selectedIds);
  const touchedGroups = new Set(
    layers.filter((l) => selSet.has(l.id) && l.groupId).map((l) => l.groupId!)
  );
  if (touchedGroups.size === 0) return layers;
  return layers.map((l) =>
    l.groupId && touchedGroups.has(l.groupId) ? { ...l, groupId: undefined } : l
  );
}

/**
 * Expands a single clicked layer ID to include all sibling layers sharing the same groupId.
 */
export function expandGroupSelection(
  layers: CanvasLayer[],
  clickedId: string
): string[] {
  const target = layers.find((l) => l.id === clickedId);
  if (!target || !target.groupId) return [clickedId];
  return layers.filter((l) => l.groupId === target.groupId).map((l) => l.id);
}

/**
 * Batch renames selected layers with a shared prefix, suffix, and optional sequential index.
 */
export function batchRenameLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  prefix: string,
  suffix: string,
  appendNumber: boolean = false
): CanvasLayer[] {
  if (selectedIds.length === 0) return layers;
  const selSet = new Set(selectedIds);
  const cleanPrefix = prefix;
  const cleanSuffix = suffix;
  if (!cleanPrefix && !cleanSuffix && !appendNumber) return layers;

  let counter = 1;
  return layers.map((l) => {
    if (!selSet.has(l.id)) return l;
    const numStr = appendNumber ? ` ${counter++}` : '';
    const nextName = `${cleanPrefix}${l.name}${cleanSuffix}${numStr}`.trim();
    return {
      ...l,
      name: nextName || l.name,
    };
  });
}


