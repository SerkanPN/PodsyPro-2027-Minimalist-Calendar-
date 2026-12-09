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
  FolderKanban,
  Heading,
  Image as ImageIcon,
  Lock,
  Plus,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Type,
  Ungroup,
  Unlock,
} from 'lucide-react';
import type { CalendarMode, CanvasLayer, LayerKind } from '../types/studio';

interface LayersPanelProps {
  layers: CanvasLayer[];
  selectedLayerIds: string[];
  onSelectLayers: (ids: string[]) => void;
  onReorderLayer: (id: string, dir: 'up' | 'down' | 'top' | 'bottom') => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onRenameLayer: (id: string, name: string) => void;
  onBatchRenameLayers?: (prefix: string, suffix: string, appendNumber: boolean) => void;
  onGroupSelected?: () => void;
  onUngroupSelected?: () => void;
  onLockAll?: () => void;
  onUnlockAll?: () => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onAddLayer: (kind: LayerKind, imageUrl?: string) => void;
  calendarMode?: CalendarMode;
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
    case 'yearlyGrid':
      return <CalendarDays className="w-3.5 h-3.5 text-blue-400" />;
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

const MONTHLY_MODULE_OPTIONS: { kind: LayerKind; label: string }[] = [
  { kind: 'monthTitle', label: 'Month Title' },
  { kind: 'yearLabel', label: 'Year Label' },
  { kind: 'miniCalendar', label: 'Next Month Mini' },
  { kind: 'weekdayHeader', label: 'Weekday Header' },
  { kind: 'calendarGrid', label: 'Calendar Grid' },
];

const YEARLY_MODULE_OPTIONS: { kind: LayerKind; label: string }[] = [
  { kind: 'yearLabel', label: 'Year Title' },
  { kind: 'yearlyGrid', label: '12-Month Calendar Grid' },
];

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  selectedLayerIds,
  onSelectLayers,
  onReorderLayer,
  onToggleVisible,
  onToggleLock,
  onRenameLayer,
  onBatchRenameLayers,
  onGroupSelected,
  onUngroupSelected,
  onLockAll,
  onUnlockAll,
  onDuplicateLayer,
  onDeleteLayer,
  onAddLayer,
  calendarMode = 'monthly',
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [showRestoreMenu, setShowRestoreMenu] = useState(false);

