import { stampPath } from '@/utils/stampPath';

interface StampShapeIconProps {
  size?: number;
  strokeWidth?: number;
}

/** 톱니 테두리 우표 모양 아이콘 (currentColor 사용) */
function StampShapeIcon({ size = 20, strokeWidth = 1.5 }: StampShapeIconProps) {
  // 세로형 우표(16×19): 잘고 얕은 물결 톱니 외곽 + 안쪽에 해와 산 풍경
  const outline = stampPath(16, 19, 4, 4, 1.3);

  return (
    <svg
      width={size}
      height={size}
      viewBox="-1.5 -0.25 19 19.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="presentation"
      overflow="visible"
      style={{ transform: 'rotate(-7deg)' }}
    >
      <path d={outline} strokeWidth={1.2} />
      <circle cx={10.6} cy={6.9} r={1.35} />
      <path d="M3.6 13.6l3-3.7 2.3 2.5 1.8-2 2.7 3.2" />
    </svg>
  );
}

export default StampShapeIcon;
