/** 우표를 찍은 자리 */
export interface StampLocation {
  lat: number;
  lng: number;
  /** 좌표를 읽기 좋게 옮긴 이름 (한 번 찾으면 저장해 둔다) */
  place?: string;
}

/** 앱 내 사진첩에 저장되는 우표 한 장 */
export interface Stamp {
  id: string;
  /** 화면에 표시할 우표 이미지 URL (파일에서 해석된 런타임 값) */
  imageUrl: string;
  /** 촬영·선택한 사진 원본 URL (런타임 값) */
  originalUrl?: string;
  /** 우표 이미지 파일 경로 (실제 저장 형식) */
  imageFile?: string;
  /** 원본 사진 파일 경로 */
  originalFile?: string;
  /** 촬영/저장 시각 (ISO 문자열) */
  createdAt: string;
  /** 촬영 원본에서 왔는지, 갤러리 불러오기에서 왔는지 */
  source: 'camera' | 'library';
  /** 우표 모양 키 */
  shape: StampShapeKey;
  /** 한 줄 메모 */
  memo?: string;
  /** 찍은 자리 (위치 권한을 허용했을 때만) */
  location?: StampLocation;
  /** 즐겨찾기 여부 */
  favorite?: boolean;
  /** 담긴 앨범 id 목록 */
  albumIds?: string[];
}

export type StampShapeKey =
  | 'portrait'
  | 'landscape'
  | 'square'
  | 'tall'
  | 'panorama'
  | 'mini'
  | 'large';

/** 우표 모양(톱니 프레임) 정의 */
export interface StampShape {
  key: StampShapeKey;
  label: string;
  /** 카메라 가이드 표시 크기 */
  guideWidth: number;
  guideHeight: number;
  /** 가로/세로 변 톱니 개수 */
  teethX: number;
  teethY: number;
  /** 가이드 기준 톱니 반지름 */
  toothRadius: number;
  /** 저장 이미지 배율 (가이드 크기 × scale) */
  outputScale: number;
}

/** 톱니 사양 (개수 + 반지름) */
interface TeethSpec {
  width: number;
  height: number;
  teethX: number;
  teethY: number;
  toothRadius: number;
}

/** 카메라 촬영 플로우의 우표 모양 (Pencil "07 · 우표 모양 선택") */
export interface CameraShape {
  key: StampShapeKey;
  label: string;
  ratioText: string;
  description: string;
  /** 촬영 화면의 컷 가이드 */
  guide: TeethSpec;
  /** 모양 고르기 미리보기 우표 */
  preview: TeethSpec;
  /** 모양 카드의 미니 아이콘 */
  icon: TeethSpec;
  /** 촬영 화면 칩 노출 여부 */
  inChips: boolean;
  outputScale: number;
}

export const CAMERA_SHAPES: CameraShape[] = [
  {
    key: 'portrait',
    label: '세로형',
    ratioText: '4 : 5',
    description: '가장 많이 쓰는 기본 모양',
    guide: { width: 240, height: 300, teethX: 5, teethY: 7, toothRadius: 12 },
    preview: { width: 152, height: 190, teethX: 4, teethY: 6, toothRadius: 8.87 },
    icon: { width: 46, height: 58, teethX: 5, teethY: 6, toothRadius: 2.39 },
    inChips: true,
    outputScale: 2.5,
  },
  {
    key: 'landscape',
    label: '가로형',
    ratioText: '5 : 4',
    description: '풍경을 담기 좋은 모양',
    guide: { width: 358, height: 286, teethX: 8, teethY: 6, toothRadius: 11.6 },
    preview: { width: 190, height: 152, teethX: 5, teethY: 4, toothRadius: 8.87 },
    icon: { width: 58, height: 46, teethX: 6, teethY: 5, toothRadius: 2.39 },
    inChips: true,
    outputScale: 2.5,
  },
  {
    key: 'square',
    label: '정사각',
    ratioText: '1 : 1',
    description: '어디에나 잘 어울리는 모양',
    guide: { width: 320, height: 320, teethX: 7, teethY: 7, toothRadius: 12.1 },
    preview: { width: 170, height: 170, teethX: 5, teethY: 5, toothRadius: 8.87 },
    icon: { width: 52, height: 52, teethX: 5, teethY: 5, toothRadius: 2.7 },
    inChips: true,
    outputScale: 2.5,
  },
  {
    key: 'tall',
    label: '롱 세로',
    ratioText: '2 : 3',
    description: '길게 눌러 담는 모양',
    guide: { width: 230, height: 345, teethX: 5, teethY: 8, toothRadius: 11.5 },
    preview: { width: 130, height: 195, teethX: 4, teethY: 6, toothRadius: 8.87 },
    icon: { width: 40, height: 60, teethX: 4, teethY: 6, toothRadius: 2.6 },
    inChips: true,
    outputScale: 2.5,
  },
  {
    key: 'panorama',
    label: '파노라마',
    ratioText: '16 : 9',
    description: '넓게 펼쳐 담는 모양',
    guide: { width: 358, height: 201, teethX: 9, teethY: 5, toothRadius: 9.9 },
    preview: { width: 210, height: 118, teethX: 6, teethY: 3, toothRadius: 8.87 },
    icon: { width: 60, height: 34, teethX: 6, teethY: 3, toothRadius: 2.6 },
    inChips: true,
    outputScale: 2.5,
  },
  {
    key: 'mini',
    label: '미니',
    ratioText: '3 : 4',
    description: '작고 귀여운 모양',
    guide: { width: 258, height: 344, teethX: 6, teethY: 8, toothRadius: 11.2 },
    preview: { width: 130, height: 173, teethX: 4, teethY: 5, toothRadius: 8.87 },
    icon: { width: 36, height: 48, teethX: 4, teethY: 5, toothRadius: 2.34 },
    inChips: false,
    outputScale: 2.5,
  },
];

export function findCameraShape(key: string | undefined): CameraShape {
  return CAMERA_SHAPES.find((s) => s.key === key) ?? CAMERA_SHAPES[0];
}

/** Pencil "00 · 공용 컴포넌트"의 우표 변형들 */
export const STAMP_SHAPES: StampShape[] = [
  {
    key: 'portrait',
    label: '세로',
    guideWidth: 300,
    guideHeight: 356,
    teethX: 9,
    teethY: 9,
    toothRadius: 9.33,
    outputScale: 3,
  },
  {
    key: 'landscape',
    label: '가로',
    guideWidth: 300,
    guideHeight: 228,
    teethX: 7,
    teethY: 5,
    toothRadius: 12,
    outputScale: 3,
  },
  {
    key: 'mini',
    label: '미니',
    guideWidth: 200,
    guideHeight: 240,
    teethX: 3,
    teethY: 4,
    toothRadius: 16.8,
    outputScale: 3,
  },
  {
    key: 'large',
    label: '라지',
    guideWidth: 300,
    guideHeight: 356,
    teethX: 9,
    teethY: 9,
    toothRadius: 9.33,
    outputScale: 4,
  },
];
