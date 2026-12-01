import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';

/** 입력칸과 키보드 사이에 남길 여백 */
const GAP = 16;
/** 이만큼 아래로 쓸어내리면 키보드를 내린다 */
const DISMISS_DRAG = 44;

/** 지금 글을 쓰고 있는 입력칸 */
function focusedField(): HTMLElement | null {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return null;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || el.isContentEditable ? el : null;
}

/** 입력칸이 들어 있는 바텀시트 (있으면 시트만 올린다) */
function liftTarget(field: HTMLElement): HTMLElement {
  return (field.closest('.bottom-sheet__panel') as HTMLElement) ?? document.getElementById('root')!;
}

/**
 * 키보드가 올라오면 화면 전체가 아니라,
 * 지금 쓰고 있는 입력칸이 가려지는 만큼만 위로 올린다.
 */
export function useKeyboardInset() {
  // 아래로 쓸어내리면 키보드가 내려간다
  useEffect(() => {
    let startY: number | null = null;

    const onStart = (e: TouchEvent) => {
      startY = focusedField() && e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      if (startY === null || e.touches.length !== 1) return;
      if (e.touches[0].clientY - startY < DISMISS_DRAG) return;
      startY = null;
      focusedField()?.blur();
    };
    const onEnd = () => {
      startY = null;
    };

    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('touchend', onEnd, { passive: true });
    document.addEventListener('touchcancel', onEnd, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let lifted: HTMLElement | null = null;

    const reset = () => {
      if (lifted) {
        lifted.style.transition = 'transform 0.24s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
        lifted.style.transform = '';
        lifted = null;
      }
      document.documentElement.classList.remove('keyboard-open');
    };

    const show = (height: number) => {
      document.documentElement.classList.add('keyboard-open');
      const field = focusedField();
      if (!field) return;

      const target = liftTarget(field);
      const bottom = field.getBoundingClientRect().bottom;
      const limit = window.innerHeight - height - GAP;
      const overlap = bottom - limit;

      if (overlap <= 0) {
        // 이미 키보드 위에 있으면 그대로 둔다
        if (lifted) reset();
        return;
      }
      lifted = target;
      target.style.transition = 'transform 0.24s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
      target.style.transform = `translateY(${-Math.round(overlap)}px)`;
    };

    const showHandle = Keyboard.addListener('keyboardWillShow', (info) =>
      show(info.keyboardHeight),
    );
    const hideHandle = Keyboard.addListener('keyboardWillHide', reset);

    return () => {
      showHandle.then((h) => h.remove());
      hideHandle.then((h) => h.remove());
      reset();
    };
  }, []);
}
