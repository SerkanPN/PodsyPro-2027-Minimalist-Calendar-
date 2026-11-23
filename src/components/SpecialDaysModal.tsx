import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  CheckSquare,
  Download,
  FileSpreadsheet,
  FileUp,
  Layers,
  Palette,
  RefreshCw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type { CustomSpecialDay } from '../types/studio';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';
import {
  SPECIAL_DAY_EMOJIS,
  SPECIAL_DAY_TEMPLATES,
  bulkDeleteSpecialDays,
  bulkUpdateSpecialDays,
  exportSpecialDaysCsv,
  exportSpecialDaysIcs,
  exportSpecialDaysJson,
  importSpecialDaysCsv,
  importSpecialDaysJson,
} from '../utils/specialDays';
import { SPECIAL_DAY_STICKERS, stickerToDataUri } from '../utils/stickers';

interface SpecialDaysModalProps {
  open: boolean;
  onClose: () => void;
  year: number;
  selectedMonth: number;
  specialDays: CustomSpecialDay[];
  onChangeSpecialDays: (next: CustomSpecialDay[]) => void;
}

export const SpecialDaysModal: React.FC<SpecialDaysModalProps> = ({
  open,
  onClose,
  year,
  selectedMonth,
  specialDays,
  onChangeSpecialDays,
}) => {
  const [month, setMonth] = useState<number>(selectedMonth);
  const [day, setDay] = useState<number>(1);
  const [title, setTitle] = useState<string>('');
  const [emoji, setEmoji] = useState<string>('🎂');
  const [color, setColor] = useState<string>('#ec4899');
  const [stickerId, setStickerId] = useState<string>('');
  const [isAnnual, setIsAnnual] = useState<boolean>(true);

  const [filterMonth, setFilterMonth] = useState<number | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkColor, setBulkColor] = useState<string>('#3b82f6');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const importJsonRef = useRef<HTMLInputElement>(null);
  const importCsvRef = useRef<HTMLInputElement>(null);

  const filteredDays = useMemo(() => {
    const list =
      filterMonth === 'all'
        ? specialDays
        : specialDays.filter((d) => d.month === filterMonth);
    return [...list].sort((a, b) => a.month - b.month || a.day - b.day);
  }, [specialDays, filterMonth]);

  if (!open) return null;

  const handleAdd = () => {
    if (!title.trim()) return;
    const item: CustomSpecialDay = {
      id: `sd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      month,
      day: Math.max(1, Math.min(31, day)),
      title: title.trim(),
      emoji: emoji.trim() || undefined,
      color,
      stickerId: stickerId || undefined,
      isAnnual,
    };
    onChangeSpecialDays([...specialDays, item]);
    setTitle('');
    setStatusMsg(`Added "${item.title}" to ${UI_MONTH_NAMES_EN[month]} ${item.day}.`);
  };

  const applyTemplate = (tplId: string) => {
    const tpl = SPECIAL_DAY_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    if (tpl.defaultMonth !== undefined) setMonth(tpl.defaultMonth);
    if (tpl.defaultDay !== undefined) setDay(tpl.defaultDay);
    setTitle(tpl.defaultTitle);
    setEmoji(tpl.emoji);
    setColor(tpl.color);
    setIsAnnual(tpl.isAnnual);
    setStickerId(tpl.stickerId || '');
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    const allFilteredIds = filteredDays.map((d) => d.id);
    const allSelected =
      allFilteredIds.length > 0 &&
      allFilteredIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allFilteredIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...allFilteredIds])));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    onChangeSpecialDays(bulkDeleteSpecialDays(specialDays, selectedIds));
    setStatusMsg(`Deleted ${selectedIds.length} special day(s).`);
    setSelectedIds([]);
  };

  const handleBulkApplyColor = () => {
    if (selectedIds.length === 0) return;
    onChangeSpecialDays(
      bulkUpdateSpecialDays(specialDays, selectedIds, { color: bulkColor })
    );
    setStatusMsg(`Updated color on ${selectedIds.length} special day(s).`);
  };

  const handleBulkToggleAnnual = (annualVal: boolean) => {
    if (selectedIds.length === 0) return;
    onChangeSpecialDays(
      bulkUpdateSpecialDays(specialDays, selectedIds, { isAnnual: annualVal })
    );
    setStatusMsg(
      `Set "${annualVal ? 'Repeat Every Year' : 'Single Year Only'}" on ${selectedIds.length} day(s).`
    );
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleImportFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'json' | 'csv'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        const imported =
          kind === 'json' ? importSpecialDaysJson(text) : importSpecialDaysCsv(text);
        onChangeSpecialDays([...specialDays, ...imported]);
        setStatusMsg(`Imported ${imported.length} special day(s) from ${kind.toUpperCase()}.`);
      } catch (err) {
        setStatusMsg(
          `Import failed: ${err instanceof Error ? err.message : 'Invalid file'}`
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manage Custom Special Days"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] rounded-2xl border border-neutral-700 bg-neutral-900 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-neutral-800 flex items-center justify-between bg-neutral-900">
          <div>
            <h2 className="text-base font-semibold text-neutral-100 flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-blue-400" />
              Custom Special Days & Events Manager ({specialDays.length})
            </h2>
            <p className="text-xs text-neutral-400">
              Add unlimited regional holidays, birthdays & anniversaries. Auto-saved locally.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close special days manager"
            className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          {/* Quick Templates Bar */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block">
              Quick Templates (Birthdays, Anniversaries & Global Holidays)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SPECIAL_DAY_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className="px-2.5 py-1 rounded-lg border border-neutral-700 bg-neutral-800/80 hover:border-blue-500/70 hover:bg-neutral-800 text-xs text-neutral-200 transition-colors"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Add New Special Day Form */}
          <div className="p-3.5 rounded-xl border border-neutral-700 bg-neutral-800/50 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <label className="block">
                <span className="text-[11px] text-neutral-400 block mb-1">Month</span>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                >
                  {UI_MONTH_NAMES_EN.map((m, i) => (
                    <option key={m} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] text-neutral-400 block mb-1">Day (1–31)</span>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={day}
                  onChange={(e) => setDay(Math.max(1, Math.min(31, Number(e.target.value) || 1)))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                />
              </label>

              <label className="block col-span-2">
                <span className="text-[11px] text-neutral-400 block mb-1">Event / Holiday Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAdd();
                  }}
                  placeholder="e.g. Mom's Birthday, Boxing Day, Republic Day..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100 placeholder:text-neutral-500"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Emoji + Sticker + Color */}
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-1.5 text-xs text-neutral-300">
                  <span className="text-[11px] text-neutral-400">Emoji:</span>
                  <select
                    value={emoji}
                    onChange={(e) => setEmoji(e.target.value)}
                    aria-label="Event emoji"
                    className="px-2 py-1 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                  >
                    <option value="">None</option>
                    {SPECIAL_DAY_EMOJIS.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-1.5 text-xs text-neutral-300">
                  <span className="text-[11px] text-neutral-400">Sticker:</span>
                  <select
                    value={stickerId}
                    onChange={(e) => setStickerId(e.target.value)}
                    aria-label="Event sticker"
                    className="px-2 py-1 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
                  >
                    <option value="">None</option>
                    {SPECIAL_DAY_STICKERS.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-1.5 text-xs text-neutral-300">
                  <span className="text-[11px] text-neutral-400">Color:</span>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    aria-label="Event badge color"
                    className="w-7 h-7 rounded border border-neutral-700 p-0 cursor-pointer"
                  />
                </label>

                <label className="flex items-center gap-1.5 text-xs text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnnual}
                    onChange={(e) => setIsAnnual(e.target.checked)}
                    className="accent-blue-500"
                  />
                  <span>Repeat every year</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
              >
                + Add Special Day
              </button>
            </div>
          </div>

          {/* Bulk Controls & Filter + Import / Export */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterMonth}
                onChange={(e) =>
                  setFilterMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                aria-label="Filter by month"
                className="px-2.5 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-200"
              >
                <option value="all">All 12 Months ({specialDays.length})</option>
                {UI_MONTH_NAMES_EN.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m} ({specialDays.filter((d) => d.month === idx).length})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200"
              >
                {filteredDays.length > 0 &&
                filteredDays.every((d) => selectedIds.includes(d.id))
                  ? 'Deselect Visible'
                  : 'Select All Visible'}
              </button>

              {selectedIds.length > 0 && (
                <div className="flex items-center gap-1.5 pl-2 border-l border-neutral-700">
                  <span className="text-[11px] font-semibold text-blue-400">
                    {selectedIds.length} selected:
                  </span>
                  <input
                    type="color"
                    value={bulkColor}
                    onChange={(e) => setBulkColor(e.target.value)}
                    title="Bulk Color"
                    className="w-6 h-6 rounded border border-neutral-700 p-0 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={handleBulkApplyColor}
                    className="px-2 py-1 rounded bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-[11px] text-neutral-200 flex items-center gap-1"
                  >
                    <Palette className="w-3 h-3 text-blue-400" />
                    Color
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkToggleAnnual(true)}
                    className="px-2 py-1 rounded bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-[11px] text-neutral-200 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3 text-emerald-400" />
                    Annual
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    className="px-2 py-1 rounded bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900/70 text-[11px] text-rose-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              )}
            </div>

            {/* Import / Export Actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => importJsonRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-200 flex items-center gap-1"
              >
                <FileUp className="w-3 h-3 text-blue-400" />
                Import JSON
              </button>
              <button
                type="button"
                onClick={() => importCsvRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-200 flex items-center gap-1"
              >
                <FileSpreadsheet className="w-3 h-3 text-emerald-400" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    exportSpecialDaysJson(specialDays),
                    `podsypro-${year}-special-days.json`,
                    'application/json'
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-200 flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                JSON
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    exportSpecialDaysCsv(specialDays),
                    `podsypro-${year}-special-days.csv`,
                    'text/csv'
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-200 flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    exportSpecialDaysIcs(specialDays, year),
                    `podsypro-${year}-special-days.ics`,
                    'text/calendar'
                  )
                }
                className="px-2.5 py-1.5 rounded-lg bg-blue-950/60 border border-blue-700/60 hover:bg-blue-900/60 text-[11px] text-blue-200 flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                Export .ICS
              </button>

              <input
                ref={importJsonRef}
                type="file"
                accept=".json"
                onChange={(e) => handleImportFile(e, 'json')}
                className="hidden"
              />
              <input
                ref={importCsvRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleImportFile(e, 'csv')}
                className="hidden"
              />
            </div>
          </div>

          {statusMsg && (
            <div className="text-xs text-blue-400 font-medium">{statusMsg}</div>
          )}

          {/* Special Days List */}
          <div className="border border-neutral-800 rounded-xl overflow-hidden bg-neutral-950/50">
            {filteredDays.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500">
                No custom special days added yet. Use a quick template or the form above.
              </div>
            ) : (
              <div className="divide-y divide-neutral-800/80 max-h-72 overflow-y-auto">
                {filteredDays.map((sd) => {
                  const checked = selectedIds.includes(sd.id);
                  return (
                    <div
                      key={sd.id}
                      className={`flex items-center justify-between px-3 py-2 text-xs transition-colors ${
                        checked ? 'bg-blue-950/25' : 'hover:bg-neutral-900/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleSelect(sd.id)}
                          aria-label={`Select ${sd.title}`}
                          className="text-neutral-400 hover:text-blue-400 shrink-0"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-blue-500" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-white/10"
                          style={{ backgroundColor: sd.color || '#ef4444' }}
                        />
                        <span className="font-mono text-[11px] text-neutral-400 w-14 shrink-0">
                          {UI_MONTH_NAMES_EN[sd.month].slice(0, 3)} {sd.day}
                        </span>
                        {sd.emoji && <span className="shrink-0">{sd.emoji}</span>}
                        {sd.stickerId && (
                          <img
                            src={stickerToDataUri(sd.stickerId, sd.color || '#f59e0b')}
                            alt=""
                            className="w-4 h-4 object-contain shrink-0"
                          />
                        )}
                        <input
                          type="text"
                          value={sd.title}
                          onChange={(e) =>
                            onChangeSpecialDays(
                              specialDays.map((x) =>
                                x.id === sd.id ? { ...x, title: e.target.value } : x
                              )
                            )
                          }
                          aria-label={`Edit title for ${sd.title}`}
                          className="bg-transparent border-b border-transparent hover:border-neutral-700 focus:border-blue-500 outline-none text-neutral-100 font-medium min-w-[140px]"
                        />
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeSpecialDays(
                              specialDays.map((x) =>
                                x.id === sd.id
                                  ? { ...x, isAnnual: !(x.isAnnual !== false) }
                                  : x
                              )
                            )
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                            sd.isAnnual !== false
                              ? 'border-emerald-800/60 bg-emerald-950/40 text-emerald-300'
                              : 'border-neutral-700 bg-neutral-800 text-neutral-400'
                          }`}
                        >
                          {sd.isAnnual !== false ? 'Annual' : `${year} Only`}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onChangeSpecialDays(
                              specialDays.filter((x) => x.id !== sd.id)
                            )
                          }
                          aria-label={`Delete ${sd.title}`}
                          className="p-1 text-neutral-500 hover:text-rose-400 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-neutral-800 bg-neutral-900 flex items-center justify-between text-xs text-neutral-400">
          <span>
            Changes sync immediately onto your calendar grid and exports.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
