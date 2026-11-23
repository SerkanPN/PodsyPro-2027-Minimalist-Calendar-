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
import {
  BRAND_FOOTER_TEXT,
  computeSnapPosition,
  getGroupBounds,
  resizeGroupLayers,
  rotateGroupLayers,
} from '../utils/layoutEngine';
import { CanvasLayerView } from './CanvasLayerView';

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
}) => {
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
        w: Math.max(180, el.clientWidth - (isCompact ? 24 : 48)),
        h: Math.max(160, el.clientHeight - (isCompact ? 36 : 76)),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
      : [layer.id];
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

  return (
    <div className="flex-1 h-full relative flex flex-col overflow-hidden bg-neutral-950 select-none">
      <div
        ref={viewportRef}
        onPointerDown={(e) => {
          if (e.target === viewportRef.current) {
            onSelectLayers([]);
            setEditingNoteDay(null);
            setEditingTextLayerId(null);
          }
        }}
        className="flex-1 overflow-auto flex items-center justify-center pt-8 pb-10 px-3 lg:pt-5 lg:pb-14 lg:px-6 relative"
      >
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
                transform:
                  layer.rotation !== 0 ? `rotate(${layer.rotation}deg)` : undefined,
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

        {/* Magnetic Snap Guides */}
        {snapGuides.map((g, idx) =>
          g.axis === 'x' ? (
            <div
              key={`gx-${idx}`}
              className={`absolute top-0 bottom-0 w-px pointer-events-none z-50 ${
                g.kind === 'center' ? 'bg-rose-500' : 'bg-blue-500'
              }`}
              style={{ left: `${g.position}%` }}
            />
          ) : (
            <div
              key={`gy-${idx}`}
              className={`absolute left-0 right-0 h-px pointer-events-none z-50 ${
                g.kind === 'center' ? 'bg-rose-500' : 'bg-blue-500'
              }`}
              style={{ top: `${g.position}%` }}
            />
          )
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

      {/* Floating Quick Action Bar */}
      {primarySelectedLayer && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-neutral-900/95 border border-neutral-200 dark:border-neutral-700 shadow-xl backdrop-blur-sm text-xs"
        >
          <span className="font-medium text-neutral-800 dark:text-neutral-200 px-1.5 max-w-[140px] truncate">
            {primarySelectedLayer.name}
          </span>
          <span className="text-neutral-300 dark:text-neutral-700">|</span>
          <button
            type="button"
            onClick={() => onReorderLayer(primarySelectedLayer.id, 'up')}
            aria-label="Bring selected layer forward"
            title="Bring Forward"
            className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onReorderLayer(primarySelectedLayer.id, 'down')}
            aria-label="Send selected layer backward"
            title="Send Backward"
            className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleLock(primarySelectedLayer.id)}
            aria-label={
              primarySelectedLayer.locked ? 'Unlock layer' : 'Lock layer'
            }
            title={primarySelectedLayer.locked ? 'Unlock' : 'Lock'}
            className={`p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
              primarySelectedLayer.locked
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            {primarySelectedLayer.locked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onDuplicateLayer(primarySelectedLayer.id)}
            aria-label="Duplicate layer"
            title="Duplicate"
            className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteLayer(primarySelectedLayer.id)}
            aria-label="Delete layer"
            title="Delete"
            className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedLayerIds.length >= 2 && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-neutral-900/95 border border-blue-500/40 shadow-xl backdrop-blur-sm text-xs text-neutral-700 dark:text-neutral-200 whitespace-nowrap"
        >
          <span className="font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
            {selectedLayerIds.length} layers selected
          </span>
          <span className="text-neutral-300 dark:text-neutral-700">|</span>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Drag to move, resize, or rotate as a group
          </span>
        </div>
      )}
    </div>
  );
};
