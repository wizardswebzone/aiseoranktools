import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';

export interface DecodedRgbaImage {
  rgba: Uint8Array;
  width: number;
  height: number;
}

/**
 * Decode any PNG/JPEG/WebP image file into raw 8-bit RGBA bytes via ImageMagick `identify` + `convert`.
 */
export function decodeImageFileToRgba(filePath: string): DecodedRgbaImage {
  const dimsOut = execFileSync('/usr/bin/identify', ['-format', '%w %h', filePath], {
    encoding: 'utf-8',
  }).trim();
  const [wStr, hStr] = dimsOut.split(/\s+/);
  const width = Number(wStr);
  const height = Number(hStr);
  if (!width || !height) {
    throw new Error(`Unable to read image dimensions for ${filePath}: "${dimsOut}"`);
  }

  const rgbaBuf = execFileSync(
    '/usr/bin/convert',
    [filePath, '-alpha', 'on', '-depth', '8', 'rgba:-'],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  return {
    rgba: new Uint8Array(rgbaBuf),
    width,
    height,
  };
}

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

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const typeBytes = Buffer.from(type, 'ascii');
  const lenBytes = Buffer.alloc(4);
  lenBytes.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBytes, Buffer.from(data)]);
  const crcBytes = Buffer.alloc(4);
  crcBytes.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBytes, typeBytes, Buffer.from(data), crcBytes]);
}

/**
 * Pure Node RGBA -> PNG Buffer encoder (Color type 6 = RGBA, 8-bit).
 */
export function encodeRgbaToPngBuffer(
  rgba: Uint8Array,
  width: number,
  height: number
): Buffer {
  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowOut = y * (stride + 1);
    raw[rowOut] = 0; // Filter type 0 (None)
    const rowIn = y * stride;
    Buffer.from(rgba.buffer, rgba.byteOffset + rowIn, stride).copy(raw, rowOut + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 3 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}
