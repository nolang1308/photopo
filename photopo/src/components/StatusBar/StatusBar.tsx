import './StatusBar.scss';

/**
 * 상단 상태 표시줄 영역.
 * 기기의 실제 상태바 높이(env(safe-area-inset-top))만큼 공간을 확보하고,
 * 그 위에 고정 블러 레이어를 깔아 콘텐츠와의 경계를 부드럽게 흐린다.
 */
function StatusBar() {
  return (
    <>
      <div className="status-bar" aria-hidden="true" />
      <div className="status-bar__blur" aria-hidden="true" />
    </>
  );
}

export default StatusBar;
