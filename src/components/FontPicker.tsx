import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Type } from 'lucide-react';
import {
  FONT_CATEGORIES,
  STUDIO_FONTS,
  ensureFontLoaded,
  getFontCssStack,
  preloadAllStudioFonts,
  type FontCategory,
} from '../utils/fonts';

interface FontPickerProps {
  value: string;
  onChange: (fontFamily: string) => void;
  label?: string;
}

export const FontPicker: React.FC<FontPickerProps> = ({
  value,
  onChange,
  label = 'Font Family',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FontCategory>('All');
  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ensureFontLoaded(value);
  }, [value]);

  useEffect(() => {
    if (open) {
      preloadAllStudioFonts();
    }
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const desiredWidth = Math.max(rect.width, 290);
      const left = Math.max(8, Math.min(rect.right - desiredWidth, vw - desiredWidth - 8));
      const spaceBelow = vh - rect.bottom - 12;
      const spaceAbove = rect.top - 12;

      if (spaceBelow >= 300 || spaceBelow >= spaceAbove) {
        setPopoverPos({
          top: rect.bottom + 6,
          left,
          width: desiredWidth,
          maxHeight: Math.min(440, Math.max(200, spaceBelow)),
        });
      } else {
        const maxH = Math.min(440, Math.max(220, spaceAbove));
        setPopoverPos({
          top: Math.max(8, rect.top - maxH - 6),
          left,
          width: desiredWidth,
          maxHeight: maxH,
        });
      }
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STUDIO_FONTS.filter((f) => {
      if (category !== 'All' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.family.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="relative" ref={containerRef}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
          {label}
        </span>
        <span className="text-[11px] text-neutral-400 tabular-nums">
          {STUDIO_FONTS.length} fonts
        </span>
      </div>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${label}: ${value}`}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/80 hover:border-blue-500/60 transition-colors text-left"
      >
        <div className="min-w-0 flex-1">
          <div
            className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate"
            style={{ fontFamily: getFontCssStack(value) }}
          >
            {value}
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && popoverPos && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Font Picker"
          style={{
            position: 'fixed',
            top: `${popoverPos.top}px`,
            left: `${popoverPos.left}px`,
            width: `${popoverPos.width}px`,
            maxHeight: `${popoverPos.maxHeight}px`,
          }}
          className="z-50 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="p-2.5 border-b border-neutral-200 dark:border-neutral-800 space-y-2 bg-neutral-50/80 dark:bg-neutral-900 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search fonts... (e.g. Anton, Syne, Fraunces)"
                autoFocus
                aria-label="Search fonts"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {FONT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2 py-1 text-[11px] rounded-md whitespace-nowrap transition-colors ${
                    category === cat
                      ? 'bg-blue-600 text-white font-medium'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-y-auto flex-1 divide-y divide-neutral-100 dark:divide-neutral-800/70">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400">
                <Type className="w-5 h-5 mx-auto mb-1.5 opacity-50" />
                No matching fonts found.
              </div>
            ) : (
              filtered.map((font) => {
                const isSelected = font.family === value;
                return (
                  <button
                    key={font.family}
                    type="button"
                    onClick={() => {
                      ensureFontLoaded(font.family);
                      onChange(font.family);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/50'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 mb-0.5">
                        <span className="truncate font-medium text-neutral-700 dark:text-neutral-200">
                          {font.family}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{font.category}</span>
                        {font.isOriginal && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-600 dark:text-blue-400">Classic</span>
                          </>
                        )}
                      </div>
                      <div
                        className="text-base leading-tight text-neutral-900 dark:text-neutral-100 truncate"
                        style={{ fontFamily: getFontCssStack(font.family) }}
                      >
                        {font.sample}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
