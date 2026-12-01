import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Zap,
  Scissors,
  SwitchCamera,
  Camera,
  ArrowRight,
  TriangleAlert,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { CameraPreview } from '@capacitor-community/camera-preview';
import StatusBar from '@/components/StatusBar';
import { useStamps } from '@/store/StampContext';
import { cropRegionToStamp } from '@/utils/stampCrop';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { flyStamp } from '@/utils/flyStamp';
import { captureLocation } from '@/utils/location';
import { sourceToDataUrl } from '@/utils/imageFiles';
import { stampPath } from '@/utils/stampPath';
import { findCameraShape, type StampLocation } from '@/types/stamp';
import { DEFAULT_CAMERA_SHAPE_KEYS, loadCameraShapeKeys } from '@/store/cameraShapes';
import './CameraPage.scss';

/** 네이티브 앱에서는 카메라 프리뷰를 웹뷰 뒤 네이티브 레이어로 띄운다 */
const IS_NATIVE = Capacitor.isNativePlatform();

/** 카메라 권한이 없을 때 표시하는 예시 프리뷰 (Pencil 디자인 이미지) */
const FALLBACK_PREVIEW_IMAGE =
  'https://images.unsplash.com/photo-1745340982694-4da6f8214479?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDg5MDJ8&ixlib=rb-4.1.0&q=80&w=1080';

/** 최근 우표가 없을 때의 썸네일 이미지 (Pencil 디자인 이미지) */
const FALLBACK_RECENT_IMAGE =
  'https://images.unsplash.com/photo-1570680855105-00dabac8bc76?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDg4MjJ8&ixlib=rb-4.1.0&q=80&w=1080';

const TOOTH_SIZES = [
  { key: 'small', label: '작게', scale: 0.7 },
  { key: 'normal', label: '보통', scale: 1 },
  { key: 'large', label: '크게', scale: 1.4 },
];

