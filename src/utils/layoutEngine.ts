import type {
  AlignMode,
  BoundingBox,
  CanvasLayer,
  DistributeAxis,
  LayerKind,
  MonthData,
  MonthTheme,
  SnapGuide,
} from '../types/studio';

export const BRAND_FOOTER_TEXT = 'musicposter.shop';

let layerCounter = 100;
export function nextLayerId(prefix: string): string {
  layerCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${layerCounter}`;
}

/**
 * Generates a balanced default layer layout adapted to any aspect ratio.
 * Leaves clean bottom margin for the fixed `musicposter.shop` brand footer.
 */
export function createDefaultLayers(
  theme: MonthTheme,
  ratioW: number = 611,
  ratioH: number = 805
): CanvasLayer[] {
  const aspect = ratioW / Math.max(0.1, ratioH);
  const isLandscape = aspect > 1.15;
  const isWide = aspect >= 1.6;
  const isSquare = aspect >= 0.85 && aspect <= 1.15;

  if (isWide) {
    return [
      {
        id: 'layer-month-title',
        kind: 'monthTitle',
        name: 'Month Title',
        x: 3.5,
        y: 5,
        width: 26,
        height: 22,
        rotation: 0,
        zIndex: 5,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: -0.02,
        lineHeight: 0.82,
        textAlign: 'left',
        textTransform: 'uppercase',
        autoFitWidth: true,
      },
      {
        id: 'layer-year-label',
        kind: 'yearLabel',
        name: 'Year Label',
        x: 3.5,
        y: 28,
        width: 26,
        height: 8,
        rotation: 0,
        zIndex: 4,
        visible: true,
        locked: false,
        opacity: 0.9,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0.14,
        lineHeight: 1,
        textAlign: 'left',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-mini-cal',
        kind: 'miniCalendar',
        name: 'Next Month Mini',
        x: 3.5,
        y: 50,
        width: 25,
        height: 41,
        rotation: 0,
        zIndex: 3,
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
        lineHeight: 1.4,
        textAlign: 'center',
        textTransform: 'uppercase',
        miniMonthOffset: 1,
        showMiniHeader: true,
      },
      {
        id: 'layer-weekday-header',
        kind: 'weekdayHeader',
        name: 'Weekday Header',
        x: 32,
        y: 5.5,
        width: 64.5,
        height: 6.5,
        rotation: 0,
        zIndex: 2,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: 0.03,
        lineHeight: 1,
        textAlign: 'center',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-calendar-grid',
        kind: 'calendarGrid',
        name: 'Calendar Grid',
        x: 32,
        y: 13.5,
        width: 64.5,
        height: 79.5,
        rotation: 0,
        zIndex: 1,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0,
        lineHeight: 1.2,
        textAlign: 'left',
        textTransform: 'uppercase',
        borderWidth: 1.4,
        borderRadius: 0,
        cellPadding: 8,
        showMoons: true,
        moonStyle: 'filled',
        dayNumberSize: 1,
        noteTextSize: 1,
        weekendTint: false,
        weekendTintColor: theme.accent,
        cellFillColor: theme.bg,
        cellFillOpacity: 0,
      },
    ];
  }

  if (isLandscape) {
    return [
      {
        id: 'layer-month-title',
        kind: 'monthTitle',
        name: 'Month Title',
        x: 3.5,
        y: 3.5,
        width: 48,
        height: 22,
        rotation: 0,
        zIndex: 5,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: -0.02,
        lineHeight: 0.8,
        textAlign: 'left',
        textTransform: 'uppercase',
        autoFitWidth: true,
      },
      {
        id: 'layer-year-label',
        kind: 'yearLabel',
        name: 'Year Label',
        x: 53,
        y: 5,
        width: 14,
        height: 7,
        rotation: 0,
        zIndex: 4,
        visible: true,
        locked: false,
        opacity: 0.9,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0.14,
        lineHeight: 1,
        textAlign: 'left',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-mini-cal',
        kind: 'miniCalendar',
        name: 'Next Month Mini',
        x: 69,
        y: 3.5,
        width: 27.5,
        height: 22,
        rotation: 0,
        zIndex: 3,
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
        lineHeight: 1.4,
        textAlign: 'center',
        textTransform: 'uppercase',
        miniMonthOffset: 1,
        showMiniHeader: true,
      },
      {
        id: 'layer-weekday-header',
        kind: 'weekdayHeader',
        name: 'Weekday Header',
        x: 3.5,
        y: 26.8,
        width: 93,
        height: 5.5,
        rotation: 0,
        zIndex: 2,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'title',
        color: theme.title,
        fontFamily: 'Dela Gothic One',
        fontWeight: 400,
        fontSizeScale: 1,
        letterSpacing: 0.03,
        lineHeight: 1,
        textAlign: 'center',
        textTransform: 'uppercase',
      },
      {
        id: 'layer-calendar-grid',
        kind: 'calendarGrid',
        name: 'Calendar Grid',
        x: 3.5,
        y: 33.2,
        width: 93,
        height: 60.5,
        rotation: 0,
        zIndex: 1,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'normal',
        colorRole: 'ink',
        color: theme.ink,
        fontFamily: 'Chakra Petch',
        fontWeight: 700,
        fontSizeScale: 1,
        letterSpacing: 0,
        lineHeight: 1.2,
        textAlign: 'left',
        textTransform: 'uppercase',
        borderWidth: 1.4,
        borderRadius: 0,
        cellPadding: 8,
        showMoons: true,
        moonStyle: 'filled',
        dayNumberSize: 1,
        noteTextSize: 1,
        weekendTint: false,
        weekendTintColor: theme.accent,
        cellFillColor: theme.bg,
        cellFillOpacity: 0,
      },
    ];
  }

  // Portrait or Square layout (leaves bottom ~4.8% clean for musicposter.shop)
  const titleH = isSquare ? 22.5 : 24;
  const wkY = isSquare ? 29 : 30;
  const wkH = isSquare ? 5 : 4.5;
  const gridY = isSquare ? 35.2 : 35.5;
  const gridH = isSquare ? 59 : 59.2;

  return [
    {
      id: 'layer-month-title',
      kind: 'monthTitle',
      name: 'Month Title',
      x: 3.4,
      y: 3.2,
      width: 63,
      height: titleH,
      rotation: 0,
      zIndex: 5,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'title',
      color: theme.title,
      fontFamily: 'Dela Gothic One',
      fontWeight: 400,
      fontSizeScale: 1,
      letterSpacing: -0.02,
      lineHeight: 0.78,
      textAlign: 'left',
      textTransform: 'uppercase',
      autoFitWidth: true,
    },
    {
      id: 'layer-year-label',
      kind: 'yearLabel',
      name: 'Year Label',
      x: 69.5,
      y: 3.4,
      width: 27,
      height: 3.6,
      rotation: 0,
      zIndex: 4,
      visible: true,
      locked: false,
      opacity: 0.92,
      blendMode: 'normal',
      colorRole: 'ink',
      color: theme.ink,
      fontFamily: 'Chakra Petch',
      fontWeight: 700,
      fontSizeScale: 1,
      letterSpacing: 0.16,
      lineHeight: 1,
      textAlign: 'right',
      textTransform: 'uppercase',
    },
    {
      id: 'layer-mini-cal',
      kind: 'miniCalendar',
      name: 'Next Month Mini',
      x: 69.5,
      y: 8,
      width: 27,
      height: isSquare ? 17.5 : 18,
      rotation: 0,
      zIndex: 3,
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
      lineHeight: 1.5,
      textAlign: 'center',
      textTransform: 'uppercase',
      miniMonthOffset: 1,
      showMiniHeader: true,
    },
    {
      id: 'layer-weekday-header',
      kind: 'weekdayHeader',
      name: 'Weekday Header',
      x: 3.4,
      y: wkY,
      width: 93.2,
      height: wkH,
      rotation: 0,
      zIndex: 2,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'title',
      color: theme.title,
      fontFamily: 'Dela Gothic One',
      fontWeight: 400,
      fontSizeScale: 1,
      letterSpacing: 0.03,
      lineHeight: 1,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    {
      id: 'layer-calendar-grid',
      kind: 'calendarGrid',
      name: 'Calendar Grid',
      x: 3.4,
      y: gridY,
      width: 93.2,
      height: gridH,
      rotation: 0,
      zIndex: 1,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'normal',
      colorRole: 'ink',
      color: theme.ink,
      fontFamily: 'Chakra Petch',
      fontWeight: 700,
      fontSizeScale: 1,
      letterSpacing: 0,
      lineHeight: 1.2,
      textAlign: 'left',
      textTransform: 'uppercase',
      borderWidth: 1.4,
      borderRadius: 0,
      cellPadding: 8,
      showMoons: true,
      moonStyle: 'filled',
      dayNumberSize: 1,
      noteTextSize: 1,
      weekendTint: false,
      weekendTintColor: theme.accent,
      cellFillColor: theme.bg,
      cellFillOpacity: 0,
    },
  ];
}

/**
 * Syncs systemic/structural/layout/typographic changes from the active month
 * across ALL 12 months while preserving each month's own theme colors, background
 * image, and any month-specific custom color overrides.
 */
export function syncSystemicLayersAcrossMonths(
  months: MonthData[],
  sourceMonthIndex: number,
  updatedSourceLayers: CanvasLayer[]
): MonthData[] {
  return months.map((m, idx) => {
    if (idx === sourceMonthIndex) {
      return { ...m, layers: updatedSourceLayers };
    }

    const existingById = new Map(m.layers.map((l) => [l.id, l]));
    const syncedLayers = updatedSourceLayers.map((src) => {
      const prev = existingById.get(src.id);
      let resolvedColor = src.color;
      if (src.colorRole === 'title') resolvedColor = m.theme.title;
      else if (src.colorRole === 'ink') resolvedColor = m.theme.ink;
      else if (src.colorRole === 'accent') resolvedColor = m.theme.accent;
      else if (prev && prev.colorRole === 'custom') resolvedColor = prev.color;

      return {
        ...src,
        color: resolvedColor,
        // Preserve per-month imageUrl if target month already had one customized
        imageUrl: src.kind === 'image' && prev?.imageUrl ? prev.imageUrl : src.imageUrl,
        weekendTintColor: m.theme.accent,
        cellFillColor: m.theme.bg,
      };
    });

    return {
      ...m,
      layers: syncedLayers,
    };
  });
}

/**
 * Computes the collective bounding box of a set of layers (% coordinates).
 */
export function getGroupBounds(layers: CanvasLayer[]): BoundingBox | null {
  if (layers.length === 0) return null;
  const minX = Math.min(...layers.map((l) => l.x));
  const minY = Math.min(...layers.map((l) => l.y));
  const maxX = Math.max(...layers.map((l) => l.x + l.width));
  const maxY = Math.max(...layers.map((l) => l.y + l.height));
  return {
    x: Math.round(minX * 100) / 100,
    y: Math.round(minY * 100) / 100,
    width: Math.round(Math.max(1, maxX - minX) * 100) / 100,
    height: Math.round(Math.max(1, maxY - minY) * 100) / 100,
  };
}

/**
 * Scales & repositions a multi-selected group of unlocked layers proportionally
 * from `initialBounds` to `newBounds`.
 */
export function resizeGroupLayers(
  initialLayers: CanvasLayer[],
  selectedIds: string[],
  initialBounds: BoundingBox,
  newBounds: BoundingBox
): CanvasLayer[] {
  const selectedSet = new Set(selectedIds);
  const scaleX = newBounds.width / Math.max(0.01, initialBounds.width);
  const scaleY = newBounds.height / Math.max(0.01, initialBounds.height);

  return initialLayers.map((l) => {
    if (!selectedSet.has(l.id) || l.locked) return l;
    const nx = newBounds.x + (l.x - initialBounds.x) * scaleX;
    const ny = newBounds.y + (l.y - initialBounds.y) * scaleY;
    const nw = Math.max(1, l.width * scaleX);
    const nh = Math.max(1, l.height * scaleY);
    return {
      ...l,
      x: Math.round(nx * 100) / 100,
      y: Math.round(ny * 100) / 100,
      width: Math.round(nw * 100) / 100,
      height: Math.round(nh * 100) / 100,
    };
  });
}

function normalizeDegrees(deg: number): number {
  let d = Math.round(deg);
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/**
 * Rotates a multi-selected group of unlocked layers collectively around the group's
 * center, correcting for canvas aspect ratio so orbits remain circular.
 */
export function rotateGroupLayers(
  initialLayers: CanvasLayer[],
  selectedIds: string[],
  groupCenterPct: { x: number; y: number },
  deltaDeg: number,
  canvasAspect: number = 1
): CanvasLayer[] {
  const selectedSet = new Set(selectedIds);
  const rad = (deltaDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const aspect = Math.max(0.1, canvasAspect);
  const gcX = groupCenterPct.x * aspect;
  const gcY = groupCenterPct.y;

  return initialLayers.map((l) => {
    if (!selectedSet.has(l.id) || l.locked) return l;
    const lcX = (l.x + l.width / 2) * aspect;
    const lcY = l.y + l.height / 2;
    const ox = lcX - gcX;
    const oy = lcY - gcY;
    const rx = ox * cos - oy * sin;
    const ry = ox * sin + oy * cos;
    const nextCenterX = (gcX + rx) / aspect;
    const nextCenterY = gcY + ry;

    return {
      ...l,
      x: Math.round((nextCenterX - l.width / 2) * 100) / 100,
      y: Math.round((nextCenterY - l.height / 2) * 100) / 100,
      rotation: normalizeDegrees(l.rotation + deltaDeg),
    };
  });
}

/**
 * Automatically adjusts all layers to fit harmoniously into a new aspect ratio
 * while preserving user fonts, colors, custom texts, visibility, and z-order.
 */
export function reflowLayersForAspectRatio(
  layers: CanvasLayer[],
  theme: MonthTheme,
  newRatioW: number,
  newRatioH: number
): CanvasLayer[] {
  const template = createDefaultLayers(theme, newRatioW, newRatioH);
  const byKind = new Map<LayerKind, CanvasLayer>();
  template.forEach((t) => byKind.set(t.kind, t));

  return layers.map((layer) => {
    const matched = byKind.get(layer.kind);
    if (matched) {
      return {
        ...layer,
        x: matched.x,
        y: matched.y,
        width: matched.width,
        height: matched.height,
        rotation: 0,
        textAlign:
          layer.kind === 'yearLabel' && newRatioW / newRatioH >= 1.6
            ? 'left'
            : layer.textAlign,
      };
    }

    const clampedW = Math.min(92, Math.max(4, layer.width));
    const clampedH = Math.min(90, Math.max(2, layer.height));
    const clampedX = Math.min(100 - clampedW, Math.max(0, layer.x));
    const clampedY = Math.min(94 - clampedH, Math.max(0, layer.y));
    return {
      ...layer,
      x: Math.round(clampedX * 100) / 100,
      y: Math.round(clampedY * 100) / 100,
      width: Math.round(clampedW * 100) / 100,
      height: Math.round(clampedH * 100) / 100,
    };
  });
}

export function alignLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  mode: AlignMode,
  target: 'canvas' | 'selection'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (selected.length === 0) return layers;

  const useCanvas = target === 'canvas' || selected.length < 2;

  const bounds = useCanvas
    ? { minX: 0, maxX: 100, minY: 0, maxY: 100 }
    : {
        minX: Math.min(...selected.map((l) => l.x)),
        maxX: Math.max(...selected.map((l) => l.x + l.width)),
        minY: Math.min(...selected.map((l) => l.y)),
        maxY: Math.max(...selected.map((l) => l.y + l.height)),
      };

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  const selectedSet = new Set(selected.map((l) => l.id));

  return layers.map((layer) => {
    if (!selectedSet.has(layer.id)) return layer;
    let nextX = layer.x;
    let nextY = layer.y;

    switch (mode) {
      case 'left':
        nextX = bounds.minX;
        break;
      case 'centerX':
        nextX = centerX - layer.width / 2;
        break;
      case 'right':
        nextX = bounds.maxX - layer.width;
        break;
      case 'top':
        nextY = bounds.minY;
        break;
      case 'centerY':
        nextY = centerY - layer.height / 2;
        break;
      case 'bottom':
        nextY = bounds.maxY - layer.height;
        break;
    }

    return {
      ...layer,
      x: Math.round(nextX * 100) / 100,
      y: Math.round(nextY * 100) / 100,
    };
  });
}

export function distributeLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  axis: DistributeAxis,
  target: 'selection' | 'canvas' = 'selection'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (target === 'selection' && selected.length < 3) return layers;
  if (target === 'canvas' && selected.length < 1) return layers;

  const sorted = [...selected].sort((a, b) =>
    axis === 'horizontal' ? a.x - b.x : a.y - b.y
  );

  const sumSizes = sorted.reduce(
    (sum, l) => sum + (axis === 'horizontal' ? l.width : l.height),
    0
  );

  const updatedPositions = new Map<string, number>();

  if (target === 'canvas') {
    const startBound = 3.5;
    const endBound = axis === 'horizontal' ? 96.5 : 94.0;
    const availableSpace = Math.max(0, endBound - startBound - sumSizes);
    const gap = availableSpace / (sorted.length + 1);

    let cursor = startBound + gap;
    for (const item of sorted) {
      updatedPositions.set(item.id, Math.round(cursor * 100) / 100);
      cursor += (axis === 'horizontal' ? item.width : item.height) + gap;
    }
  } else {
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan =
      axis === 'horizontal'
        ? last.x + last.width - first.x
        : last.y + last.height - first.y;

    const gap = (totalSpan - sumSizes) / (sorted.length - 1);
    let cursor = axis === 'horizontal' ? first.x : first.y;

    for (const item of sorted) {
      updatedPositions.set(item.id, Math.round(cursor * 100) / 100);
      cursor += (axis === 'horizontal' ? item.width : item.height) + gap;
    }
  }

  return layers.map((layer) => {
    const pos = updatedPositions.get(layer.id);
    if (pos === undefined) return layer;
    return axis === 'horizontal' ? { ...layer, x: pos } : { ...layer, y: pos };
  });
}

/**
 * Centers single or multi-layer group selections accurately on the canvas.
 */
export function centerLayersOnCanvas(
  layers: CanvasLayer[],
  selectedIds: string[],
  axis: 'both' | 'horizontal' | 'vertical' = 'both'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (selected.length === 0) return layers;

  const selSet = new Set(selected.map((l) => l.id));

  if (selected.length === 1) {
    const target = selected[0];
    const targetX = (100 - target.width) / 2;
    const targetY = (100 - target.height) / 2;
    return layers.map((l) => {
      if (l.id !== target.id) return l;
      return {
        ...l,
        x: axis === 'vertical' ? l.x : Math.round(targetX * 100) / 100,
        y: axis === 'horizontal' ? l.y : Math.round(targetY * 100) / 100,
      };
    });
  }

  const minX = Math.min(...selected.map((l) => l.x));
  const maxX = Math.max(...selected.map((l) => l.x + l.width));
  const minY = Math.min(...selected.map((l) => l.y));
  const maxY = Math.max(...selected.map((l) => l.y + l.height));
  const groupW = maxX - minX;
  const groupH = maxY - minY;

  const targetGroupX = (100 - groupW) / 2;
  const targetGroupY = (100 - groupH) / 2;
  const deltaX = targetGroupX - minX;
  const deltaY = targetGroupY - minY;

  return layers.map((l) => {
    if (!selSet.has(l.id)) return l;
    return {
      ...l,
      x: axis === 'vertical' ? l.x : Math.round((l.x + deltaX) * 100) / 100,
      y: axis === 'horizontal' ? l.y : Math.round((l.y + deltaY) * 100) / 100,
    };
  });
}

/**
 * Flips single or multi-layer selection horizontally or vertically.
 */
export function flipSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  direction: 'horizontal' | 'vertical'
): CanvasLayer[] {
  const selected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (selected.length === 0) return layers;

  const selSet = new Set(selected.map((l) => l.id));

  if (selected.length === 1) {
    return layers.map((l) => {
      if (!selSet.has(l.id)) return l;
      return direction === 'horizontal'
        ? { ...l, flipX: !l.flipX }
        : { ...l, flipY: !l.flipY };
    });
  }

  const minX = Math.min(...selected.map((l) => l.x));
  const maxX = Math.max(...selected.map((l) => l.x + l.width));
  const minY = Math.min(...selected.map((l) => l.y));
  const maxY = Math.max(...selected.map((l) => l.y + l.height));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  return layers.map((l) => {
    if (!selSet.has(l.id)) return l;
    if (direction === 'horizontal') {
      const layerCenterX = l.x + l.width / 2;
      const mirroredCenterX = centerX - (layerCenterX - centerX);
      const newX = mirroredCenterX - l.width / 2;
      return {
        ...l,
        x: Math.round(newX * 100) / 100,
        flipX: !l.flipX,
      };
    } else {
      const layerCenterY = l.y + l.height / 2;
      const mirroredCenterY = centerY - (layerCenterY - centerY);
      const newY = mirroredCenterY - l.height / 2;
      return {
        ...l,
        y: Math.round(newY * 100) / 100,
        flipY: !l.flipY,
      };
    }
  });
}

export function reorderLayer(
  layers: CanvasLayer[],
  layerId: string,
  direction: 'up' | 'down' | 'top' | 'bottom'
): CanvasLayer[] {
  const sorted = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((l) => l.id === layerId);
  if (idx === -1) return layers;

  let targetIdx = idx;
  if (direction === 'up') targetIdx = Math.min(sorted.length - 1, idx + 1);
  if (direction === 'down') targetIdx = Math.max(0, idx - 1);
  if (direction === 'top') targetIdx = sorted.length - 1;
  if (direction === 'bottom') targetIdx = 0;

  if (targetIdx === idx) return layers;

  const [moved] = sorted.splice(idx, 1);
  sorted.splice(targetIdx, 0, moved);

  const newZ = new Map<string, number>();
  sorted.forEach((l, i) => newZ.set(l.id, i + 1));

  return layers.map((l) => ({
    ...l,
    zIndex: newZ.get(l.id) ?? l.zIndex,
  }));
}

export function computeSnapPosition(
  rawX: number,
  rawY: number,
  width: number,
  height: number,
  otherLayers: CanvasLayer[],
  thresholdPct: number = 1.1
): { x: number; y: number; guides: SnapGuide[] } {
  const xTargets: { pos: number; kind: SnapGuide['kind'] }[] = [
    { pos: 0, kind: 'margin' },
    { pos: 3.4, kind: 'margin' },
    { pos: 50, kind: 'center' },
    { pos: 96.6, kind: 'margin' },
    { pos: 100, kind: 'margin' },
  ];
  const yTargets: { pos: number; kind: SnapGuide['kind'] }[] = [
    { pos: 0, kind: 'margin' },
    { pos: 3.4, kind: 'margin' },
    { pos: 50, kind: 'center' },
    { pos: 95, kind: 'margin' },
    { pos: 100, kind: 'margin' },
  ];

  for (const other of otherLayers) {
    if (!other.visible) continue;
    xTargets.push(
      { pos: other.x, kind: 'edge' },
      { pos: other.x + other.width / 2, kind: 'center' },
      { pos: other.x + other.width, kind: 'edge' }
    );
    yTargets.push(
      { pos: other.y, kind: 'edge' },
      { pos: other.y + other.height / 2, kind: 'center' },
      { pos: other.y + other.height, kind: 'edge' }
    );
  }

  let bestX = rawX;
  let bestDx = thresholdPct;
  let guideX: SnapGuide | null = null;

  const boxXPoints = [
    { offset: 0, val: rawX },
    { offset: width / 2, val: rawX + width / 2 },
    { offset: width, val: rawX + width },
  ];

  for (const pt of boxXPoints) {
    for (const t of xTargets) {
      const diff = Math.abs(pt.val - t.pos);
      if (diff < bestDx) {
        bestDx = diff;
        bestX = t.pos - pt.offset;
        guideX = { axis: 'x', position: t.pos, kind: t.kind };
      }
    }
  }

  let bestY = rawY;
  let bestDy = thresholdPct;
  let guideY: SnapGuide | null = null;

  const boxYPoints = [
    { offset: 0, val: rawY },
    { offset: height / 2, val: rawY + height / 2 },
    { offset: height, val: rawY + height },
  ];

  for (const pt of boxYPoints) {
    for (const t of yTargets) {
      const diff = Math.abs(pt.val - t.pos);
      if (diff < bestDy) {
        bestDy = diff;
        bestY = t.pos - pt.offset;
        guideY = { axis: 'y', position: t.pos, kind: t.kind };
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (guideX) guides.push(guideX);
  if (guideY) guides.push(guideY);

  return {
    x: Math.round(bestX * 100) / 100,
    y: Math.round(bestY * 100) / 100,
    guides,
  };
}

/**
 * Toggles visibility of calendarGrid layers (used by 'G' shortcut).
 */
export function toggleGridVisibility(layers: CanvasLayer[]): CanvasLayer[] {
  const grids = layers.filter((l) => l.kind === 'calendarGrid');
  if (grids.length === 0) return layers;
  const anyVisible = grids.some((l) => l.visible);
  return layers.map((l) =>
    l.kind === 'calendarGrid' ? { ...l, visible: !anyVisible } : l
  );
}

/**
 * Toggles lock state on all currently selected layers (used by 'L' shortcut).
 */
export function toggleLayersLock(
  layers: CanvasLayer[],
  selectedIds: string[]
): CanvasLayer[] {
  if (selectedIds.length === 0) return layers;
  const selSet = new Set(selectedIds);
  const selected = layers.filter((l) => selSet.has(l.id));
  if (selected.length === 0) return layers;
  const anyUnlocked = selected.some((l) => !l.locked);
  return layers.map((l) =>
    selSet.has(l.id) ? { ...l, locked: anyUnlocked } : l
  );
}

/**
 * Cycles horizontal ('centerX' -> 'left' -> 'right') or vertical ('centerY' -> 'top' -> 'bottom')
 * alignment for selected unlocked layers (used by 'H' and 'V' shortcuts).
 */
export function cycleAlignSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  axis: 'horizontal' | 'vertical',
  target: 'canvas' | 'selection'
): { layers: CanvasLayer[]; mode: AlignMode } {
  const unlockedSelected = layers.filter(
    (l) => selectedIds.includes(l.id) && !l.locked
  );
  if (unlockedSelected.length === 0) {
    return {
      layers,
      mode: axis === 'horizontal' ? 'centerX' : 'centerY',
    };
  }

  const useCanvas = target === 'canvas' || unlockedSelected.length < 2;
  const bounds = useCanvas
    ? { minX: 0, maxX: 100, minY: 0, maxY: 100 }
    : {
        minX: Math.min(...unlockedSelected.map((l) => l.x)),
        maxX: Math.max(...unlockedSelected.map((l) => l.x + l.width)),
        minY: Math.min(...unlockedSelected.map((l) => l.y)),
        maxY: Math.max(...unlockedSelected.map((l) => l.y + l.height)),
      };

  const eps = 0.25;
  let nextMode: AlignMode;

  if (axis === 'horizontal') {
    const cx = (bounds.minX + bounds.maxX) / 2;
    const isCenter = unlockedSelected.every(
      (l) => Math.abs(l.x + l.width / 2 - cx) < eps
    );
    const isLeft = unlockedSelected.every((l) => Math.abs(l.x - bounds.minX) < eps);
    if (isCenter) nextMode = 'left';
    else if (isLeft) nextMode = 'right';
    else nextMode = 'centerX';
  } else {
    const cy = (bounds.minY + bounds.maxY) / 2;
    const isCenter = unlockedSelected.every(
      (l) => Math.abs(l.y + l.height / 2 - cy) < eps
    );
    const isTop = unlockedSelected.every((l) => Math.abs(l.y - bounds.minY) < eps);
    if (isCenter) nextMode = 'top';
    else if (isTop) nextMode = 'bottom';
    else nextMode = 'centerY';
  }

  return {
    layers: alignLayers(layers, selectedIds, nextMode, target),
    mode: nextMode,
  };
}

/**
 * Assigns a shared groupId to multiple selected layers.
 */
export function groupSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[]
): { layers: CanvasLayer[]; groupId: string | null } {
  if (selectedIds.length < 2) return { layers, groupId: null };
  const gid = nextLayerId('group');
  const selSet = new Set(selectedIds);
  return {
    layers: layers.map((l) => (selSet.has(l.id) ? { ...l, groupId: gid } : l)),
    groupId: gid,
  };
}

/**
 * Removes groupId from any layers in the current selection.
 */
export function ungroupSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: string[]
): CanvasLayer[] {
  const selSet = new Set(selectedIds);
  const touchedGroups = new Set(
    layers.filter((l) => selSet.has(l.id) && l.groupId).map((l) => l.groupId!)
  );
  if (touchedGroups.size === 0) return layers;
  return layers.map((l) =>
    l.groupId && touchedGroups.has(l.groupId) ? { ...l, groupId: undefined } : l
  );
}

/**
 * Expands a single clicked layer ID to include all sibling layers sharing the same groupId.
 */
export function expandGroupSelection(
  layers: CanvasLayer[],
  clickedId: string
): string[] {
  const target = layers.find((l) => l.id === clickedId);
  if (!target || !target.groupId) return [clickedId];
  return layers.filter((l) => l.groupId === target.groupId).map((l) => l.id);
}

/**
 * Batch renames selected layers with a shared prefix, suffix, and optional sequential index.
 */
export function batchRenameLayers(
  layers: CanvasLayer[],
  selectedIds: string[],
  prefix: string,
  suffix: string,
  appendNumber: boolean = false
): CanvasLayer[] {
  if (selectedIds.length === 0) return layers;
  const selSet = new Set(selectedIds);
  const cleanPrefix = prefix;
  const cleanSuffix = suffix;
  if (!cleanPrefix && !cleanSuffix && !appendNumber) return layers;

  let counter = 1;
  return layers.map((l) => {
    if (!selSet.has(l.id)) return l;
    const numStr = appendNumber ? ` ${counter++}` : '';
    const nextName = `${cleanPrefix}${l.name}${cleanSuffix}${numStr}`.trim();
    return {
      ...l,
      name: nextName || l.name,
    };
  });
}


