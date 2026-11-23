import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CalendarDays,
  ChevronsDown,
  ChevronsUp,
  Copy,
  Eye,
  EyeOff,
  Heading,
  Image as ImageIcon,
  Lock,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import type { CanvasLayer, LayerKind } from '../types/studio';

interface LayersPanelProps {
  layers: CanvasLayer[];
  selectedLayerIds: string[];
  onSelectLayers: (ids: string[]) => void;
  onReorderLayer: (id: string, dir: 'up' | 'down' | 'top' | 'bottom') => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onRenameLayer: (id: string, name: string) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onAddLayer: (kind: LayerKind, imageUrl?: string) => void;
}

function LayerKindIcon({ kind }: { kind: LayerKind }) {
  switch (kind) {
    case 'monthTitle':
      return <Heading className="w-3.5 h-3.5" />;
    case 'yearLabel':
      return <Type className="w-3.5 h-3.5" />;
    case 'miniCalendar':
      return <Calendar className="w-3.5 h-3.5" />;
    case 'weekdayHeader':
      return <Type className="w-3.5 h-3.5" />;
    case 'calendarGrid':
      return <CalendarDays className="w-3.5 h-3.5" />;
    case 'shape':
      return <Square className="w-3.5 h-3.5" />;
    case 'image':
      return <ImageIcon className="w-3.5 h-3.5" />;
    case 'sticker':
      return <Sparkles className="w-3.5 h-3.5" />;
    default:
      return <Type className="w-3.5 h-3.5" />;
  }
}

