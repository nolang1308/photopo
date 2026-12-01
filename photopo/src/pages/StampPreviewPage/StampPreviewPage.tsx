import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  X,
  PencilLine,
  RotateCcw,
  Archive,
  Trash2,
  Square,
  LayoutGrid,
  TriangleAlert,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import StampPhoto from '@/components/StampPhoto';
import { useStamps } from '@/store/StampContext';
import { formatKoreanDateTime } from '@/utils/formatDate';
import { findCameraShape, type StampLocation, type StampShapeKey } from '@/types/stamp';
import './StampPreviewPage.scss';

/** 촬영 데이터 없이 직접 접근했을 때 표시하는 예시 이미지 (Pencil 디자인 이미지) */
const FALLBACK_STAMP_IMAGE =
  'https://images.unsplash.com/photo-1651608595704-93dfc57e6c9e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDczNTh8&ixlib=rb-4.1.0&q=80&w=1080';

interface Shot {
  id?: string;
  imageUrl: string;
  originalUrl?: string;
  shapeKey?: StampShapeKey;
  takenAt?: string;
  location?: StampLocation;
}

interface PreviewState extends Shot {
  /** 이번 촬영에서 찍은 우표들 */
  shots?: Shot[];
}

/** 2 · 촬영 미리보기 */
function StampPreviewPage() {
  const navigate = useNavigate();
  const { addStamp } = useStamps();
  const state = (useLocation().state ?? {}) as PreviewState;
  // 한 장만 넘어온 예전 방식도 그대로 받는다
  const [shots, setShots] = useState<Shot[]>(() => {
    const list = state.shots?.length ? state.shots : state.imageUrl ? [state as Shot] : [];
    return list.map((shot, i) => ({ ...shot, id: shot.id ?? `shot-${i}` }));
  });

  const [index, setIndex] = useState(0);
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [view, setView] = useState<'single' | 'grid'>('single');
  // 나가기 · 다시 찍기 확인
  const [confirm, setConfirm] = useState<'leave' | 'retake' | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);

  const current = shots[index];
  const memo = current ? (memos[current.id ?? ''] ?? '') : '';
  const setMemo = (value: string) =>
    current && setMemos((prev) => ({ ...prev, [current.id ?? '']: value }));

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const next = Math.round(track.scrollLeft / track.clientWidth);
    setIndex((prev) => (prev === next ? prev : next));
  };

  // 하나씩 보기로 돌아오면 보고 있던 우표에 맞춰 놓는다
  useEffect(() => {
    if (view !== 'single') return;
    const track = trackRef.current;
    if (track) track.scrollLeft = track.clientWidth * index;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  /** 마음에 들지 않는 우표는 담기 전에 버린다 */
  const removeShot = (id?: string) => {
    setShots((prev) => {
      const next = prev.filter((shot) => shot.id !== id);
      if (next.length === 0) {
        navigate('/camera/shoot', { replace: true, state: { shapeKey: shape.key } });
        return prev;
      }
      setIndex((i) => Math.min(i, next.length - 1));
      return next;
    });
  };

  const shape = findCameraShape(current?.shapeKey);
  const takenAtText = useMemo(
    () => formatKoreanDateTime(current?.takenAt ? new Date(current.takenAt) : new Date()),
    [current?.takenAt],
  );

  // 이번에 찍은 우표를 모두 담는다
  const handleKeep = async () => {
    for (const shot of shots) {
      await addStamp({
        imageUrl: shot.imageUrl,
        originalUrl: shot.originalUrl,
        source: 'camera',
        shape: findCameraShape(shot.shapeKey).key,
        memo: memos[shot.id ?? '']?.trim() || undefined,
        location: shot.location,
      });
    }
    navigate('/camera/saved', {
      replace: true,
      state: {
        imageUrl: shots[0]?.imageUrl,
        shapeKey: shape.key,
        count: shots.length,
      },
    });
  };

  return (
    <div className="stamp-preview-page">
      <div className="stamp-preview-page__blob stamp-preview-page__blob--pink" />
      <div className="stamp-preview-page__blob stamp-preview-page__blob--sky" />
      <div className="stamp-preview-page__blob stamp-preview-page__blob--yellow" />

      <StatusBar />

      <div className="stamp-preview-page__top-bar">
        <button
          type="button"
          className="stamp-preview-page__close"
          aria-label="닫기"
          onClick={() => (shots.length > 0 ? setConfirm('leave') : navigate('/gallery'))}
        >
          <X size={20} />
        </button>
        <h1 className="stamp-preview-page__title">
          {shots.length > 1 ? `방금 찍은 우표 ${shots.length}장` : '방금 찍은 우표'}
        </h1>
        <span className="stamp-preview-page__top-spacer" />
      </div>

      {shots.length > 1 && (
        <div className="stamp-preview-page__view-toggle">
          <span
            className="stamp-preview-page__view-thumb"
            style={{ transform: `translateX(${view === 'grid' ? '100%' : '0%'})` }}
            aria-hidden="true"
          />
          <button
            type="button"
            className={`stamp-preview-page__view-button${view === 'single' ? ' stamp-preview-page__view-button--on' : ''}`}
            onClick={() => setView('single')}
          >
            <Square size={14} />
            <span>하나씩 보기</span>
          </button>
          <button
            type="button"
            className={`stamp-preview-page__view-button${view === 'grid' ? ' stamp-preview-page__view-button--on' : ''}`}
            onClick={() => setView('grid')}
          >
            <LayoutGrid size={14} />
            <span>여러 개로 보기</span>
          </button>
        </div>
      )}

      <div className="stamp-preview-page__body">
        <div key={view} className="stamp-preview-page__stage">
        {view === 'grid' ? (
          <div className="stamp-preview-page__grid">
            {shots.map((shot, i) => (
              <div
                key={shot.id}
                className={`stamp-preview-page__cell${i === index ? ' stamp-preview-page__cell--on' : ''}`}
              >
                <button
                  type="button"
                  className="stamp-preview-page__cell-button"
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                >
                  <img src={shot.imageUrl} alt={`우표 ${i + 1}`} />
                </button>
                <button
                  type="button"
                  className="stamp-preview-page__cell-remove"
                  aria-label={`${i + 1}번째 우표 삭제`}
                  onClick={() => removeShot(shot.id)}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        ) : shots.length > 0 ? (
          <div
            className="stamp-preview-page__track"
            ref={trackRef}
            onScroll={handleScroll}
          >
            {shots.map((shot, i) => {
              const shotShape = findCameraShape(shot.shapeKey);
              const scale = Math.min(
                300 / shotShape.guide.width,
                356 / shotShape.guide.height,
              );
              return (
                <div key={shot.id} className="stamp-preview-page__slide">
                  <div className="stamp-preview-page__card">
                    <img
                      className="stamp-preview-page__stamp"
                      style={{
                        width: Math.round(shotShape.guide.width * scale),
                        height: Math.round(shotShape.guide.height * scale),
                      }}
                      src={shot.imageUrl}
                      alt={`방금 찍은 우표 ${i + 1}`}
                      draggable={false}
                    />
                    <button
                      type="button"
                      className="stamp-preview-page__card-delete"
                      aria-label="이 우표 삭제"
                      onClick={() => removeShot(shot.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <StampPhoto
            className="stamp-preview-page__stamp"
            width={300}
            height={356}
            teethX={9}
            teethY={9}
            toothRadius={9.33}
            src={FALLBACK_STAMP_IMAGE}
            alt="방금 찍은 우표"
          />
        )}
        </div>

        {view === 'single' && shots.length > 1 && (
          <div className="stamp-preview-page__dots">
            {shots.map((_, i) => (
              <span
                key={i}
                className={`stamp-preview-page__dot${i === index ? ' stamp-preview-page__dot--on' : ''}`}
              />
            ))}
          </div>
        )}

        {view === 'single' && (
        <div className="stamp-preview-page__info">
          <p className="stamp-preview-page__shape-label">{shape.label} 우표로 잘렸어요</p>
          <p className="stamp-preview-page__time">{takenAtText}</p>
        </div>
        )}

        <label className="stamp-preview-page__memo">
          <PencilLine size={17} />
          <input
            className="stamp-preview-page__memo-input"
            type="text"
            placeholder={
              shots.length > 1
                ? `${index + 1}번째 우표에 한 줄 메모`
                : '한 줄 메모를 남겨 보세요'
            }
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        </label>
      </div>

      {confirm && (
        <div className="stamp-preview-page__dialog">
          <div
            className="stamp-preview-page__dialog-dim"
            onClick={() => setConfirm(null)}
          />
          <div
            className="stamp-preview-page__dialog-panel"
            role="dialog"
            aria-label={confirm === 'leave' ? '나가기' : '다시 찍기'}
          >
            <span className="stamp-preview-page__dialog-icon">
              {confirm === 'leave' ? <TriangleAlert size={26} /> : <RotateCcw size={26} />}
            </span>

            {confirm === 'leave' ? (
              <>
                <p className="stamp-preview-page__dialog-title">나가시겠어요?</p>
                <p className="stamp-preview-page__dialog-desc">
                  지금 나가면 방금 찍은 우표 {shots.length}장이
                  <br />
                  저장되지 않고 모두 사라져요.
                </p>
                <div className="stamp-preview-page__dialog-buttons">
                  <button
                    type="button"
                    className="stamp-preview-page__dialog-primary"
                    onClick={() => setConfirm(null)}
                  >
                    계속 볼래요
                  </button>
                  <button
                    type="button"
                    className="stamp-preview-page__dialog-danger"
                    onClick={() => navigate('/gallery')}
                  >
                    나가기
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="stamp-preview-page__dialog-title">다시 찍을까요?</p>
                <p className="stamp-preview-page__dialog-desc">
                  지금까지 찍은 우표 {shots.length}장을
                  <br />
                  그대로 두고 이어서 찍을 수 있어요.
                </p>
                <div className="stamp-preview-page__dialog-buttons">
                  <button
                    type="button"
                    className="stamp-preview-page__dialog-primary"
                    onClick={() =>
                      navigate('/camera/shoot', {
                        replace: true,
                        state: { shapeKey: shape.key, shots },
                      })
                    }
                  >
                    유지한 채 돌아가기
                  </button>
                  <button
                    type="button"
                    className="stamp-preview-page__dialog-danger"
                    onClick={() =>
                      navigate('/camera/shoot', {
                        replace: true,
                        state: { shapeKey: shape.key },
                      })
                    }
                  >
                    모두 지우고 다시 찍기
                  </button>
                  <button
                    type="button"
                    className="stamp-preview-page__dialog-cancel"
                    onClick={() => setConfirm(null)}
                  >
                    취소
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="stamp-preview-page__actions">
        <button
          type="button"
          className="stamp-preview-page__retake"
          onClick={() => setConfirm('retake')}
        >
          <RotateCcw size={18} />
          <span>다시 찍기</span>
        </button>
        <button type="button" className="stamp-preview-page__keep" onClick={handleKeep}>
          <Archive size={19} />
          <span>
            {shots.length > 1 ? `${shots.length}장 모두 보관하기` : '포토포에 보관하기'}
          </span>
        </button>
      </div>
    </div>
  );
}

export default StampPreviewPage;
