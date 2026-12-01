import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, type Location } from 'react-router-dom';
import SplashPage from '@/pages/SplashPage';
import OnboardingPage from '@/pages/OnboardingPage';
import LoginPage from '@/pages/LoginPage';
import SignupPage from '@/pages/SignupPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import CameraPage from '@/pages/CameraPage';
import ShapePickPage from '@/pages/ShapePickPage';
import StampPreviewPage from '@/pages/StampPreviewPage';
import StampSavedPage from '@/pages/StampSavedPage';
import GalleryPage from '@/pages/GalleryPage';
import AlbumListPage from '@/pages/AlbumListPage';
import AlbumDetailPage from '@/pages/AlbumDetailPage';
import AlbumAddStampsPage from '@/pages/AlbumAddStampsPage';
import StampDetailPage from '@/pages/StampDetailPage';
import StampMemoPage from '@/pages/StampMemoPage';
import ImportCropPage from '@/pages/ImportCropPage';
import DiaryPage from '@/pages/DiaryPage';
import DiaryPickPage from '@/pages/DiaryPickPage';
import DiaryWritePage from '@/pages/DiaryWritePage';
import DiaryReadPage from '@/pages/DiaryReadPage';
import ProfilePage from '@/pages/ProfilePage';
import SettingsPage from '@/pages/SettingsPage';
import TermsPage from '@/pages/TermsPage';
import PrivacyPage from '@/pages/PrivacyPage';
import StampDefaultsPage from '@/pages/StampDefaultsPage';
import AccountInfoPage from '@/pages/AccountInfoPage';
import TabBar from '@/components/TabBar';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { AuthProvider } from '@/store/AuthContext';
import { StampProvider } from '@/store/StampContext';
import { AlbumProvider } from '@/store/AlbumContext';
import { DiaryProvider } from '@/store/DiaryContext';
import './App.scss';

/** TabBar가 표시되는 경로 (탭 화면들) */
const TAB_BAR_PATHS = [
  /^\/gallery$/,
  /^\/camera$/,
  /^\/camera\/shoot$/,
  /^\/camera\/saved$/,
  /^\/albums(\/[^/]+)?$/,
  /^\/diary$/,
  /^\/profile$/,
];

/**
 * 전체 화면이 흐려졌다가 맑아지며 바뀌는 화면들.
 * 같은 묶음 안에서 옮겨 다닐 때는(예: 우표에서 다음 우표로) 전환하지 않는다.
 */
const BLUR_GROUPS: { pattern: RegExp; group: string }[] = [
  { pattern: /^\/signup$/, group: 'signup' },
  { pattern: /^\/camera\/preview$/, group: 'preview' },
  { pattern: /^\/stamps\/[^/]+$/, group: 'stamp' },
  { pattern: /^\/albums\/[^/]+$/, group: 'album' },
];

function blurGroup(pathname: string): string {
  return BLUR_GROUPS.find(({ pattern }) => pattern.test(pathname))?.group ?? '';
}

/** 아래에서 위로 올라왔다가 다시 내려가는 화면들 */
const SHEET_PATHS = [/^\/diary\/pick$/];

function isSheetPath(pathname: string): boolean {
  return SHEET_PATHS.some((pattern) => pattern.test(pathname));
}

/** 로그인 전 화면들 — 여기서 앱 안으로 들어갈 때도 흐려졌다 맑아진다 */
const AUTH_PATHS = [/^\/onboarding$/, /^\/login$/, /^\/signup$/, /^\/forgot-password$/];

function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.some((pattern) => pattern.test(pathname));
}

/**
 * 탭이 아니지만 오른쪽에서 밀려 들어오는 화면들.
 * 숫자는 깊이 — 깊어지면 밀려 들어오고, 얕아지면 반대로 밀려 나간다.
 */
const PUSH_DEPTHS: { pattern: RegExp; depth: number }[] = [
  { pattern: /^\/forgot-password$/, depth: 1 },
  { pattern: /^\/settings$/, depth: 1 },
  { pattern: /^\/settings\/stamp$/, depth: 2 },
  { pattern: /^\/settings\/account$/, depth: 2 },
  { pattern: /^\/terms$/, depth: 2 },
  { pattern: /^\/privacy$/, depth: 2 },
];

function pushDepth(pathname: string): number {
  return PUSH_DEPTHS.find(({ pattern }) => pattern.test(pathname))?.depth ?? 0;
}

/** 탭 순서 (TabBar와 동일) — 페이지 슬라이드 방향 계산용 */
const TAB_ORDER = ['/gallery', '/albums', '/camera', '/diary', '/profile'];

function tabIndexOf(pathname: string): number {
  return TAB_ORDER.findIndex((to) => pathname === to || pathname.startsWith(`${to}/`));
}

