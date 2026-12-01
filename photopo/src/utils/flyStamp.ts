/**
 * 방금 찍은 우표가 화면 한 지점에서 다른 지점으로 쏙 들어가는 애니메이션.
 * 페이지 위에 떠 있는 클론을 만들어 움직인 뒤 스스로 정리한다.
 */
export function flyStamp(src: string, from: DOMRect, to: DOMRect, duration = 460) {
  if (from.width === 0 || to.width === 0) return;

  const clone = document.createElement('img');
  clone.src = src;
  clone.className = 'stamp-fly';
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    objectFit: 'contain',
    zIndex: '60',
    pointerEvents: 'none',
    filter: 'drop-shadow(0 10px 24px #00000047)',
    transformOrigin: 'top left',
    willChange: 'transform, opacity',
  });
  document.body.appendChild(clone);

  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const scale = Math.min(to.width / from.width, to.height / from.height);
  // 목표 칸 가운데로 모이도록 남는 만큼 밀어준다
  const centerX = (to.width - from.width * scale) / 2;
  const centerY = (to.height - from.height * scale) / 2;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      clone.style.transition = `transform ${duration}ms cubic-bezier(0.34, 0.8, 0.3, 1), opacity ${duration}ms ease-in`;
      clone.style.transform = `translate(${dx + centerX}px, ${dy + centerY}px) scale(${scale})`;
      clone.style.opacity = '0.2';
    });
  });

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clone.remove();
  };
  clone.addEventListener('transitionend', finish, { once: true });
  window.setTimeout(finish, duration + 120);
}
