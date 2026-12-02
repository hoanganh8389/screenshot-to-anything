/**
 * Read the type and pixel size of an image from its header bytes, without decoding it. The extension is
 * never trusted: the content decides. Sizes are checked against limits before anything decodes the file,
 * so a small file that claims a huge canvas (decompression bomb) is refused up front.
 */
export type ImageType = 'png' | 'jpeg' | 'webp';
export interface ImageInfo { type: ImageType; width: number; height: number }

export interface ImageLimits { maxBytes: number; maxWidth: number; maxHeight: number; maxPixels: number; maxFiles: number }
export const DEFAULT_LIMITS: ImageLimits = { maxBytes: 20 * 1024 * 1024, maxWidth: 16384, maxHeight: 32768, maxPixels: 60_000_000, maxFiles: 300 };

export class RefusedError extends Error {
  code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}

const u32 = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u16 = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];
const u16le = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const u24le = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16);
const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

function png(b: Uint8Array): ImageInfo {
  // signature, then the IHDR chunk must come first
  if (b.length < 33 || ascii(b, 12, 4) !== 'IHDR') throw new RefusedError('S2A-IMAGE-CORRUPT', 'PNG without an IHDR chunk');
  return { type: 'png', width: u32(b, 16), height: u32(b, 20) };
}

function jpeg(b: Uint8Array): ImageInfo {
  let o = 2;
  while (o + 9 < b.length) {
    if (b[o] !== 0xff) { o++; continue; }
    const m = b[o + 1];
    if (m === 0xff) { o++; continue; }
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { o += 2; continue; }
    if (m === 0xd9 || m === 0xda) break;
    const len = u16(b, o + 2);
    // SOF0..SOF15 except DHT (C4), JPG (C8), DAC (CC)
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { type: 'jpeg', width: u16(b, o + 7), height: u16(b, o + 5) };
    if (len < 2) break;
    o += 2 + len;
  }
  throw new RefusedError('S2A-IMAGE-CORRUPT', 'JPEG without a frame header');
}

function webp(b: Uint8Array): ImageInfo {
  const kind = ascii(b, 12, 4);
  if (kind === 'VP8X' && b.length >= 30) return { type: 'webp', width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
  if (kind === 'VP8L' && b.length >= 25 && b[20] === 0x2f) {
    const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    return { type: 'webp', width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (kind === 'VP8 ' && b.length >= 30 && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) return { type: 'webp', width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
  throw new RefusedError('S2A-IMAGE-CORRUPT', 'WebP with an unknown or truncated header');
}

/** Sniff the content; refuse anything that is not a PNG, JPEG or WebP, or that breaks the limits. */
export function probe(bytes: Uint8Array, limits: ImageLimits = DEFAULT_LIMITS): ImageInfo {
  if (bytes.length > limits.maxBytes) throw new RefusedError('S2A-LIMIT-BYTES', `file is ${bytes.length} bytes, limit ${limits.maxBytes}`);
  let info: ImageInfo;
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(bytes, 1, 3) === 'PNG' && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) info = png(bytes);
  else if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) info = jpeg(bytes);
  else if (bytes.length >= 16 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') info = webp(bytes);
  else throw new RefusedError('S2A-IMAGE-TYPE', 'not a PNG, JPEG or WebP image (content checked, not the extension)');
  if (!info.width || !info.height) throw new RefusedError('S2A-IMAGE-CORRUPT', 'image reports a zero size');
  if (info.width > limits.maxWidth || info.height > limits.maxHeight || info.width * info.height > limits.maxPixels) {
    throw new RefusedError('S2A-LIMIT-PIXELS', `${info.width}x${info.height} is over the limit (${limits.maxWidth}x${limits.maxHeight}, ${limits.maxPixels} pixels)`);
  }
  return info;
}

export const EXTENSIONS: Record<string, ImageType> = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp' };
