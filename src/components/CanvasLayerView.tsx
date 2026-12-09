import React, { useEffect, useRef, useState } from 'react';
import type { CanvasLayer, StudioState } from '../types/studio';
import {
  CALENDAR_LANGUAGES,
  MONTH_NAMES,
  getCalendarRowCount,
  getDaysInMonth,
  getFirstColumnOffset,
  getHolidaysForYear,
  getISOWeekNumber,
  getMoonPhaseAt,
  getOffsetMonthYear,
  getWeekdayLabels,
} from '../utils/calendarMath';
import { ensureFontLoaded, getFontCssStack } from '../utils/fonts';
import { resolveYearlyGridColumns } from '../utils/layoutEngine';
import { getStickerById, stickerToDataUri } from '../utils/stickers';

interface CanvasLayerViewProps {
  layer: CanvasLayer;
  state: StudioState;
  monthIndex: number;
  canvasW: number;
  canvasH: number;
  interactive?: boolean;
  editingNoteDay?: number | null;
  onStartEditDay?: (day: number) => void;
  onCommitDayNote?: (day: number, value: string) => void;
  onCancelEditDay?: () => void;
  isInlineEditingText?: boolean;
  onCommitInlineText?: (value: string) => void;
}

export const CanvasLayerView: React.FC<CanvasLayerViewProps> = ({
  layer,
  state,
  monthIndex,
  canvasW,
  canvasH,
  interactive = false,
  editingNoteDay = null,
  onStartEditDay,
  onCommitDayNote,
  onCancelEditDay,
  isInlineEditingText = false,
  onCommitInlineText,
}) => {
  const shortest = Math.min(canvasW, canvasH);
  const lw = (layer.width / 100) * canvasW;
  const lh = (layer.height / 100) * canvasH;
  const fontStack = getFontCssStack(layer.fontFamily);
  const isRtl = CALENDAR_LANGUAGES.find((l) => l.code === state.language)?.rtl ?? false;

  const titleMeasureRef = useRef<HTMLSpanElement>(null);
  const [titleScaleX, setTitleScaleX] = useState(1);

  useEffect(() => {
    if (layer.fontFamily) {
      ensureFontLoaded(layer.fontFamily);
    }
    if (layer.yearlyMonthTitleFontFamily) {
      ensureFontLoaded(layer.yearlyMonthTitleFontFamily);
    }
  }, [layer.fontFamily, layer.yearlyMonthTitleFontFamily]);

  const monthTitleText = (() => {
    const raw =
      layer.customText && layer.customText.trim().length > 0
        ? layer.customText
        : MONTH_NAMES[state.language][state.titleFormat][monthIndex];
    if (layer.textTransform === 'uppercase') return raw.toUpperCase();
    if (layer.textTransform === 'lowercase') return raw.toLowerCase();
    return raw;
  })();

  useEffect(() => {
    if (layer.kind !== 'monthTitle') return;
    if (layer.autoFitWidth === false) {
      setTitleScaleX(1);
      return;
    }
    const measure = () => {
      const el = titleMeasureRef.current;
      if (!el || lw <= 0) return;
      const naturalW = el.scrollWidth;
      if (naturalW > 0) {
        setTitleScaleX(Math.min(1, lw / naturalW));
      }
    };
    measure();
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) measure();
    });
    return () => {
      cancelled = true;
    };
  }, [
    layer.kind,
    layer.autoFitWidth,
    layer.fontFamily,
    layer.fontWeight,
    layer.fontSizeScale,
    layer.letterSpacing,
    monthTitleText,
    lw,
    lh,
  ]);

  if (layer.kind === 'monthTitle') {
    const fontSize = Math.max(8, lh * 0.92 * (layer.fontSizeScale || 1));
    const justify =
      layer.textAlign === 'center'
        ? 'center'
        : layer.textAlign === 'right'
        ? 'flex-end'
        : 'flex-start';
    const origin =
      layer.textAlign === 'center'
        ? 'center top'
        : layer.textAlign === 'right'
        ? 'right top'
        : 'left top';

    return (
      <div
        className="w-full h-full flex items-start overflow-visible select-none"
        style={{ justifyContent: justify }}
      >
        <span
          ref={titleMeasureRef}
          dir={isRtl ? 'rtl' : 'ltr'}
          style={{
            fontFamily: fontStack,
            fontWeight: layer.fontWeight || 400,
            fontSize: `${fontSize}px`,
            lineHeight: layer.lineHeight || 0.78,
            letterSpacing: `${layer.letterSpacing || 0}em`,
            color: layer.color,
            whiteSpace: 'nowrap',
            display: 'inline-block',
            transform: `scaleX(${titleScaleX})`,
            transformOrigin: origin,
          }}
        >
          {monthTitleText}
        </span>
      </div>
    );
  }

  if (layer.kind === 'yearLabel') {
    const raw =
      layer.customText && layer.customText.trim().length > 0
        ? layer.customText
        : String(state.year);
    const text =
      layer.textTransform === 'uppercase'
        ? raw.toUpperCase()
        : layer.textTransform === 'lowercase'
        ? raw.toLowerCase()
        : raw;
    const fontSize = Math.max(
      7,
      Math.min(lh * 0.84, (lw * 0.92) / Math.max(2.2, text.length * 0.85)) *
        (layer.fontSizeScale || 1)
    );
    return (
      <div
        className="w-full h-full flex items-center select-none overflow-visible"
        style={{
          justifyContent:
            layer.textAlign === 'center'
              ? 'center'
              : layer.textAlign === 'right'
              ? 'flex-end'
              : 'flex-start',
          fontFamily: fontStack,
          fontWeight: layer.fontWeight || 700,
          fontSize: `${fontSize}px`,
          letterSpacing: `${layer.letterSpacing || 0.14}em`,
          color: layer.color,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    );
  }

  if (layer.kind === 'weekdayHeader') {
    const weekdays = getWeekdayLabels(
      state.language,
      state.weekStart,
      state.weekdayFormat
    );
    const colW = lw / 7;
    const maxChars = Math.max(2, ...weekdays.map((d) => d.length));
    const fontSize = Math.max(
      5,
      Math.min(lh * 0.68, colW * 0.27, (colW * 0.84) / (maxChars * 0.52)) *
        (layer.fontSizeScale || 1)
    );
    return (
      <div
        className="w-full h-full grid grid-cols-7 items-center select-none"
        style={{
          fontFamily: fontStack,
          fontWeight: layer.fontWeight || 400,
          fontSize: `${fontSize}px`,
          letterSpacing: `${layer.letterSpacing || 0.02}em`,
          color: layer.color,
          textAlign: 'center',
        }}
      >
        {weekdays.map((day, idx) => (
          <span key={idx} className="overflow-hidden text-clip whitespace-nowrap px-[1px]">
            {layer.textTransform === 'uppercase'
              ? day.toUpperCase()
              : layer.textTransform === 'lowercase'
              ? day.toLowerCase()
              : day}
          </span>
        ))}
      </div>
    );
  }

  if (layer.kind === 'miniCalendar') {
    const offset = layer.miniMonthOffset ?? 1;
    const { year: my, month: mm } = getOffsetMonthYear(
      state.year,
      monthIndex,
      offset
    );
    const mDays = getDaysInMonth(my, mm);
    const mFirst = getFirstColumnOffset(my, mm, state.weekStart);
    const mRows = Math.ceil((mFirst + mDays) / 7);
    const showHeader = layer.showMiniHeader !== false;
    const headerH = showHeader ? lh * 0.16 : 0;
    const bodyH = lh - headerH;
    const colW = lw / 7;
    const rowH = bodyH / (1 + mRows);
    const baseSize = Math.max(
      5,
      Math.min(colW * 0.42, rowH * 0.54) * (layer.fontSizeScale || 1)
    );
    const miniWk = getWeekdayLabels(state.language, state.weekStart, 'short');
    const mTitle = MONTH_NAMES[state.language].full[mm];

    const cells: (number | null)[] = [];
    for (let i = 0; i < mFirst; i++) cells.push(null);
    for (let d = 1; d <= mDays; d++) cells.push(d);

    return (
      <div
        className="w-full h-full flex flex-col select-none overflow-hidden"
        style={{
          fontFamily: fontStack,
          color: layer.color,
        }}
      >
        {showHeader && (
          <div
            className="font-bold truncate shrink-0"
            style={{
              height: `${headerH}px`,
              fontSize: `${baseSize * 1.15}px`,
              lineHeight: 1.1,
            }}
          >
            {mTitle} {my}
          </div>
        )}
        <div
          className="grid grid-cols-7 flex-1 items-center text-center"
          style={{
            gridTemplateRows: `repeat(${1 + mRows}, 1fr)`,
            fontSize: `${baseSize}px`,
            fontWeight: layer.fontWeight || 600,
          }}
        >
          {miniWk.map((w, idx) => (
            <span
              key={`w-${idx}`}
              className="font-bold truncate"
              style={{ fontSize: `${baseSize * 0.92}px` }}
            >
              {w}
            </span>
          ))}
          {cells.map((d, idx) => (
            <span key={`d-${idx}`} className="tabular-nums">
              {d ?? ''}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (layer.kind === 'calendarGrid') {
    const days = getDaysInMonth(state.year, monthIndex);
    const offset = getFirstColumnOffset(state.year, monthIndex, state.weekStart);
    const rows = getCalendarRowCount(state.year, monthIndex, state.weekStart);
    const holidays = getHolidaysForYear(state.year, state.holidayPreset);

    const colW = lw / 7;
    const rowH = lh / rows;
    const strokeW = Math.max(0.5, ((layer.borderWidth ?? 1.4) / 1000) * canvasW);
    const pad = ((layer.cellPadding ?? 8) / 1000) * shortest;
    const dayFontSize = Math.max(
      6,
      Math.min(colW, rowH) * 0.19 * (layer.dayNumberSize ?? 1) * (layer.fontSizeScale || 1)
    );
    const noteFontSize = Math.max(
      5,
      Math.min(colW, rowH) * 0.125 * (layer.noteTextSize ?? 1) * (layer.fontSizeScale || 1)
    );

    return (
      <div
        className="w-full h-full grid grid-cols-7"
        style={{
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          borderTop: strokeW > 0 ? `${strokeW}px solid ${layer.color}` : 'none',
          borderLeft: strokeW > 0 ? `${strokeW}px solid ${layer.color}` : 'none',
          fontFamily: fontStack,
          color: layer.color,
        }}
      >
        {Array.from({ length: rows * 7 }, (_, i) => {
          const col = i % 7;
          const d = i - offset + 1;
          const jsDay = (state.weekStart + col) % 7;
          const isWeekend = jsDay === 0 || jsDay === 6;

          const noteKey = `${state.year}-${monthIndex}-${d}`;
          const rawNote =
            d >= 1 && d <= days
              ? state.dayNotes[noteKey] !== undefined
                ? state.dayNotes[noteKey]
                : holidays[`${monthIndex}-${d}`] ?? ''
              : '';
          const customDay = state.customSpecialDays?.find(
            (sd) => sd.month === monthIndex && sd.day === d
          );
          const effectiveRawNote = rawNote
            ? rawNote
            : customDay
            ? `${customDay.emoji ? customDay.emoji + ' ' : ''}${customDay.title}`
            : '';
          const noteText =
            layer.textTransform === 'uppercase'
              ? effectiveRawNote.toUpperCase()
              : layer.textTransform === 'lowercase'
              ? effectiveRawNote.toLowerCase()
              : effectiveRawNote;
          const isRowStart = col === 0 && d >= 1 && d <= days;
          const weekNum =
            state.showWeekNumbers && isRowStart
              ? getISOWeekNumber(state.year, monthIndex, d)
              : null;

          const moon =
            d >= 1 && d <= days && layer.showMoons !== false
              ? getMoonPhaseAt(state.year, monthIndex, d)
              : -1;
          const moonSize = dayFontSize * 0.76;

          const isEditingThisDay = interactive && d >= 1 && d <= days && editingNoteDay === d;

          return (
            <div
              key={i}
              onDoubleClick={(e) => {
                if (!interactive || d < 1 || d > days || !onStartEditDay) return;
                e.stopPropagation();
                onStartEditDay(d);
              }}
              className="relative min-w-0 min-h-0 overflow-hidden"
              style={{
                borderRight: strokeW > 0 ? `${strokeW}px solid ${layer.color}` : 'none',
                borderBottom: strokeW > 0 ? `${strokeW}px solid ${layer.color}` : 'none',
                padding: `${pad}px`,
                backgroundColor:
                  (layer.cellFillOpacity ?? 0) > 0 && layer.cellFillColor
                    ? layer.cellFillColor
                    : undefined,
              }}
            >
              {layer.weekendTint && isWeekend && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor: layer.weekendTintColor || layer.color,
                    opacity: 0.1,
                  }}
                />
              )}

              {d >= 1 && d <= days && (
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex items-center justify-between gap-1 leading-none">
                    <div className="flex items-center gap-1">
                      <span
                        className="font-bold tabular-nums"
                        style={{ fontSize: `${dayFontSize}px`, lineHeight: 1 }}
                      >
                        {d}
                      </span>
                      {customDay && (
                        <span
                          title={customDay.title}
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: customDay.color || '#f59e0b' }}
                        />
                      )}
                      {moon >= 0 && (
                        <span
                          className="inline-block rounded-full shrink-0"
                          style={{
                            width: `${moonSize}px`,
                            height: `${moonSize}px`,
                            border: `${Math.max(1, moonSize * 0.12)}px solid ${layer.color}`,
                            background:
                              moon === 0 && layer.moonStyle !== 'outline'
                                ? layer.color
                                : moon === 1
                                ? `linear-gradient(90deg, ${layer.color} 50%, transparent 50%)`
                                : moon === 3
                                ? `linear-gradient(270deg, ${layer.color} 50%, transparent 50%)`
                                : 'transparent',
                          }}
                        />
                      )}
                    </div>
                    {weekNum !== null && (
                      <span
                        className="font-mono opacity-45 tabular-nums"
                        style={{ fontSize: `${Math.max(6, dayFontSize * 0.52)}px` }}
                      >
                        W{weekNum}
                      </span>
                    )}
                  </div>

                  {isEditingThisDay ? (
                    <input
                      type="text"
                      defaultValue={effectiveRawNote}
                      autoFocus
                      aria-label={`Day ${d} note`}
                      onClick={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          onCommitDayNote?.(d, (e.target as HTMLInputElement).value);
                        } else if (e.key === 'Escape') {
                          onCancelEditDay?.();
                        }
                      }}
                      onBlur={(e) => onCommitDayNote?.(d, e.target.value)}
                      className="mt-1 w-full bg-white/90 dark:bg-neutral-900/90 text-neutral-900 dark:text-neutral-100 px-1 py-0.5 rounded border border-blue-500 outline-none"
                      style={{ fontSize: `${Math.max(10, noteFontSize)}px` }}
                    />
                  ) : (
                    noteText && (
                      <div
                        className="mt-[2px] flex-1 min-h-0 font-semibold break-words overflow-hidden"
                        style={{
                          fontSize: `${noteFontSize}px`,
                          lineHeight: 1.18,
                          color: customDay ? customDay.color || '#f59e0b' : undefined,
                        }}
                      >
                        {noteText}
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (layer.kind === 'yearlyGrid') {
    const cols = resolveYearlyGridColumns(canvasW, canvasH, layer.yearlyColumns);
    const rows = Math.ceil(12 / cols);
    const holidays = getHolidaysForYear(state.year, state.holidayPreset);
    const wkFormat = state.weekdayFormat === 'full' ? 'short' : state.weekdayFormat;
    const wkLabels = getWeekdayLabels(state.language, state.weekStart, wkFormat);
    const monthTheme = state.months[monthIndex]?.theme;
    const headerTitleColor =
      layer.colorRole === 'custom'
        ? layer.color
        : layer.yearlyMonthTitleColor || monthTheme?.title || layer.color;
    const accentColor = layer.weekendTintColor || monthTheme?.accent || layer.color;
    const headerStyle = layer.yearlyHeaderStyle ?? 'rule';
    const showDots = layer.yearlyShowSpecialDots !== false;
    const titleFontStack = layer.yearlyMonthTitleFontFamily
      ? getFontCssStack(layer.yearlyMonthTitleFontFamily)
      : fontStack;
    const titleFontWeight = layer.yearlyMonthTitleFontWeight ?? 700;

    const gapX = lw * (cols >= 6 ? 0.022 : 0.034);
    const gapY = lh * (rows <= 2 ? 0.05 : 0.036);
    const cardW = Math.max(20, (lw - gapX * (cols - 1)) / cols);
    const cardH = Math.max(20, (lh - gapY * (rows - 1)) / rows);
    const headerH = cardH * 0.19;
    const bodyH = cardH - headerH;
    const dayColW = cardW / 7;
    const dayRowH = bodyH / 7; // 1 weekday row + 6 date rows for uniform baselines
    const dayScale = (layer.dayNumberSize ?? 1) * (layer.fontSizeScale || 1);
    const titleSize = Math.max(6, Math.min(headerH * 0.66, cardW * 0.13) * (layer.fontSizeScale || 1));
    const wkChars = Math.max(1, ...wkLabels.map((w) => w.length));
    const wkSize = Math.max(
      4.5,
      Math.min(dayRowH * 0.5, (dayColW * 0.82) / (wkChars * 0.78)) * dayScale
    );
    const daySize = Math.max(
      5,
      Math.min(dayColW * 0.46, dayRowH * 0.54) * dayScale
    );

    const transformText = (txt: string) =>
      layer.textTransform === 'uppercase'
        ? txt.toUpperCase()
        : layer.textTransform === 'lowercase'
        ? txt.toLowerCase()
        : txt;

    return (
      <div
        data-testid="yearly-grid-layer"
        className="w-full h-full grid select-none"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          columnGap: `${gapX}px`,
          rowGap: `${gapY}px`,
          fontFamily: fontStack,
          color: layer.color,
        }}
      >
        {Array.from({ length: 12 }, (_, m) => {
          const days = getDaysInMonth(state.year, m);
          const offset = getFirstColumnOffset(state.year, m, state.weekStart);
          const mLabel = transformText(MONTH_NAMES[state.language][state.titleFormat][m]);

          return (
            <div
              key={m}
              className="flex flex-col min-w-0 min-h-0"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              {/* Compact Month Header */}
              <div
                className="shrink-0 flex items-end justify-between pb-[2px]"
                style={{
                  height: `${headerH}px`,
                  borderBottom:
                    headerStyle === 'underline'
                      ? `${Math.max(1.5, shortest * 0.0022)}px solid ${accentColor}`
                      : headerStyle === 'rule'
                      ? `${Math.max(0.75, shortest * 0.001)}px solid ${layer.color}45`
                      : 'none',
                }}
              >
                <span
                  className="truncate leading-none"
                  style={{
                    color: headerTitleColor,
                    fontFamily: titleFontStack,
                    fontWeight: titleFontWeight,
                    fontSize: `${titleSize}px`,
                    letterSpacing: `${layer.letterSpacing || 0.02}em`,
                  }}
                >
                  {mLabel}
                </span>
              </div>

              {/* Compact 7x7 Date Grid (No Planner Boxes) */}
              <div
                className="flex-1 grid grid-cols-7 items-center text-center"
                style={{ gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}
              >
                {wkLabels.map((wk, wIdx) => (
                  <span
                    key={`wk-${wIdx}`}
                    className="font-bold opacity-65 overflow-hidden whitespace-nowrap leading-none"
                    style={{ fontSize: `${wkSize}px` }}
                  >
                    {transformText(wk)}
                  </span>
                ))}

                {Array.from({ length: 42 }, (_, cellIdx) => {
                  const col = cellIdx % 7;
                  const d = cellIdx - offset + 1;
                  if (d < 1 || d > days) {
                    return <span key={`e-${cellIdx}`} />;
                  }
                  const jsDay = (state.weekStart + col) % 7;
                  const isWeekend = jsDay === 0 || jsDay === 6;
                  const customDay = state.customSpecialDays?.find(
                    (sd) => sd.month === m && sd.day === d
                  );
                  const noteKey = `${state.year}-${m}-${d}`;
                  const hasHolidayOrNote = Boolean(
                    state.dayNotes[noteKey] || holidays[`${m}-${d}`] || customDay
                  );
                  const dotColor = customDay?.color || accentColor;

                  return (
                    <span
                      key={`d-${cellIdx}`}
                      className="relative flex flex-col items-center justify-center w-full h-full tabular-nums leading-none"
                      style={{
                        fontSize: `${daySize}px`,
                        fontWeight: isWeekend || hasHolidayOrNote ? 700 : layer.fontWeight || 500,
                      }}
                    >
                      {layer.weekendTint && isWeekend && (
                        <span
                          className="absolute inset-[1px] rounded-xs pointer-events-none"
                          style={{ backgroundColor: accentColor, opacity: 0.14 }}
                        />
                      )}
                      <span className="relative z-10">{d}</span>
                      {showDots && hasHolidayOrNote && (
                        <span
                          className="absolute bottom-0 left-1/2 -translate-x-1/2 z-10 rounded-full"
                          style={{
                            width: `${Math.max(2, daySize * 0.24)}px`,
                            height: `${Math.max(2, daySize * 0.24)}px`,
                            backgroundColor: dotColor,
                          }}
                        />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (layer.kind === 'text') {
    const raw = layer.customText ?? 'Custom Text';
    const content =
      layer.textTransform === 'uppercase'
        ? raw.toUpperCase()
        : layer.textTransform === 'lowercase'
        ? raw.toLowerCase()
        : raw;
    const fontSize = Math.max(8, shortest * 0.032 * (layer.fontSizeScale || 1));
    const pad = ((layer.textPadding ?? 8) / 1000) * shortest;

    if (isInlineEditingText && interactive) {
      return (
        <textarea
          defaultValue={raw}
          autoFocus
          aria-label="Edit text layer"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onBlur={(e) => onCommitInlineText?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onCommitInlineText?.(raw);
            }
          }}
          className="w-full h-full resize-none bg-white/90 dark:bg-neutral-900/90 text-neutral-900 dark:text-neutral-100 border-2 border-blue-500 rounded outline-none"
          style={{
            padding: `${pad}px`,
            fontFamily: fontStack,
            fontWeight: layer.fontWeight || 600,
            fontSize: `${fontSize}px`,
            lineHeight: layer.lineHeight || 1.25,
            textAlign: layer.textAlign,
          }}
        />
      );
    }

    return (
      <div
        className="w-full h-full overflow-hidden whitespace-pre-wrap break-words select-none relative"
        style={{
          padding: `${pad}px`,
          fontFamily: fontStack,
          fontWeight: layer.fontWeight || 600,
          fontSize: `${fontSize}px`,
          lineHeight: layer.lineHeight || 1.25,
          letterSpacing: `${layer.letterSpacing || 0}em`,
          textAlign: layer.textAlign,
          color: layer.color,
        }}
      >
        {(layer.textBgOpacity ?? 0) > 0 && layer.textBgColor && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: layer.textBgColor,
              opacity: layer.textBgOpacity,
            }}
          />
        )}
        <span className="relative z-10">{content}</span>
      </div>
    );
  }

  if (layer.kind === 'shape') {
    const shapeType = layer.shapeType ?? 'rect';
    const sw = ((layer.strokeWidth ?? 2) / 1000) * shortest;
    const fillOpacity = layer.fillOpacity ?? 1;
    const fillColor = layer.fillColor ?? layer.color;
    const strokeColor = layer.strokeColor ?? layer.color;

    if (shapeType === 'line') {
      return (
        <div className="w-full h-full flex items-center pointer-events-none">
          <div
            className="w-full"
            style={{
              height: `${Math.max(1, sw)}px`,
              backgroundColor: strokeColor,
            }}
          />
        </div>
      );
    }

    if (shapeType === 'circle') {
      return (
        <svg className="w-full h-full overflow-visible pointer-events-none" viewBox={`0 0 ${Math.max(1, lw)} ${Math.max(1, lh)}`} preserveAspectRatio="none">
          <ellipse
            cx={lw / 2}
            cy={lh / 2}
            rx={Math.max(0.5, lw / 2 - sw / 2)}
            ry={Math.max(0.5, lh / 2 - sw / 2)}
            fill={fillColor}
            fillOpacity={fillOpacity}
            stroke={strokeColor}
            strokeWidth={sw}
          />
        </svg>
      );
    }

    const r = Math.min(lw / 2, lh / 2, ((layer.cornerRadius ?? 0) / 1000) * shortest);
    return (
      <div
        className="w-full h-full pointer-events-none relative"
        style={{
          borderRadius: `${r}px`,
          border: sw > 0 ? `${sw}px solid ${strokeColor}` : 'none',
        }}
      >
        {fillOpacity > 0 && (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: fillColor,
              opacity: fillOpacity,
              borderRadius: `${Math.max(0, r - sw)}px`,
            }}
          />
        )}
      </div>
    );
  }

  if (layer.kind === 'image') {
    const r = Math.min(lw / 2, lh / 2, ((layer.cornerRadiusImg ?? 0) / 1000) * shortest);
    if (!layer.imageUrl) {
      return (
        <div
          className="w-full h-full flex items-center justify-center border border-dashed border-current/40 text-xs opacity-70"
          style={{ borderRadius: `${r}px`, color: layer.color }}
        >
          No Image Selected
        </div>
      );
    }
    return (
      <img
        src={layer.imageUrl}
        alt={layer.name}
        referrerPolicy="no-referrer"
        draggable={false}
        className="w-full h-full select-none pointer-events-none"
        style={{
          objectFit: layer.imageFit ?? 'cover',
          borderRadius: `${r}px`,
        }}
      />
    );
  }

  if (layer.kind === 'sticker') {
    const def = getStickerById(layer.stickerId);
    const uri = stickerToDataUri(def.id, layer.color);
    return (
      <img
        src={uri}
        alt={def.name}
        draggable={false}
        className="w-full h-full object-contain select-none pointer-events-none"
      />
    );
  }

  return null;
};
