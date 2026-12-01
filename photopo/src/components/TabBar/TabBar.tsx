import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Images, Album, Camera, NotebookPen, UserRound } from 'lucide-react';
import { isDarkBehind, setLuminanceListener } from '@/utils/luminance';
import './TabBar.scss';

/** 가운데가 볼록 솟은 Nav Blob 모양 (Pencil TabBar, viewBox 0 0 358 74) */
const BLOB_PATH =
  'M31 12l117.02 0a9 9 0 0 0 6.06-2.35 37 37 0 0 1 49.84 0 9 9 0 0 0 6.06 2.35l117.02 0a31 31 0 0 1 31 31 31 31 0 0 1-31 31l-296 0a31 31 0 0 1-31-31 31 31 0 0 1 31-31z';

/** 5개 슬롯: 가운데는 카메라 FAB 자리 (null) */
const TABS = [
  { to: '/gallery', label: '사진첩', Icon: Images },
  { to: '/albums', label: '앨범', Icon: Album },
  null,
  { to: '/diary', label: '일기', Icon: NotebookPen },
  { to: '/profile', label: '프로필', Icon: UserRound },
];

/** 플로팅 blob 형태의 공용 하단 탭바 + 중앙 카메라 FAB (Pencil TabBar 컴포넌트) */
function TabBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const [darkTabs, setDarkTabs] = useState<boolean[]>([]);

  const activeIndex = TABS.findIndex(
    (tab) => tab && (pathname === tab.to || pathname.startsWith(`${tab.to}/`)),
  );
  // 우표 찍기(모양 고르기·카메라 촬영) 화면에서는 아래로 내려가 숨는다
  const hidden = pathname === '/camera' || pathname === '/camera/shoot';

  // 각 탭 아이콘 뒤 콘텐츠 밝기를 샘플링해 어두우면 흰색으로 전환 (iOS 스타일)
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const nav = navRef.current;
      if (!nav) return;
      const items = nav.querySelectorAll<HTMLElement>('[data-tab-index]');
      const next: boolean[] = [];
      items.forEach((el) => {
        const rect = el.getBoundingClientRect();
        next[Number(el.dataset.tabIndex)] = isDarkBehind(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          nav,
        );
      });
      setDarkTabs((prev) =>
        prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next,
      );
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    // 페이지가 좌우로 슬라이드하는 동안에는 뒤 배경이 계속 바뀌므로
    // 전환이 끝날 때까지 매 프레임 다시 샘플링한다
    let loopRaf = 0;
    const start = performance.now();
    const followTransition = () => {
      update();
      loopRaf =
        performance.now() - start < 700 ? requestAnimationFrame(followTransition) : 0;
    };
    loopRaf = requestAnimationFrame(followTransition);

    setLuminanceListener(schedule);
    document.addEventListener('scroll', schedule, true);
    document.addEventListener('animationend', schedule, true);
    document.addEventListener('transitionend', schedule, true);
    window.addEventListener('resize', schedule);
    return () => {
      setLuminanceListener(null);
      document.removeEventListener('scroll', schedule, true);
      document.removeEventListener('animationend', schedule, true);
      document.removeEventListener('transitionend', schedule, true);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
      if (loopRaf) cancelAnimationFrame(loopRaf);
    };
  }, [pathname]);

  return (
    <nav ref={navRef} className={`tab-bar${hidden ? ' tab-bar--hidden' : ''}`}>
      <span className="tab-bar__blob-blur" aria-hidden="true" />
      <svg
        className="tab-bar__blob"
        width={358}
        height={74}
        viewBox="0 0 358 74"
        role="presentation"
      >
        <defs>
          <linearGradient id="tab-bar-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.72} />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity={0.38} />
          </linearGradient>
        </defs>
        <path d={BLOB_PATH} fill="url(#tab-bar-glass)" stroke="#FFFFFFC2" strokeWidth={1.5} />
      </svg>

      {activeIndex >= 0 && (
        <span
          className="tab-bar__indicator"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        />
      )}

      {TABS.map((tab, index) =>
        tab ? (
          <NavLink
            key={tab.to}
            to={tab.to}
            data-tab-index={index}
            className={({ isActive }) =>
              `tab-bar__tab${isActive ? ' tab-bar__tab--active' : ''}${darkTabs[index] ? ' tab-bar__tab--on-dark' : ''}`
            }
          >
            <tab.Icon className="tab-bar__icon" size={21} />
            <span className="tab-bar__label">{tab.label}</span>
          </NavLink>
        ) : (
          <span key={index} className="tab-bar__slot" aria-hidden="true" />
        ),
      )}

      <button
        type="button"
        className="tab-bar__fab"
        aria-label="우표 찍기"
        onClick={() => navigate('/camera/shoot')}
      >
        <Camera size={25} />
      </button>
    </nav>
  );
}

export default TabBar;
