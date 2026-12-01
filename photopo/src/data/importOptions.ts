/** 불러오기 편집의 필터 톤 (Pencil "2 · 우표 편집") */
export interface FilterTone {
  key: string;
  label: string;
  /** 색상 원 표시용 토큰 */
  swatch: 'soft' | 'pink' | 'sky' | 'yellow' | 'muted';
  /** CSS/Canvas filter 값 */
  css: string;
}

export const FILTER_TONES: FilterTone[] = [
  { key: 'original', label: '원본', swatch: 'soft', css: 'none' },
  { key: 'apricot', label: '살구', swatch: 'pink', css: 'sepia(0.3) saturate(1.15) hue-rotate(-8deg)' },
  { key: 'sky', label: '하늘', swatch: 'sky', css: 'saturate(1.05) hue-rotate(12deg) brightness(1.03)' },
  { key: 'butter', label: '버터', swatch: 'yellow', css: 'sepia(0.35) saturate(1.2) hue-rotate(20deg)' },
  { key: 'mono', label: '흑백', swatch: 'muted', css: 'grayscale(1)' },
];

/** 톱니 모양 옵션: 톱니 반지름 배율 (0 = 곧은 직선 테두리) */
export interface EdgeStyle {
  key: string;
  label: string;
  radiusScale: number;
}

export const EDGE_STYLES: EdgeStyle[] = [
  { key: 'classic', label: '클래식', radiusScale: 1 },
  { key: 'calm', label: '잔잔한', radiusScale: 0.55 },
  { key: 'wave', label: '물결', radiusScale: 1.35 },
  { key: 'straight', label: '곧은', radiusScale: 0 },
];

/** 편집 상태 (라우트 간 전달) */
export interface ImportEditState {
  photoUrl: string;
  shapeKey: string;
  zoom: number;
  edgeKey: string;
  filterKey: string;
}
