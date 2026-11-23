import React, { useMemo, useState } from 'react';
import { Plus, Search, Sparkles } from 'lucide-react';
import {
  SPECIAL_DAY_STICKERS,
  STICKER_CATEGORIES,
  stickerToDataUri,
  type StickerCategory,
  type StickerDef,
} from '../utils/stickers';

interface StickersPanelProps {
  accentColor: string;
  onAddSticker: (sticker: StickerDef) => void;
}

export const StickersPanel: React.FC<StickersPanelProps> = ({
  accentColor,
  onAddSticker,
}) => {
  const [category, setCategory] = useState<StickerCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SPECIAL_DAY_STICKERS.filter((s) => {
      if (category !== 'All' && s.category !== category) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.occasion.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="p-3 border-b border-neutral-800 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <h3 className="text-xs font-semibold text-neutral-100">
              Special Day Stickers
            </h3>
          </div>
          <span className="text-[11px] text-neutral-400 tabular-nums">
            {SPECIAL_DAY_STICKERS.length} optional
          </span>
        </div>

        <p className="text-[11px] text-neutral-400 leading-snug">
          Optional vector stickers for holidays &amp; special days. Click any sticker to add unlimited copies to the canvas.
        </p>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stickers (Birthday, Holiday...)"
            aria-label="Search stickers"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {STICKER_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2 py-1 text-[11px] rounded-md whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-blue-600 text-white font-medium'
                  : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          {filtered.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              onClick={() => onAddSticker(sticker)}
              className="group rounded-xl border border-neutral-800 bg-neutral-900 hover:border-blue-500 hover:bg-neutral-800/80 p-2.5 flex flex-col items-center text-center gap-1.5 transition-colors"
            >
              <div className="w-11 h-11 rounded-lg bg-neutral-950/70 border border-neutral-800 flex items-center justify-center p-2 relative">
                <img
                  src={stickerToDataUri(sticker.id, accentColor || '#e2e8f0')}
                  alt={sticker.name}
                  className="w-full h-full object-contain"
                />
                <span className="opacity-0 group-hover:opacity-100 absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-sm transition-opacity">
                  <Plus className="w-2.5 h-2.5" />
                </span>
              </div>
              <div className="w-full min-w-0">
                <div className="text-[11px] font-medium text-neutral-100 truncate">
                  {sticker.name}
                </div>
                <div className="text-[10px] text-neutral-400 truncate">
                  {sticker.occasion}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
