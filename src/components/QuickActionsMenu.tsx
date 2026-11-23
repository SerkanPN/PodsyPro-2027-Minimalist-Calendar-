import React from 'react';
import {
  AlignCenter,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Copy,
  FlipHorizontal,
  FlipVertical,
  Lock,
  Maximize2,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { CanvasLayer } from '../types/studio';

interface QuickActionsMenuProps {
  selectedLayers: CanvasLayer[];
  onCenterOnCanvas: (axis?: 'both' | 'horizontal' | 'vertical') => void;
  onFlipHorizontally: () => void;
  onFlipVertically: () => void;
  onDistributeEvenlyCanvas: (axis: 'horizontal' | 'vertical') => void;
  onToggleLock: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export const QuickActionsMenu: React.FC<QuickActionsMenuProps> = ({
  selectedLayers,
  onCenterOnCanvas,
  onFlipHorizontally,
  onFlipVertically,
  onDistributeEvenlyCanvas,
  onToggleLock,
  onDuplicate,
  onDelete,
}) => {
  if (selectedLayers.length === 0) return null;

  const anyLocked = selectedLayers.some((l) => l.locked);
  const isMulti = selectedLayers.length > 1;

  return (
    <div
      role="toolbar"
      aria-label="Quick Actions"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="mx-auto max-w-[calc(100%-16px)] overflow-x-auto z-40 flex items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-neutral-900/95 border border-neutral-700/80 shadow-2xl backdrop-blur-md text-xs text-neutral-200 whitespace-nowrap"
    >
      <div className="flex items-center gap-1.5 pr-1.5 border-r border-neutral-700/80 shrink-0">
        <span className="text-[11px] font-semibold text-blue-400 tabular-nums whitespace-nowrap">
          {isMulti ? `${selectedLayers.length} Layers` : selectedLayers[0].name}
        </span>
      </div>

      {/* Center on Canvas */}
      <button
        type="button"
        onClick={() => onCenterOnCanvas('both')}
        title="Center on Canvas (Both Horizontally & Vertically)"
        aria-label="Center on Canvas"
        className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-800 text-neutral-200 transition-colors whitespace-nowrap shrink-0"
      >
        <Maximize2 className="w-3.5 h-3.5 text-blue-400" />
        <span className="hidden sm:inline font-medium">Center Canvas</span>
      </button>

      {/* Flip Horizontally */}
      <button
        type="button"
        onClick={onFlipHorizontally}
        title="Flip Horizontally (Mirror X)"
        aria-label="Flip Horizontally"
        className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-800 text-neutral-200 transition-colors whitespace-nowrap shrink-0"
      >
        <FlipHorizontal className="w-3.5 h-3.5 text-amber-400" />
        <span className="hidden sm:inline font-medium">Flip H</span>
      </button>

      {/* Flip Vertically */}
      <button
        type="button"
        onClick={onFlipVertically}
        title="Flip Vertically (Mirror Y)"
        aria-label="Flip Vertically"
        className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-800 text-neutral-200 transition-colors whitespace-nowrap shrink-0"
      >
        <FlipVertical className="w-3.5 h-3.5 text-amber-400" />
        <span className="hidden sm:inline font-medium">Flip V</span>
      </button>

      {/* Distribute Evenly across Canvas for multi-selection */}
      {isMulti && (
        <div className="flex items-center gap-1 pl-1 border-l border-neutral-700/80 shrink-0">
          <button
            type="button"
            onClick={() => onDistributeEvenlyCanvas('horizontal')}
            title="Distribute Evenly Across Canvas Horizontally"
            aria-label="Distribute Evenly Across Canvas Horizontally"
            className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-800 text-neutral-200 transition-colors whitespace-nowrap shrink-0"
          >
            <AlignHorizontalDistributeCenter className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline font-medium">Distribute H</span>
          </button>
          <button
            type="button"
            onClick={() => onDistributeEvenlyCanvas('vertical')}
            title="Distribute Evenly Across Canvas Vertically"
            aria-label="Distribute Evenly Across Canvas Vertically"
            className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-800 text-neutral-200 transition-colors"
          >
            <AlignVerticalDistributeCenter className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline font-medium">Distribute V</span>
          </button>
        </div>
      )}

      {/* Utility Actions: Lock, Duplicate, Delete */}
      <div className="flex items-center gap-1 pl-1 border-l border-neutral-700/80">
        <button
          type="button"
          onClick={onToggleLock}
          aria-label={anyLocked ? 'Unlock Selected' : 'Lock Selected'}
          title={anyLocked ? 'Unlock Selected' : 'Lock Selected'}
          className={`p-1.5 rounded-lg hover:bg-neutral-800 transition-colors ${
            anyLocked ? 'text-amber-400' : 'text-neutral-400'
          }`}
        >
          {anyLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onDuplicate}
          aria-label="Duplicate Selected Layer"
          title="Duplicate"
          className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete Selected Layer"
          title="Delete"
          className="p-1.5 rounded-lg hover:bg-rose-950/50 text-rose-400 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
