import type { StudioState } from '../types/studio';
import { UI_MONTH_NAMES_EN } from './calendarMath';

export const SESSION_SNAPSHOTS_KEY = 'podsypro_session_snapshots_v1';
export const MAX_SESSION_SNAPSHOTS = 5;

export interface SessionSnapshot {
  id: string;
  savedAt: number;
  label: string;
  year: number;
  selectedMonth: number;
  aspectLabel: string;
  layerCount: number;
  fingerprint: string;
  state: StudioState;
}

function getDefaultSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function compactStateForSession(state: StudioState): StudioState {
  return {
    ...state,
    months: state.months.map((m) => ({
      ...m,
      background:
        m.background.imageUrl && m.background.imageUrl.length > 40000
          ? { ...m.background, imageUrl: undefined }
          : m.background,
      layers: m.layers.map((l) =>
        l.imageUrl && l.imageUrl.length > 40000
          ? { ...l, imageUrl: undefined }
          : l
      ),
    })),
  };
}

export function computeStateFingerprint(state: StudioState): string {
  const activeMonth = state.months[state.selectedMonth] || state.months[0];
  const layerSig = activeMonth.layers
    .map(
      (l) =>
        `${l.id}:${l.x}:${l.y}:${l.width}:${l.height}:${l.rotation}:${l.zIndex}:${l.visible ? 1 : 0}:${l.locked ? 1 : 0}:${l.opacity}:${l.fontFamily}:${l.color}:${l.customText || ''}`
    )
    .join('|');
  return [
    state.year,
    state.selectedMonth,
    state.language,
    state.aspectRatio.id,
    state.aspectRatio.w,
    state.aspectRatio.h,
    state.activePaletteId,
    state.titleFormat,
    state.weekStart,
    state.weekdayFormat,
    state.showWeekNumbers ? 1 : 0,
    (state.customSpecialDays || []).length,
    Object.keys(state.dayNotes || {}).length,
    activeMonth.background.color,
    activeMonth.theme.title,
    activeMonth.theme.ink,
    layerSig,
  ].join('::');
}

export function loadSessionSnapshots(
  storage: Pick<Storage, 'getItem'> | null = getDefaultSessionStorage()
): SessionSnapshot[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SESSION_SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SessionSnapshot =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.savedAt === 'number' &&
        Boolean(item.state) &&
        Array.isArray(item.state.months) &&
        item.state.months.length === 12
    );
  } catch {
    return [];
  }
}

export function saveSessionSnapshot(
  state: StudioState,
  customLabel?: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = getDefaultSessionStorage(),
  forceDuplicate: boolean = false
): SessionSnapshot[] {
  const existing = loadSessionSnapshots(storage);
  const fingerprint = computeStateFingerprint(state);

  if (!forceDuplicate && existing.length > 0 && existing[0].fingerprint === fingerprint) {
    return existing;
  }

  const activeMonth = state.months[state.selectedMonth] || state.months[0];
  const monthName = UI_MONTH_NAMES_EN[state.selectedMonth] || 'January';
  const snap: SessionSnapshot = {
    id: `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: Date.now(),
    label:
      customLabel?.trim() ||
      `${monthName} ${state.year} · ${state.aspectRatio.label}`,
    year: state.year,
    selectedMonth: state.selectedMonth,
    aspectLabel: state.aspectRatio.label,
    layerCount: activeMonth.layers.length,
    fingerprint,
    state,
  };

  const next = [snap, ...existing].slice(0, MAX_SESSION_SNAPSHOTS);

  if (storage) {
    const tryWrite = (list: SessionSnapshot[]) => {
      storage.setItem(SESSION_SNAPSHOTS_KEY, JSON.stringify(list));
    };

    try {
      tryWrite(next);
    } catch {
      const compacted = next.map((item) => ({
        ...item,
        state: compactStateForSession(item.state),
      }));
      try {
        tryWrite(compacted);
        return compacted;
      } catch {
        // If even compacted 5 snapshots exceed quota, progressively trim older entries
        for (let k = compacted.length - 1; k >= 1; k--) {
          try {
            const trimmed = compacted.slice(0, k);
            tryWrite(trimmed);
            return trimmed;
          } catch {
            // keep trying smaller list
          }
        }
      }
    }
  }

  return next;
}

export function clearSessionSnapshots(
  storage: Pick<Storage, 'removeItem'> | null = getDefaultSessionStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(SESSION_SNAPSHOTS_KEY);
  } catch {
    // ignore storage errors
  }
}
