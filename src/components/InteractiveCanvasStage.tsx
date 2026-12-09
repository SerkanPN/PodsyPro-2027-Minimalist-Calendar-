import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Lock,
  RotateCw,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { BoundingBox, CanvasLayer, SnapGuide, StudioState } from '../types/studio';
import { computePrintDimensions } from '../utils/dimensions';
import {
  BRAND_FOOTER_TEXT,
  centerLayersOnCanvas,
  computeSnapPosition,
  computeSnapResize,
  distributeLayers,
  expandGroupSelection,
  flipSelectedLayers,
  getGroupBounds,
  resizeGroupLayers,
  rotateGroupLayers,
} from '../utils/layoutEngine';
import { CanvasLayerView } from './CanvasLayerView';
import { QuickActionsMenu } from './QuickActionsMenu';

interface InteractiveCanvasStageProps {
  state: StudioState;
  selectedLayerIds: string[];
  zoomMode: 'fit' | number;
  onSelectLayers: (ids: string[]) => void;
  onUpdateLayersLive: (layers: CanvasLayer[]) => void;
  onCommitLayers: (layers: CanvasLayer[], preDragLayers?: CanvasLayer[]) => void;
  onReorderLayer: (id: string, dir: 'up' | 'down') => void;
  onToggleLock: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onUpdateDayNote: (day: number, text: string) => void;
  onChangeZoom?: (z: 'fit' | number) => void;
}

type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const HANDLE_CURSORS: Record<HandleDir, string> = {
  nw: 'nwse-resize',
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize',
};

