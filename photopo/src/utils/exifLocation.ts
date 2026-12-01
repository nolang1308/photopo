import type { StampLocation } from '@/types/stamp';

/**
 * 갤러리에서 가져온 사진에 남아 있는 촬영 위치(EXIF GPS)를 읽는다.
 * 플러그인이 넘겨준 exif 값을 먼저 보고, 없으면 JPEG 바이트를 직접 뒤진다.
 */

/** "37/1, 33/1, 2712/100" 처럼 적힌 도·분·초를 하나의 각도로 */
function toDegrees(parts: number[]): number | undefined {
  const [d = 0, m = 0, s = 0] = parts;
  if (!Number.isFinite(d)) return undefined;
  return d + m / 60 + s / 3600;
}

function parseRationalList(value: unknown): number[] | undefined {
  if (Array.isArray(value)) {
    return value.map((v) => (typeof v === 'number' ? v : Number(v)));
  }
  if (typeof value === 'string') {
    const parts = value.split(',').map((chunk) => {
      const [a, b] = chunk.trim().split('/');
      return b === undefined ? Number(a) : Number(a) / Number(b);
    });
    return parts.every((n) => Number.isFinite(n)) ? parts : undefined;
  }
  return undefined;
}

/** 플러그인이 넘겨준 exif 객체에서 좌표를 꺼낸다 (iOS · Android 형식 모두) */
export function locationFromExif(exif: unknown): StampLocation | undefined {
  if (!exif || typeof exif !== 'object') return undefined;
  const data = exif as Record<string, unknown>;

  // iOS: { GPS: { Latitude, Longitude, LatitudeRef, LongitudeRef } }
  const gps = (data.GPS ?? data.gps) as Record<string, unknown> | undefined;
  if (gps) {
    const lat = Number(gps.Latitude ?? gps.latitude);
    const lng = Number(gps.Longitude ?? gps.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      const latRef = String(gps.LatitudeRef ?? gps.latitudeRef ?? 'N').toUpperCase();
      const lngRef = String(gps.LongitudeRef ?? gps.longitudeRef ?? 'E').toUpperCase();
      return {
        lat: Number((latRef === 'S' ? -lat : lat).toFixed(5)),
        lng: Number((lngRef === 'W' ? -lng : lng).toFixed(5)),
      };
    }
  }

  // Android: { GPSLatitude: "37/1,33/1,27/1", GPSLatitudeRef: "N", ... }
  const latParts = parseRationalList(data.GPSLatitude);
  const lngParts = parseRationalList(data.GPSLongitude);
  if (latParts && lngParts) {
    const lat = toDegrees(latParts);
    const lng = toDegrees(lngParts);
    if (lat !== undefined && lng !== undefined && (lat !== 0 || lng !== 0)) {
      const latRef = String(data.GPSLatitudeRef ?? 'N').toUpperCase();
      const lngRef = String(data.GPSLongitudeRef ?? 'E').toUpperCase();
      return {
        lat: Number((latRef === 'S' ? -lat : lat).toFixed(5)),
        lng: Number((lngRef === 'W' ? -lng : lng).toFixed(5)),
      };
    }
  }

  return undefined;
}

/** JPEG 데이터에서 EXIF GPS를 직접 읽는다 (플러그인이 안 넘겨줄 때) */
export function locationFromJpeg(dataUrl: string): StampLocation | undefined {
  try {
    const base64 = dataUrl.split(',')[1];
    if (!base64) return undefined;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);

    const view = new DataView(bytes.buffer);
    if (view.getUint16(0) !== 0xffd8) return undefined; // JPEG가 아님

    // APP1(Exif) 구간을 찾는다
    let offset = 2;
    let exifStart = -1;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset);
      const size = view.getUint16(offset + 2);
      if (marker === 0xffe1) {
        exifStart = offset + 4;
        break;
      }
      if ((marker & 0xff00) !== 0xff00) break;
      offset += 2 + size;
    }
    if (exifStart < 0) return undefined;

    // "Exif\0\0" 다음이 TIFF 헤더
    const tiff = exifStart + 6;
    const little = view.getUint16(tiff) === 0x4949;
    if (view.getUint16(tiff + 2, little) !== 0x002a) return undefined;

    const readTagOffset = (dirStart: number, tag: number): number | undefined => {
      const count = view.getUint16(dirStart, little);
      for (let i = 0; i < count; i += 1) {
        const entry = dirStart + 2 + i * 12;
        if (view.getUint16(entry, little) === tag) return view.getUint32(entry + 8, little);
      }
      return undefined;
    };

    const ifd0 = tiff + view.getUint32(tiff + 4, little);
    const gpsOffset = readTagOffset(ifd0, 0x8825);
    if (gpsOffset === undefined) return undefined;

    const gps = tiff + gpsOffset;
    const count = view.getUint16(gps, little);
    const values: Record<number, { type: number; count: number; offset: number }> = {};
    for (let i = 0; i < count; i += 1) {
      const entry = gps + 2 + i * 12;
      values[view.getUint16(entry, little)] = {
        type: view.getUint16(entry + 2, little),
        count: view.getUint32(entry + 4, little),
        offset: entry + 8,
      };
    }

    const readRef = (tag: number): string => {
      const item = values[tag];
      if (!item) return '';
      // 문자 1개는 자리 안에 그대로 들어 있다
      return String.fromCharCode(view.getUint8(item.offset)).toUpperCase();
    };

    const readDegrees = (tag: number): number | undefined => {
      const item = values[tag];
      if (!item || item.count < 3) return undefined;
      const base = tiff + view.getUint32(item.offset, little);
      const parts: number[] = [];
      for (let i = 0; i < 3; i += 1) {
        const numerator = view.getUint32(base + i * 8, little);
        const denominator = view.getUint32(base + i * 8 + 4, little);
        parts.push(denominator === 0 ? 0 : numerator / denominator);
      }
      return toDegrees(parts);
    };

    const lat = readDegrees(2);
    const lng = readDegrees(4);
    if (lat === undefined || lng === undefined || (lat === 0 && lng === 0)) return undefined;

    return {
      lat: Number((readRef(1) === 'S' ? -lat : lat).toFixed(5)),
      lng: Number((readRef(3) === 'W' ? -lng : lng).toFixed(5)),
    };
  } catch {
    return undefined;
  }
}
