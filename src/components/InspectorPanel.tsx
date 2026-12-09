import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  Copy,
  Crosshair,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  RotateCcw,
  RotateCw,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  AlignMode,
  BlendMode,
  BoundingBox,
  CanvasLayer,
  ColorRole,
  DistributeAxis,
  MonthTheme,
  StudioState,
} from '../types/studio';
import {
  UI_MONTH_NAMES_EN,
  getDaysInMonth,
  getHolidaysForYear,
} from '../utils/calendarMath';
import {
  alignLayers,
  centerLayersOnCanvas,
  distributeLayers,
  flipSelectedLayers,
  getGroupBounds,
  resizeGroupLayers,
  rotateGroupLayers,
} from '../utils/layoutEngine';
import {
  SPECIAL_DAY_STICKERS,
  stickerToDataUri,
} from '../utils/stickers';
import { FontPicker } from './FontPicker';

interface InspectorPanelProps {
  state: StudioState;
  allLayers: CanvasLayer[];
  selectedLayers: CanvasLayer[];
  currentTheme: MonthTheme;
  alignTarget?: 'canvas' | 'selection';
  onChangeAlignTarget?: (t: 'canvas' | 'selection') => void;
  onAlign?: (mode: AlignMode) => void;
  onDistribute?: (axis: DistributeAxis) => void;
  onDuplicateLayer?: (id: string) => void;
  onUpdateLayer: (id: string, patch: Partial<CanvasLayer>) => void;
  onCommitLayers: (layers: CanvasLayer[]) => void;
  onDeleteLayer: (id: string) => void;
  onUpdateDayNote: (day: number, value: string) => void;
}

const BLEND_MODES: { value: BlendMode; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'color-burn', label: 'Color Burn' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
];

