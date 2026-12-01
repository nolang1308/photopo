import { useEffect, useLayoutEffect, type RefObject } from 'react';

/** 화면별로 마지막에 보고 있던 위치 (앱을 켜 둔 동안만 유지) */
const positions = new Map<string, number>();

/**
 * 화면을 떠났다가 돌아왔을 때 보고 있던 자리로 되돌린다.
 * 스크롤할 때마다 위치를 기억해 두므로 어떤 경로로 나가도 남는다.
 */
export function useScrollMemory(key: string, ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    const saved = positions.get(key);
    if (el && saved) el.scrollTop = saved;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => positions.set(key, el.scrollTop);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      positions.set(key, el.scrollTop);
      el.removeEventListener('scroll', onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
