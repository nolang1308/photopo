import { useEffect, useRef, useState, type RefObject } from 'react';

interface Options {
  min: number;
  max: number;
  initial: number;
}

/**
 * 두 손가락으로 벌리면 크게(열 수 감소), 오므리면 촘촘하게(열 수 증가).
 * 사진 앱과 같은 방식으로 바둑판 크기를 바꾼다.
 */
export function usePinchColumns(
  targetRef: RefObject<HTMLElement | null>,
  { min, max, initial }: Options,
) {
  const [columns, setColumns] = useState(initial);
  const pinchDistRef = useRef<number | null>(null);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const distance = (touches: TouchList) =>
      Math.hypot(
        touches[0].clientX - touches[1].clientX,
        touches[0].clientY - touches[1].clientY,
      );

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) pinchDistRef.current = distance(e.touches);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length < 2 || pinchDistRef.current === null) return;
      e.preventDefault();
      const ratio = distance(e.touches) / pinchDistRef.current;
      if (ratio > 1.25) {
        setColumns((c) => Math.max(min, c - 1));
        pinchDistRef.current = distance(e.touches);
      } else if (ratio < 0.8) {
        setColumns((c) => Math.min(max, c + 1));
        pinchDistRef.current = distance(e.touches);
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinchDistRef.current = null;
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [targetRef, min, max]);

  return columns;
}
