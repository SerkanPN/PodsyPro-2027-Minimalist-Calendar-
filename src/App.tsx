import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FolderKanban,
  FolderOpen,
  Grid,
  HelpCircle,
  History,
  Layers,
  Palette,
  Save,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type {
  AlignMode,
  AspectRatio,
  BackgroundConfig,
  CalendarMode,
  CanvasLayer,
  ColorPalettePreset,
  DistributeAxis,
  LayerKind,
  MockupCustomConfig,
  MonthData,
  MonthTheme,
  StudioState,
} from './types/studio';
import { UI_MONTH_NAMES_EN } from './utils/calendarMath';
import { ASPECT_RATIO_PRESETS, computePrintDimensions } from './utils/dimensions';
import { STUDIO_FONTS, ensureFontLoaded } from './utils/fonts';
import {
  alignLayers,
  batchRenameLayers,
  createDefaultLayers,
  createYearlyDefaultLayers,
  cycleAlignSelectedLayers,
  distributeLayers,
  groupSelectedLayers,
  nextLayerId,
  reflowLayersForAspectRatio,
  reorderLayer,
  setAllLayersLock,
  switchCalendarMode,
  syncSystemicLayersAcrossMonths,
  toggleGridVisibility,
  toggleLayersLock,
  ungroupSelectedLayers,
} from './utils/layoutEngine';
import { MOCKUP_DEFINITIONS } from './utils/mockupRenderer';
import { COLOR_PALETTES, ORIGINAL_RETRO_MONTHS } from './utils/palettes';
import {
  clearSessionSnapshots,
  loadSessionSnapshots,
  saveSessionSnapshot,
  type SessionSnapshot,
} from './utils/sessionRecovery';
import { loadSpecialDaysFromStorage, saveSpecialDaysToStorage } from './utils/specialDays';
import { loadListingSettings } from './utils/specTextGenerator';
import { SPECIAL_DAY_STICKERS, type StickerDef } from './utils/stickers';
import { CanvasSettingsPanel } from './components/CanvasSettingsPanel';
import { ExportModal } from './components/ExportModal';
import { InspectorPanel } from './components/InspectorPanel';
import { InteractiveCanvasStage } from './components/InteractiveCanvasStage';
import { LayersPanel } from './components/LayersPanel';
import { PalettesAndColorsPanel } from './components/PalettesAndColorsPanel';
import { SessionRecoveryModal } from './components/SessionRecoveryModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { SpecialDaysModal } from './components/SpecialDaysModal';
import { StickersPanel } from './components/StickersPanel';
import { StudioToolbar } from './components/StudioToolbar';
import { TwelveMonthOverview } from './components/TwelveMonthOverview';
import { MockupStudio } from './components/MockupStudio';

const PROJECT_AUTOSAVE_KEY = 'podsypro_project_autosave_v1';

function createInitialState(): StudioState {
  const ratio = ASPECT_RATIO_PRESETS[0];
  const savedSpecialDays = loadSpecialDaysFromStorage();
  const savedListing = loadListingSettings();
  const defaultMonths: MonthData[] = ORIGINAL_RETRO_MONTHS.map((theme) => ({
    theme: { ...theme },
    background: {
      color: theme.bg,
      imageFit: 'cover',
      imageOpacity: 1,
      imageBlur: 0,
      imageScale: 1,
      imageOffsetX: 0,
      imageOffsetY: 0,
      overlayColor: '#000000',
      overlayOpacity: 0,
    },
    layers: createDefaultLayers(theme, ratio.w, ratio.h),
  }));

  const baseState: StudioState = {
    year: 2027,
    selectedMonth: 0,
    calendarMode: 'monthly',
    viewMode: 'editor',
    language: 'en',
    weekStart: 0,
    weekdayFormat: 'short',
    holidayPreset: 'us',
    aspectRatio: ratio,
    autoReflow: true,
    snapEnabled: true,
    showRulers: false,
    showBleed: false,
    showCropMarks: false,
    showSafeArea: false,
    showWeekNumbers: false,
    activePaletteId: COLOR_PALETTES[0].id,
    months: defaultMonths,
    dayNotes: {},
    customSpecialDays: savedSpecialDays,
    titleFormat: 'short',
    customSwatches: [],
    listingSettings: savedListing,
  };

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(PROJECT_AUTOSAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Array.isArray(parsed.months) &&
          parsed.months.length === 12 &&
          parsed.aspectRatio
        ) {
          return {
            ...baseState,
            ...parsed,
            customSpecialDays:
              Array.isArray(parsed.customSpecialDays) && parsed.customSpecialDays.length >= savedSpecialDays.length
                ? parsed.customSpecialDays
                : savedSpecialDays,
            listingSettings: parsed.listingSettings ?? savedListing,
          };
        }
      }
    } catch {
      // ignore corrupted autosave
    }
  }

  return baseState;
}

const MONTH_LOCAL_COLOR_KEYS = new Set([
  'color',
  'fillColor',
  'strokeColor',
  'textBgColor',
  'imageUrl',
]);

function isMonthLocalPatch(patch: Partial<CanvasLayer>): boolean {
  const keys = Object.keys(patch);
  if (keys.length === 0) return true;
  if (patch.colorRole && patch.colorRole !== 'custom') return false;
  return keys.every((k) => k === 'colorRole' || MONTH_LOCAL_COLOR_KEYS.has(k));
}

type LeftTab = 'layers' | 'palettes' | 'stickers' | 'canvas';

