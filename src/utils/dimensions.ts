import type { AspectRatio, PrintDimensions } from '../types/studio';

export const SHORTEST_SIDE_INCHES = 40;
export const PRINT_DPI = 300;
const INCH_TO_CM = 2.54;

export const ASPECT_RATIO_PRESETS: AspectRatio[] = [
  { id: 'retro-611-805', label: '611:805 Retro Poster', w: 611, h: 805, category: 'Classic' },
  { id: 'iso-a', label: '1:1.414 ISO A-Series', w: 1000, h: 1414, category: 'Classic' },
  { id: 'portrait-2-3', label: '2:3 Portrait Poster', w: 2, h: 3, category: 'Poster' },
  { id: 'portrait-3-4', label: '3:4 Classic Poster', w: 3, h: 4, category: 'Poster' },
  { id: 'portrait-4-5', label: '4:5 Gallery Print', w: 4, h: 5, category: 'Poster' },
  { id: 'portrait-5-7', label: '5:7 Frame Print', w: 5, h: 7, category: 'Poster' },
  { id: 'portrait-9-16', label: '9:16 Tall Banner', w: 9, h: 16, category: 'Square & Tall' },
  { id: 'square-1-1', label: '1:1 Square Print', w: 1, h: 1, category: 'Square & Tall' },
  { id: 'landscape-4-3', label: '4:3 Landscape', w: 4, h: 3, category: 'Wide' },
  { id: 'landscape-3-2', label: '3:2 Wide Poster', w: 3, h: 2, category: 'Wide' },
  { id: 'landscape-16-9', label: '16:9 Widescreen', w: 16, h: 9, category: 'Wide' },
  { id: 'landscape-21-9', label: '21:9 Panorama', w: 21, h: 9, category: 'Wide' },
];

/**
 * Computes exact physical print dimensions enforcing that the shortest side
 * is always 40 inches at 300 DPI.
 */
export function computePrintDimensions(
  wRatioInput: number,
  hRatioInput: number,
  shortestSideInches: number = SHORTEST_SIDE_INCHES,
  dpi: number = PRINT_DPI
): PrintDimensions {
  const wRatio = Math.max(0.1, Number.isFinite(wRatioInput) ? wRatioInput : 1);
  const hRatio = Math.max(0.1, Number.isFinite(hRatioInput) ? hRatioInput : 1);

  let widthIn: number;
  let heightIn: number;

  if (wRatio <= hRatio) {
    widthIn = shortestSideInches;
    heightIn = shortestSideInches * (hRatio / wRatio);
  } else {
    heightIn = shortestSideInches;
    widthIn = shortestSideInches * (wRatio / hRatio);
  }

  return {
    wRatio,
    hRatio,
    widthIn: Math.round(widthIn * 100) / 100,
    heightIn: Math.round(heightIn * 100) / 100,
    widthCm: Math.round(widthIn * INCH_TO_CM * 10) / 10,
    heightCm: Math.round(heightIn * INCH_TO_CM * 10) / 10,
    widthPx: Math.round(widthIn * dpi),
    heightPx: Math.round(heightIn * dpi),
    dpi,
  };
}

export type CanvasFormatCategory = 'Portrait' | 'Landscape' | 'Square';

export function getAspectOrientation(w: number, h: number): CanvasFormatCategory {
  const safeW = Math.max(0.1, w);
  const safeH = Math.max(0.1, h);
  const ratio = safeW / safeH;
  if (Math.abs(ratio - 1) < 0.04) return 'Square';
  return ratio > 1 ? 'Landscape' : 'Portrait';
}

export function swapAspectRatio(ratio: AspectRatio): AspectRatio {
  return {
    id: ratio.id === 'custom' ? 'custom' : `${ratio.id}-swapped`,
    label: `${ratio.h}:${ratio.w} (Swapped)`,
    w: ratio.h,
    h: ratio.w,
    category: 'Custom',
  };
}