const CORE_MODULE_OPTIONS: { kind: LayerKind; label: string }[] = [
  { kind: 'monthTitle', label: 'Month Title' },
  { kind: 'yearLabel', label: 'Year Label' },
  { kind: 'miniCalendar', label: 'Next Month Mini' },
  { kind: 'weekdayHeader', label: 'Weekday Header' },
  { kind: 'calendarGrid', label: 'Calendar Grid' },
];

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  selectedLayerIds,
  onSelectLayers,
  onReorderLayer,
  onToggleVisible,
  onToggleLock,
  onRenameLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onAddLayer,
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [showRestoreMenu, setShowRestoreMenu] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const ordered = [...layers].sort((a, b) => b.zIndex - a.zIndex);
  const existingKinds = new Set(layers.map((l) => l.kind));
  const missingCore = CORE_MODULE_OPTIONS.filter((o) => !existingKinds.has(o.kind));

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAddLayer('image', reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-full">
      {/* Add Layer Controls */}
      <div className="p-3 border-b border-neutral-200 dark:border-neutral-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
            Add Element / Layer
          </span>
          <span className="text-[11px] text-neutral-400 tabular-nums">
            {layers.length} layers
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onAddLayer('text')}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:border-blue-500/60 text-xs font-medium text-neutral-200 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            Text
          </button>
          <button
            type="button"
            onClick={() => onAddLayer('shape')}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:border-blue-500/60 text-xs font-medium text-neutral-200 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            Shape
          </button>
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:border-blue-500/60 text-xs font-medium text-neutral-200 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            Image
          </button>
          <button
            type="button"
            onClick={() => onAddLayer('sticker')}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:border-blue-500/60 text-xs font-medium text-neutral-200 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            Sticker
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>

        {missingCore.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowRestoreMenu((s) => !s)}
              className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-blue-400/60 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/30"
            >
              <Plus className="w-3.5 h-3.5" />
              Restore Calendar Module ({missingCore.length})
            </button>
            {showRestoreMenu && (
              <div className="mt-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg p-1 space-y-0.5 z-20">
                {missingCore.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => {
                      onAddLayer(item.kind);
                      setShowRestoreMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    + {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Layer Stack */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {ordered.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-400">
            All layers removed. Use the buttons above to add elements.
          </div>
        ) : (
          ordered.map((layer, idx) => {
            const isSelected = selectedLayerIds.includes(layer.id);
            const isTop = idx === 0;
            const isBottom = idx === ordered.length - 1;

            return (
              <div
                key={layer.id}
                className={`rounded-lg border transition-colors p-2 ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300 dark:hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      if (e.shiftKey) {
                        onSelectLayers(
                          isSelected
                            ? selectedLayerIds.filter((id) => id !== layer.id)
                            : [...selectedLayerIds, layer.id]
                        );
                      } else {
                        onSelectLayers([layer.id]);
                      }
                    }}
                    onDoubleClick={() => {
                      setRenamingId(layer.id);
                      setRenameVal(layer.name);
                    }}
                    className="flex-1 min-w-0 flex items-center gap-2 text-left"
                  >
                    <span
                      className={`shrink-0 ${
                        isSelected
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-neutral-400'
                      }`}
                    >
                      <LayerKindIcon kind={layer.kind} />
                    </span>
                    {renamingId === layer.id ? (
                      <input
                        type="text"
                        value={renameVal}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setRenameVal(e.target.value)}
                        onBlur={() => {
                          if (renameVal.trim()) onRenameLayer(layer.id, renameVal.trim());
                          setRenamingId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (renameVal.trim()) onRenameLayer(layer.id, renameVal.trim());
                            setRenamingId(null);
                          } else if (e.key === 'Escape') {
                            setRenamingId(null);
                          }
                        }}
                        className="w-full px-1.5 py-0.5 text-xs rounded border border-blue-500 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 outline-none"
                      />
                    ) : (
                      <span
                        className={`text-xs font-medium truncate ${
                          layer.visible
                            ? 'text-neutral-800 dark:text-neutral-100'
                            : 'text-neutral-400 line-through'
                        }`}
                      >
                        {layer.name}
                      </span>
                    )}
                  </button>

                  {/* Visibility */}
                  <button
                    type="button"
                    onClick={() => onToggleVisible(layer.id)}
                    aria-label={`Toggle ${layer.name} visibility`}
                    title={layer.visible ? 'Hide' : 'Show'}
                    className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400"
                  >
                    {layer.visible ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-neutral-400" />
                    )}
                  </button>

                  {/* Lock */}
                  <button
                    type="button"
                    onClick={() => onToggleLock(layer.id)}
                    aria-label={`Toggle ${layer.name} lock`}
                    title={layer.locked ? 'Unlock' : 'Lock'}
                    className={`p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 ${
                      layer.locked
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {layer.locked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Layer Ordering & Actions Row */}
                <div className="mt-1.5 pt-1.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={isTop}
                      onClick={() => onReorderLayer(layer.id, 'top')}
                      aria-label={`Bring ${layer.name} to front`}
                      title="Bring to Front"
                      className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500 disabled:opacity-30"
                    >
                      <ChevronsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isTop}
                      onClick={() => onReorderLayer(layer.id, 'up')}
                      aria-label={`Move ${layer.name} forward`}
                      title="Move Forward"
                      className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBottom}
                      onClick={() => onReorderLayer(layer.id, 'down')}
                      aria-label={`Move ${layer.name} backward`}
                      title="Move Backward"
                      className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBottom}
                      onClick={() => onReorderLayer(layer.id, 'bottom')}
                      aria-label={`Send ${layer.name} to back`}
                      title="Send to Back"
                      className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500 disabled:opacity-30"
                    >
                      <ChevronsDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onDuplicateLayer(layer.id)}
                      aria-label={`Duplicate ${layer.name}`}
                      title="Duplicate"
                      className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLayer(layer.id)}
                      aria-label={`Delete ${layer.name}`}
                      title="Delete"
                      className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Systemic Sync Note */}
      <div className="px-3 py-2.5 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
        Shift+Click or drag on canvas for group selection. Fonts, layout &amp; layers sync across all 12 months.
      </div>
    </div>
  );
};