/** 받침 유무에 따라 '으로'/'로' 선택 (ㄹ 받침은 '로') */
function withRo(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}로`;
  const jong = code % 28;
  return jong === 0 || jong === 8 ? `${word}로` : `${word}으로`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
    img.src = src;
  });
}

/** 이번 촬영 세션에서 찍은 우표 한 장 */
interface Shot {
  id?: string;
  imageUrl: string;
  originalUrl?: string;
  shapeKey: string;
  takenAt: string;
  location?: StampLocation;
}

/** 플래시가 번쩍이는 시간 */
const FLASH_MS = 260;
/** 찍은 우표가 왼쪽 아래로 날아가는 시간 */
const FLY_MS = 460;

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** 2 · 선택한 모양으로 촬영 */
function CameraPage() {
  const navigate = useNavigate();
  const { stamps } = useStamps();
  const state = (useLocation().state ?? {}) as { shapeKey?: string; shots?: Shot[] };
  const clipId = useId();

  const [shapeKey, setShapeKey] = useState(state.shapeKey ?? 'portrait');
  const [chipKeys, setChipKeys] = useState<string[]>(DEFAULT_CAMERA_SHAPE_KEYS);
  const [toothKey, setToothKey] = useState('normal');

  // 우표 모양 선택 페이지에서 고른 모양들을 칩으로 표시 (빈 선택이면 기본 5종)
  useEffect(() => {
    loadCameraShapeKeys().then((keys) => {
      const list = keys.length > 0 ? keys : DEFAULT_CAMERA_SHAPE_KEYS;
      setChipKeys(list);
      if (!state.shapeKey) setShapeKey(list[0] ?? 'portrait');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [flashOn, setFlashOn] = useState(false);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [cameraStatus, setCameraStatus] = useState<'starting' | 'ready' | 'failed'>('starting');
  const [capturing, setCapturing] = useState(false);
  // 찰칵 하고 번쩍이는 순간
  const [flashing, setFlashing] = useState(false);
  // 이번에 카메라를 켜고 찍은 우표들 (미리보기에서 돌아왔다면 이어서 쌓는다)
  const [shots, setShots] = useState<Shot[]>(state.shots ?? []);
  // 찍어둔 우표를 두고 나가려 할 때 확인
  const [confirmLeave, setConfirmLeave] = useState(false);
  const streamReady = cameraStatus === 'ready';

  const viewRef = useRef<HTMLDivElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fallbackRef = useRef<HTMLImageElement>(null);
  const stackRef = useRef<HTMLButtonElement>(null);

  const shape = findCameraShape(shapeKey);
  const tooth = TOOTH_SIZES.find((t) => t.key === toothKey) ?? TOOTH_SIZES[1];
  const { guide } = shape;
  const guidePathD = stampPath(
    guide.width,
    guide.height,
    guide.teethX,
    guide.teethY,
    guide.toothRadius * tooth.scale,
  );

  // 네이티브: 웹뷰를 투명하게 하고 뒤에 네이티브 카메라 프리뷰를 깐다
  useEffect(() => {
    if (!IS_NATIVE) return;

    document.documentElement.classList.add('camera-native-active');
    let cancelled = false;

    CameraPreview.start({
      position: 'rear',
      toBack: true,
      disableAudio: true,
      enableHighResolution: true,
      enableZoom: true,
      x: 0,
      y: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    })
      .then(() => {
        if (!cancelled) setCameraStatus('ready');
      })
      .catch(() => setCameraStatus('failed'));

    return () => {
      cancelled = true;
      document.documentElement.classList.remove('camera-native-active');
      CameraPreview.stop().catch(() => undefined);
    };
  }, []);

  // 네이티브: 플래시 모드 연동
  useEffect(() => {
    if (!IS_NATIVE || !streamReady) return;
    CameraPreview.setFlashMode({ flashMode: flashOn ? 'on' : 'off' }).catch(() => undefined);
  }, [flashOn, streamReady]);

  // 웹 폴백: getUserMedia 스트림
  useEffect(() => {
    if (IS_NATIVE) return;

    let stream: MediaStream | undefined;
    let cancelled = false;

    navigator.mediaDevices
      ?.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 3840 },
          height: { ideal: 2160 },
        },
      })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
        setCameraStatus('ready');
      })
      .catch(() => setCameraStatus('failed'));

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  const mirrored = streamReady && facing === 'user';

  const handleFlip = () => {
    if (IS_NATIVE) {
      CameraPreview.flip().catch(() => undefined);
    }
    setFacing((f) => (f === 'environment' ? 'user' : 'environment'));
  };

  /** 화면 가이드 영역을 원본 이미지 좌표로 역산해 우표로 잘라낸다 */
  const cropFromSource = (
    source: CanvasImageSource,
    natWidth: number,
    natHeight: number,
    isMirrored: boolean,
  ): string | null => {
    const view = viewRef.current;
    const guideEl = guideRef.current;
    if (!view || !guideEl || !natWidth || !natHeight) return null;


    const viewRect = view.getBoundingClientRect();
    const guideRect = guideEl.getBoundingClientRect();

    // object-fit: cover (aspect-fill) 매핑 역산
    const scale = Math.max(viewRect.width / natWidth, viewRect.height / natHeight);
    const offsetX = (viewRect.width - natWidth * scale) / 2;
    const offsetY = (viewRect.height - natHeight * scale) / 2;
    let srcX = (guideRect.left - viewRect.left - offsetX) / scale;
    const srcY = (guideRect.top - viewRect.top - offsetY) / scale;
    const srcWidth = guideRect.width / scale;
    const srcHeight = guideRect.height / scale;
    if (isMirrored) srcX = natWidth - srcX - srcWidth;

    // 소스 해상도가 허락하는 만큼 크게 출력해 업스케일 열화를 막는다 (최대 4배)
    const outputScale = Math.min(4, Math.max(shape.outputScale, srcWidth / guide.width));

    const shapeSpec = {
      key: shape.key,
      label: shape.label,
      guideWidth: guide.width,
      guideHeight: guide.height,
      teethX: guide.teethX,
      teethY: guide.teethY,
      toothRadius: guide.toothRadius * tooth.scale,
      outputScale,
    };
    const region = { x: srcX, y: srcY, width: srcWidth, height: srcHeight };

    return cropRegionToStamp(source, region, shapeSpec, { mirrored: isMirrored });
  };

  const handleBack = () => {
    if (shots.length > 0) {
      setConfirmLeave(true);
      return;
    }
    navigate('/gallery');
  };

  const goNext = () => {
    if (shots.length === 0) return;
    navigate('/camera/preview', { state: { shots } });
  };

  const handleShutter = async () => {
    if (capturing) return;
    setCapturing(true);
    // 셔터를 누른 순간의 촉각 피드백
    if (IS_NATIVE) Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    try {
      let imageUrl: string | null = null;
      // 원본은 잘리기 전 촬영 사진 전체를 그대로 보관한다
      let originalUrl: string | undefined;

      if (IS_NATIVE && streamReady) {
        // 네이티브 정지사진 캡처 (고해상도 + 사진 파이프라인)
        // 전면 카메라도 플러그인이 프리뷰(거울상)와 같은 방향으로 반환하므로
        // 추가 미러 보정 없이 그대로 잘라낸다
        const result = await CameraPreview.capture({ quality: 92 });
        originalUrl = `data:image/jpeg;base64,${result.value}`;
        const img = await loadImage(originalUrl);
        imageUrl = cropFromSource(img, img.naturalWidth, img.naturalHeight, false);
      } else {
        const source = streamReady ? videoRef.current : fallbackRef.current;
        if (!source) return;
        const natWidth = streamReady
          ? (source as HTMLVideoElement).videoWidth
          : (source as HTMLImageElement).naturalWidth;
        const natHeight = streamReady
          ? (source as HTMLVideoElement).videoHeight
          : (source as HTMLImageElement).naturalHeight;
        imageUrl = cropFromSource(source, natWidth, natHeight, mirrored);
        originalUrl = sourceToDataUrl(source, natWidth, natHeight, { mirrored });
      }

      if (imageUrl) {
        // 찰칵 하고 번쩍인 뒤, 찍은 우표가 왼쪽 아래로 쏙 들어간다
        setFlashing(true);
        window.setTimeout(() => setFlashing(false), FLASH_MS);

        const from = guideRef.current?.getBoundingClientRect();
        const to = stackRef.current?.getBoundingClientRect();
        if (from && to) flyStamp(imageUrl, from, to, FLY_MS);

        const shot: Shot = {
          imageUrl,
          originalUrl,
          shapeKey: shape.key,
          takenAt: new Date().toISOString(),
          location: await captureLocation(),
        };
        // 우표가 도착하는 순간 왼쪽 아래 더미가 늘어난다
        await wait(FLY_MS - 80);
        setShots((prev) => [...prev, shot]);
      }
    } catch {
      // 캡처 실패 시 조용히 무시
    } finally {
      setFlashing(false);
      setCapturing(false);
    }
  };

  return (
    <div className={`camera-page${IS_NATIVE ? ' camera-page--native' : ''}`} ref={viewRef}>
      {!IS_NATIVE && (
        <>
          <video
            ref={videoRef}
            className={`camera-page__preview${mirrored ? ' camera-page__preview--mirrored' : ''}`}
            autoPlay
            playsInline
            muted
            hidden={!streamReady}
          />
          {cameraStatus === 'failed' && (
            <img
              ref={fallbackRef}
              className="camera-page__preview"
              src={FALLBACK_PREVIEW_IMAGE}
              crossOrigin="anonymous"
              alt=""
            />
          )}
        </>
      )}
      <span className="camera-page__dim" />
      <span className="camera-page__scrim camera-page__scrim--top" />
      <span className="camera-page__scrim camera-page__scrim--bottom" />

      <div
        className={`camera-page__boot${cameraStatus !== 'starting' ? ' camera-page__boot--hidden' : ''}`}
        aria-hidden={cameraStatus !== 'starting'}
      >
        <span className="camera-page__boot-icon">
          <Camera size={30} />
        </span>
        <span className="camera-page__boot-label">카메라를 켜는 중</span>
      </div>

      <StatusBar />

      <div className="camera-page__top-bar">
        <div className="camera-page__top-actions">
          <button
            type="button"
            className="camera-page__round-button"
            aria-label="뒤로 가기"
            onClick={handleBack}
          >
            <ChevronLeft size={19} />
          </button>
          <button
            type="button"
            className={`camera-page__round-button${flashOn ? ' camera-page__round-button--flash-on' : ''}`}
            aria-label={flashOn ? '플래시 끄기' : '플래시 켜기'}
            onClick={() => setFlashOn((v) => !v)}
          >
            <Zap size={17} />
          </button>
        </div>

        <div className="camera-page__title-group">
          <h1 className="camera-page__title">{withRo(shape.label)} 찍는 중</h1>
          {shots.length > 0 && (
            <span className="camera-page__count">이번에 {shots.length}장 찍었어요</span>
          )}
        </div>

        <div className="camera-page__top-actions camera-page__top-actions--end">
          <button
            type="button"
            className="camera-page__round-button"
            aria-label="전후면 전환"
            onClick={handleFlip}
          >
            <SwitchCamera size={17} />
          </button>
        </div>
      </div>

      <div className="camera-page__view">
        <div
          className="camera-page__guide"
          ref={guideRef}
          style={{ width: guide.width, height: guide.height }}
        >
          <svg
            className="camera-page__perforation"
            viewBox={`0 0 ${guide.width} ${guide.height}`}
            role="presentation"
          >
            <path d={guidePathD} fill="#FFFFFF1A" stroke="#FFFFFF" strokeWidth={2.5} />
          </svg>
        </div>

        <div className="camera-page__hint">
          <Scissors size={14} />
          <span>이 톱니 선을 따라 잘려요</span>
        </div>
      </div>

      {flashing && <span className="camera-page__flash" aria-hidden="true" />}

      <div className="camera-page__controls">
        <div className="camera-page__chips">
          {chipKeys.map((key) => {
            const s = findCameraShape(key);
            return (
              <button
                key={s.key}
                type="button"
                className={`camera-page__chip${s.key === shapeKey ? ' camera-page__chip--active' : ''}`}
                onClick={() => setShapeKey(s.key)}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="camera-page__tooth-row">
          <span className="camera-page__tooth-label">톱니 굵기</span>
          <div className="camera-page__segmented">
            {TOOTH_SIZES.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`camera-page__segment${t.key === toothKey ? ' camera-page__segment--active' : ''}`}
                onClick={() => setToothKey(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {confirmLeave && (
        <div className="camera-page__dialog">
          <div
            className="camera-page__dialog-dim"
            onClick={() => setConfirmLeave(false)}
          />
          <div className="camera-page__dialog-panel" role="dialog" aria-label="촬영 나가기">
            <span className="camera-page__dialog-icon">
              <TriangleAlert size={26} />
            </span>
            <p className="camera-page__dialog-title">뒤로 돌아가시겠어요?</p>
            <p className="camera-page__dialog-desc">
              지금 나가면 방금 찍은 우표 {shots.length}장이
              <br />
              저장되지 않고 모두 사라져요.
            </p>
            <div className="camera-page__dialog-buttons">
              <button
                type="button"
                className="camera-page__dialog-keep"
                onClick={() => setConfirmLeave(false)}
              >
                계속 찍을래요
              </button>
              <button
                type="button"
                className="camera-page__dialog-leave"
                onClick={() => navigate('/gallery')}
              >
                나가기
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="camera-page__shutter-row">
        <button
          type="button"
          ref={stackRef}
          className={`camera-page__stack${shots.length > 0 ? ' camera-page__stack--filled' : ''}`}
          aria-label={shots.length > 0 ? `이번에 찍은 우표 ${shots.length}장 보기` : '최근 우표'}
          disabled={shots.length === 0}
          onClick={goNext}
        >
          {shots.length > 0 ? (
            <img
              className="camera-page__recent-img"
              src={shots[shots.length - 1].imageUrl}
              alt=""
            />
          ) : stamps[0] ? (
            <img className="camera-page__recent-img" src={stamps[0].imageUrl} alt="" />
          ) : (
            <svg
              className="camera-page__recent-svg"
              width={44}
              height={54}
              viewBox="0 0 44 54"
              role="presentation"
            >
              <defs>
                <clipPath id={clipId}>
                  <path d={stampPath(44, 54, 3, 3, 4.11)} />
                </clipPath>
              </defs>
              <image
                href={FALLBACK_RECENT_IMAGE}
                width={44}
                height={54}
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${clipId})`}
              />
            </svg>
          )}
          {shots.length > 0 && (
            <span className="camera-page__stack-count">{shots.length}</span>
          )}
        </button>

        <button
          type="button"
          className="camera-page__shutter"
          aria-label="촬영"
          disabled={capturing}
          onClick={handleShutter}
        >
          <span className="camera-page__shutter-inner" />
        </button>

        <button
          type="button"
          className={`camera-page__next${shots.length > 0 ? ' camera-page__next--on' : ''}`}
          disabled={shots.length === 0}
          onClick={goNext}
        >
          <span>다음으로</span>
          <ArrowRight size={16} />
        </button>
      </div>

    </div>
  );
}

export default CameraPage;
