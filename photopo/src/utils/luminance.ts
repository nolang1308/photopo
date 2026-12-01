/**
 * 화면 특정 지점 뒤 콘텐츠의 밝기를 추정하는 유틸.
 * 탭바 아이콘처럼 떠 있는 요소가 iOS처럼 배경 밝기에 따라
 * 색을 바꿀 수 있도록 쓴다.
 */

/** 이미지 URL → 평균 밝기(0~1) 캐시. 로딩 중이면 'pending'. */
const imageCache = new Map<string, number | 'pending'>();

/** 이미지 밝기 계산이 끝났을 때 다시 샘플링하도록 알리는 콜백 */
let onImageResolved: (() => void) | null = null;

export function setLuminanceListener(callback: (() => void) | null) {
  onImageResolved = callback;
}

function resolveImage(src: string, value: number) {
  imageCache.set(src, value);
  onImageResolved?.();
}

/** 이미지 전체의 평균 밝기를 구한다 (비동기, 캐시됨) */
function imageLuminance(src: string): number | undefined {
  const cached = imageCache.get(src);
  if (cached === 'pending') return undefined;
  if (cached !== undefined) return cached;

  imageCache.set(src, 'pending');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const size = 8;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error();
      ctx.drawImage(img, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      }
      resolveImage(src, sum / (data.length / 4));
    } catch {
      // CORS 등으로 픽셀을 읽지 못하면 밝다고 가정
      resolveImage(src, 0.7);
    }
  };
  img.onerror = () => resolveImage(src, 0.7);
  img.src = src;
  return undefined;
}

function colorLuminance(color: string): { luminance: number; alpha: number } | null {
  const match = color.match(/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)/);
  if (!match) return null;
  const [, r, g, b, a] = match;
  return {
    luminance: (0.2126 * Number(r) + 0.7152 * Number(g) + 0.0722 * Number(b)) / 255,
    alpha: a === undefined ? 1 : Number(a),
  };
}

/**
 * (x, y) 지점 뒤 콘텐츠가 어두운지 판단한다.
 * `exclude` 요소(떠 있는 UI 자신)는 무시한다.
 */
export function isDarkBehind(x: number, y: number, exclude: Element): boolean {
  const elements = document.elementsFromPoint(x, y).filter((el) => !exclude.contains(el));

  for (const el of elements) {
    if (el instanceof HTMLImageElement && el.src) {
      const value = imageLuminance(el.src);
      if (value !== undefined) return value < 0.45;
      return false;
    }
    if (el instanceof SVGElement) {
      const href = el.closest('svg')?.querySelector('image')?.getAttribute('href');
      if (href) {
        const value = imageLuminance(href);
        if (value !== undefined) return value < 0.45;
        return false;
      }
      continue;
    }
    const parsed = colorLuminance(getComputedStyle(el).backgroundColor);
    if (parsed && parsed.alpha > 0.4) return parsed.luminance < 0.45;
  }
  return false;
}
