import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Trash2,
  CalendarDays,
  MapPin,
  Heart,
  Share2,
  PenLine,
  RotateCw,
  Album,
  Plus,
  Download,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import StampPhoto from '@/components/StampPhoto';
import DeleteStampDialog from '@/components/DeleteStampDialog';
import AlbumPickerSheet from '@/components/AlbumPickerSheet';
import SaveStampSheet from '@/components/SaveStampSheet';
import type { SaveKind, SaveResult } from '@/components/SaveStampSheet';
import { useStamps } from '@/store/StampContext';
import { stampSpec } from '@/utils/stampSpecs';
import { stampMaskUrl } from '@/utils/stampPath';
import { findCameraShape } from '@/types/stamp';
import { useAlbums } from '@/store/AlbumContext';
import { formatKoreanDate } from '@/utils/formatDate';
import { describePlace, formatCoords } from '@/utils/location';
import { shareStamp, saveStampToPhotos } from '@/utils/stampShare';
import './StampDetailPage.scss';

/** Pencil "1 · 우표 상세" 예시 데이터 */
export const SAMPLE_STAMP_IMAGE =
  'https://images.unsplash.com/photo-1554471970-d00d9d993cc4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDcyMTd8&ixlib=rb-4.1.0&q=80&w=1080';
const SAMPLE_TITLE = '봄날의 골목길';
const SAMPLE_DATE = '2026년 4월 12일';
const DELETE_THUMB_IMAGE =
  'https://images.unsplash.com/photo-1619974577273-34cca5a6c41f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDc0OTl8&ixlib=rb-4.1.0&q=80&w=1080';

