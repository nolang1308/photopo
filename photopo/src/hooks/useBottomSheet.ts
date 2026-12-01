import { useCallback, useRef, useState } from 'react';
import type { AnimationEvent, TouchEvent } from 'react';

/** 시트가 아래로 사라지는 애니메이션 시간 */
const CLOSE_DURATION = 280;
/** 이 이상 끌어내리면 닫는다 */
const DRAG_THRESHOLD = 110;

/**
 * 아래에서 올라오고, 딤 탭·아래로 끌기로 닫히는 바텀시트 동작을 제공한다.
 * `onClosed`는 닫힘 애니메이션이 끝난 뒤 호출된다(보통 시트를 언마운트).
 */
export function useBottomSheet(onClosed: () => void) {
  const [closing, setClosing] = useState(false);
  const [entered, setEntered] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef(0);

  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    setDragging(false);
    // 현재 위치에서 그대로 아래로 미끄러져 내려간다
    setDragY(window.innerHeight);
    window.setTimeout(onClosed, CLOSE_DURATION);
  }, [closing, onClosed]);

  const rootClassName = `bottom-sheet${closing ? ' bottom-sheet--closing' : ''}`;

  const panelProps = {
    className: `bottom-sheet__panel${entered ? '' : ' bottom-sheet__panel--entering'}`,
    style: {
      transform: dragY ? `translateY(${dragY}px)` : undefined,
      transition: dragging ? 'none' : undefined,
    },
    onAnimationEnd: (e: AnimationEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) setEntered(true);
    },
  };

  /**
   * 끌어서 닫기 제스처를 붙일 영역.
   * 스크롤되는 목록과 충돌하지 않도록 손잡이·헤더 같은 곳에만 붙인다.
   */
  const dragHandleProps = {
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      dragStartRef.current = e.touches[0].clientY;
      setDragging(true);
    },
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      if (!dragging) return;
      const dy = e.touches[0].clientY - dragStartRef.current;
      if (dy > 0) setDragY(dy);
    },
    onTouchEnd: () => {
      setDragging(false);
      if (dragY > DRAG_THRESHOLD) requestClose();
      else setDragY(0);
    },
    onTouchCancel: () => {
      setDragging(false);
      setDragY(0);
    },
  };

  return { rootClassName, panelProps, dragHandleProps, requestClose };
}
