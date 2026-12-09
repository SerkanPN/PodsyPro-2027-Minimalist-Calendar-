import React, { useEffect, useRef, useState } from 'react';
import { Edit3 } from 'lucide-react';
import type { StudioState } from '../types/studio';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';
import { BRAND_FOOTER_TEXT } from '../utils/layoutEngine';
import { CanvasLayerView } from './CanvasLayerView';

interface TwelveMonthOverviewProps {
  state: StudioState;
  onSelectMonth: (monthIndex: number) => void;
  onOpenMonthInEditor: (monthIndex: number) => void;
}

const MiniSheetCard: React.FC<{
  state: StudioState;
  monthIndex: number;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
}> = ({ state, monthIndex, isSelected, onSelect, onEdit }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 220, h: 290 });
  const monthData = state.months[monthIndex];
  const aspect = Math.max(0.1, state.aspectRatio.w) / Math.max(0.1, state.aspectRatio.h);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const h = w / aspect;
      setSize({ w, h });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspect]);

  const sortedLayers = [...monthData.layers]
    .filter((l) => l.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  const bg = monthData.background;
  const footerSize = Math.max(5, Math.min(size.w, size.h) * 0.0155);

  return (
    <div className="flex flex-col gap-1.5">
      <div
        ref={containerRef}
        role="button"
        tabIndex={0}
        aria-label={`${UI_MONTH_NAMES_EN[monthIndex]} calendar sheet`}
        onClick={onSelect}
        onDoubleClick={onEdit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onEdit();
          }
        }}
        className={`print-sheet relative w-full overflow-hidden shadow-md cursor-pointer transition-all ${
          isSelected
            ? 'ring-3 ring-blue-500 ring-offset-2 dark:ring-offset-neutral-950'
            : 'hover:shadow-xl'
        }`}
        style={{
          aspectRatio: `${state.aspectRatio.w} / ${state.aspectRatio.h}`,
          backgroundColor: bg.color || monthData.theme.bg,
        }}
      >
        {bg.imageUrl && (
          <img
            src={bg.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              objectFit:
                bg.imageFit === 'fill'
                  ? 'fill'
                  : bg.imageFit === 'tile'
                  ? 'cover'
                  : bg.imageFit,
              opacity: bg.imageOpacity,
            }}
          />
        )}
        {bg.overlayOpacity > 0 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: bg.overlayColor || '#000',
              opacity: bg.overlayOpacity,
            }}
          />
        )}

        {sortedLayers.map((layer) => (
          <div
            key={layer.id}
            className="absolute pointer-events-none"
            style={{
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              width: `${layer.width}%`,
              height: `${layer.height}%`,
              opacity: layer.opacity,
              mixBlendMode: layer.blendMode,
              transform:
                layer.rotation !== 0 ? `rotate(${layer.rotation}deg)` : undefined,
              zIndex: layer.zIndex,
            }}
          >
            <CanvasLayerView
              layer={layer}
              state={state}
              monthIndex={monthIndex}
              canvasW={size.w}
              canvasH={size.h}
            />
          </div>
        ))}

        {/* Fixed Uneditable Brand Footer */}
        <div
          className="absolute left-0 right-0 text-center pointer-events-none select-none z-40"
          style={{
            bottom: '1.4%',
            fontSize: `${footerSize}px`,
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            fontWeight: 600,
            letterSpacing: '0.14em',
            color: monthData.theme.ink,
            opacity: 0.72,
          }}
        >
          {BRAND_FOOTER_TEXT}
        </div>
      </div>

      <div className="no-print flex items-center justify-between px-0.5">
        <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
          {UI_MONTH_NAMES_EN[monthIndex]}
        </span>
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
        >
          <Edit3 className="w-3 h-3" />
          Edit
        </button>
      </div>
    </div>
  );
};

export const TwelveMonthOverview: React.FC<TwelveMonthOverviewProps> = ({
  state,
  onSelectMonth,
  onOpenMonthInEditor,
}) => {
  const isYearly = state.calendarMode === 'yearly';

  if (isYearly) {
    return (
      <div className="flex-1 h-full overflow-y-auto bg-neutral-100 dark:bg-neutral-950 p-6">
        <div className="max-w-3xl mx-auto">
          <div className="no-print flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {state.year} — Single-Page 12-Month Calendar Poster
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                All 12 months on one poster sheet (no planner boxes). Double-click to open in editor.
              </p>
            </div>
          </div>

          <div className="max-w-lg mx-auto">
            <MiniSheetCard
              state={state}
              monthIndex={state.selectedMonth}
              isSelected={true}
              onSelect={() => onSelectMonth(state.selectedMonth)}
              onEdit={() => onOpenMonthInEditor(state.selectedMonth)}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 h-full overflow-y-auto bg-neutral-100 dark:bg-neutral-950 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="no-print flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {state.year} — 12-Month Print Overview
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Double-click any month or click Edit to customize it in the studio.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {Array.from({ length: 12 }, (_, m) => (
            <MiniSheetCard
              key={m}
              state={state}
              monthIndex={m}
              isSelected={state.selectedMonth === m}
              onSelect={() => onSelectMonth(m)}
              onEdit={() => onOpenMonthInEditor(m)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
