import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: {
  title: string;
  items: { keys: string[]; desc: string }[];
}[] = [
  {
    title: 'Canvas & Layer Actions',
    items: [
      { keys: ['G'], desc: 'Toggle Calendar Grid layer visibility' },
      { keys: ['L'], desc: 'Lock / Unlock currently selected layers' },
      { keys: ['H'], desc: 'Cycle horizontal alignment (Center -> Left -> Right)' },
      { keys: ['V'], desc: 'Cycle vertical alignment (Center -> Top -> Bottom)' },
      { keys: ['R'], desc: 'Toggle Print Inch Rulers overlay' },
      { keys: ['Delete / Backspace'], desc: 'Delete selected unlocked layers' },
    ],
  },
  {
    title: 'Precision & Multi-Selection',
    items: [
      { keys: ['Arrow Keys'], desc: 'Nudge selected layer(s) by 0.5%' },
      { keys: ['Shift', 'Arrow Keys'], desc: 'Fast nudge selected layer(s) by 2%' },
      { keys: ['Shift', 'Click'], desc: 'Add or remove layers from group selection' },
      { keys: ['Drag on Canvas'], desc: 'Marquee box selection for multiple layers' },
      { keys: ['Double-Click Grid'], desc: 'Inline edit day note or special event' },
    ],
  },
  {
    title: 'History & Navigation',
    items: [
      { keys: ['Ctrl / Cmd', 'Z'], desc: 'Undo last change' },
      { keys: ['Ctrl / Cmd', 'Shift', 'Z'], desc: 'Redo change' },
      { keys: ['?'], desc: 'Open or close Keyboard Shortcuts dialog' },
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts Help"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-neutral-700 bg-neutral-900 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-neutral-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-100 flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-blue-400" />
            Keyboard Shortcuts & Controls
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                {group.title}
              </h3>
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 divide-y divide-neutral-800/80">
                {group.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <span className="text-neutral-300">{item.desc}</span>
                    <div className="flex items-center gap-1 shrink-0 ml-3">
                      {item.keys.map((k, ki) => (
                        <kbd
                          key={ki}
                          className="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 font-mono text-[10px] text-neutral-200"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-neutral-800 bg-neutral-900 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
