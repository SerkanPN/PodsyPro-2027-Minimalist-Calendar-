import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ImagePlus,
  Maximize2,
  Trash2,
} from 'lucide-react';
import type {
  AspectRatio,
  BackgroundConfig,
  CalendarLanguage,
  CalendarMode,
  CustomSpecialDay,
  HolidayPreset,
  StudioState,
  WeekStart,
  WeekdayFormat,
} from '../types/studio';
import {
  CALENDAR_LANGUAGES,
  MAX_CALENDAR_YEAR,
  MIN_CALENDAR_YEAR,
  UI_MONTH_NAMES_EN,
  clampCalendarYear,
} from '../utils/calendarMath';
import {
  ASPECT_RATIO_PRESETS,
  computePrintDimensions,
  getAspectOrientation,
  type CanvasFormatCategory,
} from '../utils/dimensions';

interface CanvasSettingsPanelProps {
  state: StudioState;
  onUpdateState: (patch: Partial<StudioState>) => void;
  onSwitchCalendarMode?: (mode: CalendarMode) => void;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onManualReflow: () => void;
  onApplyLayoutToAllMonths?: () => void;
  onOpenSpecialDaysModal?: () => void;
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void;
  onApplyBackgroundToAllMonths: () => void;
}

export const CanvasSettingsPanel: React.FC<CanvasSettingsPanelProps> = ({
  state,
  onUpdateState,
  onSwitchCalendarMode,
  onChangeAspectRatio,
  onManualReflow,
  onApplyLayoutToAllMonths,
  onOpenSpecialDaysModal,
  onUpdateBackground,
  onApplyBackgroundToAllMonths,
}) => {
  const [formatTab, setFormatTab] = useState<'All' | CanvasFormatCategory>('All');
  const [newDayMonth, setNewDayMonth] = useState<number>(state.selectedMonth);
  const [newDayDate, setNewDayDate] = useState<number>(1);
  const [newDayTitle, setNewDayTitle] = useState<string>('');
  const [newDayColor, setNewDayColor] = useState<string>('#ef4444');
  const [newDayAnnual, setNewDayAnnual] = useState<boolean>(true);

  const bgFileRef = useRef<HTMLInputElement>(null);
  const bg = state.months[state.selectedMonth].background;
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, 300);

  const handleAddSpecialDay = () => {
    if (!newDayTitle.trim()) return;
    const newDay: CustomSpecialDay = {
      id: `custom-day-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      month: newDayMonth,
      day: newDayDate,
      title: newDayTitle.trim(),
      color: newDayColor,
      isAnnual: newDayAnnual,
    };
    const updated = [...(state.customSpecialDays || []), newDay];
    onUpdateState({ customSpecialDays: updated });
    setNewDayTitle('');
  };

  const handleDeleteSpecialDay = (id: string) => {
    const updated = (state.customSpecialDays || []).filter((d) => d.id !== id);
    onUpdateState({ customSpecialDays: updated });
  };

  const filteredPresets = useMemo(
    () =>
      ASPECT_RATIO_PRESETS.filter(
        (p) => formatTab === 'All' || getAspectOrientation(p.w, p.h) === formatTab
      ),
    [formatTab]
  );

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateBackground({ imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const calendarMode: CalendarMode = state.calendarMode ?? 'monthly';

  return (
    <div className="h-full overflow-y-auto p-3 space-y-4">
      {/* Calendar Edition Switcher */}
      {onSwitchCalendarMode && (
        <section className="space-y-2 pb-3 border-b border-neutral-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-200">
              Calendar Format
            </h3>
            <span className="text-[10px] font-mono text-blue-400">
              {calendarMode === 'yearly' ? '1 Page · 12M' : '12 Pages'}
            </span>
          </div>
          <div
            className="grid grid-cols-2 gap-1.5"
            role="group"
            aria-label="Calendar Format Mode"
          >
            <button
              type="button"
              onClick={() => onSwitchCalendarMode('monthly')}
              className={`px-2 py-2 rounded-lg border text-left transition-colors ${
                calendarMode === 'monthly'
                  ? 'border-blue-500 bg-blue-950/50 text-blue-100'
                  : 'border-neutral-800 bg-neutral-900 hover:border-neutral-700 text-neutral-300'
              }`}
            >
              <div className="text-[11px] font-semibold">Monthly Planner</div>
              <div className="text-[10px] text-neutral-400">12 separate pages</div>
            </button>
            <button
              type="button"
              onClick={() => onSwitchCalendarMode('yearly')}
              className={`px-2 py-2 rounded-lg border text-left transition-colors ${
                calendarMode === 'yearly'
                  ? 'border-blue-500 bg-blue-950/50 text-blue-100'
                  : 'border-neutral-800 bg-neutral-900 hover:border-neutral-700 text-neutral-300'
              }`}
            >
              <div className="text-[11px] font-semibold">12-Month Poster</div>
              <div className="text-[10px] text-neutral-400">1 page · no planner</div>
            </button>
          </div>
        </section>
      )}

      {/* Calendar Core Settings */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold text-neutral-200">
          Calendar Settings
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-neutral-400 block mb-1">
              Year ({MIN_CALENDAR_YEAR}–{MAX_CALENDAR_YEAR})
            </span>
            <input
              type="number"
              min={MIN_CALENDAR_YEAR}
              max={MAX_CALENDAR_YEAR}
              value={state.year}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isNaN(raw) && e.target.value !== '') {
                  onUpdateState({ year: clampCalendarYear(raw) });
                }
              }}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
            />
          </label>

          <label className="block">
            <span className="text-[11px] text-neutral-400 block mb-1">Month</span>
            <select
              value={state.selectedMonth}
              onChange={(e) => onUpdateState({ selectedMonth: Number(e.target.value) })}
              className="w-full px-2 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
            >
              {UI_MONTH_NAMES_EN.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-neutral-400 block mb-1">
              Calendar Language (20)
            </span>
            <select
              value={state.language}
              onChange={(e) =>
                onUpdateState({ language: e.target.value as CalendarLanguage })
              }
              aria-label="Calendar Language"
              className="w-full px-2 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
            >
              {CALENDAR_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} — {lang.nativeName}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-1">Title Format</span>
            <select
              value={state.titleFormat}
              onChange={(e) =>
                onUpdateState({ titleFormat: e.target.value as 'short' | 'full' })
              }
              className="w-full px-2 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
            >
              <option value="short">Short (JAN)</option>
              <option value="full">Full (JANUARY)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-1">Week Starts</span>
            <select
              value={state.weekStart}
              onChange={(e) =>
                onUpdateState({ weekStart: Number(e.target.value) as WeekStart })
              }
              className="w-full px-2 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
            >
              <option value={0}>Sunday (US)</option>
              <option value={1}>Monday</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-1">Weekday Labels</span>
            <select
              value={state.weekdayFormat}
              onChange={(e) =>
                onUpdateState({ weekdayFormat: e.target.value as WeekdayFormat })
              }
              className="w-full px-2 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
            >
              <option value="short">3-Letter (SUN)</option>
              <option value="letter">1-Letter (S)</option>
              <option value="full">Full Name</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className="text-[11px] text-neutral-400 block mb-1">Public Holidays</span>
          <select
            value={state.holidayPreset}
            onChange={(e) =>
              onUpdateState({ holidayPreset: e.target.value as HolidayPreset })
            }
            className="w-full px-2 py-1.5 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
          >
            <option value="us">US & Worldwide Holidays</option>
            <option value="none">No Built-in Holidays (Custom Only)</option>
          </select>
        </label>

        {/* Calendar Display & Print Safety Options */}
        <div className="pt-1 space-y-1.5">
          <label className="flex items-center gap-2 text-xs text-neutral-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(state.showWeekNumbers)}
              onChange={(e) => onUpdateState({ showWeekNumbers: e.target.checked })}
              className="accent-blue-500"
            />
            <span>Show ISO week numbers on grid</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-neutral-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(state.showRulers)}
              onChange={(e) => onUpdateState({ showRulers: e.target.checked })}
              className="accent-blue-500"
            />
            <span>Show inch rulers overlay (40&quot; print scale)</span>
          </label>
          <div className="grid grid-cols-3 gap-1 pt-0.5">
            <label className="flex items-center gap-1 text-[11px] text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(state.showBleed)}
                onChange={(e) => onUpdateState({ showBleed: e.target.checked })}
                className="accent-rose-500"
              />
              <span>Bleed</span>
            </label>
            <label className="flex items-center gap-1 text-[11px] text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(state.showSafeArea)}
                onChange={(e) => onUpdateState({ showSafeArea: e.target.checked })}
                className="accent-cyan-500"
              />
              <span>Safe Area</span>
            </label>
            <label className="flex items-center gap-1 text-[11px] text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(state.showCropMarks)}
                onChange={(e) => onUpdateState({ showCropMarks: e.target.checked })}
                className="accent-amber-500"
              />
              <span>Crop Marks</span>
            </label>
          </div>
        </div>

        {onApplyLayoutToAllMonths && (
          <button
            type="button"
            onClick={onApplyLayoutToAllMonths}
            className="w-full py-1.5 px-2.5 rounded-lg bg-blue-950/50 border border-blue-700/60 hover:bg-blue-900/60 text-xs font-semibold text-blue-200 transition-colors"
          >
            Apply This Month&apos;s Layout to All 12 Months
          </button>
        )}
      </section>

      {/* Unlimited Custom Special Days */}
      <section className="pt-3 border-t border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-neutral-200">
              Custom Special Days & Events
            </h3>
            <p className="text-[10px] text-neutral-400">
              Add unlimited birthdays, anniversaries, and custom events
            </p>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-950/60 border border-blue-800/60 text-blue-300 font-mono">
            {state.customSpecialDays?.length || 0} Added
          </span>
        </div>

        {/* Input Row */}
        <div className="p-2.5 rounded-xl border border-neutral-700 bg-neutral-800/50 space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={newDayMonth}
              onChange={(e) => setNewDayMonth(Number(e.target.value))}
              aria-label="Special day month"
              className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100"
            >
              {UI_MONTH_NAMES_EN.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={31}
              value={newDayDate}
              onChange={(e) =>
                setNewDayDate(Math.max(1, Math.min(31, Number(e.target.value) || 1)))
              }
              aria-label="Special day date"
              className="w-full px-2 py-1 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100 tabular-nums"
              placeholder="Day (1-31)"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={newDayTitle}
              onChange={(e) => setNewDayTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddSpecialDay();
              }}
              placeholder="Event title (e.g. Birthday, Launch)"
              className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-100 placeholder:text-neutral-500"
            />
            <input
              type="color"
              value={newDayColor}
              onChange={(e) => setNewDayColor(e.target.value)}
              title="Event Badge Color"
              className="w-7 h-7 rounded-lg border border-neutral-700 p-0 cursor-pointer shrink-0"
            />
            <button
              type="button"
              onClick={handleAddSpecialDay}
              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shrink-0 transition-colors cursor-pointer"
            >
              Add
            </button>
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newDayAnnual}
                onChange={(e) => setNewDayAnnual(e.target.checked)}
                className="accent-blue-500"
              />
              <span>Repeat every year</span>
            </label>
            {onOpenSpecialDaysModal && (
              <button
                type="button"
                onClick={onOpenSpecialDaysModal}
                className="text-[11px] font-medium text-blue-400 hover:text-blue-300 underline"
              >
                Bulk Edit / Templates / .ICS
              </button>
            )}
          </div>
        </div>

        {onOpenSpecialDaysModal && (
          <button
            type="button"
            onClick={onOpenSpecialDaysModal}
            className="w-full py-1.5 px-2.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 transition-colors"
          >
            Open Full Special Days Manager (Bulk, JSON/CSV, .ICS)
          </button>
        )}

        {/* List of Added Special Days */}
        {state.customSpecialDays && state.customSpecialDays.length > 0 && (
          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
            {state.customSpecialDays.map((sd) => (
              <div
                key={sd.id}
                className="flex items-center justify-between p-1.5 rounded-lg border border-neutral-700 bg-neutral-800/80 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: sd.color }}
                  />
                  <span className="font-semibold text-neutral-200 text-[11px] shrink-0">
                    {UI_MONTH_NAMES_EN[sd.month].slice(0, 3)} {sd.day}:
                  </span>
                  <span className="text-neutral-300 truncate text-[11px]">
                    {sd.emoji ? `${sd.emoji} ` : ''}{sd.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSpecialDay(sd.id)}
                  className="p-1 text-neutral-400 hover:text-red-400 rounded shrink-0 cursor-pointer"
                  title="Delete special day"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Aspect Ratio & 40-inch Print Dimensions */}
      <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            Canvas Aspect Ratio
          </h3>
          <button
            type="button"
            onClick={() =>
              onChangeAspectRatio({
                id: 'custom',
                label: `${state.aspectRatio.h}:${state.aspectRatio.w}`,
                w: state.aspectRatio.h,
                h: state.aspectRatio.w,
                category: 'Custom',
              })
            }
            title="Swap Portrait / Landscape"
            className="flex items-center gap-1 px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-medium text-neutral-700 dark:text-neutral-200"
          >
            <ArrowLeftRight className="w-3 h-3" />
            Swap
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 bg-neutral-950/70 p-1 rounded-lg border border-neutral-800">
          {(['All', 'Portrait', 'Landscape', 'Square'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFormatTab(tab)}
              className={`py-1 rounded-md text-[11px] font-medium transition-colors ${
                formatTab === tab
                  ? 'bg-blue-600 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {filteredPresets.map((preset) => {
            const active =
              state.aspectRatio.w === preset.w && state.aspectRatio.h === preset.h;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeAspectRatio(preset)}
                className={`px-2 py-1.5 rounded-lg border text-left transition-colors ${
                  active
                    ? 'border-blue-500 bg-blue-950/40 text-blue-300'
                    : 'border-neutral-800 bg-neutral-900 hover:border-neutral-700 text-neutral-300'
                }`}
              >
                <div className="text-[11px] font-semibold truncate">{preset.label}</div>
                <div className="text-[10px] text-neutral-400 tabular-nums">
                  {preset.w}:{preset.h} · {getAspectOrientation(preset.w, preset.h)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Ratio Inputs */}
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-1">Custom Width Ratio</span>
            <input
              type="number"
              min={1}
              max={10000}
              step="any"
              value={state.aspectRatio.w}
              onChange={(e) => {
                const w = Math.max(0.1, Number(e.target.value) || 1);
                onChangeAspectRatio({
                  id: 'custom',
                  label: `Custom (${w}:${state.aspectRatio.h})`,
                  w,
                  h: state.aspectRatio.h,
                  category: 'Custom',
                });
              }}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-neutral-500 block mb-1">Custom Height Ratio</span>
            <input
              type="number"
              min={1}
              max={10000}
              step="any"
              value={state.aspectRatio.h}
              onChange={(e) => {
                const h = Math.max(0.1, Number(e.target.value) || 1);
                onChangeAspectRatio({
                  id: 'custom',
                  label: `Custom (${state.aspectRatio.w}:${h})`,
                  w: state.aspectRatio.w,
                  h,
                  category: 'Custom',
                });
              }}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
            />
          </label>
        </div>

        {/* Physical Print Readout (40" shortest side @ 300 DPI) */}
        <div className="p-2.5 rounded-lg bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 space-y-1 text-[11px] tabular-nums">
          <div className="flex justify-between text-neutral-600 dark:text-neutral-300">
            <span>Physical Size (Min 40&quot;):</span>
            <strong className="text-neutral-900 dark:text-neutral-100">
              {dims.widthIn}&quot; × {dims.heightIn}&quot;
            </strong>
          </div>
          <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
            <span>Centimeters:</span>
            <span>
              {dims.widthCm} × {dims.heightCm} cm
            </span>
          </div>
          <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
            <span>300 DPI Output:</span>
            <span>
              {dims.widthPx.toLocaleString()} × {dims.heightPx.toLocaleString()} px
            </span>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
          <input
            type="checkbox"
            checked={state.autoReflow}
            onChange={(e) => onUpdateState({ autoReflow: e.target.checked })}
            className="rounded border-neutral-300 text-blue-600"
          />
          Auto-adjust layout on ratio change
        </label>

        <button
          type="button"
          onClick={onManualReflow}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Fit Elements to Canvas Now
        </button>
      </section>

      {/* Background Image Studio */}
      <section className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            Background Image
          </h3>
          {bg.imageUrl && (
            <button
              type="button"
              onClick={() => onUpdateBackground({ imageUrl: undefined })}
              className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 hover:underline"
            >
              <Trash2 className="w-3 h-3" />
              Remove
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => bgFileRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-blue-500 text-xs font-medium text-neutral-700 dark:text-neutral-200 bg-neutral-50/70 dark:bg-neutral-800/40"
        >
          <ImagePlus className="w-4 h-4 text-blue-500" />
          {bg.imageUrl ? 'Replace Background Image' : 'Upload Background Image'}
        </button>
        <input
          ref={bgFileRef}
          type="file"
          accept="image/*"
          onChange={handleBgUpload}
          className="hidden"
        />

        {bg.imageUrl && (
          <div className="space-y-2.5">
            <label className="block">
              <span className="text-[11px] text-neutral-500 block mb-1">Fit Mode</span>
              <select
                value={bg.imageFit}
                onChange={(e) =>
                  onUpdateBackground({
                    imageFit: e.target.value as BackgroundConfig['imageFit'],
                  })
                }
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                <option value="cover">Cover</option>
                <option value="contain">Contain</option>
                <option value="fill">Stretch to Fill</option>
                <option value="tile">Pattern Tile</option>
              </select>
            </label>

            <div>
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                <span>Image Opacity</span>
                <span>{Math.round(bg.imageOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={bg.imageOpacity}
                onChange={(e) =>
                  onUpdateBackground({ imageOpacity: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                <span>Scale (Zoom)</span>
                <span>{Math.round(bg.imageScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.05}
                value={bg.imageScale}
                onChange={(e) =>
                  onUpdateBackground({ imageScale: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                <span>Blur</span>
                <span>{bg.imageBlur}</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={1}
                value={bg.imageBlur}
                onChange={(e) =>
                  onUpdateBackground({ imageBlur: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                  <span>Offset X</span>
                  <span>{bg.imageOffsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={bg.imageOffsetX}
                  onChange={(e) =>
                    onUpdateBackground({ imageOffsetX: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-neutral-500 mb-1 tabular-nums">
                  <span>Offset Y</span>
                  <span>{bg.imageOffsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={bg.imageOffsetY}
                  onChange={(e) =>
                    onUpdateBackground({ imageOffsetY: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-neutral-500">Contrast Overlay</span>
                <input
                  type="color"
                  value={bg.overlayColor}
                  onChange={(e) =>
                    onUpdateBackground({ overlayColor: e.target.value })
                  }
                  className="w-6 h-5 rounded border border-neutral-300 dark:border-neutral-700 p-0 cursor-pointer"
                />
              </div>
              <div className="flex justify-between text-[11px] text-neutral-500 tabular-nums">
                <span>Overlay Opacity</span>
                <span>{Math.round(bg.overlayOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.02}
                value={bg.overlayOpacity}
                onChange={(e) =>
                  onUpdateBackground({ overlayOpacity: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>

            <button
              type="button"
              onClick={onApplyBackgroundToAllMonths}
              className="w-full px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200"
            >
              Apply Background Image to All 12 Months
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
