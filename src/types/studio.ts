export type LayerKind =
  | 'monthTitle'
  | 'yearLabel'
  | 'miniCalendar'
  | 'weekdayHeader'
  | 'calendarGrid'
  | 'yearlyGrid'
  | 'text'
  | 'shape'
  | 'image'
  | 'sticker';

export type CalendarMode = 'monthly' | 'yearly';

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion';

export type ColorRole = 'title' | 'ink' | 'accent' | 'custom';

export type WeekdayFormat = 'short' | 'letter' | 'full';
export type CalendarLanguage =
  | 'en'
  | 'ja'
  | 'ru'
  | 'ko'
  | 'zh'
  | 'th'
  | 'id'
  | 'hi'
  | 'tr'
  | 'es'
  | 'fr'
  | 'de'
  | 'it'
  | 'pt'
  | 'ar'
  | 'el'
  | 'he'
  | 'vi'
  | 'bn'
  | 'uk';
export type HolidayPreset = 'us' | 'none';
export type WeekStart = 0 | 1; // 0 = Sunday, 1 = Monday

export interface CanvasLayer {
  id: string;
  kind: LayerKind;
  name: string;
  groupId?: string;
  x: number; // % of canvas width (0-100)
  y: number; // % of canvas height (0-100)
  width: number; // % of canvas width (1-100)
  height: number; // % of canvas height (1-100)
  rotation: number; // degrees (-180..180)
  zIndex: number;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;

  // Drop Shadow controls
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number; // px relative to 1000px base
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowOpacity?: number;

  // Color (per-month when bound to palette role)
  colorRole: ColorRole;
  color: string;

  // Typography (systemic across all 12 months)
  fontFamily: string;
  fontWeight: number;
  fontSizeScale: number; // 0.3..3.0 multiplier
  letterSpacing: number; // in em (-0.1..0.5)
  lineHeight: number; // 0.6..2.2
  textAlign: 'left' | 'center' | 'right';
  textTransform: 'none' | 'uppercase' | 'lowercase';

  // Text / Title / Year
  customText?: string;
  autoFitWidth?: boolean;
  textBgColor?: string;
  textBgOpacity?: number;
  textPadding?: number;

  // Calendar Grid options
  borderWidth?: number; // px relative to 1000px base width
  borderRadius?: number;
  cellPadding?: number;
  showMoons?: boolean;
  moonStyle?: 'filled' | 'outline';
  dayNumberSize?: number; // multiplier 0.5..2.0
  noteTextSize?: number; // multiplier 0.5..2.0
  weekendTint?: boolean;
  weekendTintColor?: string;
  cellFillColor?: string;
  cellFillOpacity?: number;

  // Single-page 12-Month Yearly Grid options (no planner boxes)
  yearlyColumns?: 'auto' | 2 | 3 | 4 | 6;
  yearlyHeaderStyle?: 'minimal' | 'rule' | 'underline';
  yearlyShowSpecialDots?: boolean;
  yearlyMonthTitleColor?: string;
  yearlyMonthTitleFontFamily?: string;
  yearlyMonthTitleFontWeight?: number;

  // Mini Calendar options
  miniMonthOffset?: number; // +1 next month, -1 prev month
  showMiniHeader?: boolean;

  // Shape options
  shapeType?: 'rect' | 'circle' | 'line';
  fillColor?: string;
  fillOpacity?: number;
  strokeColor?: string;
  strokeWidth?: number;
  cornerRadius?: number;

  // Image layer options
  imageUrl?: string;
  imageFit?: 'cover' | 'contain';
  cornerRadiusImg?: number;

  // Sticker layer options
  stickerId?: string;

  // Transform Flipping
  flipX?: boolean;
  flipY?: boolean;
}

export interface MonthTheme {
  bg: string;
  title: string;
  ink: string;
  accent: string;
}

export interface BackgroundConfig {
  color: string;
  imageUrl?: string;
  imageFit: 'cover' | 'contain' | 'fill' | 'tile';
  imageOpacity: number; // 0..1
  imageBlur: number; // 0..24
  imageScale: number; // 0.5..3
  imageOffsetX: number; // -50..50
  imageOffsetY: number; // -50..50
  overlayColor: string;
  overlayOpacity: number; // 0..0.95
}

export interface AspectRatio {
  id: string;
  label: string;
  w: number;
  h: number;
  category: 'Classic' | 'Poster' | 'Square & Tall' | 'Wide' | 'Custom';
}

export interface PrintDimensions {
  wRatio: number;
  hRatio: number;
  widthIn: number;
  heightIn: number;
  widthCm: number;
  heightCm: number;
  widthPx: number;
  heightPx: number;
  dpi: number;
}

export type PaletteCategory =
  | 'All'
  | 'Original 12 Months'
  | 'Retro Vintage'
  | 'Dark Modern'
  | 'Botanical'
  | 'Editorial & Minimal';

export interface ColorPalettePreset {
  id: string;
  name: string;
  category: Exclude<PaletteCategory, 'All'>;
  description: string;
  months: MonthTheme[]; // Always length 12
}

export interface MonthData {
  theme: MonthTheme;
  background: BackgroundConfig;
  layers: CanvasLayer[];
}

export interface CustomSpecialDay {
  id: string;
  month: number; // 0..11
  day: number; // 1..31
  title: string;
  emoji?: string; // optional emoji or short symbol
  color?: string; // hex color badge
  stickerId?: string; // optional sticker icon
  isAnnual?: boolean; // repeats every year
}

export interface ListingSettings {
  shopName: string;
  licenseNote: string;
  fileFormats: string;
  dpi: number;
}

export interface MockupCustomConfig {
  included: boolean;
  monthIndex: number;
}

export interface StudioState {
  year: number;
  selectedMonth: number; // 0..11
  viewMode: 'editor' | 'grid' | 'mockups';
  calendarMode?: CalendarMode; // 'monthly' (12 pages w/ planner) | 'yearly' (1 page w/ 12 months, no planner)
  savedMonthlyLayers?: CanvasLayer[][];
  savedYearlyLayers?: CanvasLayer[];
  language: CalendarLanguage;
  weekStart: WeekStart;
  weekdayFormat: WeekdayFormat;
  holidayPreset: HolidayPreset;
  aspectRatio: AspectRatio;
  autoReflow: boolean;
  snapEnabled: boolean;
  showRulers?: boolean;
  showBleed?: boolean;
  showCropMarks?: boolean;
  showSafeArea?: boolean;
  showWeekNumbers?: boolean;
  activePaletteId: string;
  months: MonthData[]; // 12 months
  dayNotes: Record<string, string>; // key: `${year}-${month}-${day}`
  customSpecialDays?: CustomSpecialDay[]; // Unlimited user-added special days
  titleFormat: 'short' | 'full'; // JAN vs JANUARY
  customSwatches?: string[];
  listingSettings?: ListingSettings;
  mockupConfigs?: Record<string, MockupCustomConfig>;
}

export type AlignMode =
  | 'left'
  | 'centerX'
  | 'right'
  | 'top'
  | 'centerY'
  | 'bottom';

export type DistributeAxis = 'horizontal' | 'vertical';

export interface SnapGuide {
  axis: 'x' | 'y';
  position: number; // percentage 0..100
  kind: 'center' | 'edge' | 'margin' | 'spacing';
  label?: string;
  spanStart?: number; // percentage 0..100 along perpendicular axis
  spanEnd?: number; // percentage 0..100 along perpendicular axis
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
