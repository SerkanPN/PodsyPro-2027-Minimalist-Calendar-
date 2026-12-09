import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  HelpCircle,
  Lock,
  Magnet,
  Redo2,
  Ruler,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AlignMode, CalendarMode, DistributeAxis } from '../types/studio';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';

interface StudioToolbarProps {
  year: number;
  selectedMonth: number;
  calendarMode?: CalendarMode;
  onSwitchCalendarMode?: (mode: CalendarMode) => void;
  selectedCount: number;
  alignTarget: 'canvas' | 'selection';
  snapEnabled: boolean;
  gridVisible: boolean;
  rulersVisible?: boolean;
  anySelectedLocked: boolean;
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
  onChangeAlignTarget: (t: 'canvas' | 'selection') => void;
  onAlign: (mode: AlignMode) => void;
  onDistribute: (axis: DistributeAxis) => void;
  onToggleSnap: () => void;
  onToggleGrid: () => void;
  onToggleRulers?: () => void;
  onOpenShortcuts?: () => void;
  onToggleSelectedLock: () => void;
  onChangeZoom: (z: 'fit' | number) => void;
}

export const StudioToolbar: React.FC<StudioToolbarProps> = ({
  year,
  selectedMonth,
  calendarMode = 'monthly',
  onSwitchCalendarMode,
  selectedCount,
  alignTarget,
  snapEnabled,
  gridVisible,
  rulersVisible = false,
  anySelectedLocked,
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
  onChangeAlignTarget,
  onAlign,
  onDistribute,
  onToggleSnap,
  onToggleGrid,
  onToggleRulers,
  onOpenShortcuts,
  onToggleSelectedLock,
  onChangeZoom,
}) => {
  const alignDisabled = selectedCount === 0;
  const distDisabled = alignTarget === 'canvas' ? selectedCount === 0 : selectedCount < 3;

  return (
    <div className="min-h-10 shrink-0 px-2 py-1.5 border-b border-neutral-800 bg-neutral-900 flex flex-wrap items-center justify-between gap-1.5">
      {/* Left: Undo/Redo & History Scrubber Slider & Month Nav */}
      <div className="flex items-center gap-1.5 shrink-0">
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

        {/* Visual History Slider / Scrubber */}
        {onScrubHistory && (
          <div
            className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded-lg border border-neutral-700 bg-neutral-800/80 text-[10px] text-neutral-300"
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
              className="w-14 md:w-18 accent-blue-500 cursor-pointer disabled:opacity-30 h-1.5"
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
            className="text-[11px] font-semibold text-neutral-100 px-1 min-w-[88px] text-center tabular-nums whitespace-nowrap"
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

      {/* Center: Align & Distribute Tools */}
      <div className="flex items-center gap-1 shrink-0">
        <div
          className="flex items-center rounded-lg bg-neutral-800 p-0.5 text-[11px]"
          role="group"
          aria-label="Alignment Target"
        >
          <button
            type="button"
            onClick={() => onChangeAlignTarget('canvas')}
            title="Align to Canvas"
            className={`px-1.5 py-0.5 rounded-md whitespace-nowrap transition-colors ${
              alignTarget === 'canvas'
                ? 'bg-neutral-700 text-neutral-100 font-medium shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Canvas
          </button>
          <button
            type="button"
            onClick={() => onChangeAlignTarget('selection')}
            disabled={selectedCount < 2}
            title="Align to Selection (2+ layers)"
            className={`px-1.5 py-0.5 rounded-md whitespace-nowrap transition-colors disabled:opacity-40 ${
              alignTarget === 'selection'
                ? 'bg-neutral-700 text-neutral-100 font-medium shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Selection
          </button>
        </div>

        <div className="flex items-center gap-0.5 border border-neutral-700 rounded-lg p-0.5">
          <button
            type="button"
            disabled={alignDisabled}
            onClick={() => onAlign('left')}
            aria-label="Align left"
            title="Align Left"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignStartVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={alignDisabled}
            onClick={() => onAlign('centerX')}
            aria-label="Center horizontally"
            title="Center Horizontally (Shortcut: H)"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignCenterVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={alignDisabled}
            onClick={() => onAlign('right')}
            aria-label="Align right"
            title="Align Right"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignEndVertical className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-3.5 bg-neutral-700 mx-0.5" />
          <button
            type="button"
            disabled={alignDisabled}
            onClick={() => onAlign('top')}
            aria-label="Align top"
            title="Align Top"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignStartHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={alignDisabled}
            onClick={() => onAlign('centerY')}
            aria-label="Center vertically"
            title="Center Vertically (Shortcut: V)"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignCenterHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={alignDisabled}
            onClick={() => onAlign('bottom')}
            aria-label="Align bottom"
            title="Align Bottom"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignEndHorizontal className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-3.5 bg-neutral-700 mx-0.5" />
          <button
            type="button"
            disabled={distDisabled}
            onClick={() => onDistribute('horizontal')}
            aria-label="Distribute horizontally"
            title="Distribute Horizontally (3+ layers)"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignHorizontalDistributeCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={distDisabled}
            onClick={() => onDistribute('vertical')}
            aria-label="Distribute vertically"
            title="Distribute Vertically (3+ layers)"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-300 disabled:opacity-30"
          >
            <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Grid, Lock, Snap & Zoom */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleGrid}
          aria-pressed={gridVisible}
          aria-label="Toggle grid visibility"
          title="Toggle Calendar Grid (Shortcut: G)"
          className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors ${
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
          disabled={selectedCount === 0}
          onClick={onToggleSelectedLock}
          aria-pressed={anySelectedLocked}
          aria-label="Lock or unlock selected layers"
          title="Lock / Unlock Selected (Shortcut: L)"
          className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors disabled:opacity-30 ${
            anySelectedLocked
              ? 'border-amber-500 bg-amber-950/40 text-amber-400'
              : 'border-neutral-700 text-neutral-400 hover:text-neutral-200'
          }`}
        >
          {anySelectedLocked ? (
            <Lock className="w-3 h-3" />
          ) : (
            <Unlock className="w-3 h-3" />
          )}
          <span>Lock</span>
        </button>

        <button
          type="button"
          onClick={onToggleSnap}
          aria-pressed={snapEnabled}
          aria-label="Snap guides"
          title="Magnetic Alignment Guides"
          className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors ${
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
            className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors ${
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

        {onOpenShortcuts && (
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts help"
            title="Keyboard Shortcuts (?)"
            className="p-1 rounded-lg border border-neutral-700 text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