const ALL_HANDLES: HandleDir[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export const InteractiveCanvasStage: React.FC<InteractiveCanvasStageProps> = ({
  state,
  selectedLayerIds,
  zoomMode,
  onSelectLayers,
  onUpdateLayersLive,
  onCommitLayers,
  onReorderLayer,
  onToggleLock,
  onDuplicateLayer,
  onDeleteLayer,
  onUpdateDayNote,
  onChangeZoom,
}) => {
  const pinchStartRef = useRef<{ dist: number; startZoom: number } | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ w: 720, h: 680 });
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [editingNoteDay, setEditingNoteDay] = useState<number | null>(null);
  const [editingTextLayerId, setEditingTextLayerId] = useState<string | null>(null);
  const [marqueeRect, setMarqueeRect] = useState<BoundingBox | null>(null);

  const monthData = state.months[state.selectedMonth];
  const aspect = Math.max(0.1, state.aspectRatio.w) / Math.max(0.1, state.aspectRatio.h);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const isCompact = el.clientWidth < 640;
      setViewportSize({
        w: Math.max(180, el.clientWidth - (isCompact ? 32 : 56)),
        h: Math.max(150, el.clientHeight - (isCompact ? 36 : 52)),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [selectedLayerIds.length]);

  const { canvasW, canvasH } = useMemo(() => {
    const maxW = viewportSize.w;
    const maxH = viewportSize.h;
    let fitW = maxW;
    let fitH = fitW / aspect;
    if (fitH > maxH) {
      fitH = maxH;
      fitW = fitH * aspect;
    }
    const mult = zoomMode === 'fit' ? 1 : zoomMode;
    return {
      canvasW: Math.round(fitW * mult),
      canvasH: Math.round(fitH * mult),
    };
  }, [viewportSize, aspect, zoomMode]);

  const sortedLayers = useMemo(
    () =>
      [...monthData.layers]
        .filter((l) => l.visible)
        .sort((a, b) => a.zIndex - b.zIndex),
    [monthData.layers]
  );

  const selectedLayers = useMemo(
    () => monthData.layers.filter((l) => selectedLayerIds.includes(l.id)),
    [monthData.layers, selectedLayerIds]
  );

  const groupBounds = useMemo(() => {
    if (selectedLayers.length < 2) return null;
    return getGroupBounds(selectedLayers);
  }, [selectedLayers]);

  const hasUnlockedInSelection = useMemo(
    () => selectedLayers.some((l) => !l.locked),
    [selectedLayers]
  );

  const dragStateRef = useRef<{
    type: 'move' | 'resize' | 'rotate' | 'groupResize' | 'groupRotate' | 'marquee';
    layerId?: string;
    handle?: HandleDir;
    startClientX: number;
    startClientY: number;
    initialLayers: CanvasLayer[];
    initialSelectedIds: string[];
    initialGroupBounds?: BoundingBox;
    centerX?: number;
    centerY?: number;
    groupCenterPct?: { x: number; y: number };
    startAngle?: number;
    initialRotation?: number;
    marqueeStartPct?: { x: number; y: number };
    shiftAtStart?: boolean;
  } | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds || canvasW <= 0 || canvasH <= 0) return;

      const dxPct = ((e.clientX - ds.startClientX) / canvasW) * 100;
      const dyPct = ((e.clientY - ds.startClientY) / canvasH) * 100;

      if (ds.type === 'move') {
        const movingSet = new Set(ds.initialSelectedIds);
        let appliedDx = dxPct;
        let appliedDy = dyPct;

        if (state.snapEnabled) {
          if (movingSet.size === 1 && ds.layerId) {
            const activeLayer = ds.initialLayers.find((l) => l.id === ds.layerId);
            if (activeLayer) {
              const others = ds.initialLayers.filter((l) => l.id !== ds.layerId);
              const snapped = computeSnapPosition(
                activeLayer.x + dxPct,
                activeLayer.y + dyPct,
                activeLayer.width,
                activeLayer.height,
                others,
                1.1
              );
              appliedDx = snapped.x - activeLayer.x;
              appliedDy = snapped.y - activeLayer.y;
              setSnapGuides(snapped.guides);
            }
          } else if (ds.initialGroupBounds) {
            const others = ds.initialLayers.filter((l) => !movingSet.has(l.id));
            const snapped = computeSnapPosition(
              ds.initialGroupBounds.x + dxPct,
              ds.initialGroupBounds.y + dyPct,
              ds.initialGroupBounds.width,
              ds.initialGroupBounds.height,
              others,
              1.1
            );
            appliedDx = snapped.x - ds.initialGroupBounds.x;
            appliedDy = snapped.y - ds.initialGroupBounds.y;
            setSnapGuides(snapped.guides);
          }
        } else {
          setSnapGuides([]);
        }

        const next = ds.initialLayers.map((l) => {
          if (!movingSet.has(l.id) || l.locked) return l;
          return {
            ...l,
            x: Math.round((l.x + appliedDx) * 100) / 100,
            y: Math.round((l.y + appliedDy) * 100) / 100,
          };
        });
        onUpdateLayersLive(next);
      } else if (ds.type === 'resize' && ds.handle && ds.layerId) {
        const orig = ds.initialLayers.find((l) => l.id === ds.layerId);
        if (!orig) return;

        let { x, y, width, height } = orig;
        const minSize = 2;

        if (ds.handle.includes('e')) {
          width = Math.max(minSize, orig.width + dxPct);
        }
        if (ds.handle.includes('s')) {
          height = Math.max(minSize, orig.height + dyPct);
        }
        if (ds.handle.includes('w')) {
          const newW = Math.max(minSize, orig.width - dxPct);
          x = orig.x + (orig.width - newW);
          width = newW;
        }
        if (ds.handle.includes('n')) {
          const newH = Math.max(minSize, orig.height - dyPct);
          y = orig.y + (orig.height - newH);
          height = newH;
        }

        if (e.shiftKey && ds.handle.length === 2 && orig.width > 0 && orig.height > 0) {
          const ratio = orig.width / orig.height;
          if (Math.abs(dxPct) >= Math.abs(dyPct)) {
            height = width / ratio;
          } else {
            width = height * ratio;
          }
        }

        if (state.snapEnabled && !e.shiftKey) {
          const others = ds.initialLayers.filter((l) => l.id !== ds.layerId);
          const snappedResize = computeSnapResize(
            { x, y, width, height },
            ds.handle,
            others,
            1.0
          );
          x = snappedResize.box.x;
          y = snappedResize.box.y;
          width = snappedResize.box.width;
          height = snappedResize.box.height;
          setSnapGuides(snappedResize.guides);
        } else {
          setSnapGuides([]);
        }

        const next = ds.initialLayers.map((l) =>
          l.id === ds.layerId
            ? {
                ...l,
                x: Math.round(x * 100) / 100,
                y: Math.round(y * 100) / 100,
                width: Math.round(width * 100) / 100,
                height: Math.round(height * 100) / 100,
              }
            : l
        );
        onUpdateLayersLive(next);
      } else if (
        ds.type === 'rotate' &&
        ds.layerId &&
        ds.centerX !== undefined &&
        ds.centerY !== undefined
      ) {
        const angleNow = Math.atan2(e.clientY - ds.centerY, e.clientX - ds.centerX);
        const deltaDeg = ((angleNow - (ds.startAngle ?? 0)) * 180) / Math.PI;
        let nextRot = Math.round((ds.initialRotation ?? 0) + deltaDeg);
        if (e.shiftKey) {
          nextRot = Math.round(nextRot / 15) * 15;
        }
        while (nextRot > 180) nextRot -= 360;
        while (nextRot < -180) nextRot += 360;
        const next = ds.initialLayers.map((l) =>
          l.id === ds.layerId ? { ...l, rotation: nextRot } : l
        );
        onUpdateLayersLive(next);
      } else if (ds.type === 'groupResize' && ds.handle && ds.initialGroupBounds) {
        const orig = ds.initialGroupBounds;
        let { x, y, width, height } = orig;
        const minSize = 4;

        if (ds.handle.includes('e')) {
          width = Math.max(minSize, orig.width + dxPct);
        }
        if (ds.handle.includes('s')) {
          height = Math.max(minSize, orig.height + dyPct);
        }
        if (ds.handle.includes('w')) {
          const newW = Math.max(minSize, orig.width - dxPct);
          x = orig.x + (orig.width - newW);
          width = newW;
        }
        if (ds.handle.includes('n')) {
          const newH = Math.max(minSize, orig.height - dyPct);
          y = orig.y + (orig.height - newH);
          height = newH;
        }

        if (e.shiftKey && ds.handle.length === 2 && orig.width > 0 && orig.height > 0) {
          const ratio = orig.width / orig.height;
          if (Math.abs(dxPct) >= Math.abs(dyPct)) {
            height = width / ratio;
          } else {
            width = height * ratio;
          }
        }

        const next = resizeGroupLayers(
          ds.initialLayers,
          ds.initialSelectedIds,
          orig,
          { x, y, width, height }
        );
        onUpdateLayersLive(next);
      } else if (
        ds.type === 'groupRotate' &&
        ds.centerX !== undefined &&
        ds.centerY !== undefined &&
        ds.groupCenterPct
      ) {
        const angleNow = Math.atan2(e.clientY - ds.centerY, e.clientX - ds.centerX);
        let deltaDeg = ((angleNow - (ds.startAngle ?? 0)) * 180) / Math.PI;
        if (e.shiftKey) {
          deltaDeg = Math.round(deltaDeg / 15) * 15;
        }
        const next = rotateGroupLayers(
          ds.initialLayers,
          ds.initialSelectedIds,
          ds.groupCenterPct,
          deltaDeg,
          aspect
        );
        onUpdateLayersLive(next);
      } else if (ds.type === 'marquee' && ds.marqueeStartPct && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const curX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const curY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        const mx = Math.min(ds.marqueeStartPct.x, curX);
        const my = Math.min(ds.marqueeStartPct.y, curY);
        const mw = Math.abs(curX - ds.marqueeStartPct.x);
        const mh = Math.abs(curY - ds.marqueeStartPct.y);
        setMarqueeRect({ x: mx, y: my, width: mw, height: mh });
      }
    };

    const onPointerUp = () => {
      const ds = dragStateRef.current;
      if (!ds) return;
      dragStateRef.current = null;
      setSnapGuides([]);

      if (ds.type === 'marquee') {
        if (marqueeRect && (marqueeRect.width > 1.2 || marqueeRect.height > 1.2)) {
          const hits = monthData.layers
            .filter((l) => {
              if (!l.visible) return false;
              const overlapX =
                l.x < marqueeRect.x + marqueeRect.width &&
                l.x + l.width > marqueeRect.x;
              const overlapY =
                l.y < marqueeRect.y + marqueeRect.height &&
                l.y + l.height > marqueeRect.y;
              return overlapX && overlapY;
            })
            .map((l) => l.id);

          if (ds.shiftAtStart) {
            const combined = Array.from(new Set([...ds.initialSelectedIds, ...hits]));
            onSelectLayers(combined);
          } else {
            onSelectLayers(hits);
          }
        } else if (!ds.shiftAtStart) {
          onSelectLayers([]);
        }
        setMarqueeRect(null);
        return;
      }

      if (monthData.layers !== ds.initialLayers) {
        onCommitLayers(monthData.layers, ds.initialLayers);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [
    aspect,
    canvasW,
    canvasH,
    marqueeRect,
    monthData.layers,
    onCommitLayers,
    onSelectLayers,
    onUpdateLayersLive,
    state.snapEnabled,
  ]);

  const startMove = (e: React.PointerEvent, layer: CanvasLayer) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setEditingNoteDay(null);
    setEditingTextLayerId(null);

    if (e.shiftKey) {
      const exists = selectedLayerIds.includes(layer.id);
      const nextSel = exists
        ? selectedLayerIds.filter((id) => id !== layer.id)
        : [...selectedLayerIds, layer.id];
      onSelectLayers(nextSel);
      return;
    }

    const activeSel = selectedLayerIds.includes(layer.id)
      ? selectedLayerIds
      : expandGroupSelection(monthData.layers, layer.id);
    if (!selectedLayerIds.includes(layer.id)) {
      onSelectLayers(activeSel);
    }

    if (layer.locked && activeSel.length === 1) return;

    const selLayers = monthData.layers.filter((l) => activeSel.includes(l.id));
    dragStateRef.current = {
      type: 'move',
      layerId: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayers: monthData.layers,
      initialSelectedIds: activeSel,
      initialGroupBounds: activeSel.length >= 2 ? getGroupBounds(selLayers) ?? undefined : undefined,
    };
  };

  const startGroupMove = (e: React.PointerEvent) => {
    if (e.button !== 0 || !groupBounds || !hasUnlockedInSelection) return;
    e.stopPropagation();
    setEditingNoteDay(null);
    setEditingTextLayerId(null);
    dragStateRef.current = {
      type: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayers: monthData.layers,
      initialSelectedIds: selectedLayerIds,
      initialGroupBounds: groupBounds,
    };
  };

  const startResize = (
    e: React.PointerEvent,
    layer: CanvasLayer,
    handle: HandleDir
  ) => {
    e.stopPropagation();
    if (layer.locked) return;
    dragStateRef.current = {
      type: 'resize',
      layerId: layer.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayers: monthData.layers,
      initialSelectedIds: [layer.id],
    };
  };

  const startRotate = (e: React.PointerEvent, layer: CanvasLayer) => {
    e.stopPropagation();
    if (layer.locked || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = rect.left + ((layer.x + layer.width / 2) / 100) * rect.width;
    const cy = rect.top + ((layer.y + layer.height / 2) / 100) * rect.height;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    dragStateRef.current = {
      type: 'rotate',
      layerId: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayers: monthData.layers,
      initialSelectedIds: [layer.id],
      centerX: cx,
      centerY: cy,
      startAngle,
      initialRotation: layer.rotation,
    };
  };

  const startGroupResize = (e: React.PointerEvent, handle: HandleDir) => {
    e.stopPropagation();
    if (!groupBounds || !hasUnlockedInSelection) return;
    dragStateRef.current = {
      type: 'groupResize',
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayers: monthData.layers,
      initialSelectedIds: selectedLayerIds,
      initialGroupBounds: groupBounds,
    };
  };

  const startGroupRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!groupBounds || !hasUnlockedInSelection || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const gcxPct = groupBounds.x + groupBounds.width / 2;
    const gcyPct = groupBounds.y + groupBounds.height / 2;
    const cx = rect.left + (gcxPct / 100) * rect.width;
    const cy = rect.top + (gcyPct / 100) * rect.height;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    dragStateRef.current = {
      type: 'groupRotate',
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayers: monthData.layers,
      initialSelectedIds: selectedLayerIds,
      initialGroupBounds: groupBounds,
      centerX: cx,
      centerY: cy,
      groupCenterPct: { x: gcxPct, y: gcyPct },
      startAngle,
    };
  };

  const startMarquee = (e: React.PointerEvent) => {
    if (e.button !== 0 || !canvasRef.current) return;
    e.stopPropagation();
    setEditingNoteDay(null);
    setEditingTextLayerId(null);
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const sy = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setMarqueeRect({ x: sx, y: sy, width: 0, height: 0 });
    dragStateRef.current = {
      type: 'marquee',
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayers: monthData.layers,
      initialSelectedIds: selectedLayerIds,
      marqueeStartPct: { x: sx, y: sy },
      shiftAtStart: e.shiftKey,
    };
  };

  const primarySelectedLayer =
    selectedLayerIds.length === 1
      ? monthData.layers.find((l) => l.id === selectedLayerIds[0])
      : undefined;

  const bg = monthData.background;
  const blurPx =
    bg.imageBlur > 0 ? (bg.imageBlur / 1000) * Math.min(canvasW, canvasH) : 0;
  const footerSize = Math.max(8, Math.min(canvasW, canvasH) * 0.0155);
  const dims = computePrintDimensions(state.aspectRatio.w, state.aspectRatio.h, 40, 300);

  // Ruler ticks in inches (step every 5" for large posters, 1" subticks)
  const xStep = dims.widthIn > 55 ? 10 : 5;
  const yStep = dims.heightIn > 55 ? 10 : 5;
  const xTicks: number[] = [];
  for (let i = 0; i <= dims.widthIn; i += xStep) xTicks.push(i);
  const yTicks: number[] = [];
  for (let i = 0; i <= dims.heightIn; i += yStep) yTicks.push(i);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && onChangeZoom) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const curZoom = zoomMode === 'fit' ? 1 : zoomMode;
      pinchStartRef.current = { dist, startZoom: curZoom };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current && onChangeZoom) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(10, pinchStartRef.current.dist);
      const nextZoom = Math.max(0.35, Math.min(2.5, Math.round(pinchStartRef.current.startZoom * ratio * 100) / 100));
      onChangeZoom(nextZoom);
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
  };

  return (
    <div
      className="flex-1 h-full relative flex flex-col overflow-hidden bg-neutral-950 select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        ref={viewportRef}
        onPointerDown={(e) => {
          if (e.target === viewportRef.current) {
            onSelectLayers([]);
            setEditingNoteDay(null);
            setEditingTextLayerId(null);
          }
        }}
        className="flex-1 min-h-0 overflow-auto flex items-center justify-center pt-8 pb-4 px-4 lg:pt-8 lg:pb-6 lg:px-8 relative"
      >
      <div className="relative shrink-0">
        {/* Top Inch Ruler */}
        {state.showRulers && (
          <div
            data-testid="canvas-ruler-top"
            className="absolute -top-6 left-0 h-5 bg-neutral-900/95 border border-neutral-700/80 rounded-t-xs overflow-hidden pointer-events-none select-none z-20"
            style={{ width: `${canvasW}px` }}
          >
            {xTicks.map((inch) => {
              const pct = (inch / dims.widthIn) * 100;
              const isNearEnd = dims.widthIn - inch < 1.2 && inch !== 0;
              return (
                <div
                  key={`rx-${inch}`}
                  className="absolute top-0 bottom-0 border-l border-neutral-500/70"
                  style={{ left: `${pct}%` }}
                >
                  {!isNearEnd && (
                    <span className="text-[9px] font-mono text-neutral-300 pl-0.5 leading-none block pt-0.5">
                      {inch}&quot;
                    </span>
                  )}
                </div>
              );
            })}
            <span className="absolute right-1 top-0.5 text-[8px] font-mono text-blue-400">
              {dims.widthIn}&quot;
            </span>
          </div>
        )}

        {/* Left Inch Ruler */}
        {state.showRulers && (
          <div
            data-testid="canvas-ruler-left"
            className="absolute top-0 -left-6 w-5 bg-neutral-900/95 border border-neutral-700/80 rounded-l-xs overflow-hidden pointer-events-none select-none z-20"
            style={{ height: `${canvasH}px` }}
          >
            {yTicks.map((inch) => {
              const pct = (inch / dims.heightIn) * 100;
              return (
                <div
                  key={`ry-${inch}`}
                  className="absolute left-0 right-0 border-t border-neutral-500/70"
                  style={{ top: `${pct}%` }}
                >
                  <span className="text-[8px] font-mono text-neutral-300 pl-0.5 leading-none block pt-0.5">
                    {inch}
                  </span>
                </div>
              );
            })}
          </div>
        )}

      {/* Print Sheet Canvas */}
      <div
        ref={canvasRef}
        data-testid="studio-canvas"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={startMarquee}
        className="relative shadow-[0_14px_48px_rgba(0,0,0,0.22)] shrink-0 overflow-hidden"
        style={{
          width: `${canvasW}px`,
          height: `${canvasH}px`,
          backgroundColor: bg.color || monthData.theme.bg,
        }}
      >
        {/* Background Image Layer */}
        {bg.imageUrl && (
          <div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            style={{
              opacity: bg.imageOpacity,
              filter: blurPx > 0 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
            }}
          >
            {bg.imageFit === 'tile' ? (
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url(${bg.imageUrl})`,
                  backgroundRepeat: 'repeat',
                  backgroundSize: `${bg.imageScale * 25}%`,
                }}
              />
            ) : (
              <img
                src={bg.imageUrl}
                alt="Background"
                referrerPolicy="no-referrer"
                className="w-full h-full"
                style={{
                  objectFit: bg.imageFit === 'fill' ? 'fill' : bg.imageFit,
                  transform: `translate(${bg.imageOffsetX}%, ${bg.imageOffsetY}%) scale(${bg.imageScale})`,
                }}
              />
            )}
          </div>
        )}

        {/* Background Scrim Overlay */}
        {bg.overlayOpacity > 0 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: bg.overlayColor || '#000000',
              opacity: bg.overlayOpacity,
            }}
          />
        )}

        {/* Content Layers */}
        {sortedLayers.map((layer) => {
          const isSelected = selectedLayerIds.includes(layer.id);
          const isPrimary = primarySelectedLayer?.id === layer.id;

          return (
            <div
              key={layer.id}
              data-layer-id={layer.id}
              aria-label={`Layer: ${layer.name}`}
              onPointerDown={(e) => startMove(e, layer)}
              onDoubleClick={(e) => {
                if (layer.kind === 'text' && !layer.locked) {
                  e.stopPropagation();
                  setEditingTextLayerId(layer.id);
                }
              }}
              className={`absolute group ${
                layer.locked ? 'cursor-not-allowed' : 'cursor-move'
              }`}
              style={{
                left: `${layer.x}%`,
                top: `${layer.y}%`,
                width: `${layer.width}%`,
                height: `${layer.height}%`,
                opacity: layer.opacity,
                mixBlendMode: layer.blendMode,
                filter: layer.shadowEnabled
                  ? `drop-shadow(${Math.round(((layer.shadowOffsetX ?? 0) / 1000) * Math.min(canvasW, canvasH))}px ${Math.round(((layer.shadowOffsetY ?? 8) / 1000) * Math.min(canvasW, canvasH))}px ${Math.round(((layer.shadowBlur ?? 18) / 1000) * Math.min(canvasW, canvasH))}px rgba(${parseInt((layer.shadowColor || '#000000').slice(1, 3), 16)}, ${parseInt((layer.shadowColor || '#000000').slice(3, 5), 16)}, ${parseInt((layer.shadowColor || '#000000').slice(5, 7), 16)}, ${layer.shadowOpacity ?? 0.35}))`
                  : undefined,
                transform: [
                  layer.rotation !== 0 ? `rotate(${layer.rotation}deg)` : '',
                  layer.flipX || layer.flipY
                    ? `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ') || undefined,
                zIndex: layer.zIndex,
              }}
            >
              <CanvasLayerView
                layer={layer}
                state={state}
                monthIndex={state.selectedMonth}
                canvasW={canvasW}
                canvasH={canvasH}
                interactive
                editingNoteDay={
                  layer.kind === 'calendarGrid' ? editingNoteDay : null
                }
                onStartEditDay={(day) => setEditingNoteDay(day)}
                onCommitDayNote={(day, text) => {
                  onUpdateDayNote(day, text);
                  setEditingNoteDay(null);
                }}
                onCancelEditDay={() => setEditingNoteDay(null)}
                isInlineEditingText={editingTextLayerId === layer.id}
                onCommitInlineText={(val) => {
                  const next = monthData.layers.map((l) =>
                    l.id === layer.id ? { ...l, customText: val } : l
                  );
                  onCommitLayers(next);
                  setEditingTextLayerId(null);
                }}
              />

              {/* Hover outline */}
              {!isSelected && (
                <div className="absolute inset-0 pointer-events-none border border-transparent group-hover:border-blue-500/50 transition-colors" />
              )}

              {/* Active Selection Box & Individual Handles (single selection only) */}
              {isSelected && (
                <div
                  className={`absolute inset-0 pointer-events-none ${
                    selectedLayerIds.length >= 2
                      ? 'border border-blue-400/80 border-dashed'
                      : layer.locked
                      ? 'border-2 border-amber-500 border-dashed'
                      : 'border-2 border-blue-500'
                  }`}
                >
                  {isPrimary && !layer.locked && (
                    <>
                      {ALL_HANDLES.map((dir) => {
                        const posStyle: React.CSSProperties = {
                          top: dir.includes('n')
                            ? '-5px'
                            : dir.includes('s')
                            ? 'calc(100% - 5px)'
                            : 'calc(50% - 5px)',
                          left: dir.includes('w')
                            ? '-5px'
                            : dir.includes('e')
                            ? 'calc(100% - 5px)'
                            : 'calc(50% - 5px)',
                          cursor: HANDLE_CURSORS[dir],
                        };
                        return (
                          <div
                            key={dir}
                            data-resize-handle={dir}
                            onPointerDown={(e) => startResize(e, layer, dir)}
                            className="absolute w-2.5 h-2.5 bg-white border-2 border-blue-600 rounded-[2px] pointer-events-auto shadow-sm hover:scale-125 transition-transform"
                            style={posStyle}
                          />
                        );
                      })}

                      {/* Rotation Handle */}
                      <div
                        data-rotate-handle
                        onPointerDown={(e) => startRotate(e, layer)}
                        title="Rotate (Hold Shift for 15° steps)"
                        className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border border-blue-600 text-blue-600 flex items-center justify-center pointer-events-auto cursor-grab shadow-sm hover:bg-blue-50"
                      >
                        <RotateCw className="w-3 h-3" />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Collective Group Selection Bounding Box (2+ layers) */}
        {groupBounds && selectedLayerIds.length >= 2 && (
          <div
            data-testid="group-selection-box"
            onPointerDown={startGroupMove}
            className="absolute border-2 border-blue-600 pointer-events-auto cursor-move z-40"
            style={{
              left: `${groupBounds.x}%`,
              top: `${groupBounds.y}%`,
              width: `${groupBounds.width}%`,
              height: `${groupBounds.height}%`,
              backgroundColor: 'rgba(37, 99, 235, 0.04)',
            }}
          >
            {hasUnlockedInSelection && (
              <>
                {ALL_HANDLES.map((dir) => {
                  const posStyle: React.CSSProperties = {
                    top: dir.includes('n')
                      ? '-5px'
                      : dir.includes('s')
                      ? 'calc(100% - 5px)'
                      : 'calc(50% - 5px)',
                    left: dir.includes('w')
                      ? '-5px'
                      : dir.includes('e')
                      ? 'calc(100% - 5px)'
                      : 'calc(50% - 5px)',
                    cursor: HANDLE_CURSORS[dir],
                  };
                  return (
                    <div
                      key={dir}
                      data-group-resize-handle={dir}
                      onPointerDown={(e) => startGroupResize(e, dir)}
                      className="absolute w-3 h-3 bg-white border-2 border-blue-600 rounded-[2px] pointer-events-auto shadow-sm hover:scale-125 transition-transform"
                      style={posStyle}
                    />
                  );
                })}

                <div
                  data-group-rotate-handle
                  onPointerDown={startGroupRotate}
                  title="Rotate Group (Hold Shift for 15° steps)"
                  className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-blue-600 border border-white text-white flex items-center justify-center pointer-events-auto cursor-grab shadow-md hover:bg-blue-700"
                >
                  <RotateCw className="w-3 h-3" />
                </div>
              </>
            )}
          </div>
        )}

        {/* Marquee Selection Rectangle */}
        {marqueeRect && (marqueeRect.width > 0.3 || marqueeRect.height > 0.3) && (
          <div
            data-testid="marquee-box"
            className="absolute pointer-events-none z-50 border border-blue-500 bg-blue-500/12"
            style={{
              left: `${marqueeRect.x}%`,
              top: `${marqueeRect.y}%`,
              width: `${marqueeRect.width}%`,
              height: `${marqueeRect.height}%`,
            }}
          />
        )}

        {/* Smart Magnetic Alignment & Spacing Guides */}
        {snapGuides.map((g, idx) => {
          const isCenter = g.kind === 'center';
          const isSpacing = g.kind === 'spacing';
          const isMargin = g.kind === 'margin';
          const lineColorClass = isCenter
            ? 'bg-rose-500 border-rose-500'
            : isSpacing
            ? 'bg-emerald-400 border-emerald-400'
            : isMargin
            ? 'bg-amber-400 border-amber-400'
            : 'bg-cyan-400 border-cyan-400';
          const pillBgClass = isCenter
            ? 'bg-rose-600 text-white'
            : isSpacing
            ? 'bg-emerald-600 text-white'
            : isMargin
            ? 'bg-amber-600 text-white'
            : 'bg-cyan-600 text-white';

          if (isSpacing && g.spanStart !== undefined && g.spanEnd !== undefined) {
            const start = Math.min(g.spanStart, g.spanEnd);
            const len = Math.max(0.5, Math.abs(g.spanEnd - g.spanStart));
            return g.axis === 'y' ? (
              <div
                key={`gsp-${idx}`}
                data-testid="snap-guide-spacing"
                className="absolute pointer-events-none z-50 flex items-center"
                style={{
                  top: `${g.position}%`,
                  left: `${start}%`,
                  width: `${len}%`,
                  height: '1px',
                  transform: 'translateY(-0.5px)',
                }}
              >
                <div className="w-full h-[1.5px] bg-emerald-400 relative">
                  <span className="absolute -top-1 left-0 w-0.5 h-2.5 bg-emerald-400" />
                  <span className="absolute -top-1 right-0 w-0.5 h-2.5 bg-emerald-400" />
                  {g.label && (
                    <span className="absolute left-1/2 -top-4 -translate-x-1/2 px-1 py-0.2 rounded bg-emerald-600 text-white text-[9px] font-mono leading-tight whitespace-nowrap shadow">
                      {g.label}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div
                key={`gsp-${idx}`}
                data-testid="snap-guide-spacing"
                className="absolute pointer-events-none z-50 flex justify-center"
                style={{
                  left: `${g.position}%`,
                  top: `${start}%`,
                  height: `${len}%`,
                  width: '1px',
                  transform: 'translateX(-0.5px)',
                }}
              >
                <div className="h-full w-[1.5px] bg-emerald-400 relative">
                  <span className="absolute left-1/2 -translate-x-1/2 top-0 w-2.5 h-0.5 bg-emerald-400" />
                  <span className="absolute left-1/2 -translate-x-1/2 bottom-0 w-2.5 h-0.5 bg-emerald-400" />
                  {g.label && (
                    <span className="absolute top-1/2 left-1.5 -translate-y-1/2 px-1 py-0.2 rounded bg-emerald-600 text-white text-[9px] font-mono leading-tight whitespace-nowrap shadow">
                      {g.label}
                    </span>
                  )}
                </div>
              </div>
            );
          }

          const hasSpan = g.spanStart !== undefined && g.spanEnd !== undefined;
          const segStart = hasSpan ? Math.max(0, Math.min(g.spanStart!, g.spanEnd!)) : 0;
          const segEnd = hasSpan ? Math.min(100, Math.max(g.spanStart!, g.spanEnd!)) : 100;

          return g.axis === 'x' ? (
            <React.Fragment key={`gx-${idx}`}>
              <div
                data-testid={`snap-guide-x-${g.kind}`}
                className={`absolute top-0 bottom-0 w-px pointer-events-none z-50 opacity-45 border-l border-dashed ${lineColorClass}`}
                style={{ left: `${g.position}%`, backgroundColor: 'transparent' }}
              />
              {hasSpan && (
                <div
                  className={`absolute w-[1.5px] pointer-events-none z-50 ${lineColorClass}`}
                  style={{
                    left: `${g.position}%`,
                    top: `${segStart}%`,
                    height: `${Math.max(1, segEnd - segStart)}%`,
                  }}
                >
                  <span className={`absolute -top-1 -left-[2.5px] w-1.5 h-1.5 rounded-full ${lineColorClass}`} />
                  <span className={`absolute -bottom-1 -left-[2.5px] w-1.5 h-1.5 rounded-full ${lineColorClass}`} />
                </div>
              )}
              {g.label && (
                <span
                  className={`absolute z-50 pointer-events-none px-1.5 py-0.5 rounded text-[9px] font-medium whitespace-nowrap shadow ${pillBgClass}`}
                  style={{
                    left: `${Math.min(82, Math.max(2, g.position + 0.8))}%`,
                    top: `${Math.min(90, Math.max(2, segStart + 1.5))}%`,
                  }}
                >
                  {g.label}
                </span>
              )}
            </React.Fragment>
          ) : (
            <React.Fragment key={`gy-${idx}`}>
              <div
                data-testid={`snap-guide-y-${g.kind}`}
                className={`absolute left-0 right-0 h-px pointer-events-none z-50 opacity-45 border-t border-dashed ${lineColorClass}`}
                style={{ top: `${g.position}%`, backgroundColor: 'transparent' }}
              />
              {hasSpan && (
                <div
                  className={`absolute h-[1.5px] pointer-events-none z-50 ${lineColorClass}`}
                  style={{
                    top: `${g.position}%`,
                    left: `${segStart}%`,
                    width: `${Math.max(1, segEnd - segStart)}%`,
                  }}
                >
                  <span className={`absolute -left-1 -top-[2.5px] w-1.5 h-1.5 rounded-full ${lineColorClass}`} />
                  <span className={`absolute -right-1 -top-[2.5px] w-1.5 h-1.5 rounded-full ${lineColorClass}`} />
                </div>
              )}
              {g.label && (
                <span
                  className={`absolute z-50 pointer-events-none px-1.5 py-0.5 rounded text-[9px] font-medium whitespace-nowrap shadow ${pillBgClass}`}
                  style={{
                    top: `${Math.min(92, Math.max(2, g.position + 0.8))}%`,
                    left: `${Math.min(76, Math.max(2, segStart + 1.5))}%`,
                  }}
                >
                  {g.label}
                </span>
              )}
            </React.Fragment>
          );
        })}

        {/* Print Safety Guides (Bleed, Safe Area, Crop Marks) */}
        {state.showBleed && (
          <div
            data-testid="guide-bleed"
            className="absolute inset-0 pointer-events-none z-45 border-[2px] border-dashed border-rose-500/75"
            style={{ margin: '1.2%' }}
          />
        )}
        {state.showSafeArea && (
          <div
            data-testid="guide-safe-area"
            className="absolute inset-0 pointer-events-none z-45 border border-dashed border-cyan-400/75"
            style={{ margin: '3.4%' }}
          />
        )}
        {state.showCropMarks && (
          <div data-testid="guide-crop-marks" className="absolute inset-0 pointer-events-none z-45">
            <div className="absolute top-[1.2%] left-[1.2%] w-3 h-3 border-t-2 border-l-2 border-amber-400/90" />
            <div className="absolute top-[1.2%] right-[1.2%] w-3 h-3 border-t-2 border-r-2 border-amber-400/90" />
            <div className="absolute bottom-[1.2%] left-[1.2%] w-3 h-3 border-b-2 border-l-2 border-amber-400/90" />
            <div className="absolute bottom-[1.2%] right-[1.2%] w-3 h-3 border-b-2 border-r-2 border-amber-400/90" />
          </div>
        )}

        {/* Fixed Uneditable Brand Footer */}
        <div
          data-testid="brand-footer"
          className="absolute left-0 right-0 text-center pointer-events-none select-none z-30"
          style={{
            bottom: '1.4%',
            fontSize: `${footerSize}px`,
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            fontWeight: 600,
            letterSpacing: '0.14em',
            color: monthData.theme.ink,
            opacity: 0.72,
          }}
        >
          {BRAND_FOOTER_TEXT}
        </div>
      </div>
      </div>
      </div>

      {/* Quick Actions Bar (docked below viewport so it never covers canvas footer) */}
      {selectedLayers.length > 0 && (
        <div className="shrink-0 py-1.5 px-2 bg-neutral-950/95 border-t border-neutral-900 flex justify-center">
          <QuickActionsMenu
            selectedLayers={selectedLayers}
            onCenterOnCanvas={(axis) => {
              if (selectedLayerIds.length === 0) return;
              const next = centerLayersOnCanvas(monthData.layers, selectedLayerIds, axis);
              onCommitLayers(next);
            }}
            onFlipHorizontally={() => {
              if (selectedLayerIds.length === 0) return;
              const next = flipSelectedLayers(monthData.layers, selectedLayerIds, 'horizontal');
              onCommitLayers(next);
            }}
            onFlipVertically={() => {
              if (selectedLayerIds.length === 0) return;
              const next = flipSelectedLayers(monthData.layers, selectedLayerIds, 'vertical');
              onCommitLayers(next);
            }}
            onDistributeEvenlyCanvas={(axis) => {
              if (selectedLayerIds.length === 0) return;
              const next = distributeLayers(monthData.layers, selectedLayerIds, axis, 'canvas');
              onCommitLayers(next);
            }}
            onToggleLock={() => {
              if (selectedLayerIds.length === 0) return;
              const anyUnlocked = selectedLayers.some((l) => !l.locked);
              const selSet = new Set(selectedLayerIds);
              const next = monthData.layers.map((l) =>
                selSet.has(l.id) ? { ...l, locked: anyUnlocked } : l
              );
              onCommitLayers(next);
            }}
            onDuplicate={() => {
              if (selectedLayerIds.length === 0) return;
              selectedLayerIds.forEach((id) => onDuplicateLayer(id));
            }}
            onDelete={() => {
              if (selectedLayerIds.length === 0) return;
              selectedLayerIds.forEach((id) => onDeleteLayer(id));
            }}
          />
        </div>
      )}
    </div>
  );
};