const ArrangeAlignSection: React.FC<{
  allLayers: CanvasLayer[];
  selectedIds: string[];
  alignTarget: 'canvas' | 'selection';
  onChangeAlignTarget?: (t: 'canvas' | 'selection') => void;
  onAlign?: (mode: AlignMode) => void;
  onDistribute?: (axis: DistributeAxis) => void;
  onCommitLayers: (layers: CanvasLayer[]) => void;
}> = ({
  allLayers,
  selectedIds,
  alignTarget,
  onChangeAlignTarget,
  onAlign,
  onDistribute,
  onCommitLayers,
}) => {
  const triggerAlign = (mode: AlignMode) => {
    if (onAlign) {
      onAlign(mode);
    } else {
      onCommitLayers(alignLayers(allLayers, selectedIds, mode, alignTarget));
    }
  };

  const triggerDistribute = (axis: DistributeAxis) => {
    if (onDistribute) {
      onDistribute(axis);
    } else {
      onCommitLayers(distributeLayers(allLayers, selectedIds, axis, alignTarget));
    }
  };

  const distDisabled = alignTarget === 'selection' && selectedIds.length < 3;

  return (
    <section
      aria-label="Arrange and Align"
      className="pt-3 border-t border-neutral-800 space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-neutral-300">
          Arrange &amp; Align
        </span>
        {onChangeAlignTarget && (
          <div
            className="flex items-center rounded-md bg-neutral-800 p-0.5 border border-neutral-700 text-[10px]"
            role="group"
            aria-label="Alignment Target"
          >
            <button
              type="button"
              onClick={() => onChangeAlignTarget('canvas')}
              className={`px-1.5 py-0.5 rounded transition-colors ${
                alignTarget === 'canvas'
                  ? 'bg-neutral-700 text-neutral-100 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Canvas
            </button>
            <button
              type="button"
              disabled={selectedIds.length < 2}
              onClick={() => onChangeAlignTarget('selection')}
              className={`px-1.5 py-0.5 rounded transition-colors disabled:opacity-40 ${
                alignTarget === 'selection'
                  ? 'bg-neutral-700 text-neutral-100 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Selection
            </button>
          </div>
        )}
      </div>

      {/* Horizontal & Vertical Alignment */}
      <div className="grid grid-cols-6 gap-1">
        <button
          type="button"
          onClick={() => triggerAlign('left')}
          aria-label="Align left"
          title="Align Left"
          className="flex items-center justify-center py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300 hover:text-white"
        >
          <AlignStartVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => triggerAlign('centerX')}
          aria-label="Center horizontally"
          title="Center Horizontally (H)"
          className="flex items-center justify-center py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300 hover:text-white"
        >
          <AlignCenterVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => triggerAlign('right')}
          aria-label="Align right"
          title="Align Right"
          className="flex items-center justify-center py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300 hover:text-white"
        >
          <AlignEndVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => triggerAlign('top')}
          aria-label="Align top"
          title="Align Top"
          className="flex items-center justify-center py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300 hover:text-white"
        >
          <AlignStartHorizontal className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => triggerAlign('centerY')}
          aria-label="Center vertically"
          title="Center Vertically (V)"
          className="flex items-center justify-center py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300 hover:text-white"
        >
          <AlignCenterHorizontal className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => triggerAlign('bottom')}
          aria-label="Align bottom"
          title="Align Bottom"
          className="flex items-center justify-center py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-neutral-300 hover:text-white"
        >
          <AlignEndHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Center on Canvas, Flip & Distribute Evenly */}
      <div className="grid grid-cols-5 gap-1">
        <button
          type="button"
          onClick={() => onCommitLayers(centerLayersOnCanvas(allLayers, selectedIds, 'both'))}
          aria-label="Center on Canvas"
          title="Center on Canvas (Both Axes)"
          className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-[10px] font-medium text-neutral-200"
        >
          <Crosshair className="w-3 h-3 text-blue-400" />
          <span>Center</span>
        </button>
        <button
          type="button"
          onClick={() => onCommitLayers(flipSelectedLayers(allLayers, selectedIds, 'horizontal'))}
          aria-label="Flip Horizontally"
          title="Flip Horizontally"
          className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-[10px] font-medium text-neutral-200"
        >
          <FlipHorizontal2 className="w-3 h-3" />
          <span>Flip H</span>
        </button>
        <button
          type="button"
          onClick={() => onCommitLayers(flipSelectedLayers(allLayers, selectedIds, 'vertical'))}
          aria-label="Flip Vertically"
          title="Flip Vertically"
          className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-[10px] font-medium text-neutral-200"
        >
          <FlipVertical2 className="w-3 h-3" />
          <span>Flip V</span>
        </button>
        <button
          type="button"
          disabled={distDisabled}
          onClick={() => triggerDistribute('horizontal')}
          aria-label="Distribute horizontally"
          title="Distribute Horizontally"
          className="flex items-center justify-center gap-0.5 py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-[10px] font-medium text-neutral-200 disabled:opacity-35"
        >
          <AlignHorizontalDistributeCenter className="w-3 h-3" />
          <span>Dist H</span>
        </button>
        <button
          type="button"
          disabled={distDisabled}
          onClick={() => triggerDistribute('vertical')}
          aria-label="Distribute vertically"
          title="Distribute Vertically"
          className="flex items-center justify-center gap-0.5 py-1.5 rounded-md border border-neutral-700 bg-neutral-800/70 hover:bg-neutral-800 text-[10px] font-medium text-neutral-200 disabled:opacity-35"
        >
          <AlignVerticalDistributeCenter className="w-3 h-3" />
          <span>Dist V</span>
        </button>
      </div>
    </section>
  );
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  state,
  allLayers,
  selectedLayers,
  currentTheme,
  alignTarget = 'canvas',
  onChangeAlignTarget,
  onAlign,
  onDistribute,
  onDuplicateLayer,
  onUpdateLayer,
  onCommitLayers,
  onDeleteLayer,
  onUpdateDayNote,
}) => {
  const [selectedDay, setSelectedDay] = useState(1);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const daysInMonth = getDaysInMonth(state.year, state.selectedMonth);
  const safeDay = Math.min(selectedDay, daysInMonth);
  const holidays = getHolidaysForYear(state.year, state.holidayPreset);
  const noteKey = `${state.year}-${state.selectedMonth}-${safeDay}`;
  const activeDayNote =
    state.dayNotes[noteKey] !== undefined
      ? state.dayNotes[noteKey]
      : holidays[`${state.selectedMonth}-${safeDay}`] ?? '';

  if (selectedLayers.length === 0) {
    return (
      <div className="h-full overflow-y-auto p-3.5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-neutral-200">
            Inspector
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Select an element on the canvas or Layers panel. Hold{' '}
            <kbd className="px-1 py-0.5 rounded bg-neutral-800 font-mono text-[10px]">
              Shift
            </kbd>{' '}
            + click or drag on the canvas to select and transform a group.
          </p>
        </div>

        {/* Quick Day Note / Holiday Editor */}
        <section className="pt-3 border-t border-neutral-800 space-y-2.5">
          <h4 className="text-xs font-semibold text-neutral-200">
            Day Notes &amp; Holidays ({UI_MONTH_NAMES_EN[state.selectedMonth]}{' '}
            {state.year})
          </h4>
          <p className="text-[11px] text-neutral-400">
            Double-click any calendar cell on the canvas to edit inline.
          </p>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
              const k = `${state.year}-${state.selectedMonth}-${d}`;
              const hasNote = Boolean(
                state.dayNotes[k] !== undefined
                  ? state.dayNotes[k]
                  : holidays[`${state.selectedMonth}-${d}`]
              );
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className={`py-1 rounded text-[11px] font-mono tabular-nums transition-colors ${
                    safeDay === d
                      ? 'bg-blue-600 text-white font-semibold'
                      : hasNote
                      ? 'bg-blue-950/50 text-blue-300 border border-blue-800'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-1">
              {UI_MONTH_NAMES_EN[state.selectedMonth]} {safeDay} Note
            </span>
            <input
              type="text"
              value={activeDayNote}
              placeholder="Birthday, event, or custom holiday..."
              onChange={(e) => onUpdateDayNote(safeDay, e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
            />
          </label>
        </section>
      </div>
    );
  }

  if (selectedLayers.length > 1) {
    const groupBounds = getGroupBounds(selectedLayers)!;
    const selectedIds = selectedLayers.map((l) => l.id);
    const anyUnlockedInGroup = selectedLayers.some((l) => !l.locked);
    const canvasAspect =
      Math.max(0.1, state.aspectRatio.w) / Math.max(0.1, state.aspectRatio.h);

    const applyGroupBounds = (patch: Partial<BoundingBox>) => {
      const nextBounds: BoundingBox = {
        ...groupBounds,
        ...patch,
      };
      onCommitLayers(
        resizeGroupLayers(allLayers, selectedIds, groupBounds, nextBounds)
      );
    };

    const applyGroupRotate = (deltaDeg: number) => {
      const center = {
        x: groupBounds.x + groupBounds.width / 2,
        y: groupBounds.y + groupBounds.height / 2,
      };
      onCommitLayers(
        rotateGroupLayers(allLayers, selectedIds, center, deltaDeg, canvasAspect)
      );
    };

    const avgGroupOpacityPct = Math.round(
      (selectedLayers.reduce((sum, l) => sum + l.opacity, 0) / selectedLayers.length) * 100
    );

    const applyGroupOpacity = (pct: number) => {
      const nextOpacity = Math.max(0, Math.min(1, pct / 100));
      const selSet = new Set(selectedIds);
      onCommitLayers(
        allLayers.map((l) => (selSet.has(l.id) ? { ...l, opacity: nextOpacity } : l))
      );
    };

    const toggleGroupLock = () => {
      const selSet = new Set(selectedIds);
      onCommitLayers(
        allLayers.map((l) =>
          selSet.has(l.id) ? { ...l, locked: anyUnlockedInGroup } : l
        )
      );
    };

    return (
      <div className="h-full overflow-y-auto p-3.5 space-y-3.5">
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-neutral-800">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-neutral-200">
              Group Selection ({selectedLayers.length} layers)
            </h3>
            <p className="text-[11px] text-neutral-400">
              Collective transform &amp; alignment syncs across all months.
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleGroupLock}
              aria-label={anyUnlockedInGroup ? 'Lock selected layers' : 'Unlock selected layers'}
              title={anyUnlockedInGroup ? 'Lock Selected (L)' : 'Unlock Selected (L)'}
              className={`p-1.5 rounded-lg border ${
                !anyUnlockedInGroup
                  ? 'border-amber-500 bg-amber-950/40 text-amber-400'
                  : 'border-neutral-700 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100'
              }`}
            >
              {anyUnlockedInGroup ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => selectedIds.forEach((id) => onDeleteLayer(id))}
              aria-label="Delete selected layers"
              title="Delete Selected"
              className="p-1.5 rounded-lg border border-neutral-700 text-rose-500 hover:bg-rose-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <ArrangeAlignSection
          allLayers={allLayers}
          selectedIds={selectedIds}
          alignTarget={alignTarget}
          onChangeAlignTarget={onChangeAlignTarget}
          onAlign={onAlign}
          onDistribute={onDistribute}
          onCommitLayers={onCommitLayers}
        />

        {/* Collective Group Transform */}
        <section className="pt-3 border-t border-neutral-800 space-y-2.5">
          <h4 className="text-xs font-semibold text-neutral-300">
            Group Transform (%)
          </h4>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] text-neutral-500 block mb-0.5">Group X</span>
              <input
                type="number"
                step={0.5}
                value={Number(groupBounds.x.toFixed(1))}
                onChange={(e) => applyGroupBounds({ x: Number(e.target.value) })}
                className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-neutral-500 block mb-0.5">Group Y</span>
              <input
                type="number"
                step={0.5}
                value={Number(groupBounds.y.toFixed(1))}
                onChange={(e) => applyGroupBounds({ y: Number(e.target.value) })}
                className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-neutral-500 block mb-0.5">Group Width</span>
              <input
                type="number"
                min={4}
                max={100}
                step={0.5}
                value={Number(groupBounds.width.toFixed(1))}
                onChange={(e) =>
                  applyGroupBounds({ width: Math.max(4, Number(e.target.value)) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-neutral-500 block mb-0.5">Group Height</span>
              <input
                type="number"
                min={2}
                max={100}
                step={0.5}
                value={Number(groupBounds.height.toFixed(1))}
                onChange={(e) =>
                  applyGroupBounds({ height: Math.max(2, Number(e.target.value)) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] text-neutral-500 block">
              Rotate Group Around Center
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => applyGroupRotate(-15)}
                className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-neutral-700 hover:bg-neutral-800 text-xs font-mono tabular-nums"
              >
                <RotateCcw className="w-3 h-3" />
                15°
              </button>
              <button
                type="button"
                onClick={() => applyGroupRotate(-5)}
                className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-neutral-700 hover:bg-neutral-800 text-xs font-mono tabular-nums"
              >
                -5°
              </button>
              <button
                type="button"
                onClick={() => applyGroupRotate(5)}
                className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-neutral-700 hover:bg-neutral-800 text-xs font-mono tabular-nums"
              >
                +5°
              </button>
              <button
                type="button"
                onClick={() => applyGroupRotate(15)}
                className="flex items-center justify-center gap-1 py-1.5 rounded-md border border-neutral-700 hover:bg-neutral-800 text-xs font-mono tabular-nums"
              >
                <RotateCw className="w-3 h-3" />
                15°
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-neutral-400 mb-1 tabular-nums">
              <span>Group Opacity</span>
              <span>{avgGroupOpacityPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label="Group opacity"
              value={avgGroupOpacityPct}
              onChange={(e) => applyGroupOpacity(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
        </section>

        <div className="space-y-1.5 pt-2 border-t border-neutral-800">
          <span className="text-[11px] font-medium text-neutral-500 block">
            Selected Layers
          </span>
          {selectedLayers.map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-neutral-800 bg-neutral-900 text-xs"
            >
              <span className="truncate font-medium text-neutral-200">
                {l.name}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                {Math.round(l.x)}%, {Math.round(l.y)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const layer = selectedLayers[0];
  const update = (patch: Partial<CanvasLayer>) => onUpdateLayer(layer.id, patch);

  const hasTypography =
    layer.kind === 'monthTitle' ||
    layer.kind === 'yearLabel' ||
    layer.kind === 'weekdayHeader' ||
    layer.kind === 'miniCalendar' ||
    layer.kind === 'calendarGrid' ||
    layer.kind === 'yearlyGrid' ||
    layer.kind === 'text';

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-800">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-neutral-100 truncate">
            {layer.name}
          </div>
          <div className="text-[11px] text-neutral-400">
            Layer Properties
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onDuplicateLayer && (
            <button
              type="button"
              onClick={() => onDuplicateLayer(layer.id)}
              aria-label="Duplicate layer"
              title="Duplicate Layer (Ctrl+D)"
              className="p-1.5 rounded-lg border border-neutral-700 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => update({ locked: !layer.locked })}
            aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
            title={layer.locked ? 'Unlock Layer (L)' : 'Lock Layer (L)'}
            className={`p-1.5 rounded-lg border ${
              layer.locked
                ? 'border-amber-500 bg-amber-950/40 text-amber-400'
                : 'border-neutral-700 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100'
            }`}
          >
            {layer.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onDeleteLayer(layer.id)}
            aria-label="Delete layer"
            title="Delete Layer"
            className="p-1.5 rounded-lg border border-neutral-700 text-rose-500 hover:bg-rose-950/40"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Typography Section (top for fast font editing) */}
      {hasTypography && (
        <section className="space-y-3">
          <FontPicker
            value={layer.fontFamily}
            onChange={(fontFamily) => update({ fontFamily })}
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[11px] text-neutral-400 mb-1 tabular-nums">
                <span>Font Scale</span>
                <span>{Math.round((layer.fontSizeScale || 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.05}
                value={layer.fontSizeScale || 1}
                onChange={(e) => update({ fontSizeScale: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-neutral-400 mb-1 tabular-nums">
                <span>Tracking</span>
                <span>{layer.letterSpacing.toFixed(2)}em</span>
              </div>
              <input
                type="range"
                min={-0.08}
                max={0.4}
                step={0.01}
                value={layer.letterSpacing}
                onChange={(e) => update({ letterSpacing: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center rounded-lg border border-neutral-700 overflow-hidden">
              {(['left', 'center', 'right'] as const).map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => update({ textAlign: al })}
                  aria-label={`Text align: ${al}`}
                  className={`p-1.5 ${
                    layer.textAlign === al
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {al === 'left' ? (
                    <AlignLeft className="w-3.5 h-3.5" />
                  ) : al === 'center' ? (
                    <AlignCenter className="w-3.5 h-3.5" />
                  ) : (
                    <AlignRight className="w-3.5 h-3.5" />
                  )}
                </button>
              ))}
            </div>

            <select
              value={layer.textTransform}
              onChange={(e) =>
                update({
                  textTransform: e.target.value as CanvasLayer['textTransform'],
                })
              }
              aria-label="Text case"
              className="px-2 py-1 text-xs rounded-md border border-neutral-700 bg-neutral-800 text-neutral-100"
            >
              <option value="uppercase">UPPERCASE</option>
              <option value="none">Normal</option>
              <option value="lowercase">lowercase</option>
            </select>
          </div>
        </section>
      )}

      {/* Color Section */}
      {layer.kind !== 'image' && (
        <section className="pt-3 border-t border-neutral-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-300">
              Color (This Month)
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  ['title', currentTheme.title, 'Title'],
                  ['ink', currentTheme.ink, 'Ink'],
                  ['accent', currentTheme.accent, 'Accent'],
                ] as [ColorRole, string, string][]
              ).map(([role, hex, tip]) => (
                <button
                  key={role}
                  type="button"
                  title={`Palette Role: ${tip}`}
                  onClick={() => update({ colorRole: role, color: hex })}
                  className={`w-5 h-5 rounded-full border-2 ${
                    layer.colorRole === role
                      ? 'border-blue-500 scale-110'
                      : 'border-neutral-600'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="color"
              value={layer.color}
              aria-label="Layer color"
              onChange={(e) =>
                update({ colorRole: 'custom', color: e.target.value })
              }
              className="w-8 h-7 rounded border border-neutral-700 p-0 cursor-pointer"
            />
            <input
              type="text"
              value={layer.color}
              maxLength={7}
              onChange={(e) => {
                if (/^#[0-9a-f]{6}$/i.test(e.target.value)) {
                  update({ colorRole: 'custom', color: e.target.value.toLowerCase() });
                }
              }}
              className="flex-1 px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800 text-neutral-100"
            />
          </div>
        </section>
      )}

      {/* Arrange & Align */}
      <ArrangeAlignSection
        allLayers={allLayers}
        selectedIds={[layer.id]}
        alignTarget={alignTarget}
        onChangeAlignTarget={onChangeAlignTarget}
        onAlign={onAlign}
        onDistribute={onDistribute}
        onCommitLayers={onCommitLayers}
      />

      {/* Position & Size */}
      <section className="pt-3 border-t border-neutral-800 space-y-2">
        <h4 className="text-xs font-semibold text-neutral-300">
          Position &amp; Size (%)
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-0.5">X Position</span>
            <input
              type="number"
              step={0.5}
              disabled={layer.locked}
              value={Number(layer.x.toFixed(1))}
              onChange={(e) => update({ x: Number(e.target.value) })}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800 disabled:opacity-50"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-0.5">Y Position</span>
            <input
              type="number"
              step={0.5}
              disabled={layer.locked}
              value={Number(layer.y.toFixed(1))}
              onChange={(e) => update({ y: Number(e.target.value) })}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800 disabled:opacity-50"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-0.5">Width</span>
            <input
              type="number"
              min={2}
              max={100}
              step={0.5}
              disabled={layer.locked}
              value={Number(layer.width.toFixed(1))}
              onChange={(e) => update({ width: Math.max(2, Number(e.target.value)) })}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800 disabled:opacity-50"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-0.5">Height</span>
            <input
              type="number"
              min={1}
              max={100}
              step={0.5}
              disabled={layer.locked}
              value={Number(layer.height.toFixed(1))}
              onChange={(e) => update({ height: Math.max(1, Number(e.target.value)) })}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800 disabled:opacity-50"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-0.5">Rotation (°)</span>
            <input
              type="number"
              min={-180}
              max={180}
              step={1}
              disabled={layer.locked}
              value={layer.rotation}
              onChange={(e) => update({ rotation: Number(e.target.value) || 0 })}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-neutral-700 bg-neutral-800 disabled:opacity-50"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-0.5">Blend Mode</span>
            <select
              value={layer.blendMode}
              onChange={(e) => update({ blendMode: e.target.value as BlendMode })}
              className="w-full px-1.5 py-1 text-xs rounded-md border border-neutral-700 bg-neutral-800 text-neutral-100"
            >
              {BLEND_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-neutral-400 mb-1 tabular-nums">
            <span>Opacity</span>
            <span>{Math.round(layer.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            aria-label="Layer opacity"
            value={Math.round(layer.opacity * 100)}
            onChange={(e) =>
              update({ opacity: Math.max(0, Math.min(1, Number(e.target.value) / 100)) })
            }
            className="w-full accent-blue-600"
          />
        </div>

        {/* Drop Shadow Controls */}
        <div className="pt-2 border-t border-neutral-800/80 space-y-2">
          <label className="flex items-center justify-between text-xs text-neutral-200 cursor-pointer">
            <span className="font-medium">Drop Shadow</span>
            <input
              type="checkbox"
              checked={Boolean(layer.shadowEnabled)}
              onChange={(e) =>
                update({
                  shadowEnabled: e.target.checked,
                  shadowColor: layer.shadowColor ?? '#000000',
                  shadowBlur: layer.shadowBlur ?? 18,
                  shadowOffsetX: layer.shadowOffsetX ?? 0,
                  shadowOffsetY: layer.shadowOffsetY ?? 8,
                  shadowOpacity: layer.shadowOpacity ?? 0.35,
                })
              }
              className="accent-blue-500"
            />
          </label>

          {layer.shadowEnabled && (
            <div className="p-2 rounded-lg bg-neutral-950/70 border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-neutral-400">Shadow Color</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={layer.shadowColor || '#000000'}
                    onChange={(e) => update({ shadowColor: e.target.value })}
                    aria-label="Shadow color"
                    className="w-6 h-5 rounded border border-neutral-700 p-0 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-neutral-300">
                    {Math.round((layer.shadowOpacity ?? 0.35) * 100)}%
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <label className="block">
                  <span className="text-[10px] text-neutral-500 block">Blur</span>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={layer.shadowBlur ?? 18}
                    onChange={(e) => update({ shadowBlur: Number(e.target.value) || 0 })}
                    className="w-full px-1.5 py-0.5 text-[11px] font-mono rounded border border-neutral-700 bg-neutral-800 text-neutral-100"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-neutral-500 block">Offset X</span>
                  <input
                    type="number"
                    min={-50}
                    max={50}
                    value={layer.shadowOffsetX ?? 0}
                    onChange={(e) => update({ shadowOffsetX: Number(e.target.value) || 0 })}
                    className="w-full px-1.5 py-0.5 text-[11px] font-mono rounded border border-neutral-700 bg-neutral-800 text-neutral-100"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-neutral-500 block">Offset Y</span>
                  <input
                    type="number"
                    min={-50}
                    max={50}
                    value={layer.shadowOffsetY ?? 8}
                    onChange={(e) => update({ shadowOffsetY: Number(e.target.value) || 0 })}
                    className="w-full px-1.5 py-0.5 text-[11px] font-mono rounded border border-neutral-700 bg-neutral-800 text-neutral-100"
                  />
                </label>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                aria-label="Shadow opacity"
                value={layer.shadowOpacity ?? 0.35}
                onChange={(e) => update({ shadowOpacity: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
          )}
        </div>
      </section>

      {/* Kind-specific Controls */}
      {(layer.kind === 'monthTitle' || layer.kind === 'yearLabel' || layer.kind === 'text') && (
        <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <h4 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Text Content
          </h4>
          {layer.kind === 'text' ? (
            <textarea
              rows={3}
              value={layer.customText ?? ''}
              placeholder="Enter custom text..."
              onChange={(e) => update({ customText: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
            />
          ) : (
            <input
              type="text"
              value={layer.customText ?? ''}
              placeholder={
                layer.kind === 'monthTitle'
                  ? 'Leave blank for auto month name'
                  : 'Leave blank for auto year'
              }
              onChange={(e) => update({ customText: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
            />
          )}

          {layer.kind === 'monthTitle' && (
            <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={layer.autoFitWidth !== false}
                onChange={(e) => update({ autoFitWidth: e.target.checked })}
              />
              Auto-fit text width to frame
            </label>
          )}

          {layer.kind === 'text' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-neutral-500">Text Box Background</span>
                <input
                  type="color"
                  value={layer.textBgColor || '#ffffff'}
                  onChange={(e) => update({ textBgColor: e.target.value })}
                  className="w-6 h-5 rounded border border-neutral-300 p-0"
                />
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={layer.textBgOpacity ?? 0}
                onChange={(e) => update({ textBgOpacity: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
          )}
        </section>
      )}

      {layer.kind === 'miniCalendar' && (
        <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <h4 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Mini Calendar Options
          </h4>
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-1">Target Month</span>
            <select
              value={layer.miniMonthOffset ?? 1}
              onChange={(e) => update({ miniMonthOffset: Number(e.target.value) })}
              className="w-full px-2 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
            >
              <option value={-1}>Previous Month</option>
              <option value={1}>Next Month</option>
              <option value={2}>+2 Months Ahead</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={layer.showMiniHeader !== false}
              onChange={(e) => update({ showMiniHeader: e.target.checked })}
            />
            Show month header
          </label>
        </section>
      )}

      {layer.kind === 'calendarGrid' && (
        <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
          <h4 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Calendar Grid Settings
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                <span>Line Weight</span>
                <span>{(layer.borderWidth ?? 1.4).toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={0.2}
                value={layer.borderWidth ?? 1.4}
                onChange={(e) => update({ borderWidth: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                <span>Cell Padding</span>
                <span>{layer.cellPadding ?? 8}</span>
              </div>
              <input
                type="range"
                min={2}
                max={24}
                step={1}
                value={layer.cellPadding ?? 8}
                onChange={(e) => update({ cellPadding: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                <span>Day Number Size</span>
                <span>{Math.round((layer.dayNumberSize ?? 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.05}
                value={layer.dayNumberSize ?? 1}
                onChange={(e) => update({ dayNumberSize: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                <span>Note Text Size</span>
                <span>{Math.round((layer.noteTextSize ?? 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.05}
                value={layer.noteTextSize ?? 1}
                onChange={(e) => update({ noteTextSize: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={layer.showMoons !== false}
                onChange={(e) => update({ showMoons: e.target.checked })}
              />
              Show moon phases
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(layer.weekendTint)}
                onChange={(e) => update({ weekendTint: e.target.checked })}
              />
              Highlight weekend columns
            </label>
          </div>
        </section>
      )}

      {layer.kind === 'yearlyGrid' && (
        <section className="pt-3 border-t border-neutral-800 space-y-3">
          <h4 className="text-xs font-semibold text-neutral-200">
            12-Month Calendar Grid Settings
          </h4>

          <FontPicker
            label="Month Titles Font (JAN–DEC)"
            value={layer.yearlyMonthTitleFontFamily || layer.fontFamily}
            onChange={(fontFamily) => update({ yearlyMonthTitleFontFamily: fontFamily })}
          />

          <label className="block">
            <span className="text-[11px] text-neutral-400 block mb-1">
              Grid Columns Layout
            </span>
            <select
              value={String(layer.yearlyColumns ?? 'auto')}
              onChange={(e) => {
                const raw = e.target.value;
                update({
                  yearlyColumns:
                    raw === 'auto' ? 'auto' : (Number(raw) as 2 | 3 | 4 | 6),
                });
              }}
              className="w-full px-2 py-1.5 text-xs rounded-md border border-neutral-700 bg-neutral-800 text-neutral-100"
            >
              <option value="auto">Auto (Adapt to Aspect Ratio)</option>
              <option value="3">3 Columns × 4 Rows</option>
              <option value="4">4 Columns × 3 Rows</option>
              <option value="6">6 Columns × 2 Rows (Wide)</option>
              <option value="2">2 Columns × 6 Rows (Tall)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] text-neutral-400 block mb-1">
              Month Header Style
            </span>
            <select
              value={layer.yearlyHeaderStyle ?? 'rule'}
              onChange={(e) =>
                update({
                  yearlyHeaderStyle: e.target.value as 'minimal' | 'rule' | 'underline',
                })
              }
              className="w-full px-2 py-1.5 text-xs rounded-md border border-neutral-700 bg-neutral-800 text-neutral-100"
            >
              <option value="rule">Clean Thin Divider</option>
              <option value="underline">Bold Accent Bar</option>
              <option value="minimal">Minimal Typographic</option>
            </select>
          </label>

          <div>
            <div className="flex justify-between text-[11px] text-neutral-400 mb-1 tabular-nums">
              <span>Day Number Scale</span>
              <span>{Math.round((layer.dayNumberSize ?? 1) * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.05}
              value={layer.dayNumberSize ?? 1}
              onChange={(e) => update({ dayNumberSize: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(layer.weekendTint)}
                onChange={(e) => update({ weekendTint: e.target.checked })}
                className="accent-blue-500"
              />
              Highlight weekend days
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={layer.yearlyShowSpecialDots !== false}
                onChange={(e) => update({ yearlyShowSpecialDots: e.target.checked })}
                className="accent-blue-500"
              />
              Show holiday &amp; special-day dots
            </label>
          </div>
        </section>
      )}

      {layer.kind === 'shape' && (
        <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <h4 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Shape Properties
          </h4>
          <select
            value={layer.shapeType ?? 'rect'}
            onChange={(e) =>
              update({ shapeType: e.target.value as CanvasLayer['shapeType'] })
            }
            className="w-full px-2 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
          >
            <option value="rect">Rectangle / Frame</option>
            <option value="circle">Circle / Ellipse</option>
            <option value="line">Horizontal Rule</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between text-[11px] text-neutral-500 border border-neutral-200 dark:border-neutral-700 rounded-md px-2 py-1">
              <span>Fill</span>
              <input
                type="color"
                value={layer.fillColor ?? layer.color}
                onChange={(e) => update({ fillColor: e.target.value })}
                className="w-5 h-5 p-0 border-0"
              />
            </label>
            <label className="flex items-center justify-between text-[11px] text-neutral-500 border border-neutral-200 dark:border-neutral-700 rounded-md px-2 py-1">
              <span>Stroke</span>
              <input
                type="color"
                value={layer.strokeColor ?? layer.color}
                onChange={(e) => update({ strokeColor: e.target.value })}
                className="w-5 h-5 p-0 border-0"
              />
            </label>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
              <span>Fill Opacity</span>
              <span>{Math.round((layer.fillOpacity ?? 1) * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={layer.fillOpacity ?? 1}
              onChange={(e) => update({ fillOpacity: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[11px] text-neutral-500 block mb-1">
                Stroke Width
              </span>
              <input
                type="number"
                min={0}
                max={40}
                value={layer.strokeWidth ?? 2}
                onChange={(e) => update({ strokeWidth: Number(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              />
            </div>
            <div>
              <span className="text-[11px] text-neutral-500 block mb-1">
                Corner Radius
              </span>
              <input
                type="number"
                min={0}
                max={200}
                value={layer.cornerRadius ?? 0}
                onChange={(e) => update({ cornerRadius: Number(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-xs font-mono tabular-nums rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              />
            </div>
          </div>
        </section>
      )}

      {layer.kind === 'image' && (
        <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <h4 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Image Layer
          </h4>
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium"
          >
            <Upload className="w-3.5 h-3.5" />
            Replace Image
          </button>
          <input
            ref={imgInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') {
                  update({ imageUrl: reader.result });
                }
              };
              reader.readAsDataURL(file);
              e.target.value = '';
            }}
            className="hidden"
          />

          <select
            value={layer.imageFit ?? 'cover'}
            onChange={(e) =>
              update({ imageFit: e.target.value as 'cover' | 'contain' })
            }
            className="w-full px-2 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
          >
            <option value="cover">Fill Frame (Cover)</option>
            <option value="contain">Keep Aspect (Contain)</option>
          </select>

          <div>
            <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
              <span>Corner Radius</span>
              <span>{layer.cornerRadiusImg ?? 0}</span>
            </div>
            <input
              type="range"
              min={0}
              max={150}
              value={layer.cornerRadiusImg ?? 0}
              onChange={(e) => update({ cornerRadiusImg: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>
        </section>
      )}

      {layer.kind === 'sticker' && (
        <section className="pt-3 border-t border-neutral-800 space-y-2.5">
          <h4 className="text-xs font-semibold text-neutral-300">
            Sticker Graphic
          </h4>
          <div className="grid grid-cols-4 gap-1.5 max-h-56 overflow-y-auto p-1 rounded-lg border border-neutral-800 bg-neutral-950/60">
            {SPECIAL_DAY_STICKERS.map((st) => {
              const active = layer.stickerId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  title={`${st.name} (${st.occasion})`}
                  onClick={() => update({ stickerId: st.id, name: st.name })}
                  className={`p-1.5 rounded-lg border flex items-center justify-center transition-colors ${
                    active
                      ? 'border-blue-500 bg-blue-950/50'
                      : 'border-neutral-800 bg-neutral-900 hover:border-neutral-600'
                  }`}
                >
                  <img
                    src={stickerToDataUri(st.id, layer.color || '#e2e8f0')}
                    alt={st.name}
                    className="w-7 h-7 object-contain"
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