export default function App() {
  const [state, setState] = useState<StudioState>(() => createInitialState());
  const [history, setHistory] = useState<StudioState[]>([]);
  const [redoStack, setRedoStack] = useState<StudioState[]>([]);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>(['layer-month-title']);
  const [leftTab, setLeftTab] = useState<LeftTab>('layers');
  const [mobileDockTab, setMobileDockTab] = useState<LeftTab | 'inspector'>('layers');
  const [mobileExpandedStage, setMobileExpandedStage] = useState(false);
  const [alignTarget, setAlignTarget] = useState<'canvas' | 'selection'>('canvas');
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [exportOpen, setExportOpen] = useState(false);
  const [specialDaysOpen, setSpecialDaysOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [sessionSnapshots, setSessionSnapshots] = useState<SessionSnapshot[]>(() =>
    loadSessionSnapshots()
  );
  const commitVersionRef = useRef<number>(0);
  const projectFileInputRef = useRef<HTMLInputElement>(null);
  const projectMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    if (!projectMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (projectMenuRef.current && !projectMenuRef.current.contains(e.target as Node)) {
        setProjectMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProjectMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [projectMenuOpen]);

  useEffect(() => {
    ensureFontLoaded('Dela Gothic One');
    ensureFontLoaded('Chakra Petch');
  }, []);

  // Ensure initial tab state is recorded in sessionStorage on mount if empty
  useEffect(() => {
    if (loadSessionSnapshots().length === 0) {
      setSessionSnapshots(saveSessionSnapshot(state, 'Session Start'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save custom special days, full project to localStorage, and rolling 5-state snapshots to sessionStorage
  useEffect(() => {
    saveSpecialDaysToStorage(state.customSpecialDays ?? []);
    if (typeof window === 'undefined') return;
    const versionAtSchedule = commitVersionRef.current;
    const timer = window.setTimeout(() => {
      if (window.localStorage) {
        try {
          window.localStorage.setItem(PROJECT_AUTOSAVE_KEY, JSON.stringify(state));
        } catch {
          try {
            const compact: StudioState = {
              ...state,
              months: state.months.map((m) => ({
                ...m,
                background:
                  m.background.imageUrl && m.background.imageUrl.length > 50000
                    ? { ...m.background, imageUrl: undefined }
                    : m.background,
                layers: m.layers.map((l) =>
                  l.imageUrl && l.imageUrl.length > 50000
                    ? { ...l, imageUrl: undefined }
                    : l
                ),
              })),
            };
            window.localStorage.setItem(PROJECT_AUTOSAVE_KEY, JSON.stringify(compact));
          } catch {
            // ignore storage quota failures cleanly
          }
        }
      }

      if (versionAtSchedule > 0 && window.sessionStorage) {
        setSessionSnapshots(saveSessionSnapshot(state));
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state]);

  const commitState = useCallback((updater: (prev: StudioState) => StudioState) => {
    commitVersionRef.current += 1;
    setState((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setHistory((h) => [...h.slice(-39), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const updateStateLive = useCallback((updater: (prev: StudioState) => StudioState) => {
    setState(updater);
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setRedoStack((r) => [...r, state]);
      setState(previous);
      return h.slice(0, -1);
    });
  }, [state]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setHistory((h) => [...h, state]);
      setState(next);
      return r.slice(0, -1);
    });
  }, [state]);

  const handleScrubHistory = useCallback((targetIndex: number) => {
    const fullTimeline = [...history, state, ...redoStack.slice().reverse()];
    if (targetIndex < 0 || targetIndex >= fullTimeline.length) return;
    const targetState = fullTimeline[targetIndex];
    const newHistory = fullTimeline.slice(0, targetIndex);
    const newRedo = fullTimeline.slice(targetIndex + 1).reverse();
    setState(targetState);
    setHistory(newHistory);
    setRedoStack(newRedo);
  }, [history, state, redoStack]);

  useEffect(() => {
    if (selectedLayerIds.length >= 2) {
      setAlignTarget('selection');
    } else {
      setAlignTarget('canvas');
    }
  }, [selectedLayerIds.length]);

  const currentMonth = state.months[state.selectedMonth];
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, 300);

  // Systemic layout/typography/layer changes propagate across all 12 months
  const setSystemicLayers = useCallback(
    (layers: CanvasLayer[], recordHistory: boolean) => {
      const fn = recordHistory ? commitState : updateStateLive;
      fn((prev) => ({
        ...prev,
        months: syncSystemicLayersAcrossMonths(prev.months, prev.selectedMonth, layers),
      }));
    },
    [commitState, updateStateLive]
  );

  const commitSystemicDrag = useCallback(
    (finalLayers: CanvasLayer[], preDragLayers?: CanvasLayer[]) => {
      commitVersionRef.current += 1;
      setState((prev) => {
        const prevForHistory = preDragLayers
          ? {
              ...prev,
              months: syncSystemicLayersAcrossMonths(
                prev.months,
                prev.selectedMonth,
                preDragLayers
              ),
            }
          : prev;
        setHistory((h) => [...h.slice(-39), prevForHistory]);
        setRedoStack([]);
        return {
          ...prev,
          months: syncSystemicLayersAcrossMonths(
            prev.months,
            prev.selectedMonth,
            finalLayers
          ),
        };
      });
    },
    []
  );

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<CanvasLayer>) => {
      const localOnly = isMonthLocalPatch(patch);
      commitState((prev) => {
        if (localOnly) {
          const months = prev.months.map((m, idx) =>
            idx === prev.selectedMonth
              ? {
                  ...m,
                  layers: m.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
                }
              : m
          );
          return { ...prev, months };
        }

        const updatedSource = prev.months[prev.selectedMonth].layers.map((l) =>
          l.id === id ? { ...l, ...patch } : l
        );
        return {
          ...prev,
          months: syncSystemicLayersAcrossMonths(
            prev.months,
            prev.selectedMonth,
            updatedSource
          ),
        };
      });
    },
    [commitState]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      commitState((prev) => {
        const updatedSource = prev.months[prev.selectedMonth].layers.filter(
          (l) => l.id !== id
        );
        return {
          ...prev,
          months: syncSystemicLayersAcrossMonths(
            prev.months,
            prev.selectedMonth,
            updatedSource
          ),
        };
      });
      setSelectedLayerIds((ids) => ids.filter((x) => x !== id));
    },
    [commitState]
  );

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const target = currentMonth.layers.find((l) => l.id === id);
      if (!target) return;
      const maxZ = currentMonth.layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
      const copy: CanvasLayer = {
        ...target,
        id: nextLayerId(target.kind),
        name: `${target.name} (Copy)`,
        x: Math.min(92, target.x + 2.5),
        y: Math.min(92, target.y + 2.5),
        zIndex: maxZ + 1,
        locked: false,
      };
      commitState((prev) => {
        const updatedSource = [...prev.months[prev.selectedMonth].layers, copy];
        return {
          ...prev,
          months: syncSystemicLayersAcrossMonths(
            prev.months,
            prev.selectedMonth,
            updatedSource
          ),
        };
      });
      setSelectedLayerIds([copy.id]);
    },
    [commitState, currentMonth.layers]
  );

  const handleAddLayer = useCallback(
    (kind: LayerKind, imageUrl?: string) => {
      const theme = currentMonth.theme;
      const defaults =
        kind === 'yearlyGrid'
          ? createYearlyDefaultLayers(theme, state.aspectRatio.w, state.aspectRatio.h, {
              titleFontFamily:
                currentMonth.layers.find((l) => l.kind === 'monthTitle')?.fontFamily ||
                currentMonth.layers.find((l) => l.kind === 'yearLabel')?.fontFamily ||
                'Dela Gothic One',
              titleFontWeight:
                currentMonth.layers.find((l) => l.kind === 'monthTitle')?.fontWeight ?? 400,
              bodyFontFamily:
                currentMonth.layers.find((l) => l.kind === 'calendarGrid')?.fontFamily ||
                'Chakra Petch',
              bodyFontWeight:
                currentMonth.layers.find((l) => l.kind === 'calendarGrid')?.fontWeight ?? 600,
            })
          : createDefaultLayers(theme, state.aspectRatio.w, state.aspectRatio.h);
      const maxZ = currentMonth.layers.reduce((m, l) => Math.max(m, l.zIndex), 0);

      let newLayer: CanvasLayer;
      const coreTemplate = defaults.find((d) => d.kind === kind);
      if (coreTemplate) {
        newLayer = {
          ...coreTemplate,
          id: nextLayerId(kind),
          zIndex: maxZ + 1,
        };
      } else if (kind === 'text') {
        newLayer = {
          id: nextLayerId('text'),
          kind: 'text',
          name: 'Custom Text',
          x: 15,
          y: 42,
          width: 45,
          height: 12,
          rotation: 0,
          zIndex: maxZ + 1,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: 'normal',
          colorRole: 'ink',
          color: theme.ink,
          fontFamily: 'Chakra Petch',
          fontWeight: 600,
          fontSizeScale: 1,
          letterSpacing: 0.02,
          lineHeight: 1.25,
          textAlign: 'left',
          textTransform: 'none',
          customText: 'Custom Note or Title',
          textBgColor: theme.bg,
          textBgOpacity: 0,
          textPadding: 8,
        };
      } else if (kind === 'shape') {
        newLayer = {
          id: nextLayerId('shape'),
          kind: 'shape',
          name: 'Shape / Frame',
          x: 20,
          y: 25,
          width: 30,
          height: 20,
          rotation: 0,
          zIndex: maxZ + 1,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: 'normal',
          colorRole: 'accent',
          color: theme.accent,
          fontFamily: 'Chakra Petch',
          fontWeight: 400,
          fontSizeScale: 1,
          letterSpacing: 0,
          lineHeight: 1,
          textAlign: 'center',
          textTransform: 'none',
          shapeType: 'rect',
          fillColor: theme.accent,
          fillOpacity: 0.25,
          strokeColor: theme.ink,
          strokeWidth: 3,
          cornerRadius: 0,
        };
      } else if (kind === 'sticker') {
        const defaultSticker = SPECIAL_DAY_STICKERS[0];
        newLayer = {
          id: nextLayerId('sticker'),
          kind: 'sticker',
          name: defaultSticker.name,
          x: 42,
          y: 38,
          width: 14,
          height: 14,
          rotation: 0,
          zIndex: maxZ + 1,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: 'normal',
          colorRole: 'accent',
          color: theme.accent,
          fontFamily: 'Chakra Petch',
          fontWeight: 400,
          fontSizeScale: 1,
          letterSpacing: 0,
          lineHeight: 1,
          textAlign: 'center',
          textTransform: 'none',
          stickerId: defaultSticker.id,
        };
      } else {
        newLayer = {
          id: nextLayerId('image'),
          kind: 'image',
          name: 'Image Element',
          x: 20,
          y: 20,
          width: 35,
          height: 25,
          rotation: 0,
          zIndex: maxZ + 1,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: 'normal',
          colorRole: 'custom',
          color: theme.ink,
          fontFamily: 'Chakra Petch',
          fontWeight: 400,
          fontSizeScale: 1,
          letterSpacing: 0,
          lineHeight: 1,
          textAlign: 'center',
          textTransform: 'none',
          imageUrl,
          imageFit: 'cover',
          cornerRadiusImg: 0,
        };
      }

      commitState((prev) => {
        const updatedSource = [...prev.months[prev.selectedMonth].layers, newLayer];
        return {
          ...prev,
          months: syncSystemicLayersAcrossMonths(
            prev.months,
            prev.selectedMonth,
            updatedSource
          ),
        };
      });
      setSelectedLayerIds([newLayer.id]);
    },
    [commitState, currentMonth.layers, currentMonth.theme, state.aspectRatio.h, state.aspectRatio.w]
  );

  const handleAddSticker = useCallback(
    (sticker: StickerDef) => {
      const theme = currentMonth.theme;
      const maxZ = currentMonth.layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
      const existingCount = currentMonth.layers.filter((l) => l.kind === 'sticker').length;
      const offset = (existingCount % 5) * 3;
      const newLayer: CanvasLayer = {
        id: nextLayerId('sticker'),
        kind: 'sticker',
        name: sticker.name,
        x: Math.min(82, 40 + offset),
        y: Math.min(78, 36 + offset),
        width: 13,
        height: 13,
        rotation: 0,
        zIndex: maxZ + 1,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'accent',
        color: theme.accent,
        fontFamily: 'Chakra Petch',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: 0,
        lineHeight: 1,
        textAlign: 'center',
        textTransform: 'none',
        stickerId: sticker.id,
      };
      commitState((prev) => {
        const updatedSource = [...prev.months[prev.selectedMonth].layers, newLayer];
        return {
          ...prev,
          months: syncSystemicLayersAcrossMonths(
            prev.months,
            prev.selectedMonth,
            updatedSource
          ),
        };
      });
      setSelectedLayerIds([newLayer.id]);
    },
    [commitState, currentMonth.layers, currentMonth.theme]
  );

  const handleToggleGridShortcut = useCallback(() => {
    commitState((prev) => {
      const src = prev.months[prev.selectedMonth].layers;
      const updated = toggleGridVisibility(src);
      return {
        ...prev,
        months: syncSystemicLayersAcrossMonths(prev.months, prev.selectedMonth, updated),
      };
    });
  }, [commitState]);

  const handleToggleLockShortcut = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    commitState((prev) => {
      const src = prev.months[prev.selectedMonth].layers;
      const updated = toggleLayersLock(src, selectedLayerIds);
      return {
        ...prev,
        months: syncSystemicLayersAcrossMonths(prev.months, prev.selectedMonth, updated),
      };
    });
  }, [commitState, selectedLayerIds]);

  const handleCycleAlignShortcut = useCallback(
    (axis: 'horizontal' | 'vertical') => {
      if (selectedLayerIds.length === 0) return;
      commitState((prev) => {
        const src = prev.months[prev.selectedMonth].layers;
        const { layers: updated } = cycleAlignSelectedLayers(
          src,
          selectedLayerIds,
          axis,
          alignTarget
        );
        return {
          ...prev,
          months: syncSystemicLayersAcrossMonths(prev.months, prev.selectedMonth, updated),
        };
      });
    },
    [alignTarget, commitState, selectedLayerIds]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditingInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const keyLower = e.key.toLowerCase();
        if (keyLower === 'g') {
          e.preventDefault();
          handleToggleGridShortcut();
          return;
        }
        if (keyLower === 'r') {
          e.preventDefault();
          updateStateLive((prev) => ({ ...prev, showRulers: !prev.showRulers }));
          return;
        }
        if (e.key === '?') {
          e.preventDefault();
          setShortcutsOpen((v) => !v);
          return;
        }
        if (keyLower === 'l' && selectedLayerIds.length > 0) {
          e.preventDefault();
          handleToggleLockShortcut();
          return;
        }
        if (keyLower === 'h' && selectedLayerIds.length > 0) {
          e.preventDefault();
          handleCycleAlignShortcut('horizontal');
          return;
        }
        if (keyLower === 'v' && selectedLayerIds.length > 0) {
          e.preventDefault();
          handleCycleAlignShortcut('vertical');
          return;
        }

        // Keyboard arrow nudging for selected unlocked layers
        if (
          selectedLayerIds.length > 0 &&
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          const step = e.shiftKey ? 2 : 0.5;
          const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
          const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
          commitState((prev) => {
            const updatedSource = prev.months[prev.selectedMonth].layers.map((l) => {
              if (!selectedLayerIds.includes(l.id) || l.locked) return l;
              return {
                ...l,
                x: Math.round((l.x + dx) * 100) / 100,
                y: Math.round((l.y + dy) * 100) / 100,
              };
            });
            return {
              ...prev,
              months: syncSystemicLayersAcrossMonths(
                prev.months,
                prev.selectedMonth,
                updatedSource
              ),
            };
          });
          return;
        }
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerIds.length > 0) {
        e.preventDefault();
        selectedLayerIds.forEach((id) => {
          const l = currentMonth.layers.find((x) => x.id === id);
          if (l && !l.locked) handleDeleteLayer(id);
        });
      }
      if (e.key === 'Escape') {
        setSelectedLayerIds([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commitState,
    currentMonth.layers,
    handleCycleAlignShortcut,
    handleDeleteLayer,
    handleRedo,
    handleToggleGridShortcut,
    handleToggleLockShortcut,
    handleUndo,
    selectedLayerIds,
    updateStateLive,
  ]);

  const applyThemeToMonthData = (m: MonthData, nextTheme: MonthTheme): MonthData => ({
    ...m,
    theme: { ...nextTheme },
    background: { ...m.background, color: nextTheme.bg },
    layers: m.layers.map((l) => {
      const nextColor =
        l.colorRole === 'title'
          ? nextTheme.title
          : l.colorRole === 'ink'
            ? nextTheme.ink
            : l.colorRole === 'accent'
              ? nextTheme.accent
              : l.color;
      if (l.kind === 'yearlyGrid') {
        return {
          ...l,
          color: nextColor,
          weekendTintColor: nextTheme.accent,
          yearlyMonthTitleColor:
            l.colorRole === 'custom' ? l.yearlyMonthTitleColor : nextTheme.title,
        };
      }
      if (l.kind === 'calendarGrid') {
        return {
          ...l,
          color: nextColor,
          weekendTintColor: nextTheme.accent,
        };
      }
      return { ...l, color: nextColor };
    }),
  });

  const handleSwitchCalendarMode = useCallback(
    (mode: CalendarMode) => {
      commitState((prev) => {
        if ((prev.calendarMode ?? 'monthly') === mode) return prev;
        const next = switchCalendarMode(prev, mode);
        const nextLayers = next.months[next.selectedMonth]?.layers ?? [];
        const preferredId =
          mode === 'yearly' ? 'layer-yearly-grid' : 'layer-month-title';
        const hasPreferred = nextLayers.some((l) => l.id === preferredId);
        setSelectedLayerIds(
          hasPreferred
            ? [preferredId]
            : nextLayers[0]
              ? [nextLayers[0].id]
              : []
        );
        return next;
      });
    },
    [commitState]
  );

  const handleApplyPalette = (preset: ColorPalettePreset, scope: 'month' | 'all') => {
    commitState((prev) => {
      const months = prev.months.map((m, idx) => {
        if (scope === 'month' && idx !== prev.selectedMonth) return m;
        return applyThemeToMonthData(m, preset.months[idx]);
      });
      return { ...prev, activePaletteId: preset.id, months };
    });
  };

  const handleApplyMockupFont = useCallback(
    (fontFamily: string, target: 'title' | 'body' | 'all') => {
      ensureFontLoaded(fontFamily);
      const fontMeta = STUDIO_FONTS.find((f) => f.family === fontFamily);
      const weights = fontMeta?.weights ?? [400, 700];
      const titleWeight = weights.includes(700)
        ? 700
        : weights[weights.length - 1] ?? 400;
      const bodyWeight = weights.includes(600)
        ? 600
        : weights.includes(700)
        ? 700
        : weights[0] ?? 400;

      const patchLayers = (layers: CanvasLayer[]): CanvasLayer[] =>
        layers.map((l) => {
          if (
            l.kind === 'monthTitle' ||
            l.kind === 'weekdayHeader' ||
            (l.kind === 'yearLabel' && l.id === 'layer-yearly-year')
          ) {
            if (target === 'title' || target === 'all') {
              return { ...l, fontFamily, fontWeight: titleWeight };
            }
            return l;
          }
          if (l.kind === 'yearlyGrid') {
            if (target === 'title') {
              return {
                ...l,
                yearlyMonthTitleFontFamily: fontFamily,
                yearlyMonthTitleFontWeight: titleWeight,
              };
            }
            if (target === 'body') {
              return { ...l, fontFamily, fontWeight: bodyWeight };
            }
            return {
              ...l,
              fontFamily,
              fontWeight: bodyWeight,
              yearlyMonthTitleFontFamily: fontFamily,
              yearlyMonthTitleFontWeight: titleWeight,
            };
          }
          if (
            l.kind === 'calendarGrid' ||
            l.kind === 'miniCalendar' ||
            l.kind === 'text' ||
            l.kind === 'yearLabel'
          ) {
            if (target === 'body' || target === 'all') {
              return { ...l, fontFamily, fontWeight: bodyWeight };
            }
          }
          return l;
        });

      commitState((prev) => ({
        ...prev,
        months: prev.months.map((m) => ({
          ...m,
          layers: patchLayers(m.layers),
        })),
        savedMonthlyLayers: prev.savedMonthlyLayers
          ? prev.savedMonthlyLayers.map((ml) => patchLayers(ml))
          : prev.savedMonthlyLayers,
        savedYearlyLayers: prev.savedYearlyLayers
          ? patchLayers(prev.savedYearlyLayers)
          : prev.savedYearlyLayers,
      }));
    },
    [commitState]
  );

  const handleUpdateMonthTheme = (patch: Partial<MonthTheme>) => {
    commitState((prev) => {
      const months = prev.months.map((m, idx) => {
        if (idx !== prev.selectedMonth) return m;
        const merged: MonthTheme = { ...m.theme, ...patch };
        return applyThemeToMonthData(m, merged);
      });
      return { ...prev, months };
    });
  };

  const handleApplyThemeToAllMonths = () => {
    commitState((prev) => {
      const activeTheme = prev.months[prev.selectedMonth].theme;
      const months = prev.months.map((m) => applyThemeToMonthData(m, activeTheme));
      return { ...prev, months };
    });
  };

  const handleResetDefaultColors = () => {
    commitState((prev) => {
      const months = prev.months.map((m, idx) =>
        applyThemeToMonthData(m, ORIGINAL_RETRO_MONTHS[idx])
      );
      return {
        ...prev,
        activePaletteId: COLOR_PALETTES[0].id,
        months,
      };
    });
  };

  const handleChangeAspectRatio = (ratio: AspectRatio) => {
    commitState((prev) => {
      const months = prev.autoReflow
        ? prev.months.map((m) => ({
            ...m,
            layers: reflowLayersForAspectRatio(m.layers, m.theme, ratio.w, ratio.h),
          }))
        : prev.months;
      return { ...prev, aspectRatio: ratio, months };
    });
  };

  const handleManualReflow = () => {
    commitState((prev) => ({
      ...prev,
      months: prev.months.map((m) => ({
        ...m,
        layers: reflowLayersForAspectRatio(
          m.layers,
          m.theme,
          prev.aspectRatio.w,
          prev.aspectRatio.h
        ),
      })),
    }));
  };

  const handleUpdateBackground = (patch: Partial<BackgroundConfig>) => {
    commitState((prev) => ({
      ...prev,
      months: prev.months.map((m, idx) =>
        idx === prev.selectedMonth
          ? { ...m, background: { ...m.background, ...patch } }
          : m
      ),
    }));
  };

  const handleApplyBackgroundToAllMonths = () => {
    commitState((prev) => {
      const srcBg = prev.months[prev.selectedMonth].background;
      return {
        ...prev,
        months: prev.months.map((m) => ({
          ...m,
          background: { ...srcBg, color: m.background.color },
        })),
      };
    });
  };

  const handleApplyLayoutToAllMonths = () => {
    commitState((prev) => ({
      ...prev,
      months: syncSystemicLayersAcrossMonths(
        prev.months,
        prev.selectedMonth,
        prev.months[prev.selectedMonth].layers
      ),
    }));
  };

  const handleBatchRenameLayers = (
    prefix: string,
    suffix: string,
    appendNumber: boolean
  ) => {
    if (selectedLayerIds.length < 2) return;
    setSystemicLayers(
      batchRenameLayers(
        currentMonth.layers,
        selectedLayerIds,
        prefix,
        suffix,
        appendNumber
      ),
      true
    );
  };

  const handleGroupSelected = () => {
    if (selectedLayerIds.length < 2) return;
    const { layers } = groupSelectedLayers(currentMonth.layers, selectedLayerIds);
    setSystemicLayers(layers, true);
  };

  const handleUngroupSelected = () => {
    if (selectedLayerIds.length === 0) return;
    setSystemicLayers(
      ungroupSelectedLayers(currentMonth.layers, selectedLayerIds),
      true
    );
  };

  const handleLockAllLayers = () => {
    setSystemicLayers(setAllLayersLock(currentMonth.layers, true), true);
  };

  const handleUnlockAllLayers = () => {
    setSystemicLayers(setAllLayersLock(currentMonth.layers, false), true);
  };

  const handleRestoreSessionSnapshot = (snap: SessionSnapshot) => {
    commitState(() => snap.state);
    setSelectedLayerIds([]);
  };

  const handleUpdateMockupConfig = (
    id: string,
    patch: Partial<MockupCustomConfig>
  ) => {
    updateStateLive((prev) => {
      const def = MOCKUP_DEFINITIONS.find((d) => d.id === id);
      const current = prev.mockupConfigs?.[id] ?? {
        included: true,
        monthIndex: def?.monthIndex ?? 0,
      };
      return {
        ...prev,
        mockupConfigs: {
          ...(prev.mockupConfigs || {}),
          [id]: { ...current, ...patch },
        },
      };
    });
  };

  const handleSetAllMockupsIncluded = (included: boolean) => {
    updateStateLive((prev) => {
      const next: Record<string, MockupCustomConfig> = {};
      for (const def of MOCKUP_DEFINITIONS) {
        const cur = prev.mockupConfigs?.[def.id];
        next[def.id] = {
          included,
          monthIndex: cur?.monthIndex ?? def.monthIndex,
        };
      }
      return { ...prev, mockupConfigs: next };
    });
  };

  const handleSaveProjectJson = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `podsypro-${state.year}-project.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleOpenProjectJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          parsed &&
          typeof parsed.year === 'number' &&
          Array.isArray(parsed.months) &&
          parsed.months.length === 12 &&
          parsed.aspectRatio
        ) {
          commitState(() => parsed as StudioState);
        }
      } catch {
        // ignore invalid project json
      }
    };
    reader.readAsText(file);
  };

  const selectedLayers = currentMonth.layers.filter((l) =>
    selectedLayerIds.includes(l.id)
  );
  const gridVisible = currentMonth.layers
    .filter((l) => l.kind === 'calendarGrid' || l.kind === 'yearlyGrid')
    .some((l) => l.visible);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-neutral-950 text-neutral-100">
      {/* Top Bar: Strict 3-zone header — Export always visible on all widths */}
      <header className="no-print h-12 shrink-0 px-2.5 sm:px-3.5 lg:px-5 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between gap-2 lg:gap-4">
        {/* Zone 1: Compact Brand Wordmark */}
        <div className="min-w-0 shrink font-bold tracking-tight text-neutral-100 whitespace-nowrap truncate">
          <span className="sm:hidden text-xs">PodsyPro</span>
          <span className="hidden sm:inline xl:hidden text-sm">PodsyPro 2027</span>
          <span className="hidden xl:inline text-sm">PodsyPro 2027 Calendar Minimal</span>
        </div>

        {/* Zone 2: View Switcher + Optional Print Spec */}
        <nav className="flex items-center gap-2.5 sm:gap-4 lg:gap-5 text-xs font-medium shrink-0">
          <button
            type="button"
            onClick={() => updateStateLive((p) => ({ ...p, viewMode: 'editor' }))}
            className={`py-1 border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              state.viewMode === 'editor'
                ? 'border-blue-500 text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span className="sm:hidden">Editor</span>
            <span className="hidden sm:inline">Studio Editor</span>
          </button>
          <button
            type="button"
            onClick={() => updateStateLive((p) => ({ ...p, viewMode: 'grid' }))}
            className={`py-1 border-b-2 whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
              state.viewMode === 'grid'
                ? 'border-blue-500 text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Grid className="w-3.5 h-3.5 hidden sm:inline" />
            <span className="sm:hidden">12M</span>
            <span className="hidden sm:inline">12 Months</span>
          </button>
          <button
            type="button"
            onClick={() => updateStateLive((p) => ({ ...p, viewMode: 'mockups' }))}
            className={`py-1 border-b-2 whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
              state.viewMode === 'mockups'
                ? 'border-blue-500 text-white font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span className="sm:hidden">Mockups</span>
            <span className="hidden sm:inline">Mockup Studio</span>
          </button>

          <div
            data-testid="print-spec-summary"
            className="hidden xl:flex items-center gap-2 text-xs text-neutral-400 tabular-nums whitespace-nowrap shrink-0 pl-2 border-l border-neutral-800"
          >
            <span>{state.year}</span>
            <span aria-hidden="true">·</span>
            <span>
              {state.calendarMode === 'yearly'
                ? '1P All-12'
                : UI_MONTH_NAMES_EN[state.selectedMonth]}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dims.widthIn}&quot; × {dims.heightIn}&quot;
            </span>
            <span aria-hidden="true">·</span>
            <span>300 DPI</span>
          </div>
        </nav>

        {/* Zone 3: Consolidated Project Menu & Always-Visible Export */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <input
            ref={projectFileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleOpenProjectJson(f);
              e.target.value = '';
            }}
          />

          <div ref={projectMenuRef} className="relative">
            <button
              type="button"
              data-testid="project-menu-btn"
              aria-expanded={projectMenuOpen}
              aria-haspopup="menu"
              onClick={() => setProjectMenuOpen((v) => !v)}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800/90 hover:bg-neutral-800 text-neutral-200 text-xs font-medium whitespace-nowrap transition-colors"
            >
              <FolderKanban className="w-3.5 h-3.5 text-neutral-400" />
              <span className="hidden sm:inline">Project</span>
              <ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>

            {projectMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-56 rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl p-1.5 z-50 space-y-0.5 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProjectMenuOpen(false);
                    projectFileInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-neutral-200 hover:bg-neutral-800"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Open Project (.json)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProjectMenuOpen(false);
                    handleSaveProjectJson();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-neutral-200 hover:bg-neutral-800"
                >
                  <Save className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Save Project (.json)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProjectMenuOpen(false);
                    setRecoveryOpen(true);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-neutral-200 hover:bg-neutral-800"
                >
                  <span className="flex items-center gap-2">
                    <History className="w-3.5 h-3.5 text-blue-400" />
                    <span>Session Recovery</span>
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-blue-300">
                    {sessionSnapshots.length}/5
                  </span>
                </button>
                <div className="my-1 border-t border-neutral-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProjectMenuOpen(false);
                    setShortcutsOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-neutral-200 hover:bg-neutral-800"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Keyboard Shortcuts (?)</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="header-export-btn"
            onClick={() => setExportOpen(true)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Desktop Left Studio Panel (Layers / Palettes / Stickers / Canvas) */}
        {state.viewMode !== 'mockups' && (
          <aside className="no-print hidden lg:flex lg:w-[296px] shrink-0 border-r border-neutral-800 bg-neutral-900 flex-col">
            <div className="grid grid-cols-4 border-b border-neutral-800 p-1.5 gap-1 bg-neutral-950/60 shrink-0">
              <button
                type="button"
                onClick={() => setLeftTab('layers')}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  leftTab === 'layers'
                    ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Layers
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('palettes')}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  leftTab === 'palettes'
                    ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Palettes
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('stickers')}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  leftTab === 'stickers'
                    ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Stickers
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('canvas')}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  leftTab === 'canvas'
                    ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Canvas
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {leftTab === 'layers' && (
                <LayersPanel
                  layers={currentMonth.layers}
                  selectedLayerIds={selectedLayerIds}
                  onSelectLayers={setSelectedLayerIds}
                  onReorderLayer={(id, dir) =>
                    setSystemicLayers(
                      reorderLayer(currentMonth.layers, id, dir),
                      true
                    )
                  }
                  onToggleVisible={(id) => {
                    const target = currentMonth.layers.find((l) => l.id === id);
                    if (target) handleUpdateLayer(id, { visible: !target.visible });
                  }}
                  onToggleLock={(id) => {
                    const target = currentMonth.layers.find((l) => l.id === id);
                    if (target) handleUpdateLayer(id, { locked: !target.locked });
                  }}
                  onRenameLayer={(id, name) => handleUpdateLayer(id, { name })}
                  onBatchRenameLayers={handleBatchRenameLayers}
                  onGroupSelected={handleGroupSelected}
                  onUngroupSelected={handleUngroupSelected}
                  onLockAll={handleLockAllLayers}
                  onUnlockAll={handleUnlockAllLayers}
                  onDuplicateLayer={handleDuplicateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onAddLayer={handleAddLayer}
                  calendarMode={state.calendarMode ?? 'monthly'}
                />
              )}

              {leftTab === 'palettes' && (
                <PalettesAndColorsPanel
                  activePaletteId={state.activePaletteId}
                  selectedMonth={state.selectedMonth}
                  currentTheme={currentMonth.theme}
                  customSwatches={state.customSwatches ?? []}
                  onAddCustomSwatch={(hex) =>
                    commitState((prev) => ({
                      ...prev,
                      customSwatches: [...(prev.customSwatches ?? []), hex],
                    }))
                  }
                  onRemoveCustomSwatch={(idx) =>
                    commitState((prev) => ({
                      ...prev,
                      customSwatches: (prev.customSwatches ?? []).filter((_, i) => i !== idx),
                    }))
                  }
                  onApplyPalette={handleApplyPalette}
                  onUpdateMonthTheme={handleUpdateMonthTheme}
                  onApplyThemeToAllMonths={handleApplyThemeToAllMonths}
                  onResetDefaultColors={handleResetDefaultColors}
                />
              )}

              {leftTab === 'stickers' && (
                <StickersPanel
                  accentColor={currentMonth.theme.accent}
                  onAddSticker={handleAddSticker}
                />
              )}

              {leftTab === 'canvas' && (
                <CanvasSettingsPanel
                  state={state}
                  onUpdateState={(patch) =>
                    commitState((prev) => ({ ...prev, ...patch }))
                  }
                  onSwitchCalendarMode={handleSwitchCalendarMode}
                  onChangeAspectRatio={handleChangeAspectRatio}
                  onManualReflow={handleManualReflow}
                  onApplyLayoutToAllMonths={handleApplyLayoutToAllMonths}
                  onOpenSpecialDaysModal={() => setSpecialDaysOpen(true)}
                  onUpdateBackground={handleUpdateBackground}
                  onApplyBackgroundToAllMonths={handleApplyBackgroundToAllMonths}
                />
              )}
            </div>
          </aside>
        )}

        {/* Center Viewport */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          {state.viewMode === 'editor' ? (
            <>
              <div className="no-print">
                <StudioToolbar
                  year={state.year}
                  selectedMonth={state.selectedMonth}
                  calendarMode={state.calendarMode ?? 'monthly'}
                  onSwitchCalendarMode={handleSwitchCalendarMode}
                  snapEnabled={state.snapEnabled}
                  gridVisible={gridVisible}
                  rulersVisible={!!state.showRulers}
                  zoomMode={zoomMode}
                  canUndo={history.length > 0}
                  canRedo={redoStack.length > 0}
                  historyStep={history.length}
                  historyTotal={history.length + 1 + redoStack.length}
                  onScrubHistory={handleScrubHistory}
                  onPrevMonth={() =>
                    updateStateLive((prev) => ({
                      ...prev,
                      selectedMonth: (prev.selectedMonth + 11) % 12,
                    }))
                  }
                  onNextMonth={() =>
                    updateStateLive((prev) => ({
                      ...prev,
                      selectedMonth: (prev.selectedMonth + 1) % 12,
                    }))
                  }
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onToggleSnap={() =>
                    updateStateLive((prev) => ({
                      ...prev,
                      snapEnabled: !prev.snapEnabled,
                    }))
                  }
                  onToggleGrid={handleToggleGridShortcut}
                  onToggleRulers={() =>
                    updateStateLive((prev) => ({
                      ...prev,
                      showRulers: !prev.showRulers,
                    }))
                  }
                  onChangeZoom={setZoomMode}
                />
              </div>

              <div className="flex-1 min-h-0 flex flex-col relative">
                <InteractiveCanvasStage
                  state={state}
                  selectedLayerIds={selectedLayerIds}
                  zoomMode={zoomMode}
                  onSelectLayers={setSelectedLayerIds}
                  onUpdateLayersLive={(layers) => setSystemicLayers(layers, false)}
                  onCommitLayers={commitSystemicDrag}
                  onChangeZoom={setZoomMode}
                  onUpdateDayNote={(day, text) =>
                    commitState((prev) => ({
                      ...prev,
                      dayNotes: {
                        ...prev.dayNotes,
                        [`${prev.year}-${prev.selectedMonth}-${day}`]: text,
                      },
                    }))
                  }
                />
                <button
                  type="button"
                  onClick={() => setMobileExpandedStage((v) => !v)}
                  className="no-print lg:hidden absolute top-1.5 right-2 z-20 px-2 py-0.5 rounded-md bg-neutral-900/95 border border-neutral-700 text-[10px] font-medium text-neutral-200 shadow-md"
                >
                  {mobileExpandedStage ? 'Show Controls' : 'Expand Stage'}
                </button>
              </div>
            </>
          ) : state.viewMode === 'grid' ? (
            <TwelveMonthOverview
              state={state}
              onSelectMonth={(m) =>
                updateStateLive((prev) => ({ ...prev, selectedMonth: m }))
              }
              onOpenMonthInEditor={(m) =>
                updateStateLive((prev) => ({
                  ...prev,
                  selectedMonth: m,
                  viewMode: 'editor',
                }))
              }
            />
          ) : (
            <MockupStudio
              state={state}
              onBackToEditor={() =>
                updateStateLive((prev) => ({ ...prev, viewMode: 'editor' }))
              }
              onUpdateMockupConfig={handleUpdateMockupConfig}
              onSetAllMockupsIncluded={handleSetAllMockupsIncluded}
              onApplyPalette={handleApplyPalette}
              onApplyFont={handleApplyMockupFont}
            />
          )}
        </main>

        {/* Desktop Right Inspector Panel */}
        {state.viewMode === 'editor' && (
          <aside className="no-print hidden lg:block lg:w-[300px] shrink-0 border-l border-neutral-800 bg-neutral-900 overflow-hidden">
            <InspectorPanel
              state={state}
              allLayers={currentMonth.layers}
              selectedLayers={selectedLayers}
              currentTheme={currentMonth.theme}
              alignTarget={alignTarget}
              onChangeAlignTarget={setAlignTarget}
              onAlign={(mode: AlignMode) =>
                setSystemicLayers(
                  alignLayers(
                    currentMonth.layers,
                    selectedLayerIds,
                    mode,
                    alignTarget
                  ),
                  true
                )
              }
              onDistribute={(axis: DistributeAxis) =>
                setSystemicLayers(
                  distributeLayers(
                    currentMonth.layers,
                    selectedLayerIds,
                    axis,
                    alignTarget
                  ),
                  true
                )
              }
              onDuplicateLayer={handleDuplicateLayer}
              onUpdateLayer={handleUpdateLayer}
              onCommitLayers={(layers) => setSystemicLayers(layers, true)}
              onDeleteLayer={handleDeleteLayer}
              onUpdateDayNote={(day, text) =>
                commitState((prev) => ({
                  ...prev,
                  dayNotes: {
                    ...prev.dayNotes,
                    [`${prev.year}-${prev.selectedMonth}-${day}`]: text,
                  },
                }))
              }
            />
          </aside>
        )}

        {/* Unified Mobile Studio Dock (< lg) — keeps canvas visible while mirroring all desktop tabs */}
        {state.viewMode === 'editor' && !mobileExpandedStage && (
          <section className="no-print lg:hidden h-[46%] min-h-[240px] shrink-0 border-t border-neutral-800 bg-neutral-900 flex flex-col overflow-hidden">
            <div className="grid grid-cols-5 border-b border-neutral-800 p-1 gap-1 bg-neutral-950/70 shrink-0">
              {(
                [
                  { id: 'layers', label: 'Layers', icon: Layers },
                  { id: 'palettes', label: 'Palettes', icon: Palette },
                  { id: 'stickers', label: 'Stickers', icon: Sparkles },
                  { id: 'canvas', label: 'Canvas', icon: Sliders },
                  { id: 'inspector', label: 'Inspect', icon: Sliders },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMobileDockTab(id)}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                    mobileDockTab === id
                      ? 'bg-neutral-800 text-white font-semibold'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {mobileDockTab === 'layers' && (
                <LayersPanel
                  layers={currentMonth.layers}
                  selectedLayerIds={selectedLayerIds}
                  onSelectLayers={setSelectedLayerIds}
                  onReorderLayer={(id, dir) =>
                    setSystemicLayers(
                      reorderLayer(currentMonth.layers, id, dir),
                      true
                    )
                  }
                  onToggleVisible={(id) => {
                    const target = currentMonth.layers.find((l) => l.id === id);
                    if (target) handleUpdateLayer(id, { visible: !target.visible });
                  }}
                  onToggleLock={(id) => {
                    const target = currentMonth.layers.find((l) => l.id === id);
                    if (target) handleUpdateLayer(id, { locked: !target.locked });
                  }}
                  onRenameLayer={(id, name) => handleUpdateLayer(id, { name })}
                  onBatchRenameLayers={handleBatchRenameLayers}
                  onGroupSelected={handleGroupSelected}
                  onUngroupSelected={handleUngroupSelected}
                  onLockAll={handleLockAllLayers}
                  onUnlockAll={handleUnlockAllLayers}
                  onDuplicateLayer={handleDuplicateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onAddLayer={handleAddLayer}
                  calendarMode={state.calendarMode ?? 'monthly'}
                />
              )}

              {mobileDockTab === 'palettes' && (
                <PalettesAndColorsPanel
                  activePaletteId={state.activePaletteId}
                  selectedMonth={state.selectedMonth}
                  currentTheme={currentMonth.theme}
                  customSwatches={state.customSwatches ?? []}
                  onAddCustomSwatch={(hex) =>
                    commitState((prev) => ({
                      ...prev,
                      customSwatches: [...(prev.customSwatches ?? []), hex],
                    }))
                  }
                  onRemoveCustomSwatch={(idx) =>
                    commitState((prev) => ({
                      ...prev,
                      customSwatches: (prev.customSwatches ?? []).filter((_, i) => i !== idx),
                    }))
                  }
                  onApplyPalette={handleApplyPalette}
                  onUpdateMonthTheme={handleUpdateMonthTheme}
                  onApplyThemeToAllMonths={handleApplyThemeToAllMonths}
                  onResetDefaultColors={handleResetDefaultColors}
                />
              )}

              {mobileDockTab === 'stickers' && (
                <StickersPanel
                  accentColor={currentMonth.theme.accent}
                  onAddSticker={handleAddSticker}
                />
              )}

              {mobileDockTab === 'canvas' && (
                <CanvasSettingsPanel
                  state={state}
                  onUpdateState={(patch) =>
                    commitState((prev) => ({ ...prev, ...patch }))
                  }
                  onSwitchCalendarMode={handleSwitchCalendarMode}
                  onChangeAspectRatio={handleChangeAspectRatio}
                  onManualReflow={handleManualReflow}
                  onApplyLayoutToAllMonths={handleApplyLayoutToAllMonths}
                  onOpenSpecialDaysModal={() => setSpecialDaysOpen(true)}
                  onUpdateBackground={handleUpdateBackground}
                  onApplyBackgroundToAllMonths={handleApplyBackgroundToAllMonths}
                />
              )}

              {mobileDockTab === 'inspector' && (
                <InspectorPanel
                  state={state}
                  allLayers={currentMonth.layers}
                  selectedLayers={selectedLayers}
                  currentTheme={currentMonth.theme}
                  alignTarget={alignTarget}
                  onChangeAlignTarget={setAlignTarget}
                  onAlign={(mode: AlignMode) =>
                    setSystemicLayers(
                      alignLayers(
                        currentMonth.layers,
                        selectedLayerIds,
                        mode,
                        alignTarget
                      ),
                      true
                    )
                  }
                  onDistribute={(axis: DistributeAxis) =>
                    setSystemicLayers(
                      distributeLayers(
                        currentMonth.layers,
                        selectedLayerIds,
                        axis,
                        alignTarget
                      ),
                      true
                    )
                  }
                  onDuplicateLayer={handleDuplicateLayer}
                  onUpdateLayer={handleUpdateLayer}
                  onCommitLayers={(layers) => setSystemicLayers(layers, true)}
                  onDeleteLayer={handleDeleteLayer}
                  onUpdateDayNote={(day, text) =>
                    commitState((prev) => ({
                      ...prev,
                      dayNotes: {
                        ...prev.dayNotes,
                        [`${prev.year}-${prev.selectedMonth}-${day}`]: text,
                      },
                    }))
                  }
                />
              )}
            </div>
          </section>
        )}
      </div>

      {/* Modals */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        state={state}
        onUpdateState={(patch) => updateStateLive((prev) => ({ ...prev, ...patch }))}
      />

      <SpecialDaysModal
        open={specialDaysOpen}
        onClose={() => setSpecialDaysOpen(false)}
        year={state.year}
        selectedMonth={state.selectedMonth}
        specialDays={state.customSpecialDays ?? []}
        onChangeSpecialDays={(next) =>
          commitState((prev) => ({ ...prev, customSpecialDays: next }))
        }
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <SessionRecoveryModal
        open={recoveryOpen}
        onClose={() => setRecoveryOpen(false)}
        snapshots={sessionSnapshots}
        onSaveSnapshotNow={() =>
          setSessionSnapshots(saveSessionSnapshot(state, 'Manual Snapshot', undefined, true))
        }
        onRestoreSnapshot={handleRestoreSessionSnapshot}
        onClearSnapshots={() => {
          clearSessionSnapshots();
          setSessionSnapshots([]);
        }}
      />
    </div>
  );
}
