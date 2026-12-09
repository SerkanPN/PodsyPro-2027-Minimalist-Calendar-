import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Printer,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type { ListingSettings, MockupCustomConfig, StudioState } from '../types/studio';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';
import { computePrintDimensions } from '../utils/dimensions';
import {
  exportAllMonthsZip,
  exportCalendarPdf,
  exportMonthJpeg,
  exportMonthPng,
  exportSingleHtml,
  generateMonthSvg,
  triggerDownload,
} from '../utils/exportEngine';
import {
  MOCKUP_DEFINITIONS,
  drawCalendarSheet,
  exportAllMockupsZip,
  preloadStateImages,
} from '../utils/mockupRenderer';
import {
  DEFAULT_LISTING_SETTINGS,
  downloadTextFile,
  generateCalendarSpecText,
  loadListingSettings,
  saveListingSettings,
} from '../utils/specTextGenerator';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  state: StudioState;
  onUpdateState?: (patch: Partial<StudioState>) => void;
}

type ExportFormat = 'png' | 'jpeg' | 'pdf' | 'svg' | 'html';
type ExportScope = 'current' | 'selected' | 'all';
type ModalTab = 'export' | 'listing';

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  state,
  onUpdateState,
}) => {
  const [modalTab, setModalTab] = useState<ModalTab>('export');
  const [format, setFormat] = useState<ExportFormat>('png');
  const [scope, setScope] = useState<ExportScope>('current');
  const [selectedMonths, setSelectedMonths] = useState<number[]>([state.selectedMonth]);
  const [dpi, setDpi] = useState<number>(300);
  const [includeBleed, setIncludeBleed] = useState<boolean>(!!state.showBleed);
  const [includeCropMarks, setIncludeCropMarks] = useState<boolean>(!!state.showCropMarks);
  const [includeMockups, setIncludeMockups] = useState(false);
  const [showMockupPicker, setShowMockupPicker] = useState(false);
  const [includeSpecText, setIncludeSpecText] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [listingSettings, setListingSettings] = useState<ListingSettings>(() => ({
    ...loadListingSettings(),
    ...(state.listingSettings || {}),
  }));
  const [listingTextOverride, setListingTextOverride] = useState<string | null>(null);
  const [copiedListing, setCopiedListing] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (open) {
      setIncludeBleed(!!state.showBleed);
      setIncludeCropMarks(!!state.showCropMarks);
      setSelectedMonths((prev) =>
        prev.length === 0 ? [state.selectedMonth] : prev
      );
      setListingTextOverride(null);
    }
  }, [open, state.selectedMonth, state.showBleed, state.showCropMarks]);

  const generatedListingText = useMemo(
    () => generateCalendarSpecText(state, listingSettings),
    [state, listingSettings]
  );
  const activeListingText = listingTextOverride ?? generatedListingText;

  const updateListingSetting = <K extends keyof ListingSettings>(
    key: K,
    val: ListingSettings[K]
  ) => {
    const next = { ...listingSettings, [key]: val };
    setListingSettings(next);
    saveListingSettings(next);
    onUpdateState?.({ listingSettings: next });
    setListingTextOverride(null);
  };

  const isYearly = state.calendarMode === 'yearly';
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const monthSlug = isYearly
    ? '12-months-single-page'
    : UI_MONTH_NAMES_EN[state.selectedMonth].toLowerCase();

  // Dynamic preview canvas thumbnail sizing
  const ratio = state.aspectRatio.w / state.aspectRatio.h;
  let thumbW = 160;
  let thumbH = 220;
  if (ratio > 1) {
    thumbW = 220;
    thumbH = Math.round(220 / ratio);
  } else {
    thumbH = 220;
    thumbW = Math.round(220 * ratio);
  }

  useEffect(() => {
    if (!open || !previewCanvasRef.current) return;
    let cancelled = false;
    const renderThumb = async () => {
      const images = await preloadStateImages(state);
      if (cancelled || !previewCanvasRef.current) return;
      const canvas = previewCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = 2;
      canvas.width = thumbW * dpr;
      canvas.height = thumbH * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      drawCalendarSheet(ctx, state, state.selectedMonth, 0, 0, thumbW, thumbH, {
        dropShadow: false,
        images,
        paperTexture: false,
      });
    };
    renderThumb();
    return () => {
      cancelled = true;
    };
  }, [open, state, state.selectedMonth, state.aspectRatio, thumbW, thumbH]);

  const mockupConfigs: Record<string, MockupCustomConfig> = useMemo(() => {
    const map: Record<string, MockupCustomConfig> = {};
    for (const def of MOCKUP_DEFINITIONS) {
      const saved = state.mockupConfigs?.[def.id];
      map[def.id] = {
        included: saved ? saved.included !== false : true,
        monthIndex: saved?.monthIndex ?? def.monthIndex,
      };
    }
    return map;
  }, [state.mockupConfigs]);

  if (!open) return null;

  const includedMockupCount = MOCKUP_DEFINITIONS.filter(
    (d) => mockupConfigs[d.id].included
  ).length;

  const updateSingleMockupConfig = (id: string, patch: Partial<MockupCustomConfig>) => {
    const nextMap = {
      ...mockupConfigs,
      [id]: { ...mockupConfigs[id], ...patch },
    };
    onUpdateState?.({ mockupConfigs: nextMap });
  };

  const toggleMonthChip = (mIdx: number) => {
    setSelectedMonths((prev) => {
      if (prev.includes(mIdx)) {
        return prev.length > 1 ? prev.filter((x) => x !== mIdx) : prev;
      }
      return [...prev, mIdx].sort((a, b) => a - b);
    });
  };

  const targetMonthIndices = isYearly
    ? [state.selectedMonth]
    : scope === 'current'
    ? [state.selectedMonth]
    : scope === 'selected'
    ? selectedMonths
    : Array.from({ length: 12 }, (_, i) => i);

  const handleCopyListing = async () => {
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(activeListingText);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = activeListingText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedListing(true);
      setStatusMsg(null);
      setTimeout(() => setCopiedListing(false), 2500);
    } else {
      setStatusMsg('Copy failed — please select and copy from the text box.');
    }
  };

  const handleDownloadSpecSheet = () => {
    downloadTextFile(
      activeListingText,
      `podsypro-${state.year}-listing-and-specs.txt`
    );
    setStatusMsg('Listing & Specification sheet (.txt) downloaded.');
  };

  const handleDownloadMockupsOnly = async () => {
    if (exporting || includedMockupCount === 0) return;
    setExporting(true);
    setProgress(5);
    setStatusMsg(`Rendering ${includedMockupCount} high-res mockups (2000×2500 px)...`);

    try {
      const zipBlob = await exportAllMockupsZip(
        state,
        (pct) => {
          setProgress(pct);
          setStatusMsg(`Rendering mockups: ${pct}%`);
        },
        mockupConfigs
      );
      triggerDownload(
        zipBlob,
        `podsypro-${state.year}-${includedMockupCount}-mockups-2000x2500px.zip`
      );
      setStatusMsg(`${includedMockupCount} high-resolution mockups ZIP downloaded.`);
    } catch (err) {
      setStatusMsg(
        `Mockup export error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setProgress(2);
    setStatusMsg('Preparing print-ready file...');

    const printOptions = { includeBleed, includeCropMarks };

    try {
      if (format === 'svg') {
        if (targetMonthIndices.length === 1) {
          const m = targetMonthIndices[0];
          const svg = await generateMonthSvg(state, m, dpi, printOptions);
          const svgSlug = isYearly ? '12-months-single-page' : UI_MONTH_NAMES_EN[m].toLowerCase();
          triggerDownload(svg, `podsypro-${state.year}-${svgSlug}-40in.svg`);
        } else {
          const zip = await exportAllMonthsZip(state, 'svg', dpi, setProgress, targetMonthIndices, printOptions);
          triggerDownload(zip, `podsypro-${state.year}-${targetMonthIndices.length}-months-svg.zip`);
        }
      } else if (format === 'png') {
        if (targetMonthIndices.length === 1) {
          const m = targetMonthIndices[0];
          const blob = await exportMonthPng(state, m, dpi, setProgress, printOptions);
          const pngSlug = isYearly ? '12-months-single-page' : UI_MONTH_NAMES_EN[m].toLowerCase();
          triggerDownload(blob, `podsypro-${state.year}-${pngSlug}-40in-${dpi}dpi.png`);
        } else {
          const zip = await exportAllMonthsZip(state, 'png', dpi, setProgress, targetMonthIndices, printOptions);
          triggerDownload(zip, `podsypro-${state.year}-${targetMonthIndices.length}-months-${dpi}dpi-png.zip`);
        }
      } else if (format === 'jpeg') {
        if (targetMonthIndices.length === 1) {
          const m = targetMonthIndices[0];
          const blob = await exportMonthJpeg(state, m, dpi, 0.92, setProgress, printOptions);
          const jpgSlug = isYearly ? '12-months-single-page' : UI_MONTH_NAMES_EN[m].toLowerCase();
          triggerDownload(blob, `podsypro-${state.year}-${jpgSlug}-40in-${dpi}dpi.jpg`);
        } else {
          const zip = await exportAllMonthsZip(state, 'jpeg', dpi, setProgress, targetMonthIndices, printOptions);
          triggerDownload(zip, `podsypro-${state.year}-${targetMonthIndices.length}-months-${dpi}dpi-jpg.zip`);
        }
      } else if (format === 'pdf') {
        const blob = await exportCalendarPdf(state, targetMonthIndices, dpi, setProgress, printOptions);
        const name =
          targetMonthIndices.length === 1
            ? `podsypro-${state.year}-${monthSlug}-40in-${dpi}dpi.pdf`
            : `podsypro-${state.year}-${targetMonthIndices.length}-months-40in-${dpi}dpi.pdf`;
        triggerDownload(blob, name);
      } else if (format === 'html') {
        const html = await exportSingleHtml(state, targetMonthIndices, dpi, printOptions, setProgress);
        const htmlName = isYearly
          ? `podsypro-${state.year}-12-months-single-page.html`
          : targetMonthIndices.length === 1
          ? `podsypro-${state.year}-${UI_MONTH_NAMES_EN[targetMonthIndices[0]].toLowerCase()}.html`
          : `podsypro-${state.year}-${targetMonthIndices.length}-months.html`;
        triggerDownload(
          new Blob([html], { type: 'text/html;charset=utf-8' }),
          htmlName
        );
      }

      if (includeSpecText) {
        setTimeout(() => {
          downloadTextFile(
            activeListingText,
            `podsypro-${state.year}-listing-and-specs.txt`
          );
        }, 400);
      }

      if (includeMockups && includedMockupCount > 0) {
        setStatusMsg(`Bundling ${includedMockupCount} mockups (2000×2500 px)...`);
        setProgress(10);
        const mockupZip = await exportAllMockupsZip(
          state,
          (pct) => {
            setProgress(pct);
            setStatusMsg(`Bundling mockups: ${pct}%`);
          },
          mockupConfigs
        );
        setTimeout(() => {
          triggerDownload(
            mockupZip,
            `podsypro-${state.year}-${includedMockupCount}-mockups-2000x2500px.zip`
          );
        }, 850);
      }

      setStatusMsg('Download completed successfully.');
    } catch (err) {
      setStatusMsg(
        `Export error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Print Files and Listing"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[94vh] rounded-2xl border border-neutral-700 bg-neutral-900 shadow-2xl overflow-hidden flex flex-col my-auto"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-neutral-800 bg-neutral-900/95 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-400" />
              Export Print Files, Listing Text & Mockups
            </h2>
            <p className="text-xs text-neutral-400">
              Shortest edge fixed at 40&quot; · {dims.widthIn}&quot;×{dims.heightIn}&quot; · Fixed footer: musicposter.shop
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg bg-neutral-800 p-0.5 border border-neutral-700 text-xs">
              <button
                type="button"
                onClick={() => setModalTab('export')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  modalTab === 'export'
                    ? 'bg-blue-600 text-white'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                Print & Mockups
              </button>
              <button
                type="button"
                onClick={() => setModalTab('listing')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  modalTab === 'listing'
                    ? 'bg-blue-600 text-white'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                Listing Text (.txt)
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close export modal"
              className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-5 items-center md:items-start">
            {/* Left Column: Live Preview Thumbnail (Always visible for output verification) */}
            <div className="flex flex-col items-center shrink-0">
              <div
                className="relative rounded-xl overflow-hidden border border-neutral-700 bg-neutral-950 p-2 shadow-inner flex items-center justify-center"
                style={{ width: `${thumbW + 16}px`, height: `${thumbH + 16}px` }}
              >
                <canvas
                  ref={previewCanvasRef}
                  data-testid="export-preview-thumbnail"
                  style={{ width: `${thumbW}px`, height: `${thumbH}px` }}
                  className="rounded-lg shadow-md"
                />
              </div>
              <div className="text-center mt-2">
                <span className="text-[11px] font-semibold text-neutral-200 block">
                  {isYearly
                    ? `${state.year} Full Year (All 12 Months)`
                    : `${UI_MONTH_NAMES_EN[state.selectedMonth]} ${state.year}`}
                </span>
                <span className="text-[10px] text-neutral-400">
                  Live Preview Thumbnail
                </span>
              </div>

              <div className="mt-3 w-full rounded-xl bg-neutral-800/80 border border-neutral-700 p-2.5 space-y-1 text-[11px] tabular-nums">
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">Physical:</span>
                  <span className="font-semibold text-neutral-100">
                    {dims.widthIn}&quot;×{dims.heightIn}&quot;
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">Pixels:</span>
                  <span className="font-mono text-neutral-200">
                    {format === 'svg'
                      ? 'Vector'
                      : format === 'html'
                      ? 'Exact HTML'
                      : `${dims.widthPx.toLocaleString()}×${dims.heightPx.toLocaleString()}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Tab Content */}
            {modalTab === 'export' ? (
              <div className="flex-1 w-full space-y-3.5">
                {/* File Format Selection (PNG, JPEG, PDF, SVG, HTML) */}
                <div>
                  <span className="text-xs font-semibold text-neutral-300 block mb-1.5">
                    File Format
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {(
                      [
                        { id: 'png', title: 'PNG', sub: `${dpi} DPI Lossless`, icon: FileImage },
                        { id: 'jpeg', title: 'JPEG', sub: `${dpi} DPI Press`, icon: FileImage },
                        { id: 'pdf', title: 'PDF', sub: 'Multi-page 40"', icon: FileText },
                        { id: 'svg', title: 'SVG', sub: 'Vector 40"', icon: FileCode2 },
                        { id: 'html', title: 'HTML', sub: 'Single Page', icon: FileCode2 },
                      ] as const
                    ).map(({ id, title, sub, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFormat(id)}
                        className={`p-2 rounded-xl border text-left transition-colors ${
                          format === id
                            ? 'border-blue-500 bg-blue-950/40 text-blue-100 ring-1 ring-blue-500/50'
                            : 'border-neutral-700 bg-neutral-800/60 hover:border-neutral-600 text-neutral-300'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1 ${
                            format === id ? 'text-blue-400' : 'text-neutral-400'
                          }`}
                        />
                        <div className="text-xs font-semibold">{title}</div>
                        <div className="text-[10px] text-neutral-400">{sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scope & DPI */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-xs font-semibold text-neutral-300 block mb-1">
                      Export Scope
                    </span>
                    {isYearly ? (
                      <div className="px-2.5 py-1.5 text-xs rounded-lg border border-blue-500/40 bg-blue-950/30 text-blue-200 font-medium">
                        1 Single Poster Page (All 12 Months)
                      </div>
                    ) : (
                      <select
                        value={scope}
                        onChange={(e) => setScope(e.target.value as ExportScope)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                      >
                        <option value="current">
                          Single Month ({UI_MONTH_NAMES_EN[state.selectedMonth]})
                        </option>
                        <option value="selected">
                          Selected Months ({selectedMonths.length} chosen · {format === 'pdf' ? 'PDF' : 'ZIP'})
                        </option>
                        <option value="all">
                          All 12 Months ({format === 'pdf' ? 'Multi-page PDF' : 'ZIP Bundle'})
                        </option>
                      </select>
                    )}
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-neutral-300 block mb-1">
                      Resolution (DPI)
                    </span>
                    <select
                      value={dpi}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setDpi(v);
                        updateListingSetting('dpi', v);
                      }}
                      disabled={format === 'svg' || format === 'html'}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100 disabled:opacity-50"
                    >
                      <option value={300}>300 DPI — Print Master (40&quot;+)</option>
                      <option value={150}>150 DPI — Medium Print</option>
                      <option value={72}>72 DPI — Fast Proof</option>
                    </select>
                  </label>
                </div>

                {/* Month Picker when Scope = Selected (monthly mode only) */}
                {!isYearly && scope === 'selected' && (
                  <div className="p-2.5 rounded-xl border border-neutral-800 bg-neutral-950/70 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-neutral-300">
                        Select Months ({selectedMonths.length}/12)
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedMonths(Array.from({ length: 12 }, (_, i) => i))}
                          className="text-blue-400 hover:underline"
                        >
                          All 12
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMonths([state.selectedMonth])}
                          className="text-neutral-400 hover:underline"
                        >
                          Current Only
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {UI_MONTH_NAMES_EN.map((mName, idx) => {
                        const active = selectedMonths.includes(idx);
                        return (
                          <button
                            key={mName}
                            type="button"
                            onClick={() => toggleMonthChip(idx)}
                            className={`py-1 rounded text-[11px] font-medium border transition-colors ${
                              active
                                ? 'bg-blue-600/30 border-blue-500 text-blue-100'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                            }`}
                          >
                            {mName.slice(0, 3)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Print Safety Toggles */}
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 p-2 rounded-xl border border-neutral-800 bg-neutral-800/40 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={includeBleed}
                      onChange={(e) => setIncludeBleed(e.target.checked)}
                      className="rounded border-neutral-600 accent-blue-500"
                    />
                    <span className="text-neutral-200">Include Bleed Margin</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded-xl border border-neutral-800 bg-neutral-800/40 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={includeCropMarks}
                      onChange={(e) => setIncludeCropMarks(e.target.checked)}
                      className="rounded border-neutral-600 accent-blue-500"
                    />
                    <span className="text-neutral-200">Include Crop Marks</span>
                  </label>
                </div>

                {/* Bundle Checkboxes */}
                <div className="space-y-2 pt-1 border-t border-neutral-800">
                  <div className="rounded-xl bg-neutral-800/40 border border-neutral-800 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={includeMockups}
                          onChange={(e) => setIncludeMockups(e.target.checked)}
                          className="rounded border-neutral-600 accent-blue-500"
                        />
                        <div className="text-xs">
                          <span className="font-medium text-neutral-100">
                            Include Mockups ({includedMockupCount}/{MOCKUP_DEFINITIONS.length} in single ZIP, 2000×2500 px)
                          </span>
                          <span className="block text-[11px] text-neutral-400">
                            Hero + unframed/framed rooms + macro close-ups + 12-month spreads + dynamic infographics.
                          </span>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowMockupPicker((v) => !v)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-[11px] text-neutral-300 hover:text-white shrink-0"
                      >
                        <span>Pick</span>
                        {showMockupPicker ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    {showMockupPicker && (
                      <div className="pt-2 border-t border-neutral-800 max-h-44 overflow-y-auto space-y-1 pr-1">
                        {MOCKUP_DEFINITIONS.map((def) => {
                          const cfg = mockupConfigs[def.id];
                          return (
                            <div
                              key={def.id}
                              className="flex items-center justify-between gap-2 text-[11px] py-1 px-1.5 rounded hover:bg-neutral-800/60"
                            >
                              <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                                <input
                                  type="checkbox"
                                  checked={cfg.included}
                                  onChange={(e) =>
                                    updateSingleMockupConfig(def.id, {
                                      included: e.target.checked,
                                    })
                                  }
                                  className="rounded accent-blue-500 shrink-0"
                                />
                                <span className="truncate text-neutral-200">{def.title}</span>
                              </label>
                              <select
                                value={cfg.monthIndex}
                                aria-label={`Month for ${def.title}`}
                                onChange={(e) =>
                                  updateSingleMockupConfig(def.id, {
                                    monthIndex: Number(e.target.value),
                                  })
                                }
                                className="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-[10px] text-neutral-200"
                              >
                                {UI_MONTH_NAMES_EN.map((mName, idx) => (
                                  <option key={mName} value={idx}>
                                    {mName.slice(0, 3)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-neutral-800/40 border border-neutral-800 hover:border-neutral-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSpecText}
                      onChange={(e) => setIncludeSpecText(e.target.checked)}
                      className="rounded border-neutral-600 accent-blue-500"
                    />
                    <div className="flex-1 text-xs">
                      <span className="font-medium text-neutral-100">
                        Include Listing Text & Configuration (.txt)
                      </span>
                      <span className="block text-[11px] text-neutral-400">
                        Downloads your Etsy listing description, tags, hex colors, and full per-month layer specs alongside export.
                      </span>
                    </div>
                  </label>
                </div>

                {/* Individual Quick Downloads */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <span className="text-neutral-400 text-[11px]">Quick Standalone Downloads:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={handleDownloadSpecSheet}
                      className="px-2.5 py-1 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors"
                    >
                      Download Listing (.txt)
                    </button>
                    <button
                      type="button"
                      disabled={exporting || includedMockupCount === 0}
                      onClick={handleDownloadMockupsOnly}
                      className="px-2.5 py-1 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-blue-300 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                      Download Mockups ({includedMockupCount}) ZIP
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Tab 2: Editable Listing Text Panel (Config TXT + Etsy Description) */
              <div className="flex-1 w-full space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-neutral-300 block mb-1">
                      Shop / Brand Name
                    </span>
                    <input
                      type="text"
                      value={listingSettings.shopName}
                      onChange={(e) => updateListingSetting('shopName', e.target.value)}
                      placeholder={DEFAULT_LISTING_SETTINGS.shopName}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-neutral-300 block mb-1">
                      File Formats Summary
                    </span>
                    <input
                      type="text"
                      value={listingSettings.fileFormats}
                      onChange={(e) => updateListingSetting('fileFormats', e.target.value)}
                      placeholder={DEFAULT_LISTING_SETTINGS.fileFormats}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-[11px] font-semibold text-neutral-300 block mb-1">
                    License Note (Remembered Automatically)
                  </span>
                  <input
                    type="text"
                    value={listingSettings.licenseNote}
                    onChange={(e) => updateListingSetting('licenseNote', e.target.value)}
                    placeholder={DEFAULT_LISTING_SETTINGS.licenseNote}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-200">
                      Editable Etsy Listing & Technical Config
                    </span>
                    <div className="flex items-center gap-1.5">
                      {listingTextOverride !== null && (
                        <button
                          type="button"
                          onClick={() => setListingTextOverride(null)}
                          className="flex items-center gap-1 px-2 py-1 rounded-md border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset Template
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCopyListing}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-[11px] font-medium text-neutral-100"
                      >
                        {copiedListing ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-blue-400" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSpecSheet}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-[11px] font-semibold text-white"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download .txt</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={activeListingText}
                    onChange={(e) => setListingTextOverride(e.target.value)}
                    aria-label="Editable Etsy listing text and technical specification"
                    rows={12}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-700 bg-neutral-950 text-xs font-mono text-neutral-200 leading-relaxed resize-y focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Progress Indicator */}
          {exporting && (
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs text-neutral-300 tabular-nums">
                <span>{statusMsg || 'Rendering file...'}</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-neutral-800 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {statusMsg && !exporting && (
            <div className="text-xs text-blue-400 font-medium">{statusMsg}</div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-neutral-900 border-t border-neutral-800 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(() => window.print(), 100);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-700 hover:bg-neutral-800 text-xs font-medium text-neutral-300"
          >
            <Printer className="w-3.5 h-3.5" />
            Browser Print
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors shadow-lg shadow-blue-900/30 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {exporting
              ? 'Generating...'
              : `Download ${format.toUpperCase()} (${
                  format === 'svg'
                    ? 'Vector'
                    : format === 'html'
                    ? 'Exact Preview'
                    : `${dpi} DPI`
                })`}
          </button>
        </div>
      </div>
    </div>
  );
};
