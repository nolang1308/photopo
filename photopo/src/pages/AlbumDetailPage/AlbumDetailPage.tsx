import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  Ellipsis,
  CheckCheck,
  Check,
  Pencil,
  Trash2,
  Plus,
  X,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import AlbumFormSheet from '@/components/AlbumFormSheet';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import { useStamps } from '@/store/StampContext';
import { useAlbums } from '@/store/AlbumContext';
import './AlbumDetailPage.scss';

/** 우표 상세로 들어갈 때의 스크롤 위치 (돌아왔을 때 한 번만 복원) */
const scrollMemory = new Map<string, { outer: number; inner: number }>();

/** 앨범 상세 */
function AlbumDetailPage() {
  const navigate = useNavigate();
  const { albumId } = useParams();
  const { stamps, updateStamp } = useStamps();
  const { albums, updateAlbum, removeAlbum } = useAlbums();

  const album = albums.find((a) => a.id === albumId);

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  // 사진첩과 똑같이: 탭한 우표가 상세의 큰 우표로 스르륵 커진다
  const handleCellClick = (id: string) => {
    if (selectMode) {
      toggleSelect(id);
      return;
    }
    // 돌아왔을 때 보던 자리로 되돌리기 위해 지금 위치를 기억해 둔다
    if (albumId) {
      scrollMemory.set(albumId, {
        outer: scrollRef.current?.scrollTop ?? 0,
        inner: innerRef.current?.scrollTop ?? 0,
      });
    }
    navigate(`/stamps/${id}`, { state: { from: `/albums/${albumId}` } });
  };

  // 시트가 상단 버튼 아래에 닿기 전까지는 시트 자체가 올라오고,
  // 닿은 뒤에야 안쪽 우표 목록이 스크롤된다
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState(false);

  // 상세에서 돌아왔을 때: 보던 자리를 그대로 되살린 뒤,
  // 큰 우표가 격자의 제자리로 스르륵 돌아온다
  useLayoutEffect(() => {
    const saved = albumId ? scrollMemory.get(albumId) : undefined;
    if (saved && albumId) {
      scrollMemory.delete(albumId);
      const scroller = scrollRef.current;
      const sheet = sheetRef.current;
      const inner = innerRef.current;
      if (scroller && sheet && inner) {
        scroller.scrollTop = saved.outer;
        const stickyTop = parseFloat(getComputedStyle(sheet).top) || 0;
        const isDocked = sheet.getBoundingClientRect().top <= stickyTop + 1;
        setDocked(isDocked);
        if (isDocked) {
          // 클래스가 붙기 전에도 위치를 되살릴 수 있도록 직접 열어 준다
          inner.style.overflowY = 'auto';
          inner.scrollTop = saved.inner;
        }
      }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const onScroll = () => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const stickyTop = parseFloat(getComputedStyle(sheet).top) || 0;
      setDocked(sheet.getBoundingClientRect().top <= stickyTop + 1);
      // 우표를 보고 돌아왔을 때 이 자리로 되돌린다
      if (albumId) {
        scrollMemory.set(albumId, {
          outer: scroller.scrollTop,
          inner: innerRef.current?.scrollTop ?? 0,
        });
      }
    };
    onScroll();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, []);

  // 우표 상세에서 넘어왔다면 뒤로 가기로 그 우표로 돌아간다
  const state = (useLocation().state ?? {}) as { from?: string };
  const backTo = state.from ?? '/albums';

  // 항상 최신 우표가 앞에 온다
  const albumStamps = useMemo(() => {
    const list = stamps.filter((s) => s.albumIds?.includes(albumId ?? ''));
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [stamps, albumId]);

  const cover = albumStamps[0]?.imageUrl;

  if (!album) {
    return (
      <div className="album-detail-page album-detail-page--pink">
        <StatusBar />
        <div className="album-detail-page__missing">
          <p>앨범을 찾을 수 없어요</p>
          <button type="button" onClick={() => navigate('/albums')}>
            앨범 목록으로
          </button>
        </div>
      </div>
    );
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds([]);
  };

  /** 선택한 우표를 이 앨범에서만 빼낸다 (우표 자체는 남는다) */
  const removeSelectedFromAlbum = () => {
    selectedIds.forEach((id) => {
      const stamp = stamps.find((s) => s.id === id);
      if (!stamp) return;
      updateStamp(id, { albumIds: (stamp.albumIds ?? []).filter((a) => a !== album.id) });
    });
    exitSelectMode();
  };

  const handleDeleteAlbum = () => {
    // 앨범에 담겨 있던 표시도 함께 정리한다
    albumStamps.forEach((stamp) => {
      updateStamp(stamp.id, { albumIds: (stamp.albumIds ?? []).filter((a) => a !== album.id) });
    });
    removeAlbum(album.id);
    navigate('/albums');
  };

  return (
    <div className={`album-detail-page album-detail-page--${album.tint}`}>
      <div className="album-detail-page__scroll" ref={scrollRef}>
        <StatusBar />
        <div
          className={`album-detail-page__top-bar${selectMode ? ' album-detail-page__top-bar--select' : ''}`}
        >
          {selectMode ? (
            <>
              <button
                type="button"
                className="album-detail-page__select-cancel"
                onClick={exitSelectMode}
              >
                취소
              </button>
              <span className="album-detail-page__select-count">
                {selectedIds.length}장 선택됨
              </span>
              <button
                type="button"
                className="album-detail-page__select-remove"
                disabled={selectedIds.length === 0}
                onClick={removeSelectedFromAlbum}
              >
                <span>제거</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="album-detail-page__round-button"
                aria-label="뒤로 가기"
                onClick={() => navigate(backTo)}
              >
                <ChevronLeft size={19} />
              </button>
              <span className="album-detail-page__top-title">앨범</span>
              <button
                type="button"
                className="album-detail-page__round-button"
                aria-label="더 보기"
                onClick={() => setShowMenu(true)}
              >
                <Ellipsis size={19} />
              </button>
            </>
          )}
        </div>

        <div className="album-detail-page__hero">
          {cover ? (
            <img className="album-detail-page__cover" src={cover} alt={album.name} />
          ) : (
            <div className="album-detail-page__hero-empty">아직 담긴 우표가 없어요</div>
          )}
          <div className="album-detail-page__hero-text">
            <h1 className="album-detail-page__name">{album.name}</h1>
            <p className="album-detail-page__meta">
              우표 {albumStamps.length}장 · {album.category}
            </p>
          </div>
        </div>

        <div className="album-detail-page__content" ref={sheetRef}>
          <div className="album-detail-page__actions">
            <span className="album-detail-page__total">모은 우표 {albumStamps.length}장</span>
            <button
              type="button"
              className="album-detail-page__pill album-detail-page__pill--add"
              onClick={() => navigate(`/albums/${album.id}/add`)}
            >
              <Plus size={15} />
              <span>담기</span>
            </button>
            <button
              type="button"
              className={`album-detail-page__pill${selectMode ? ' album-detail-page__pill--active' : ''}`}
              disabled={albumStamps.length === 0}
              onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
            >
              <CheckCheck size={15} />
              <span>선택</span>
            </button>
          </div>

          <div
            ref={innerRef}
            className={`album-detail-page__content-scroll${docked ? ' album-detail-page__content-scroll--on' : ''}`}
          >
          {albumStamps.length > 0 ? (
            <div className="album-detail-page__stamp-grid">
              {albumStamps.map((stamp) => {
                const selected = selectedIds.includes(stamp.id);
                return (
                  <button
                    key={stamp.id}
                    type="button"
                    className={`album-detail-page__cell${selected ? ' album-detail-page__cell--selected' : ''}`}
                    onClick={() => handleCellClick(stamp.id)}
                  >
                    <img
                      className="album-detail-page__cell-img"
                      data-stamp-id={stamp.id}
                      src={stamp.imageUrl}
                      alt={stamp.memo ?? '우표'}
                    />
                    {selectMode && (
                      <span
                        className={`album-detail-page__cell-check${selected ? ' album-detail-page__cell-check--on' : ''}`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="album-detail-page__empty">
              <p className="album-detail-page__empty-title">아직 담긴 우표가 없어요</p>
              <p className="album-detail-page__empty-sub">
                사진첩에서 우표를 골라 담아보세요
              </p>
              <button
                type="button"
                className="album-detail-page__empty-button"
                onClick={() => navigate(`/albums/${album.id}/add`)}
              >
                <Plus size={16} />
                <span>우표 담기</span>
              </button>
            </div>
          )}
          </div>
        </div>
      </div>

      {showMenu && (
        <AlbumMenuSheet
          onRename={() => {
            setShowMenu(false);
            setShowForm(true);
          }}
          onDelete={() => {
            setShowMenu(false);
            setShowDelete(true);
          }}
          onClosed={() => setShowMenu(false)}
        />
      )}

      {showForm && (
        <AlbumFormSheet
          initial={{ name: album.name, category: album.category }}
          onSubmit={({ name, category }) => updateAlbum(album.id, { name, category })}
          onClosed={() => setShowForm(false)}
        />
      )}

      {showDelete && (
        <div className="album-detail-page__dialog">
          <div className="album-detail-page__dialog-dim" onClick={() => setShowDelete(false)} />
          <div className="album-detail-page__dialog-panel" role="alertdialog">
            <span className="album-detail-page__dialog-icon">
              <Trash2 size={26} />
            </span>
            <h2 className="album-detail-page__dialog-title">앨범을 지울까요?</h2>
            <p className="album-detail-page__dialog-desc">
              앨범만 사라지고 담겼던 우표는 사진첩에 그대로 남아요.
            </p>
            <div className="album-detail-page__dialog-buttons">
              <button
                type="button"
                className="album-detail-page__dialog-confirm"
                onClick={handleDeleteAlbum}
              >
                앨범 삭제하기
              </button>
              <button
                type="button"
                className="album-detail-page__dialog-cancel"
                onClick={() => setShowDelete(false)}
              >
                그대로 둘래요
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** 앨범 더보기 메뉴 */
function AlbumMenuSheet({
  onRename,
  onDelete,
  onClosed,
}: {
  onRename: () => void;
  onDelete: () => void;
  onClosed: () => void;
}) {
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} album-menu__panel`}
        role="dialog"
        aria-label="앨범 메뉴"
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>
          <h2 className="bottom-sheet__title">앨범 관리</h2>
        </div>

        <div className="album-menu__list">
          <button type="button" className="album-menu__item" onClick={onRename}>
            <span className="album-menu__icon album-menu__icon--pink">
              <Pencil size={17} />
            </span>
            <span className="album-menu__label">이름·분류 수정</span>
          </button>
          <button
            type="button"
            className="album-menu__item album-menu__item--danger"
            onClick={onDelete}
          >
            <span className="album-menu__icon album-menu__icon--danger">
              <Trash2 size={17} />
            </span>
            <span className="album-menu__label">앨범 삭제</span>
          </button>
          <button type="button" className="album-menu__item" onClick={requestClose}>
            <span className="album-menu__icon">
              <X size={17} />
            </span>
            <span className="album-menu__label">닫기</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default AlbumDetailPage;
