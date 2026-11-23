import React, { useMemo, useRef, useState } from 'react';
import { Check, Pipette, Plus, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import type { ColorPalettePreset, MonthTheme, PaletteCategory } from '../types/studio';
import { extractPaletteFromImageData } from '../utils/paletteExtractor';
import { COLOR_PALETTES } from '../utils/palettes';

interface PalettesAndColorsPanelProps {
  activePaletteId: string;
  selectedMonth: number;
  currentTheme: MonthTheme;
  customSwatches: string[];
  onAddCustomSwatch: (hex: string) => void;
  onRemoveCustomSwatch: (index: number) => void;
  onApplyPalette: (preset: ColorPalettePreset, scope: 'month' | 'all') => void;
  onUpdateMonthTheme: (patch: Partial<MonthTheme>) => void;
  onApplyThemeToAllMonths: () => void;
  onResetDefaultColors: () => void;
}

const CATEGORIES: PaletteCategory[] = [
  'All',
  'Retro Vintage',
  'Dark Modern',
  'Botanical',
  'Editorial & Minimal',
  'Original 12 Months',
];

type ThemeColorField = keyof MonthTheme;

const COLOR_FIELDS: { key: ThemeColorField; label: string }[] = [
  { key: 'bg', label: 'Background' },
  { key: 'title', label: 'Title Color' },
  { key: 'ink', label: 'Lines & Ink' },
  { key: 'accent', label: 'Accent Color' },
];

export const PalettesAndColorsPanel: React.FC<PalettesAndColorsPanelProps> = ({
  activePaletteId,
  selectedMonth,
  currentTheme,
  customSwatches,
  onAddCustomSwatch,
  onRemoveCustomSwatch,
  onApplyPalette,
  onUpdateMonthTheme,
  onApplyThemeToAllMonths,
  onResetDefaultColors,
}) => {
  const [category, setCategory] = useState<PaletteCategory>('All');
  const [armedField, setArmedField] = useState<ThemeColorField>('bg');
  const [newSwatchHex, setNewSwatchHex] = useState('#e11d48');
  const [refImgLoaded, setRefImgLoaded] = useState(false);
  const [extractedResult, setExtractedResult] = useState<{
    theme: MonthTheme;
    swatches: string[];
  } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredPalettes = useMemo(
    () =>
      COLOR_PALETTES.filter(
        (p) => category === 'All' || p.category === category
      ),
    [category]
  );

  const handleEyeDropper = async (field: ThemeColorField) => {
    setArmedField(field);
    const win = window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    };
    if (win.EyeDropper) {
      try {
        const res = await new win.EyeDropper().open();
        onUpdateMonthTheme({ [field]: res.sRGBHex });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    fileInputRef.current?.click();
  };

  const handleRefImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const cv = canvasRef.current;
      if (!cv) return;
      const scale = Math.min(1, 500 / img.naturalWidth);
      cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
      cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        const imgData = ctx.getImageData(0, 0, cv.width, cv.height);
        setExtractedResult(extractPaletteFromImageData(imgData.data));
      }
      setRefImgLoaded(true);
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  const handleCanvasSample = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) * cv.width) / rect.width);
    const y = Math.floor(((e.clientY - rect.top) * cv.height) / rect.height);
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const hex =
      '#' +
      [pixel[0], pixel[1], pixel[2]]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('');
    onUpdateMonthTheme({ [armedField]: hex });
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-4">
      {/* Active Month Colors */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            Active Month Colors
          </h3>
          <button
            type="button"
            onClick={onResetDefaultColors}
            title="Reset to default colors"
            className="flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        <div className="space-y-1.5">
          {COLOR_FIELDS.map(({ key, label }) => {
            const val = currentTheme[key];
            const isArmed = armedField === key;
            return (
              <div
                key={key}
                onClick={() => setArmedField(key)}
                className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border transition-colors ${
                  isArmed
                    ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/30'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
                }`}
              >
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-200 truncate">
                  {label}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="color"
                    value={val}
                    aria-label={`${label} color picker`}
                    onChange={(e) => onUpdateMonthTheme({ [key]: e.target.value })}
                    className="w-6 h-6 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={val}
                    maxLength={7}
                    aria-label={`${label} hex code`}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^#[0-9a-f]{6}$/i.test(v)) {
                        onUpdateMonthTheme({ [key]: v.toLowerCase() });
                      }
                    }}
                    className="w-[70px] px-1.5 py-1 text-[11px] font-mono tabular-nums rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEyeDropper(key);
                    }}
                    aria-label={`${label} eyedropper`}
                    title="Sample color from screen or image"
                    className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500"
                  >
                    <Pipette className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onApplyThemeToAllMonths}
          className="w-full px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 transition-colors"
        >
          Apply These Colors to All 12 Months
        </button>
      </section>

      {/* Unlimited Custom Color Swatches */}
      <section className="pt-3 border-t border-neutral-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-200">
            Custom Color Swatches ({customSwatches.length})
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={newSwatchHex}
              aria-label="New custom swatch color"
              onChange={(e) => setNewSwatchHex(e.target.value)}
              className="w-6 h-6 rounded border border-neutral-700 bg-transparent p-0 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => onAddCustomSwatch(newSwatchHex)}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-[11px] font-medium text-white"
            >
              <Plus className="w-3 h-3" />
              Add Color
            </button>
          </div>
        </div>
        {customSwatches.length === 0 ? (
          <p className="text-[11px] text-neutral-500">
            Save unlimited custom colors to apply quickly to {COLOR_FIELDS.find((f) => f.key === armedField)?.label}.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {customSwatches.map((hex, i) => (
              <div key={`${hex}-${i}`} className="relative group">
                <button
                  type="button"
                  title={`Apply ${hex} to ${COLOR_FIELDS.find((f) => f.key === armedField)?.label}`}
                  onClick={() => onUpdateMonthTheme({ [armedField]: hex })}
                  className="w-7 h-7 rounded-lg border border-neutral-700 hover:border-blue-400 transition-colors"
                  style={{ backgroundColor: hex }}
                />
                <button
                  type="button"
                  aria-label={`Remove swatch ${hex}`}
                  onClick={() => onRemoveCustomSwatch(i)}
                  className="opacity-0 group-hover:opacity-100 absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-neutral-900 border border-neutral-600 text-neutral-200 flex items-center justify-center"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reference Image Eyedropper & Palette Extractor */}
      <section className="pt-3 border-t border-neutral-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Photo Color Extractor
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 text-[11px] font-medium text-blue-400 hover:underline"
          >
            <Upload className="w-3 h-3" />
            Upload Photo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleRefImage}
            className="hidden"
          />
        </div>
        {refImgLoaded ? (
          <div className="space-y-2">
            <p className="text-[11px] text-neutral-400">
              Click any pixel to apply it to {COLOR_FIELDS.find((f) => f.key === armedField)?.label}, or apply the extracted palette:
            </p>
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasSample}
              className="w-full rounded-lg border border-neutral-700 cursor-crosshair"
            />
            {extractedResult && (
              <div className="p-2 rounded-lg border border-neutral-700 bg-neutral-900 space-y-2">
                <div className="flex items-center gap-1">
                  {extractedResult.swatches.map((hex, i) => (
                    <button
                      key={`${hex}-${i}`}
                      type="button"
                      title={`Click to set ${COLOR_FIELDS.find((f) => f.key === armedField)?.label} to ${hex}`}
                      onClick={() => onUpdateMonthTheme({ [armedField]: hex })}
                      className="flex-1 h-5 rounded border border-white/10 hover:scale-105 transition-transform"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateMonthTheme(extractedResult.theme)}
                  className="w-full py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-[11px] font-semibold text-white transition-colors"
                >
                  Apply Suggested Photo Theme
                </button>
              </div>
            )}
          </div>
        ) : (
          <canvas ref={canvasRef} className="hidden" />
        )}
      </section>

      {/* Curated Color Palettes */}
      <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
        <h3 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
          Curated Color Palettes
        </h3>

        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2 py-1 text-[11px] rounded-md whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-blue-600 text-white font-medium'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {filteredPalettes.map((preset) => {
            const sample = preset.months[selectedMonth] || preset.months[0];
            const isActive = activePaletteId === preset.id;
            return (
              <div
                key={preset.id}
                className={`rounded-xl border p-2.5 transition-colors ${
                  isActive
                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {preset.name}
                      </span>
                      {isActive && (
                        <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug mt-0.5">
                      {preset.description}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1 h-5 rounded-md overflow-hidden border border-neutral-200/80 dark:border-neutral-700/80 mb-2">
                  <div style={{ backgroundColor: sample.bg }} title={`Background: ${sample.bg}`} />
                  <div style={{ backgroundColor: sample.title }} title={`Title: ${sample.title}`} />
                  <div style={{ backgroundColor: sample.ink }} title={`Ink: ${sample.ink}`} />
                  <div style={{ backgroundColor: sample.accent }} title={`Accent: ${sample.accent}`} />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onApplyPalette(preset, 'month')}
                    className="px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 whitespace-nowrap"
                  >
                    This Month
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPalette(preset, 'all')}
                    className="px-2 py-1 rounded-md bg-neutral-900 dark:bg-neutral-100 hover:bg-neutral-800 dark:hover:bg-white text-[11px] font-medium text-white dark:text-neutral-900 whitespace-nowrap"
                  >
                    All 12 Months
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
