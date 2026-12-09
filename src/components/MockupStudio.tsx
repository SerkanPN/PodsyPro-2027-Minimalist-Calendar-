import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Square,
  Type,
  X,
} from 'lucide-react';
import type {
  ColorPalettePreset,
  MockupCustomConfig,
  PaletteCategory,
  StudioState,
} from '../types/studio';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';
import {
  FONT_CATEGORIES,
  STUDIO_FONTS,
  getFontCssStack,
  preloadAllStudioFonts,
  type FontCategory,
} from '../utils/fonts';
import {
  MOCKUP_DEFINITIONS,
  exportAllMockupsZip,
  preloadStateImages,
  renderMockupCanvas,
  type MockupCategory,
  type MockupDefinition,
} from '../utils/mockupRenderer';
import { COLOR_PALETTES } from '../utils/palettes';
import { downloadTextFile, generateCalendarSpecText } from '../utils/specTextGenerator';

interface MockupStudioProps {
  state: StudioState;
  onBackToEditor: () => void;
  onUpdateMockupConfig?: (id: string, patch: Partial<MockupCustomConfig>) => void;
  onSetAllMockupsIncluded?: (included: boolean) => void;
  onApplyPalette?: (preset: ColorPalettePreset, scope: 'month' | 'all') => void;
  onApplyFont?: (fontFamily: string, target: 'title' | 'body' | 'all') => void;
}

const CATEGORIES: ('All' | MockupCategory)[] = [
  'All',
  'Hero',
  'Rooms (Unframed)',
  'Rooms (Framed)',
  'Close-ups',
  'Multi-Month',
  'Infographics',
];

const PALETTE_CATEGORIES: PaletteCategory[] = [
  'All',
  'Retro Vintage',
  'Dark Modern',
  'Botanical',
  'Editorial & Minimal',
  'Original 12 Months',
];

