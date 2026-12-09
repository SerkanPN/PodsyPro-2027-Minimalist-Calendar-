import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Magnet,
  Redo2,
  Ruler,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CalendarMode } from '../types/studio';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';

interface StudioToolbarProps {
  year: number;
  selectedMonth: number;
  calendarMode?: CalendarMode;
  onSwitchCalendarMode?: (mode: CalendarMode) => void;
  snapEnabled: boolean;
  gridVisible: boolean;
  rulersVisible?: boolean;
  zoomMode: 'fit' | number;
  canUndo: boolean;
  canRedo: boolean;
  historyStep?: number;
  historyTotal?: number;
  onScrubHistory?: (step: number) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleSnap: () => void;
  onToggleGrid: () => void;
  onToggleRulers?: () => void;
  onChangeZoom: (z: 'fit' | number) => void;
}

export const StudioToolbar: React.FC<StudioToolbarProps> = ({
  year,
  selectedMonth,
  calendarMode = 'monthly',
  onSwitchCalendarMode,
  snapEnabled,
  gridVisible,
  rulersVisible = false,
  zoomMode,
  canUndo,
  canRedo,
  historyStep = 0,
  historyTotal = 1,
  onScrubHistory,
  onPrevMonth,
  onNextMonth,
  onUndo,
  onRedo,
  onToggleSnap,
  onToggleGrid,
  onToggleRulers,
  onChangeZoom,
}) => {
  return (
    <div className="min-h-10 shrink-0 px-2.5 py-1.5 border-b border-neutral-800 bg-neutral-900 flex flex-wrap items-center justify-between gap-2">
      {/* Left: Document & History Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-0.5 border border-neutral-700 rounded-lg p-0.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {onScrubHistory && (
          <div
            className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-neutral-700 bg-neutral-800/80 text-[10px] text-neutral-300"
            title={`History Timeline: Step ${historyStep + 1} of ${Math.max(1, historyTotal)} (Drag slider to scrub history)`}
          >
            <span className="font-mono tabular-nums text-neutral-400">
              {historyStep + 1}/{Math.max(1, historyTotal)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(0, historyTotal - 1)}
              value={historyStep}
              disabled={historyTotal <= 1}
              onChange={(e) => onScrubHistory(Number(e.target.value))}
              aria-label="History scrubber slider"
              className="w-16 accent-blue-500 cursor-pointer disabled:opacity-30 h-1.5"
            />
          </div>
        )}

        {onSwitchCalendarMode && (
          <div
            className="flex items-center rounded-lg bg-neutral-800 p-0.5 border border-neutral-700 text-[11px]"
            role="group"
            aria-label="Calendar Version"
          >
            <button
              type="button"
              data-testid="mode-monthly-btn"
              onClick={() => onSwitchCalendarMode('monthly')}
              title="Monthly Planner Version (12 separate pages)"
              className={`px-2 py-0.5 rounded-md whitespace-nowrap transition-colors ${
                calendarMode === 'monthly'
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              12P Monthly
            </button>
            <button
              type="button"
              data-testid="mode-yearly-btn"
              onClick={() => onSwitchCalendarMode('yearly')}
              title="Single-Page 12-Month Calendar (No planner)"
              className={`px-2 py-0.5 rounded-md whitespace-nowrap transition-colors ${
                calendarMode === 'yearly'
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              1P All-12
            </button>
          </div>
        )}

        <div className="flex items-center gap-0.5 border border-neutral-700 rounded-lg px-0.5 py-0.5">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label={calendarMode === 'yearly' ? 'Previous Theme Preset' : 'Previous Month'}
            title={calendarMode === 'yearly' ? 'Cycle month color palette' : 'Previous Month'}
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span
            data-testid="active-month-label"
            className="text-[11px] font-semibold text-neutral-100 px-1.5 min-w-[92px] text-center tabular-nums whitespace-nowrap"
          >
            {calendarMode === 'yearly'
              ? `${year} (All 12)`
              : `${UI_MONTH_NAMES_EN[selectedMonth]} ${year}`}
          </span>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label={calendarMode === 'yearly' ? 'Next Theme Preset' : 'Next Month'}
            title={calendarMode === 'yearly' ? 'Cycle month color palette' : 'Next Month'}
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right: View Toggles & Zoom */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleGrid}
          aria-pressed={gridVisible}
          aria-label="Toggle grid visibility"
          title="Toggle Calendar Grid (Shortcut: G)"
          className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors ${
            gridVisible
              ? 'border-blue-500 bg-blue-950/50 text-blue-400'
              : 'border-neutral-700 text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Grid3X3 className="w-3 h-3" />
          <span>Grid</span>
        </button>

        <button
          type="button"
          onClick={onToggleSnap}
          aria-pressed={snapEnabled}
          aria-label="Snap guides"
          title="Magnetic Alignment Guides"
          className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors ${
            snapEnabled
              ? 'border-blue-500 bg-blue-950/50 text-blue-400'
              : 'border-neutral-700 text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Magnet className="w-3 h-3" />
          <span>Snap</span>
        </button>

        {onToggleRulers && (
          <button
            type="button"
            onClick={onToggleRulers}
            aria-pressed={rulersVisible}
            aria-label="Toggle inch rulers"
            title="Toggle Inch Rulers Overlay (Shortcut: R)"
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors ${
              rulersVisible
                ? 'border-blue-500 bg-blue-950/50 text-blue-400'
                : 'border-neutral-700 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Ruler className="w-3 h-3" />
            <span className="hidden xl:inline">Rulers</span>
          </button>
        )}

        <div className="flex items-center gap-0.5 border border-neutral-700 rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => {
              const cur = zoomMode === 'fit' ? 1 : zoomMode;
              onChangeZoom(Math.max(0.4, Math.round((cur - 0.15) * 100) / 100));
            }}
            aria-label="Zoom out"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeZoom('fit')}
            aria-label="Reset zoom to fit"
            className="px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-neutral-200 hover:bg-neutral-800 rounded whitespace-nowrap"
          >
            {zoomMode === 'fit' ? 'Fit' : `${Math.round(zoomMode * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => {
              const cur = zoomMode === 'fit' ? 1 : zoomMode;
              onChangeZoom(Math.min(2, Math.round((cur + 0.15) * 100) / 100));
            }}
            aria-label="Zoom in"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
