import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import StatusBar from '@/components/StatusBar';
import { useAuth } from '@/store/AuthContext';
import { auth } from '@/firebase';
import './SplashPage.scss';

/** 브랜드 우표 (앱 아이콘과 같은 그림) */
const BRAND_STAMP_IMAGE = '/brand-stamp.png';

/** 1 · 스플래시 */
function SplashPage() {
  const navigate = useNavigate();
  const { ready, user } = useAuth();

  const movedRef = useRef(false);

  const leave = (signedIn: boolean) => {
    if (movedRef.current) return;
    movedRef.current = true;
    navigate(signedIn ? '/gallery' : '/onboarding', { replace: true });
  };

  // 로그인 상태 확인이 끝나면 사진첩으로, 아니면 온보딩으로 보낸다
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => leave(!!user), 2200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);

  // 확인이 아예 오지 않아도 스플래시에 갇히지 않게 한다
  useEffect(() => {
    const timer = window.setTimeout(() => leave(!!auth.currentUser), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="splash-page">
      <div className="splash-page__blob splash-page__blob--pink" />
      <div className="splash-page__blob splash-page__blob--sky" />
      <div className="splash-page__blob splash-page__blob--yellow" />

      <StatusBar />

      <div className="splash-page__body">
        <img
          className="splash-page__stamp"
          src={BRAND_STAMP_IMAGE}
          alt="포토포 브랜드 우표"
        />
        <div className="splash-page__brand">
          <h1 className="splash-page__title">포토포</h1>
          <p className="splash-page__tagline">오늘의 순간을 우표로 붙여두는 곳</p>
        </div>
      </div>

      <div className="splash-page__footer">
        <div className="splash-page__dots">
          <span className="splash-page__dot splash-page__dot--pink" />
          <span className="splash-page__dot splash-page__dot--sky" />
          <span className="splash-page__dot splash-page__dot--yellow" />
        </div>
        <p className="splash-page__loading">포토포를 여는 중이에요</p>
      </div>
    </div>
  );
}

export default SplashPage;