/** "오후 5:44" 형식 */
function formatTime(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const meridiem = h < 12 ? '오전' : '오후';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${meridiem} ${hour12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 1 · 우표 상세 (+ 2 · 공유 바텀시트, 4 · 삭제 확인) */
function StampDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  // 앨범 등 사진첩이 아닌 곳에서 들어왔을 때 돌아갈 경로
  const backTo = (location.state as { from?: string } | null)?.from;
  const { stampId } = useParams();
  const { stamps, removeStamp, updateStamp } = useStamps();
  const { albums } = useAlbums();
  const [showShare, setShowShare] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showAlbumPicker, setShowAlbumPicker] = useState(false);

  const [saveResult, setSaveResult] = useState<SaveResult>('idle');
  const [savedKind, setSavedKind] = useState<SaveKind | null>(null);
  const [saveCloseSignal, setSaveCloseSignal] = useState(0);

  // 우표 뒤집기 (앞면 사진 ↔ 뒷면 메모)
  const [flipped, setFlipped] = useState(false);

  // 들어온 곳과 같은 순서로 앞뒤 우표를 오간다 (앨범에서 왔으면 그 앨범 안에서)
  const albumId = backTo?.startsWith('/albums/') ? backTo.slice('/albums/'.length) : null;
  const siblings = useMemo(() => {
    const list = albumId ? stamps.filter((s) => s.albumIds?.includes(albumId)) : stamps;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [stamps, albumId]);

  const position = siblings.findIndex((s) => s.id === stampId);
  const prevStamp = position > 0 ? siblings[position - 1] : undefined;
  const nextStamp = position >= 0 ? siblings[position + 1] : undefined;

  // 앞뒤 우표를 미리 받아 두면 넘길 때 빈 화면이 스치지 않는다
  useEffect(() => {
    [prevStamp, nextStamp].forEach((s) => {
      if (!s) return;
      const img = new Image();
      img.src = s.imageUrl;
    });
  }, [prevStamp, nextStamp]);

  const goSibling = (id: string) => {
    setFlipped(false);
    navigate(`/stamps/${id}`, { replace: true, state: backTo ? { from: backTo } : undefined });
  };

  // 다른 우표로 넘어가면 뒷면 상태를 초기화한다
  useEffect(() => {
    setFlipped(false);
  }, [stampId]);

  const stamp = stamps.find((s) => s.id === stampId);

  // 우표 모양에서 바로 크기를 정한다 — 이미지가 뜬 뒤 크기가 바뀌면 화면이 튄다
  const stampSize = useMemo(() => {
    const guide = findCameraShape(stamp?.shape).guide;
    const fit = Math.min(300 / guide.width, 356 / guide.height);
    return {
      width: Math.round(guide.width * fit),
      height: Math.round(guide.height * fit),
    };
  }, [stamp?.shape]);
  const stampImgRef = useRef<HTMLImageElement>(null);
  const favorite = stamp?.favorite ?? false;

  // 뒷면도 앞면과 같은 톱니 윤곽을 갖도록 마스크를 만든다
  const backShape = findCameraShape(stamp?.shape);
  const backMask = stampMaskUrl(
    stampSize.width,
    stampSize.height,
    backShape.guide.teethX,
    backShape.guide.teethY,
    backShape.guide.toothRadius * (stampSize.width / backShape.guide.width),
  );

  const openShare = () => {
    setSaveResult('idle');
    setSavedKind(null);
    setSaveCloseSignal(0);
    setShowShare(true);
  };

  // 메모는 우표 뒷면에만 보여준다
  const title = stamp ? '나의 우표' : SAMPLE_TITLE;
  const dateText = stamp ? formatKoreanDate(new Date(stamp.createdAt)) : SAMPLE_DATE;

  // 찍은 자리: 이름을 한 번 찾아 두면 다음부터는 그대로 쓴다
  const spot = stamp?.location;
  const placeText = spot ? (spot.place ?? formatCoords(spot)) : undefined;

  useEffect(() => {
    if (!stamp || !spot || spot.place) return;
    let alive = true;
    describePlace(spot).then((place) => {
      if (alive && place) updateStamp(stamp.id, { location: { ...spot, place } });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp?.id, spot?.lat, spot?.lng, spot?.place]);

  // 담긴 앨범 · 같은 날의 우표 (실제 데이터)
  const albumIds = stamp?.albumIds ?? [];
  const stampAlbums = albums.filter((a) => albumIds.includes(a.id));
  const sameDayStamps = stamp
    ? stamps.filter(
        (s) => s.id !== stamp.id && s.createdAt.slice(0, 10) === stamp.createdAt.slice(0, 10),
      )
    : [];

  const toggleAlbum = (albumId: string) => {
    if (!stamp) return;
    const next = albumIds.includes(albumId)
      ? albumIds.filter((id) => id !== albumId)
      : [...albumIds, albumId];
    updateStamp(stamp.id, { albumIds: next });
  };

  const handleDelete = () => {
    if (stamp) removeStamp(stamp.id);
    navigate('/gallery');
  };

  /** 네이티브 공유 시트 (메시지·메일·에어드롭 등) */
  const handleShare = async () => {
    const url = stamp?.imageUrl ?? SAMPLE_STAMP_IMAGE;
    try {
      await shareStamp(url, title);
    } catch {
      // 사용자가 공유를 취소한 경우 등 - 무시
    }
  };

  /** 사진 보관함에 저장 */
  const handleSave = async (kind: SaveKind) => {
    const url =
      kind === 'original'
        ? (stamp?.originalUrl ?? stamp?.imageUrl ?? SAMPLE_STAMP_IMAGE)
        : (stamp?.imageUrl ?? SAMPLE_STAMP_IMAGE);
    setSavedKind(kind);
    setSaveResult('saving');
    try {
      await saveStampToPhotos(url);
      setSaveResult('done');
      // 완료 표시를 충분히 보여준 뒤 닫는다
      window.setTimeout(() => setSaveCloseSignal((n) => n + 1), 1400);
    } catch {
      setSaveResult('failed');
      window.setTimeout(() => setSaveCloseSignal((n) => n + 1), 1800);
    }
  };

  return (
    <div className="stamp-detail-page">
      <div className="stamp-detail-page__blob stamp-detail-page__blob--sky" />
      <div className="stamp-detail-page__blob stamp-detail-page__blob--pink" />

      {prevStamp && (
        <button
          type="button"
          className="stamp-detail-page__nav stamp-detail-page__nav--prev"
          aria-label="이전 우표"
          onClick={() => goSibling(prevStamp.id)}
        >
          <ChevronLeft size={20} />
        </button>
      )}
      {nextStamp && (
        <button
          type="button"
          className="stamp-detail-page__nav stamp-detail-page__nav--next"
          aria-label="다음 우표"
          onClick={() => goSibling(nextStamp.id)}
        >
          <ChevronRight size={20} />
        </button>
      )}

      <div className="stamp-detail-page__scroll">
        <StatusBar />
        <div className="stamp-detail-page__top-bar">
          <button
            type="button"
            className="stamp-detail-page__round-button"
            aria-label="뒤로 가기"
            onClick={() => {
              if (!stamp) {
                navigate(-1);
                return;
              }
              // 앨범에서 들어왔다면 그 앨범으로, 아니면 사진첩으로
              navigate(backTo ?? '/gallery');
            }}
          >
            <ChevronLeft size={20} />
          </button>
          <h1 className="stamp-detail-page__top-title">우표 상세</h1>
          <button
            type="button"
            className="stamp-detail-page__round-button stamp-detail-page__round-button--delete"
            aria-label="우표 삭제"
            onClick={() => setShowDelete(true)}
          >
            <Trash2 size={19} />
          </button>
        </div>

        <div className="stamp-detail-page__content">
          <div className="stamp-detail-page__stamp-area">
            {stamp ? (
              <button
                type="button"
                className={`stamp-detail-page__flip${flipped ? ' stamp-detail-page__flip--back' : ''}`}
                style={{ width: stampSize.width, height: stampSize.height }}
                aria-label={flipped ? '우표 앞면 보기' : '우표 뒷면 보기'}
                onClick={() => setFlipped((v) => !v)}
              >
                <span className="stamp-detail-page__flip-inner">
                  <img
                    ref={stampImgRef}
                    className="stamp-detail-page__stamp-img stamp-detail-page__flip-front"
                    src={stamp.imageUrl}
                    alt={title}
                    decoding="sync"
                  />
                  <span
                    className="stamp-detail-page__flip-back"
                    style={{
                      maskImage: backMask,
                      WebkitMaskImage: backMask,
                    }}
                  >
                    {/*<span className="stamp-detail-page__back-label">뒷면에 남긴 글</span>*/}
                    <span className="stamp-detail-page__back-memo">
                      {stamp.memo?.trim() || '아직 남긴 글이 없어요.\n메모 편집에서 이야기를 적어보세요.'}
                    </span>
                    <span className="stamp-detail-page__back-date">{dateText}</span>
                  </span>
                </span>
              </button>
            ) : (
              <StampPhoto
                width={300}
                height={356}
                {...stampSpec(300, 356)}
                src={SAMPLE_STAMP_IMAGE}
                alt={title}
              />
            )}

          </div>

          {stamp &&
            (flipped ? (
              <button
                type="button"
                className="stamp-detail-page__hint stamp-detail-page__hint--edit"
                onClick={() => navigate(`/stamps/${stamp.id}/memo`)}
              >
                <PenLine size={13} />
                <span>메모 편집하기</span>
              </button>
            ) : (
              <span className="stamp-detail-page__hint">
                <RotateCw size={13} />
                <span>우표를 탭하면 뒷면을 볼 수 있어요</span>
              </span>
            ))}

          <div className="stamp-detail-page__info">
            <h2 className="stamp-detail-page__title">{title}</h2>
            <div className="stamp-detail-page__meta">
              <span className="stamp-detail-page__meta-item">
                <CalendarDays size={14} />
                <span>{dateText}</span>
              </span>
              {(placeText || !stamp) && (
                <>
                  <span className="stamp-detail-page__meta-dot" />
                  <span className="stamp-detail-page__meta-item">
                    <MapPin size={14} />
                    <span>{placeText ?? '서울 익선동'}</span>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="stamp-detail-page__action-bar">
            <button
              type="button"
              className={`stamp-detail-page__action${favorite ? ' stamp-detail-page__action--like' : ''}`}
              aria-pressed={favorite}
              onClick={() => stamp && updateStamp(stamp.id, { favorite: !favorite })}
            >
              <Heart size={19} fill={favorite ? 'currentColor' : 'none'} />
              <span>즐겨찾기</span>
            </button>
            <button type="button" className="stamp-detail-page__action" onClick={openShare}>
              <Download size={19} />
              <span>저장하기</span>
            </button>
            <button type="button" className="stamp-detail-page__action" onClick={handleShare}>
              <Share2 size={19} />
              <span>공유하기</span>
            </button>
          </div>

          {stamp && (
            <div className="stamp-detail-page__albums">
              <span className="stamp-detail-page__albums-label">담긴 앨범</span>
              <div className="stamp-detail-page__album-tags">
                {stampAlbums.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    className={`stamp-detail-page__album-tag stamp-detail-page__album-tag--${album.tint}`}
                    onClick={() =>
                      navigate(`/albums/${album.id}`, {
                        state: { from: `/stamps/${stamp.id}` },
                      })
                    }
                  >
                    <Album size={13} />
                    <span>{album.name}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="stamp-detail-page__album-add"
                  onClick={() => setShowAlbumPicker(true)}
                >
                  <Plus size={13} />
                  <span>{stampAlbums.length > 0 ? '앨범 담기' : '앨범에 담기'}</span>
                </button>
              </div>
            </div>
          )}

          {stamp && sameDayStamps.length === 0 && (
            <div className="stamp-detail-page__same-day">
              <div className="stamp-detail-page__same-day-header">
                <span className="stamp-detail-page__same-day-title">같은 날의 우표</span>
              </div>
              <p className="stamp-detail-page__same-day-empty">
                이 날 만든 우표는 이 한 장뿐이에요
              </p>
            </div>
          )}

          {stamp && sameDayStamps.length > 0 && (
            <div className="stamp-detail-page__same-day">
              <div className="stamp-detail-page__same-day-header">
                <span className="stamp-detail-page__same-day-title">같은 날의 우표</span>
                <span className="stamp-detail-page__same-day-count">
                  {sameDayStamps.length}장
                </span>
              </div>
              <div className="stamp-detail-page__same-day-list">
                {sameDayStamps.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="stamp-detail-page__small-stamp"
                    onClick={() => {
                      setFlipped(false);
                      navigate(`/stamps/${s.id}`);
                    }}
                  >
                    <img className="stamp-detail-page__small-stamp-img" src={s.imageUrl} alt="우표" />
                    <span>{formatTime(s.createdAt)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!stamp && (
            <div className="stamp-detail-page__same-day">
              <div className="stamp-detail-page__same-day-header">
                <span className="stamp-detail-page__same-day-title">같은 날의 우표</span>
              </div>
              <div className="stamp-detail-page__same-day-list">
                <StampPhoto
                  width={100}
                  height={120}
                  {...stampSpec(100, 120)}
                  src={SAMPLE_STAMP_IMAGE}
                  alt="우표"
                />
              </div>
            </div>
          )}
        </div>

      </div>

      {showShare && (
        <SaveStampSheet
          subtitle={`${title} · ${dateText}`}
          result={saveResult}
          savedKind={savedKind}
          closeSignal={saveCloseSignal}
          onSave={handleSave}
          onClosed={() => setShowShare(false)}
        />
      )}
      {showAlbumPicker && (
        <AlbumPickerSheet
          albumIds={albumIds}
          onToggle={toggleAlbum}
          onClosed={() => setShowAlbumPicker(false)}
        />
      )}

      {showDelete && (
        <DeleteStampDialog
          thumbnail={
            stamp ? (
              <img className="stamp-detail-page__delete-thumb" src={stamp.imageUrl} alt="" />
            ) : (
              <StampPhoto width={46} height={55} teethX={3} teethY={4} toothRadius={3.9} src={DELETE_THUMB_IMAGE} alt="" />
            )
          }
          title={title}
          dateText={stamp ? dateText : `${SAMPLE_DATE} · 익선동 산책`}
          onDelete={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </div>
  );
}

export default StampDetailPage;