export const MockupStudio: React.FC<MockupStudioProps> = ({
  state,
  onUpdateMockupConfig,
  onSetAllMockupsIncluded,
  onApplyPalette,
  onApplyFont,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MockupCategory>('All');
  const [activePreviewDef, setActivePreviewDef] = useState<MockupDefinition | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});
  const [isUpdatingThumbs, setIsUpdatingThumbs] = useState(false);

  // Mockup Studio live Font & Palette selectors
  const [showStylePanel, setShowStylePanel] = useState(true);
  const [desktopStyleMode, setDesktopStyleMode] = useState<'both' | 'fonts' | 'palettes'>('both');
  const [mobileSection, setMobileSection] = useState<'mockups' | 'fonts' | 'palettes'>('mockups');

  const [fontTarget, setFontTarget] = useState<'title' | 'body' | 'all'>('title');
  const [fontQuery, setFontQuery] = useState('');
  const [fontCategory, setFontCategory] = useState<FontCategory>('All');

  const [paletteScope, setPaletteScope] = useState<'all' | 'month'>('all');
  const [paletteCategory, setPaletteCategory] = useState<PaletteCategory>('All');

  // Preload all 78 fonts on mount so every font row in Mockup Studio renders in its own font
  useEffect(() => {
    preloadAllStudioFonts();
  }, []);

  const currentMonth = state.months[state.selectedMonth] || state.months[0];
  const activeTitleFont = useMemo(() => {
    const layers = currentMonth?.layers || [];
    return (
      layers.find((l) => l.kind === 'monthTitle')?.fontFamily ||
      layers.find((l) => l.kind === 'yearlyGrid')?.yearlyMonthTitleFontFamily ||
      layers.find((l) => l.kind === 'yearLabel')?.fontFamily ||
      'Dela Gothic One'
    );
  }, [currentMonth]);

  const activeBodyFont = useMemo(() => {
    const layers = currentMonth?.layers || [];
    return (
      layers.find((l) => l.kind === 'calendarGrid')?.fontFamily ||
      layers.find((l) => l.kind === 'yearlyGrid')?.fontFamily ||
      'Chakra Petch'
    );
  }, [currentMonth]);

  const activeSelectedFont = fontTarget === 'body' ? activeBodyFont : activeTitleFont;

  const activePalette = useMemo(
    () => COLOR_PALETTES.find((p) => p.id === state.activePaletteId) || COLOR_PALETTES[0],
    [state.activePaletteId]
  );

  const filteredFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    return STUDIO_FONTS.filter((f) => {
      if (fontCategory !== 'All' && f.category !== fontCategory) return false;
      if (!q) return true;
      return (
        f.family.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [fontQuery, fontCategory]);

  const filteredPalettes = useMemo(
    () =>
      COLOR_PALETTES.filter(
        (p) => paletteCategory === 'All' || p.category === paletteCategory
      ),
    [paletteCategory]
  );

  const getConfig = (def: MockupDefinition): MockupCustomConfig => {
    const saved = state.mockupConfigs?.[def.id];
    return {
      included: saved ? saved.included !== false : true,
      monthIndex: saved?.monthIndex ?? def.monthIndex,
    };
  };

  const includedCount = useMemo(
    () => MOCKUP_DEFINITIONS.filter((d) => getConfig(d).included).length,
    [state.mockupConfigs]
  );

  const filteredDefs = useMemo(
    () =>
      MOCKUP_DEFINITIONS.filter(
        (d) => selectedCategory === 'All' || d.category === selectedCategory
      ),
    [selectedCategory]
  );

  // Pre-render small thumbnail data URLs for quick gallery browsing (debounced cleanly on rapid style clicks)
  useEffect(() => {
    let isMounted = true;
    const timer = window.setTimeout(async () => {
      if (!isMounted) return;
      setIsUpdatingThumbs(true);
      try {
        const images = await preloadStateImages(state);
        for (const def of MOCKUP_DEFINITIONS) {
          if (!isMounted) break;
          try {
            const monthIdx = state.mockupConfigs?.[def.id]?.monthIndex ?? def.monthIndex;
            const fullCv = await renderMockupCanvas(state, def, monthIdx, images);
            const thumbCv = document.createElement('canvas');
            thumbCv.width = 400;
            thumbCv.height = 500;
            const tctx = thumbCv.getContext('2d');
            tctx?.drawImage(fullCv, 0, 0, 400, 500);
            const url = thumbCv.toDataURL('image/jpeg', 0.85);
            if (isMounted) setThumbUrls((prev) => ({ ...prev, [def.id]: url }));
          } catch {
            // ignore error
          }
        }
      } finally {
        if (isMounted) setIsUpdatingThumbs(false);
      }
    }, 90);
    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, [state]);

  const handleOpenPreview = async (def: MockupDefinition) => {
    setActivePreviewDef(def);
    setLoadingPreview(true);
    try {
      const cfg = getConfig(def);
      const cv = await renderMockupCanvas(state, def, cfg.monthIndex);
      setPreviewDataUrl(cv.toDataURL('image/jpeg', 0.95));
    } catch {
      // ignore
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownloadSingle = async (def: MockupDefinition) => {
    const cfg = getConfig(def);
    const cv = await renderMockupCanvas(state, def, cfg.monthIndex);
    cv.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${def.id.replace(/^mockup-/, '')}-2000x2500px.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      },
      'image/jpeg',
      0.95
    );
  };

  const handleDownloadSelectedZip = async () => {
    if (exportingZip || includedCount === 0) return;
    setExportingZip(true);
    setZipProgress(5);
    try {
      const zipBlob = await exportAllMockupsZip(
        state,
        (pct) => setZipProgress(pct),
        state.mockupConfigs
      );
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `podsypro-${state.year}-${includedCount}-mockups-2000x2500px.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      console.error(err);
    } finally {
      setExportingZip(false);
    }
  };

  const handleDownloadSpec = () => {
    const txt = generateCalendarSpecText(state);
    downloadTextFile(txt, `podsypro-${state.year}-listing-and-specs.txt`);
  };

  const renderPaletteSection = (fullHeight: boolean) => (
    <div
      data-testid="mockup-palette-list"
      className={`flex flex-col min-h-0 ${
        fullHeight ? 'flex-1' : 'max-h-[43%] border-b border-neutral-800'
      }`}
    >
      <div className="px-3.5 py-2.5 border-b border-neutral-800/80 bg-neutral-900/95 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-neutral-100">
              Color Palettes ({COLOR_PALETTES.length})
            </span>
          </div>
          <div className="flex items-center rounded-md border border-neutral-700 bg-neutral-950 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setPaletteScope('all')}
              className={`px-1.5 py-0.5 rounded font-medium ${
                paletteScope === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              All 12M
            </button>
            <button
              type="button"
              onClick={() => setPaletteScope('month')}
              className={`px-1.5 py-0.5 rounded font-medium ${
                paletteScope === 'month'
                  ? 'bg-blue-600 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {UI_MONTH_NAMES_EN[state.selectedMonth].slice(0, 3)}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {PALETTE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setPaletteCategory(cat)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap transition-colors ${
                paletteCategory === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {cat === 'Editorial & Minimal' ? 'Minimal' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
        {filteredPalettes.map((pal) => {
          const isActive = state.activePaletteId === pal.id;
          const sample = pal.months[state.selectedMonth] || pal.months[0];
          const swatches = [sample.bg, sample.title, sample.ink, sample.accent];
          return (
            <button
              key={pal.id}
              type="button"
              disabled={!onApplyPalette}
              data-testid={`mockup-palette-item-${pal.id}`}
              onClick={() => onApplyPalette?.(pal, paletteScope)}
              className={`w-full text-left p-2 rounded-lg border transition-colors ${
                isActive
                  ? 'border-blue-500 bg-blue-500/12'
                  : 'border-neutral-800 bg-neutral-950/70 hover:border-neutral-600 hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-neutral-100 truncate">
                  {pal.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {swatches.map((hex, i) => (
                    <span
                      key={i}
                      className="w-3.5 h-3.5 rounded-sm border border-white/15"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                  {isActive && <Check className="w-3.5 h-3.5 text-blue-400 ml-0.5" />}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <span className="text-[10px] text-neutral-400 truncate">
                  {pal.category} · {pal.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderFontSection = (fullHeight: boolean) => (
    <div
      data-testid="mockup-font-list"
      className={`flex flex-col min-h-0 ${fullHeight ? 'flex-1' : 'flex-1'}`}
    >
      <div className="px-3.5 py-2.5 border-b border-neutral-800/80 bg-neutral-900/95 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Type className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-neutral-100">
              All Fonts ({STUDIO_FONTS.length})
            </span>
          </div>
          <div className="flex items-center rounded-md border border-neutral-700 bg-neutral-950 p-0.5 text-[10px]">
            {(
              [
                ['title', 'Titles'],
                ['body', 'Grid'],
                ['all', 'All'],
              ] as const
            ).map(([tKey, tLabel]) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setFontTarget(tKey)}
                className={`px-1.5 py-0.5 rounded font-medium ${
                  fontTarget === tKey
                    ? 'bg-blue-600 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={fontQuery}
            onChange={(e) => setFontQuery(e.target.value)}
            placeholder="Filter 78 fonts..."
            aria-label="Search fonts in Mockup Studio"
            className="w-full pl-8 pr-2.5 py-1 text-xs rounded-md border border-neutral-700 bg-neutral-950 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {FONT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFontCategory(cat)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap transition-colors ${
                fontCategory === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {filteredFonts.map((f) => {
          const isSelected = activeSelectedFont === f.family;
          const stack = getFontCssStack(f.family);
          return (
            <button
              key={f.family}
              type="button"
              disabled={!onApplyFont}
              data-testid={`mockup-font-item-${f.family}`}
              onClick={() => onApplyFont?.(f.family, fontTarget)}
              className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors ${
                isSelected
                  ? 'border-blue-500 bg-blue-500/12'
                  : 'border-neutral-800/80 bg-neutral-950/60 hover:border-neutral-600 hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-sm leading-tight text-neutral-100 truncate"
                  style={{ fontFamily: stack }}
                >
                  {f.family}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[9px] text-neutral-500 uppercase tracking-wide">
                    {f.category}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-400" />}
                </div>
              </div>
              <div
                className="text-[13px] leading-snug text-neutral-300 mt-0.5 truncate"
                style={{ fontFamily: stack }}
              >
                {f.sample}
              </div>
            </button>
          );
        })}
        {filteredFonts.length === 0 && (
          <p className="text-center text-xs text-neutral-500 py-6">
            No fonts match &ldquo;{fontQuery}&rdquo;
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex-1 h-full flex flex-col overflow-hidden bg-neutral-950 text-neutral-100">
      {/* Studio Header Bar */}
      <div className="px-4 lg:px-6 py-3 border-b border-neutral-800 bg-neutral-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setShowStylePanel((v) => !v)}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 transition-colors"
          >
            {showStylePanel ? (
              <PanelLeftClose className="w-3.5 h-3.5 text-blue-400" />
            ) : (
              <PanelLeftOpen className="w-3.5 h-3.5 text-blue-400" />
            )}
            <span>Fonts &amp; Palettes</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm lg:text-base font-bold text-white tracking-tight">
                {MOCKUP_DEFINITIONS.length} High-Resolution Mockups (2000×2500 px)
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[11px] font-semibold">
                {includedCount}/{MOCKUP_DEFINITIONS.length} in ZIP
              </span>
              {isUpdatingThumbs && (
                <span className="text-[11px] text-amber-400 font-medium animate-pulse">
                  Updating previews...
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-400 mt-0.5">
              <span>
                Font:{' '}
                <strong
                  className="text-neutral-200 font-normal"
                  style={{ fontFamily: getFontCssStack(activeTitleFont) }}
                >
                  {activeTitleFont}
                </strong>
                {' / '}
                <span style={{ fontFamily: getFontCssStack(activeBodyFont) }}>
                  {activeBodyFont}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span>Palette:</span>
                <strong className="text-neutral-200 font-medium">{activePalette.name}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSetAllMockupsIncluded && (
            <div className="flex items-center rounded-lg border border-neutral-700 bg-neutral-800 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => onSetAllMockupsIncluded(true)}
                className="px-2 py-1 rounded hover:bg-neutral-700 text-neutral-200"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => onSetAllMockupsIncluded(false)}
                className="px-2 py-1 rounded hover:bg-neutral-700 text-neutral-400 hover:text-neutral-200"
              >
                None
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadSpec}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <span>Listing &amp; Spec (.txt)</span>
          </button>

          <button
            type="button"
            disabled={exportingZip || includedCount === 0}
            onClick={handleDownloadSelectedZip}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {exportingZip
                ? `Exporting (${zipProgress}%)...`
                : includedCount === MOCKUP_DEFINITIONS.length
                ? `Download All ${MOCKUP_DEFINITIONS.length} Mockups (ZIP)`
                : `Download Selected (${includedCount}) ZIP`}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Tab Switcher (< lg) */}
      <div className="lg:hidden grid grid-cols-3 gap-1 p-1.5 border-b border-neutral-800 bg-neutral-900 shrink-0">
        <button
          type="button"
          onClick={() => setMobileSection('mockups')}
          className={`py-1.5 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 ${
            mobileSection === 'mockups'
              ? 'bg-blue-600 text-white'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Mockups ({MOCKUP_DEFINITIONS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSection('fonts')}
          className={`py-1.5 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 ${
            mobileSection === 'fonts'
              ? 'bg-blue-600 text-white'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          <span>Fonts ({STUDIO_FONTS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSection('palettes')}
          className={`py-1.5 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 ${
            mobileSection === 'palettes'
              ? 'bg-blue-600 text-white'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Palettes ({COLOR_PALETTES.length})</span>
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Desktop Sidebar: Live Palette & Font Pickers */}
        {showStylePanel && (
          <aside className="hidden lg:flex lg:w-[340px] shrink-0 border-r border-neutral-800 bg-neutral-900 flex-col overflow-hidden">
            <div className="grid grid-cols-3 gap-1 p-1.5 border-b border-neutral-800 bg-neutral-950/70 shrink-0">
              {(
                [
                  ['both', 'Both'],
                  ['fonts', `Fonts (${STUDIO_FONTS.length})`],
                  ['palettes', `Palettes (${COLOR_PALETTES.length})`],
                ] as const
              ).map(([mKey, mLabel]) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => setDesktopStyleMode(mKey)}
                  className={`py-1 rounded text-[11px] font-medium transition-colors ${
                    desktopStyleMode === mKey
                      ? 'bg-blue-600 text-white'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                  }`}
                >
                  {mLabel}
                </button>
              ))}
            </div>

            {desktopStyleMode !== 'fonts' &&
              renderPaletteSection(desktopStyleMode === 'palettes')}
            {desktopStyleMode !== 'palettes' &&
              renderFontSection(desktopStyleMode === 'fonts')}
          </aside>
        )}

        {/* Mobile Full-Height Font or Palette Panel (< lg) */}
        {mobileSection !== 'mockups' && (
          <div className="lg:hidden flex-1 min-h-0 flex flex-col bg-neutral-900 overflow-hidden">
            {mobileSection === 'fonts' ? renderFontSection(true) : renderPaletteSection(true)}
          </div>
        )}

        {/* Mockup Gallery Column */}
        <div
          className={`flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden ${
            mobileSection !== 'mockups' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Category Filter Chips */}
          <div className="px-4 lg:px-6 py-2.5 border-b border-neutral-800/80 bg-neutral-950/70 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {cat} {cat === 'All' ? `(${MOCKUP_DEFINITIONS.length})` : ''}
              </button>
            ))}
          </div>

          {/* Mockup Grid */}
          <div className="flex-1 overflow-y-auto p-4 lg:p-6">
            <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
              {filteredDefs.map((def) => {
                const thumbUrl = thumbUrls[def.id];
                const cfg = getConfig(def);
                const supportsMonthPick =
                  def.category !== 'Multi-Month' &&
                  def.id !== 'mockup-18-infographic-languages' &&
                  def.id !== 'mockup-19-infographic-palettes' &&
                  def.id !== 'mockup-20-infographic-features';

                return (
                  <div
                    key={def.id}
                    className={`group rounded-2xl border bg-neutral-900 overflow-hidden transition-all shadow-md flex flex-col ${
                      cfg.included
                        ? 'border-neutral-700 hover:border-blue-500/60'
                        : 'border-neutral-800/60 opacity-65'
                    }`}
                  >
                    <div
                      onClick={() => handleOpenPreview(def)}
                      className="relative aspect-4/5 bg-neutral-950 cursor-pointer overflow-hidden flex items-center justify-center"
                    >
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={def.title}
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-neutral-500 text-xs">
                          <ImageIcon className="w-6 h-6 animate-pulse" />
                          <span>Rendering 2000×2500...</span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenPreview(def);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-neutral-900/90 text-white border border-neutral-600 text-xs font-medium flex items-center gap-1 shadow-lg hover:bg-neutral-800"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2 border-t border-neutral-800/80">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-mono text-blue-400 uppercase tracking-wider truncate">
                            {def.category}
                          </span>
                          {onUpdateMockupConfig && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateMockupConfig(def.id, { included: !cfg.included });
                              }}
                              aria-label={`Include ${def.title} in ZIP`}
                              title={
                                cfg.included
                                  ? 'Included in ZIP (click to exclude)'
                                  : 'Excluded from ZIP (click to include)'
                              }
                              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-neutral-800/90 border border-neutral-700 text-[10px] text-neutral-300 hover:border-blue-500 shrink-0"
                            >
                              {cfg.included ? (
                                <CheckSquare className="w-3.5 h-3.5 text-blue-400" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-neutral-500" />
                              )}
                              <span>ZIP</span>
                            </button>
                          )}
                        </div>
                        <h3 className="text-xs font-semibold text-neutral-100 leading-tight">
                          {def.title}
                        </h3>
                        <p className="text-[11px] text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                          {def.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-800/60">
                        {supportsMonthPick && onUpdateMockupConfig ? (
                          <select
                            value={cfg.monthIndex}
                            aria-label={`Featured month for ${def.title}`}
                            onChange={(e) =>
                              onUpdateMockupConfig(def.id, {
                                monthIndex: Number(e.target.value),
                              })
                            }
                            className="px-1.5 py-1 rounded bg-neutral-800 border border-neutral-700 text-[11px] text-neutral-200"
                          >
                            {UI_MONTH_NAMES_EN.map((mName, idx) => (
                              <option key={mName} value={idx}>
                                {mName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-[10px] font-mono tabular-nums text-neutral-500">
                            2000 × 2500 px
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadSingle(def)}
                          title="Download this mockup (JPG)"
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 text-[11px] font-medium text-neutral-200 border border-neutral-700"
                        >
                          <Download className="w-3 h-3 text-blue-400" />
                          <span>JPG</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Inspect Modal */}
      {activePreviewDef && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 lg:p-8"
          onClick={() => setActivePreviewDef(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] rounded-2xl border border-neutral-800 bg-neutral-900 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-neutral-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-neutral-100">
                  {activePreviewDef.title}
                </h2>
                <p className="text-xs text-neutral-400">{activePreviewDef.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(activePreviewDef)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download 2000×2500 px</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreviewDef(null)}
                  aria-label="Close mockup preview"
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-neutral-950 overflow-auto flex items-center justify-center p-6">
              {loadingPreview ? (
                <div className="text-xs text-neutral-400 animate-pulse">
                  Rendering 2000×2500 px preview...
                </div>
              ) : previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt={activePreviewDef.title}
                  className="max-h-[72vh] max-w-full object-contain rounded-lg shadow-2xl border border-neutral-800"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
