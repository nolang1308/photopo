import { useId } from 'react';
import { stampPath } from '@/utils/stampPath';
import './StampPhoto.scss';

interface StampPhotoProps {
  width: number;
  height: number;
  /** 가로 변 톱니 개수 */
  teethX: number;
  /** 세로 변 톱니 개수 */
  teethY: number;
  /** 톱니 반지름 */
  toothRadius: number;
  src: string;
  alt?: string;
  /** Pencil 기준 회전값 (반시계 방향 +) */
  rotation?: number;
  className?: string;
}

/** 사진을 우표 모양(가장자리 톱니)으로 잘라 보여주는 공용 컴포넌트 */
function StampPhoto({
  width,
  height,
  teethX,
  teethY,
  toothRadius,
  src,
  alt = '',
  rotation = 0,
  className,
}: StampPhotoProps) {
  const clipId = useId();
  const d = stampPath(width, height, teethX, teethY, toothRadius);

  return (
    <svg
      className={`stamp-photo${className ? ` ${className}` : ''}`}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={rotation ? { transform: `rotate(${-rotation}deg)` } : undefined}
      role={alt ? 'img' : 'presentation'}
      aria-label={alt || undefined}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={d} />
        </clipPath>
      </defs>
      <image
        href={src}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${clipId})`}
      />
    </svg>
  );
}

export default StampPhoto;
