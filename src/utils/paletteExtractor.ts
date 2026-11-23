import type { MonthTheme } from '../types/studio';

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function getLuminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function getSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

/**
 * Extracts a harmonious 4-color editorial calendar theme (bg, title, ink, accent)
 * plus top sampled swatch hex codes directly from raw image pixel data.
 */
export function extractPaletteFromImageData(
  data: Uint8ClampedArray
): { theme: MonthTheme; swatches: string[] } {
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

  // Sample pixels with 4-bit quantization per channel (16x16x16 bins)
  const step = Math.max(4, Math.floor(data.length / 4 / 1200) * 4);
  for (let i = 0; i < data.length - 3; i += step) {
    const a = data[i + 3];
    if (a < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const kr = Math.floor(r / 24);
    const kg = Math.floor(g / 24);
    const kb = Math.floor(b / 24);
    const key = `${kr},${kg},${kb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      buckets.set(key, { r, g, b, count: 1 });
    }
  }

  const clusters = Array.from(buckets.values())
    .map((c) => {
      const r = c.r / c.count;
      const g = c.g / c.count;
      const b = c.b / c.count;
      return {
        r,
        g,
        b,
        count: c.count,
        lum: getLuminance(r, g, b),
        sat: getSaturation(r, g, b),
        hex: rgbToHex(r, g, b),
      };
    })
    .sort((a, b) => b.count - a.count);

  if (clusters.length === 0) {
    return {
      theme: { bg: '#f4f0e8', title: '#1a1a1a', ink: '#262626', accent: '#d97706' },
      swatches: ['#f4f0e8', '#1a1a1a', '#262626', '#d97706'],
    };
  }

  // Pick dominant cluster for bg (or lightest if very balanced)
  const lightest = [...clusters].sort((a, b) => b.lum - a.lum)[0];
  const darkest = [...clusters].sort((a, b) => a.lum - b.lum)[0];
  const mostVibrant = [...clusters].sort((a, b) => b.sat * Math.sqrt(b.count) - a.sat * Math.sqrt(a.count))[0];

  const bgCluster = clusters[0];
  const bgLum = bgCluster.lum;

  // Choose ink with crisp contrast against bg
  const inkHex =
    bgLum > 0.52
      ? darkest.lum < 0.35
        ? darkest.hex
        : '#18181b'
      : lightest.lum > 0.7
      ? lightest.hex
      : '#f8fafc';

  // Choose title color distinct from bg
  const titleCandidate =
    mostVibrant && Math.abs(mostVibrant.lum - bgLum) > 0.18
      ? mostVibrant.hex
      : inkHex;

  // Choose accent highlight
  const accentCandidate =
    clusters.find(
      (c) =>
        c.hex !== bgCluster.hex &&
        c.hex !== titleCandidate &&
        c.sat > 0.25 &&
        Math.abs(c.lum - bgLum) > 0.15
    )?.hex || mostVibrant?.hex || '#e11d48';

  const uniqueSwatches: string[] = [];
  for (const c of clusters.slice(0, 8)) {
    if (!uniqueSwatches.includes(c.hex)) uniqueSwatches.push(c.hex);
  }

  return {
    theme: {
      bg: bgCluster.hex,
      title: titleCandidate,
      ink: inkHex,
      accent: accentCandidate,
    },
    swatches: uniqueSwatches.slice(0, 6),
  };
}
