const SIGNATURES: Array<{ mime: string; check: (buf: Buffer) => boolean }> = [
  {
    mime: 'image/jpeg',
    check: (buf) => buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8,
  },
  {
    mime: 'image/png',
    check: (buf) =>
      buf.length > 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47,
  },
  {
    mime: 'image/gif',
    check: (buf) =>
      buf.length > 6 && buf.subarray(0, 3).toString('ascii') === 'GIF',
  },
  {
    mime: 'image/webp',
    check: (buf) =>
      buf.length > 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP',
  },
  {
    mime: 'application/pdf',
    check: (buf) => buf.subarray(0, 4).toString('ascii') === '%PDF',
  },
  {
    mime: 'video/mp4',
    check: (buf) =>
      buf.length > 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp',
  },
];

export const ALLOWED_MIMETYPES = new Set(SIGNATURES.map((s) => s.mime));

export function detectMime(buffer: Buffer): string | null {
  return SIGNATURES.find((sig) => sig.check(buffer))?.mime ?? null;
}

export function readImageSize(
  buffer: Buffer,
  mime: string,
): { width?: number; height?: number } {
  try {
    if (mime === 'image/png' && buffer.length >= 24) {
      return {
        width: buffer.readUInt32BE(16),
        height: buffer.readUInt32BE(20),
      };
    }
    if (mime === 'image/gif' && buffer.length >= 10) {
      return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
    }
    if (mime === 'image/jpeg') {
      let offset = 2;
      while (offset < buffer.length) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];
        const size = buffer.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
          return {
            height: buffer.readUInt16BE(offset + 5),
            width: buffer.readUInt16BE(offset + 7),
          };
        }
        offset += 2 + size;
      }
    }
  } catch {
    return {};
  }
  return {};
}
