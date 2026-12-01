import { stampPath } from '@/utils/stampPath';
import type { StampShape } from '@/types/stamp';

interface SourceRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 원본(비디오 프레임·이미지)의 지정 영역을 우표 모양으로 잘라
 * PNG dataURL로 반환한다. 톱니 프레임은 카메라 가이드와 동일한
 * stampPath 규칙을 사용한다.
 */
export function cropRegionToStamp(
  source: CanvasImageSource,
  srcRect: SourceRect,
  shape: StampShape,
  options?: {
    mirrored?: boolean;
    filter?: string;
    edgeRadiusScale?: number;
  },
): string {
  const scale = shape.outputScale;
  const outWidth = Math.round(shape.guideWidth * scale);
  const outHeight = Math.round(shape.guideHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context를 생성할 수 없습니다.');
  ctx.imageSmoothingQuality = 'high';

  const edgeRadiusScale = options?.edgeRadiusScale ?? 1;
  if (edgeRadiusScale > 0) {
    const clip = new Path2D(
      stampPath(
        outWidth,
        outHeight,
        shape.teethX,
        shape.teethY,
        shape.toothRadius * scale * edgeRadiusScale,
      ),
    );
    ctx.clip(clip);
  }

  if (options?.filter) ctx.filter = options.filter;
  if (options?.mirrored) {
    ctx.translate(outWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(
    source,
    srcRect.x,
    srcRect.y,
    srcRect.width,
    srcRect.height,
    0,
    0,
    outWidth,
    outHeight,
  );

  return canvas.toDataURL('image/png');
}