function AppRoutes({ location }: { location: Location }) {
  return (
    <Routes location={location}>
      <Route path="/" element={<SplashPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/camera" element={<ShapePickPage />} />
      <Route path="/camera/shoot" element={<CameraPage />} />
      <Route path="/camera/preview" element={<StampPreviewPage />} />
      <Route path="/camera/saved" element={<StampSavedPage />} />
      <Route path="/gallery" element={<GalleryPage />} />
      <Route path="/albums" element={<AlbumListPage />} />
      <Route path="/albums/:albumId" element={<AlbumDetailPage />} />
      <Route path="/albums/:albumId/add" element={<AlbumAddStampsPage />} />
      <Route path="/stamps/:stampId" element={<StampDetailPage />} />
      <Route path="/stamps/:stampId/memo" element={<StampMemoPage />} />
      <Route path="/import" element={<ImportCropPage />} />
      <Route path="/diary" element={<DiaryPage />} />
      <Route path="/diary/pick" element={<DiaryPickPage />} />
      <Route path="/diary/write" element={<DiaryWritePage />} />
      <Route path="/diary/:entryId" element={<DiaryReadPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/settings/stamp" element={<StampDefaultsPage />} />
      <Route path="/settings/account" element={<AccountInfoPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="*" element={<Navigate to="/gallery" replace />} />
    </Routes>
  );
}

type TransitionMode = 'none' | 'slide' | 'blur' | 'sheet';

interface SlideState {
  current: Location;
  /** 전환으로 사라지는 직전 페이지 */
  prev: Location | null;
  /** 1 = 오른쪽 탭으로 이동, -1 = 왼쪽 탭으로 이동 */
  dir: 1 | -1 | 0;
  mode: TransitionMode;
}

function AppContent() {
  const location = useLocation();
  // 키보드가 올라오면 쓰고 있는 입력칸만큼만 올려준다
  useKeyboardInset();

  const [slide, setSlide] = useState<SlideState>({
    current: location,
    prev: null,
    dir: 0,
    mode: 'none',
  });

  // 전환이 끝나면 이전 페이지를 걷어낸다 (애니메이션이 없는 쪽을 대비한 안전장치)
  useEffect(() => {
    if (!slide.prev) return;
    const timer = window.setTimeout(
      () => setSlide((s) => ({ ...s, prev: null, dir: 0, mode: 'none' })),
      560,
    );
    return () => window.clearTimeout(timer);
  }, [slide.prev]);

  // 렌더 중 파생 상태 갱신: 탭 화면 사이의 이동일 때만 슬라이드 전환
  if (slide.current !== location) {
    const fromPath = slide.current.pathname;
    const toPath = location.pathname;
    const from = tabIndexOf(fromPath);
    const to = tabIndexOf(toPath);

    let dir: 1 | -1 | 0 = 0;
    let mode: TransitionMode = 'none';

    // 아래에서 올라오고 아래로 내려가는 전환
    if (isSheetPath(toPath) !== isSheetPath(fromPath)) {
      mode = 'sheet';
      dir = isSheetPath(toPath) ? 1 : -1;
    } else if (blurGroup(toPath) !== blurGroup(fromPath)) {
      mode = 'blur';
    } else if (isAuthPath(fromPath) && !isAuthPath(toPath)) {
      // 로그인을 마치고 앱 안으로 들어갈 때
      mode = 'blur';
    } else if (pushDepth(toPath) !== pushDepth(fromPath)) {
      // 깊이가 깊어지면 밀려 들어오고, 얕아지면 밀려 나간다
      dir = pushDepth(toPath) > pushDepth(fromPath) ? 1 : -1;
      mode = 'slide';
    } else if (
      from >= 0 &&
      to >= 0 &&
      from !== to &&
      TAB_BAR_PATHS.some((p) => p.test(toPath))
    ) {
      dir = to > from ? 1 : -1;
      mode = 'slide';
    }

    setSlide({
      current: location,
      prev: mode === 'none' ? null : slide.current,
      dir,
      mode,
    });
    return null;
  }

  const showTabBar = TAB_BAR_PATHS.some((pattern) => pattern.test(location.pathname));
  const direction = slide.dir === 1 ? 'right' : 'left';
  const outClass =
    slide.mode === 'sheet'
      ? slide.dir === 1
        ? 'page-sheet page-sheet--under'
        : 'page-sheet page-sheet--out'
      : slide.mode === 'blur'
        ? 'page-blur page-blur--out'
        : `page-slide page-slide--out-${direction}`;
  const inClass =
    slide.mode === 'sheet'
      ? slide.dir === 1
        ? 'page-sheet page-sheet--in'
        : 'page-sheet page-sheet--under'
      : slide.mode === 'blur'
        ? 'page-blur page-blur--in'
        : `page-slide page-slide--in-${direction}`;

  return (
    <>
      <div className="page-viewport">
        {slide.prev && (
          <div key={slide.prev.key} className={outClass}>
            <AppRoutes location={slide.prev} />
          </div>
        )}
        <div
          key={slide.current.key}
          className={slide.prev ? inClass : undefined}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && slide.prev) {
              setSlide((s) => ({ ...s, prev: null, dir: 0, mode: 'none' }));
            }
          }}
        >
          <AppRoutes location={slide.current} />
        </div>
      </div>
      {showTabBar && <TabBar />}
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <StampProvider>
      <AlbumProvider>
        <DiaryProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </DiaryProvider>
      </AlbumProvider>
      </StampProvider>
    </AuthProvider>
  );
}

export default App;
