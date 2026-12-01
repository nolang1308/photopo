import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import type { StampLocation } from '@/types/stamp';

/** 위치를 기다리는 최대 시간 (오래 걸리면 위치 없이 저장한다) */
const TIMEOUT = 4000;
/** 이만큼 지난 위치는 다시 잰다 */
const FRESH_MS = 60_000;

let cached: { at: number; value: StampLocation } | null = null;

/**
 * 지금 위치를 얻는다. 권한이 없거나 오래 걸리면 undefined를 돌려주고,
 * 사진 저장은 그대로 진행된다.
 */
export async function captureLocation(): Promise<StampLocation | undefined> {
  if (cached && Date.now() - cached.at < FRESH_MS) return cached.value;

  try {
    if (Capacitor.isNativePlatform()) {
      const status = await Geolocation.checkPermissions();
      if (status.location !== 'granted') {
        const asked = await Geolocation.requestPermissions();
        if (asked.location !== 'granted') return undefined;
      }
    }

    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: TIMEOUT,
      maximumAge: FRESH_MS,
    });

    const value: StampLocation = {
      lat: Number(position.coords.latitude.toFixed(5)),
      lng: Number(position.coords.longitude.toFixed(5)),
    };
    cached = { at: Date.now(), value };
    return value;
  } catch {
    // 권한 거부·시간 초과 등 - 위치 없이 진행한다
    return undefined;
  }
}

/** 좌표를 "서울 종로구 익선동"처럼 읽기 좋은 이름으로 바꾼다 */
export async function describePlace(location: StampLocation): Promise<string | undefined> {
  try {
    const url =
      'https://nominatim.openstreetmap.org/reverse?format=jsonv2' +
      `&lat=${location.lat}&lon=${location.lng}&zoom=16&accept-language=ko`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return undefined;

    const data = (await res.json()) as { address?: Record<string, string> };
    const a = data.address ?? {};
    const parts = [
      a.city ?? a.county ?? a.province ?? a.state,
      a.borough ?? a.city_district ?? a.town,
      a.quarter ?? a.neighbourhood ?? a.suburb ?? a.village,
    ].filter(Boolean) as string[];

    // 같은 이름이 반복되면 한 번만 남긴다
    const unique = parts.filter((part, i) => parts.indexOf(part) === i);
    return unique.slice(0, 2).join(' ') || undefined;
  } catch {
    return undefined;
  }
}

/** 이름을 못 찾았을 때 보여줄 좌표 표기 */
export function formatCoords(location: StampLocation): string {
  return `${location.lat.toFixed(3)}, ${location.lng.toFixed(3)}`;
}
