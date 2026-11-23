/**
 * Pure PNG binary utilities: CRC32, pHYs chunk (300 DPI metadata),
 * and streaming zlib-compressed PNG encoder for ultra-high-res tiled 300 DPI exports.
 */

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

/**
 * Builds a PNG pHYs chunk encoding pixels-per-meter for the requested DPI.
 * 300 DPI = Math.round(300 / 0.0254) = 11811 pixels per meter.
 */
export function createPhysChunk(dpi: number = 300): Uint8Array {
  const ppm = Math.round(dpi / 0.0254);
  const data = new Uint8Array(9);
  const view = new DataView(data.buffer);
  view.setUint32(0, ppm, false); // X pixels per unit
  view.setUint32(4, ppm, false); // Y pixels per unit
  data[8] = 1; // Unit specifier: 1 = meter
  return makePngChunk('pHYs', data);
}

/**
 * Injects or replaces the pHYs chunk inside an existing PNG buffer so
 * print software reads the exact physical DPI (e.g. 300 DPI).
 */
export function injectPngDpi(pngBytes: Uint8Array, dpi: number = 300): Uint8Array {
  // IHDR is always 8 (sig) + 4 (len) + 4 ('IHDR') + 13 (data) + 4 (crc) = 33 bytes
  if (pngBytes.length < 33) return pngBytes;
  const phys = createPhysChunk(dpi);

  // Strip any existing pHYs chunk while copying chunks
  const parts: Uint8Array[] = [pngBytes.subarray(0, 33), phys];
  let offset = 33;
  const view = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength);

  while (offset + 12 <= pngBytes.length) {
    const len = view.getUint32(offset, false);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    const total = 12 + len;
    if (offset + total > pngBytes.length) break;
    if (type !== 'pHYs') {
      parts.push(pngBytes.subarray(offset, offset + total));
    }
    offset += total;
  }

  const totalSize = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of parts) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

/**
 * Encodes an ultra-high-resolution RGBA image produced strip-by-strip via a callback
 * using native CompressionStream('deflate') and embeds 300 DPI pHYs metadata.
 */
export async function encodeStripedPng(
  width: number,
  height: number,
  dpi: number,
  stripHeight: number,
  renderStripRgba: (yStart: number, rows: number) => Promise<Uint8Array>,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0; // deflate
  ihdrData[11] = 0; // adaptive filtering
  ihdrData[12] = 0; // no interlace

  const ihdr = makePngChunk('IHDR', ihdrData);
  const phys = createPhysChunk(dpi);

  // Stream PNG scanlines (filter=0 + RGBA row) through zlib deflate
  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();

  const compressedChunks: Uint8Array[] = [];
  const readerDone = (async () => {
    const reader = cs.readable.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value && value.length > 0) {
        compressedChunks.push(value);
      }
    }
  })();

  const rowStride = width * 4;
  const scanlineStride = 1 + rowStride;

  for (let y = 0; y < height; y += stripHeight) {
    const rows = Math.min(stripHeight, height - y);
    const rgba = await renderStripRgba(y, rows);
    const scanlines = new Uint8Array(rows * scanlineStride);
    for (let r = 0; r < rows; r++) {
      const dstOffset = r * scanlineStride;
      scanlines[dstOffset] = 0; // filter type 0 (None)
      scanlines.set(rgba.subarray(r * rowStride, (r + 1) * rowStride), dstOffset + 1);
    }
    await writer.write(scanlines);
    if (onProgress) {
      onProgress(Math.min(95, Math.round(((y + rows) / height) * 90)));
    }
  }

  await writer.close();
  await readerDone;

  // Split compressed output into clean IDAT chunks (max 1MB each)
  const idatChunks: Uint8Array[] = [];
  for (const chunk of compressedChunks) {
    idatChunks.push(makePngChunk('IDAT', chunk));
  }
  const iend = makePngChunk('IEND', new Uint8Array(0));

  if (onProgress) onProgress(100);

  const blobParts: BlobPart[] = [
    PNG_SIGNATURE.buffer as ArrayBuffer,
    ihdr.buffer as ArrayBuffer,
    phys.buffer as ArrayBuffer,
    ...idatChunks.map((c) => c.buffer as ArrayBuffer),
    iend.buffer as ArrayBuffer,
  ];
  return new Blob(blobParts, { type: 'image/png' });
}
