import React, { useState } from 'react';
import { Download, FileCode2, FileImage, FileText, Printer, X } from 'lucide-react';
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
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, dpi);
  const monthSlug = UI_MONTH_NAMES_EN[state.selectedMonth].toLowerCase();

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setProgress(2);
    setStatusMsg('Preparing print-ready file...');

    try {
      if (format === 'svg') {
        if (scope === 'current') {
          const svg = await generateMonthSvg(state, state.selectedMonth, dpi);
          triggerDownload(
            svg,
            `podsypro-${state.year}-${monthSlug}-40in.svg`
          );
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
      setStatusMsg('Download started.');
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Export Print Files
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Shortest side fixed at 40&quot; · True physical print dimensions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Format Selection */}
          <div>
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 block mb-2">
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
                    sub: 'Print Document',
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
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    format === id
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mb-1.5 ${
                      format === id ? 'text-blue-600 dark:text-blue-400' : 'text-neutral-400'
                    }`}
                  />
                  <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {title}
                  </div>
                  <div className="text-[11px] text-neutral-500">{sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Scope & Resolution */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 block mb-1.5">
                Scope
              </span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as ExportScope)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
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
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 block mb-1.5">
                Resolution (DPI)
              </span>
              <select
                value={dpi}
                onChange={(e) => setDpi(Number(e.target.value))}
                disabled={format === 'svg'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 disabled:opacity-50"
              >
                <option value={300}>300 DPI — Print Ready (40&quot;+)</option>
                <option value={150}>150 DPI — Medium Proof</option>
                <option value={72}>72 DPI — Quick Preview</option>
              </select>
            </label>
          </div>

          {/* Exact Output Spec Summary */}
          <div className="rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 p-3 space-y-1 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-neutral-500">Physical Print Size:</span>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                {dims.widthIn}&quot; × {dims.heightIn}&quot; ({dims.widthCm} × {dims.heightCm} cm)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Pixel Dimensions:</span>
              <span className="font-mono text-neutral-800 dark:text-neutral-200">
                {format === 'svg'
                  ? 'Infinite Vector (40" viewBox)'
                  : `${dims.widthPx.toLocaleString()} × ${dims.heightPx.toLocaleString()} px`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Aspect Ratio:</span>
              <span className="text-neutral-700 dark:text-neutral-300">
                {state.aspectRatio.label}
              </span>
            </div>
          </div>

          {exporting && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-neutral-600 dark:text-neutral-300 tabular-nums">
                <span>Rendering print file...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {statusMsg && !exporting && (
            <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
              {statusMsg}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-neutral-50 dark:bg-neutral-900/80 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(() => window.print(), 100);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-200"
          >
            <Printer className="w-3.5 h-3.5" />
            Browser Print
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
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
