import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Printer,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type { StudioState } from '../types/studio';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';
import { computePrintDimensions } from '../utils/dimensions';
import {
  exportAllMonthsZip,
  exportCalendarPdf,
  exportMonthPng,
  generateMonthSvg,
  triggerDownload,
} from '../utils/exportEngine';
import { drawCalendarSheet, exportAllMockupsZip } from '../utils/mockupRenderer';
import { downloadTextFile, generateCalendarSpecText } from '../utils/specTextGenerator';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  state: StudioState;
}

type ExportFormat = 'png' | 'pdf' | 'svg';
type ExportScope = 'current' | 'all';

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  state,
}) => {
  const [format, setFormat] = useState<ExportFormat>('png');
  const [scope, setScope] = useState<ExportScope>('current');
  const [dpi, setDpi] = useState<number>(300);
  const [includeMockups, setIncludeMockups] = useState(false);
  const [includeSpecText, setIncludeSpecText] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const monthSlug = UI_MONTH_NAMES_EN[state.selectedMonth].toLowerCase();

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
    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = 2; // Hi-DPI
    canvas.width = thumbW * dpr;
    canvas.height = thumbH * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);

    drawCalendarSheet(ctx, state, state.selectedMonth, 0, 0, thumbW, thumbH, {
      dropShadow: false,
    });
  }, [open, state, state.selectedMonth, state.aspectRatio, thumbW, thumbH]);

  if (!open) return null;

  const handleDownloadSpecSheet = () => {
    const text = generateCalendarSpecText(state);
    downloadTextFile(
      text,
      `podsypro-${state.year}-calendar-specification.txt`
    );
    setStatusMsg('Specification sheet (.txt) downloaded.');
  };

  const handleDownloadMockupsOnly = async () => {
    if (exporting) return;
    setExporting(true);
    setProgress(5);
    setStatusMsg('Rendering 20 high-res mockups (2000×2500 px)...');

    try {
      const zipBlob = await exportAllMockupsZip(state, (pct) => {
        setProgress(pct);
        setStatusMsg(`Rendering mockups: ${pct}%`);
      });
      triggerDownload(
        zipBlob,
        `podsypro-${state.year}-20-ready-mockups-2000x2500px.zip`
      );
      setStatusMsg('20 high-resolution mockups ZIP downloaded.');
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

    try {
      // 1. Export Calendar Files
      if (format === 'svg') {
        if (scope === 'current') {
          const svg = await generateMonthSvg(state, state.selectedMonth, dpi);
          triggerDownload(svg, `podsypro-${state.year}-${monthSlug}-40in.svg`);
        } else {
          const zip = await exportAllMonthsZip(state, 'svg', dpi, setProgress);
          triggerDownload(zip, `podsypro-${state.year}-12-months-svg.zip`);
        }
      } else if (format === 'png') {
        if (scope === 'current') {
          const blob = await exportMonthPng(
            state,
            state.selectedMonth,
            dpi,
            setProgress
          );
          triggerDownload(
            blob,
            `podsypro-${state.year}-${monthSlug}-40in-${dpi}dpi.png`
          );
        } else {
          const zip = await exportAllMonthsZip(state, 'png', dpi, setProgress);
          triggerDownload(
            zip,
            `podsypro-${state.year}-12-months-${dpi}dpi-png.zip`
          );
        }
      } else if (format === 'pdf') {
        const indices =
          scope === 'current'
            ? [state.selectedMonth]
            : Array.from({ length: 12 }, (_, i) => i);
        const blob = await exportCalendarPdf(state, indices, dpi, setProgress);
        const name =
          scope === 'current'
            ? `podsypro-${state.year}-${monthSlug}-40in-${dpi}dpi.pdf`
            : `podsypro-${state.year}-12-months-40in-${dpi}dpi.pdf`;
        triggerDownload(blob, name);
      }

      // 2. Also download spec sheet if requested
      if (includeSpecText) {
        const spec = generateCalendarSpecText(state);
        setTimeout(() => {
          downloadTextFile(
            spec,
            `podsypro-${state.year}-calendar-specification.txt`
          );
        }, 500);
      }

      // 3. Also export 20 Mockups ZIP if checked
      if (includeMockups) {
        setStatusMsg('Now bundling 20 ready mockups (2000×2500 px)...');
        setProgress(10);
        const mockupZip = await exportAllMockupsZip(state, (pct) => {
          setProgress(pct);
          setStatusMsg(`Bundling mockups: ${pct}%`);
        });
        setTimeout(() => {
          triggerDownload(
            mockupZip,
            `podsypro-${state.year}-20-ready-mockups-2000x2500px.zip`
          );
        }, 1000);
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
      aria-label="Export Print Files"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-neutral-700 bg-neutral-900 shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-800 bg-neutral-900/90">
          <div>
            <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-400" />
              Export Print Files & Mockups
            </h2>
            <p className="text-xs text-neutral-400">
              Shortest edge fixed at 40&quot; · 300 DPI true physical resolution
            </p>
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

        <div className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
            {/* Left Column: Live Preview Thumbnail */}
            <div className="flex flex-col items-center shrink-0">
              <div
                className="relative rounded-xl overflow-hidden border border-neutral-700 bg-neutral-950 p-2 shadow-inner flex items-center justify-center"
                style={{ width: `${thumbW + 16}px`, height: `${thumbH + 16}px` }}
              >
                <canvas
                  ref={previewCanvasRef}
                  style={{ width: `${thumbW}px`, height: `${thumbH}px` }}
                  className="rounded-lg shadow-md"
                />
              </div>
              <div className="text-center mt-2">
                <span className="text-[11px] font-semibold text-neutral-200 block">
                  {UI_MONTH_NAMES_EN[state.selectedMonth]} {state.year}
                </span>
                <span className="text-[10px] text-neutral-400">
                  Live Preview Thumbnail
                </span>
              </div>
            </div>

            {/* Right Column: Settings & Configuration */}
            <div className="flex-1 w-full space-y-3.5">
              {/* File Format Selection */}
              <div>
                <span className="text-xs font-semibold text-neutral-300 block mb-1.5">
                  File Format
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'png',
                        title: 'PNG',
                        sub: `${dpi} DPI Raster`,
                        icon: FileImage,
                      },
                      {
                        id: 'pdf',
                        title: 'PDF',
                        sub: 'Print Ready',
                        icon: FileText,
                      },
                      {
                        id: 'svg',
                        title: 'SVG',
                        sub: 'Vector 40"',
                        icon: FileCode2,
                      },
                    ] as const
                  ).map(({ id, title, sub, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFormat(id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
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
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-semibold text-neutral-300 block mb-1">
                    Scope
                  </span>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value as ExportScope)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                  >
                    <option value="current">
                      Single Month ({UI_MONTH_NAMES_EN[state.selectedMonth]})
                    </option>
                    <option value="all">
                      All 12 Months ({format === 'pdf' ? 'Multi-page PDF' : 'ZIP Bundle'})
                    </option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-neutral-300 block mb-1">
                    Resolution (DPI)
                  </span>
                  <select
                    value={dpi}
                    onChange={(e) => setDpi(Number(e.target.value))}
                    disabled={format === 'svg'}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100 disabled:opacity-50"
                  >
                    <option value={300}>300 DPI — Print Master (40&quot;+)</option>
                    <option value={150}>150 DPI — Medium Proof</option>
                    <option value={72}>72 DPI — Fast Preview</option>
                  </select>
                </label>
              </div>

              {/* Print Output Metrics */}
              <div className="rounded-xl bg-neutral-800/80 border border-neutral-700 p-2.5 space-y-1 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-neutral-400">Physical Dimensions:</span>
                  <span className="font-semibold text-neutral-100">
                    {dims.widthIn}&quot; × {dims.heightIn}&quot; ({dims.widthCm} × {dims.heightCm} cm)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Pixel Size:</span>
                  <span className="font-mono text-neutral-200">
                    {format === 'svg'
                      ? 'Infinite Vector (40" viewBox)'
                      : `${dims.widthPx.toLocaleString()} × ${dims.heightPx.toLocaleString()} px`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Fixed Watermark:</span>
                  <span className="text-neutral-300 font-mono">musicposter.shop</span>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Export Bundles Checkboxes */}
          <div className="pt-2 border-t border-neutral-800 space-y-2">
            <label className="flex items-center gap-2.5 p-2 rounded-xl bg-neutral-800/40 border border-neutral-800 hover:border-neutral-700 cursor-pointer">
              <button
                type="button"
                onClick={() => setIncludeMockups((prev) => !prev)}
                className="text-blue-400 hover:text-blue-300"
              >
                {includeMockups ? (
                  <CheckSquare className="w-4 h-4 text-blue-500" />
                ) : (
                  <Square className="w-4 h-4 text-neutral-500" />
                )}
              </button>
              <div className="flex-1 text-xs">
                <span className="font-medium text-neutral-200">
                  Include 20 Ready Mockups Bundle (2000×2500 px ZIP)
                </span>
                <span className="block text-[11px] text-neutral-400">
                  Hero cover, 5 unframed rooms, 5 framed rooms, 3 close-ups, 2 multi-month spreads, and 4 infographics.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-2 rounded-xl bg-neutral-800/40 border border-neutral-800 hover:border-neutral-700 cursor-pointer">
              <button
                type="button"
                onClick={() => setIncludeSpecText((prev) => !prev)}
                className="text-blue-400 hover:text-blue-300"
              >
                {includeSpecText ? (
                  <CheckSquare className="w-4 h-4 text-blue-500" />
                ) : (
                  <Square className="w-4 h-4 text-neutral-500" />
                )}
              </button>
              <div className="flex-1 text-xs">
                <span className="font-medium text-neutral-200">
                  Include Calendar Specification Sheet (.txt)
                </span>
                <span className="block text-[11px] text-neutral-400">
                  Detailed plain text breakdown with aspect ratio, 40&quot; dimensions, palette, typography, and month-by-month specs.
                </span>
              </div>
            </label>
          </div>

          {/* Standalone Quick Downloads */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span className="text-neutral-400 text-[11px]">Individual Actions:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadSpecSheet}
                className="px-2.5 py-1 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-750 text-neutral-200 hover:text-white transition-colors"
              >
                Download Spec (.txt)
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadMockupsOnly}
                className="px-2.5 py-1 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-750 text-blue-300 hover:text-blue-200 flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Download 20 Mockups (ZIP)
              </button>
            </div>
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
            <div className="text-xs text-blue-400 font-medium">
              {statusMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-neutral-900 border-t border-neutral-800 flex items-center justify-between gap-3">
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
                  format === 'svg' ? 'Vector' : `${dpi} DPI`
                })`}
          </button>
        </div>
      </div>
    </div>
  );
};