  // Batch Rename state
  const [showBatchRename, setShowBatchRename] = useState(false);
  const [batchPrefix, setBatchPrefix] = useState('');
  const [batchSuffix, setBatchSuffix] = useState('');
  const [batchNumber, setBatchNumber] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);

  const ordered = [...layers].sort((a, b) => b.zIndex - a.zIndex);
  const existingKinds = new Set(layers.map((l) => l.kind));
  const coreOptions = calendarMode === 'yearly' ? YEARLY_MODULE_OPTIONS : MONTHLY_MODULE_OPTIONS;
  const missingCore = coreOptions.filter((o) => !existingKinds.has(o.kind));
  const selectedLayers = layers.filter((l) => selectedLayerIds.includes(l.id));
  const hasGroupedInSelection = selectedLayers.some((l) => Boolean(l.groupId));
  const allLocked = layers.length > 0 && layers.every((l) => l.locked);
  const allUnlocked = layers.length > 0 && layers.every((l) => !l.locked);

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
      <div className="p-3 border-b border-neutral-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-200">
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

        {/* Composition Lock All / Unlock All */}
        {layers.length > 0 && (onLockAll || onUnlockAll) && (
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            {onLockAll && (
              <button
                type="button"
                disabled={allLocked}
                onClick={onLockAll}
                title="Lock every layer in the composition"
                className="flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg border border-neutral-700 bg-neutral-800/80 hover:border-amber-500/60 hover:text-amber-300 text-[11px] font-medium text-neutral-300 disabled:opacity-40 whitespace-nowrap transition-colors"
              >
                <Lock className="w-3 h-3 text-amber-400" />
                Lock All
              </button>
            )}
            {onUnlockAll && (
              <button
                type="button"
                disabled={allUnlocked}
                onClick={onUnlockAll}
                title="Unlock every layer in the composition"
                className="flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg border border-neutral-700 bg-neutral-800/80 hover:border-emerald-500/60 hover:text-emerald-300 text-[11px] font-medium text-neutral-300 disabled:opacity-40 whitespace-nowrap transition-colors"
              >
                <Unlock className="w-3 h-3 text-emerald-400" />
                Unlock All
              </button>
            )}
          </div>
        )}

        {/* Group / Ungroup & Batch Rename Tools */}
        {selectedLayerIds.length >= 2 && (
          <div className="pt-1 space-y-1.5">
            <div className="flex items-center gap-1.5">
              {onGroupSelected && (
                <button
                  type="button"
                  onClick={onGroupSelected}
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-750 text-[11px] font-medium text-neutral-200"
                >
                  <FolderKanban className="w-3 h-3 text-blue-400" />
                  Group ({selectedLayerIds.length})
                </button>
              )}
              {hasGroupedInSelection && onUngroupSelected && (
                <button
                  type="button"
                  onClick={onUngroupSelected}
                  className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-750 text-[11px] font-medium text-amber-300"
                >
                  <Ungroup className="w-3 h-3" />
                  Ungroup
                </button>
              )}
              {onBatchRenameLayers && (
                <button
                  type="button"
                  onClick={() => setShowBatchRename((s) => !s)}
                  className={`flex items-center justify-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                    showBatchRename
                      ? 'border-blue-500 bg-blue-950/50 text-blue-200'
                      : 'border-neutral-700 bg-neutral-800 text-neutral-200 hover:bg-neutral-750'
                  }`}
                >
                  <Tag className="w-3 h-3 text-blue-400" />
                  Rename
                </button>
              )}
            </div>

            {showBatchRename && onBatchRenameLayers && (
              <div className="p-2 rounded-lg border border-blue-500/40 bg-neutral-950/70 space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-400 block">
                  Batch Rename ({selectedLayerIds.length} Layers)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={batchPrefix}
                    onChange={(e) => setBatchPrefix(e.target.value)}
                    placeholder="Prefix (e.g. Top_)"
                    aria-label="Batch rename prefix"
                    className="px-2 py-1 text-[11px] rounded border border-neutral-700 bg-neutral-800 text-neutral-100 placeholder:text-neutral-500"
                  />
                  <input
                    type="text"
                    value={batchSuffix}
                    onChange={(e) => setBatchSuffix(e.target.value)}
                    placeholder="Suffix (e.g. _2027)"
                    aria-label="Batch rename suffix"
                    className="px-2 py-1 text-[11px] rounded border border-neutral-700 bg-neutral-800 text-neutral-100 placeholder:text-neutral-500"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={batchNumber}
                      onChange={(e) => setBatchNumber(e.target.checked)}
                      className="accent-blue-500"
                    />
                    Auto-number
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      onBatchRenameLayers(batchPrefix, batchSuffix, batchNumber);
                      setBatchPrefix('');
                      setBatchSuffix('');
                      setShowBatchRename(false);
                    }}
                    className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold"
                  >
                    Apply Names
                  </button>
                </div>
                {selectedLayers[0] && (batchPrefix || batchSuffix || batchNumber) && (
                  <div className="text-[10px] text-neutral-400 truncate">
                    Preview: <span className="text-neutral-200 font-mono">{batchPrefix}{selectedLayers[0].name}{batchSuffix}{batchNumber ? ' 1' : ''}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {missingCore.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowRestoreMenu((s) => !s)}
              className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-blue-400/60 text-xs font-medium text-blue-400 hover:bg-blue-950/30"
            >
              <Plus className="w-3.5 h-3.5" />
              Restore Calendar Module ({missingCore.length})
            </button>
            {showRestoreMenu && (
              <div className="mt-1 rounded-lg border border-neutral-700 bg-neutral-900 shadow-lg p-1 space-y-0.5 z-20">
                {missingCore.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => {
                      onAddLayer(item.kind);
                      setShowRestoreMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-neutral-200 hover:bg-neutral-800"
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
                    ? 'border-blue-500 bg-blue-950/40'
                    : 'border-neutral-800 bg-neutral-900 hover:border-neutral-700'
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
                      } else if (layer.groupId) {
                        const groupSiblings = layers
                          .filter((l) => l.groupId === layer.groupId)
                          .map((l) => l.id);
                        onSelectLayers(groupSiblings);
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
                        isSelected ? 'text-blue-400' : 'text-neutral-400'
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
                        className="w-full px-1.5 py-0.5 text-xs rounded border border-blue-500 bg-neutral-800 text-neutral-100 outline-none"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-xs font-medium truncate ${
                            layer.visible
                              ? 'text-neutral-100'
                              : 'text-neutral-400 line-through'
                          }`}
                        >
                          {layer.name}
                        </span>
                        {layer.groupId && (
                          <span className="px-1 py-0.2 rounded bg-blue-950/70 border border-blue-700/50 text-[9px] font-mono text-blue-300 shrink-0">
                            GRP
                          </span>
                        )}
                      </div>
                    )}
                  </button>

                  {/* Visibility */}
                  <button
                    type="button"
                    onClick={() => onToggleVisible(layer.id)}
                    aria-label={`Toggle ${layer.name} visibility`}
                    title={layer.visible ? 'Hide' : 'Show'}
                    className="p-1 rounded hover:bg-neutral-800 text-neutral-400"
                  >
                    {layer.visible ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-neutral-500" />
                    )}
                  </button>

                  {/* Lock */}
                  <button
                    type="button"
                    onClick={() => onToggleLock(layer.id)}
                    aria-label={`Toggle ${layer.name} lock`}
                    title={layer.locked ? 'Unlock' : 'Lock'}
                    className={`p-1 rounded hover:bg-neutral-800 ${
                      layer.locked ? 'text-amber-400' : 'text-neutral-400'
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
                <div className="mt-1.5 pt-1.5 border-t border-neutral-800/80 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={isTop}
                      onClick={() => onReorderLayer(layer.id, 'top')}
                      aria-label={`Bring ${layer.name} to front`}
                      title="Bring to Front"
                      className="p-1 rounded hover:bg-neutral-800 text-neutral-400 disabled:opacity-30"
                    >
                      <ChevronsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isTop}
                      onClick={() => onReorderLayer(layer.id, 'up')}
                      aria-label={`Move ${layer.name} forward`}
                      title="Move Forward"
                      className="p-1 rounded hover:bg-neutral-800 text-neutral-400 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBottom}
                      onClick={() => onReorderLayer(layer.id, 'down')}
                      aria-label={`Move ${layer.name} backward`}
                      title="Move Backward"
                      className="p-1 rounded hover:bg-neutral-800 text-neutral-400 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBottom}
                      onClick={() => onReorderLayer(layer.id, 'bottom')}
                      aria-label={`Send ${layer.name} to back`}
                      title="Send to Back"
                      className="p-1 rounded hover:bg-neutral-800 text-neutral-400 disabled:opacity-30"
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
                      className="p-1 rounded hover:bg-neutral-800 text-neutral-400"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLayer(layer.id)}
                      aria-label={`Delete ${layer.name}`}
                      title="Delete"
                      className="p-1 rounded hover:bg-rose-950/50 text-rose-400"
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
      <div className="px-3 py-2.5 border-t border-neutral-800 text-[11px] text-neutral-400 leading-snug">
        Double-click name to rename. Shift+Click to multi-select, Group, or Batch Rename.
      </div>
    </div>
  );
};
