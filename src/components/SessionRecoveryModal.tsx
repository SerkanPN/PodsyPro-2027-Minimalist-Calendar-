import React from 'react';
import { History, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { UI_MONTH_NAMES_EN } from '../utils/calendarMath';
import { MAX_SESSION_SNAPSHOTS, type SessionSnapshot } from '../utils/sessionRecovery';

interface SessionRecoveryModalProps {
  open: boolean;
  onClose: () => void;
  snapshots: SessionSnapshot[];
  onSaveSnapshotNow: () => void;
  onRestoreSnapshot: (snap: SessionSnapshot) => void;
  onClearSnapshots: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export const SessionRecoveryModal: React.FC<SessionRecoveryModalProps> = ({
  open,
  onClose,
  snapshots,
  onSaveSnapshotNow,
  onRestoreSnapshot,
  onClearSnapshots,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Session State Recovery"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-neutral-700 bg-neutral-900 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-neutral-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-neutral-100 flex items-center gap-2">
              <History className="w-4 h-4 text-blue-400" />
              Session Recovery (Last {MAX_SESSION_SNAPSHOTS} States)
            </h2>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Automatically saved in browser sessionStorage — survives tab reloads and undo stack resets.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session recovery modal"
            className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="px-5 py-2.5 border-b border-neutral-800/80 bg-neutral-950/60 flex items-center justify-between gap-2">
          <span className="text-[11px] text-neutral-400 tabular-nums">
            {snapshots.length} of {MAX_SESSION_SNAPSHOTS} session slots used
          </span>
          <div className="flex items-center gap-2">
            {snapshots.length > 0 && (
              <button
                type="button"
                onClick={onClearSnapshots}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-700 hover:bg-rose-950/40 hover:border-rose-700/60 text-[11px] text-neutral-300 hover:text-rose-300 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onSaveSnapshotNow}
              className="flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] font-semibold text-white transition-colors"
            >
              <Save className="w-3 h-3" />
              Save Snapshot Now
            </button>
          </div>
        </div>

        {/* Snapshots List */}
        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {snapshots.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-400">
              No session states captured yet. Make an edit or click &quot;Save Snapshot Now&quot;.
            </div>
          ) : (
            snapshots.map((snap, idx) => {
              const mName = UI_MONTH_NAMES_EN[snap.selectedMonth] || 'January';
              return (
                <div
                  key={snap.id}
                  data-testid={`session-snapshot-${idx}`}
                  className="p-3 rounded-xl border border-neutral-800 bg-neutral-950/80 hover:border-neutral-700 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-blue-950/70 border border-blue-800/60 text-[10px] font-mono text-blue-300 shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-neutral-100 truncate">
                        {snap.label}
                      </span>
                      {idx === 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-700/50 text-emerald-300 shrink-0">
                          Latest
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-1 flex flex-wrap items-center gap-2 tabular-nums">
                      <span>{formatTime(snap.savedAt)}</span>
                      <span>·</span>
                      <span>
                        {mName} {snap.year}
                      </span>
                      <span>·</span>
                      <span>{snap.layerCount} layers</span>
                      <span>·</span>
                      <span>{snap.aspectLabel}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreSnapshot(snap);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-600/60 bg-blue-950/40 hover:bg-blue-600 text-xs font-semibold text-blue-200 hover:text-white shrink-0 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
