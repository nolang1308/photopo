import { Preferences } from '@capacitor/preferences';
import { CAMERA_SHAPES } from '@/types/stamp';

const STORAGE_KEY = 'photopo.cameraShapes';

/** 촬영 화면 칩에 표시할 수 있는 최대 모양 수 */
export const MAX_CAMERA_SHAPES = 5;

/** 기본 선택: 디자인의 기본 칩 5종 */
export const DEFAULT_CAMERA_SHAPE_KEYS = CAMERA_SHAPES.filter((s) => s.inChips).map(
  (s) => s.key as string,
);

/** 저장된 촬영 칩 모양 목록을 불러온다 (빈 선택도 그대로 반환) */
export async function loadCameraShapeKeys(): Promise<string[]> {
  try {
    const { value } = await Preferences.get({ key: STORAGE_KEY });
    if (value) {
      const keys = (JSON.parse(value) as string[]).filter((key) =>
        CAMERA_SHAPES.some((s) => s.key === key),
      );
      return keys.slice(0, MAX_CAMERA_SHAPES);
    }
  } catch {
    // 손상된 데이터는 기본값으로 대체
  }
  return DEFAULT_CAMERA_SHAPE_KEYS;
}

/** 촬영 칩 모양 목록을 저장한다 */
export function saveCameraShapeKeys(keys: string[]) {
  Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(keys.slice(0, MAX_CAMERA_SHAPES)) });
}
