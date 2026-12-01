import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Check, Trash2, Heart, X, ImagePlus } from 'lucide-react';
import StampShapeIcon from '@/components/StampShapeIcon';
import { usePinchColumns } from '@/hooks/usePinchColumns';
import { useScrollMemory } from '@/hooks/useScrollMemory';
import StatusBar from '@/components/StatusBar';
import { useStamps } from '@/store/StampContext';
import type { Stamp } from '@/types/stamp';
import { useAlbums } from '@/store/AlbumContext';
import { useAuth } from '@/store/AuthContext';
import './GalleryPage.scss';

const REAL_ROTATIONS = [1.5, -1.6, -1.2, 2, -1.8, 1.2];

/** 핀치로 조절하는 바둑판 열 수 범위 */
const MIN_COLUMNS = 2;
const MAX_COLUMNS = 4;

type SectionDot = 'pink' | 'sky' | 'yellow';
const DOT_CYCLE: SectionDot[] = ['pink', 'sky', 'yellow'];
const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

interface RealSection {
  dot: SectionDot;
  dateLabel: string;
  countLabel: string;
  stamps: Stamp[];
}

/** 저장된 우표를 날짜별 섹션으로 묶는다 */
function groupStamps(stamps: Stamp[]): RealSection[] {
  const byDate = new Map<string, Stamp[]>();
  for (const stamp of stamps) {
    const key = stamp.createdAt.slice(0, 10);
    byDate.set(key, [...(byDate.get(key) ?? []), stamp]);
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  return [...byDate.entries()].map(([key, group], i) => {
    const date = new Date(group[0].createdAt);
    const dateLabel =
      key === todayKey
        ? `오늘 · ${date.getMonth() + 1}월 ${date.getDate()}일`
        : `${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]}`;

    return {
      dot: DOT_CYCLE[i % DOT_CYCLE.length],
      dateLabel,
      countLabel: `우표 ${group.length}장`,
      stamps: group,
    };
  });
}

/** 사진첩 홈 */
function GalleryPage() {
  const navigate = useNavigate();
  const { stamps, removeStamp } = useStamps();
  const { albums } = useAlbums();
  const { profile } = useAuth();
  // 즐겨찾기만 보기
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  // 토글 손잡이가 먼저 움직이고, 무거운 목록 갱신은 뒤따라 오게 한다
  const deferredFavorites = useDeferredValue(favoritesOnly);
  // 메모 · 날짜 · 담긴 앨범 이름으로 찾는다
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLowerCase();

  const visibleStamps = useMemo(() => {
    const list = deferredFavorites ? stamps.filter((s) => s.favorite) : stamps;
    if (!keyword) return list;
    return list.filter((stamp) => {
      if ((stamp.memo ?? '').toLowerCase().includes(keyword)) return true;
      const date = new Date(stamp.createdAt);
      const dateText = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]} ${stamp.createdAt.slice(0, 10)}`;
      if (dateText.toLowerCase().includes(keyword)) return true;
      return albums.some(
        (album) =>
          stamp.albumIds?.includes(album.id) && album.name.toLowerCase().includes(keyword),
      );
    });
  }, [stamps, deferredFavorites, keyword, albums]);
  const realSections = useMemo(() => groupStamps(visibleStamps), [visibleStamps]);

  // 보여줄 우표가 없을 때도 날짜 줄과 토글은 남겨 둔다
  const todayLabel = useMemo(() => {
    const now = new Date();
    return `오늘 · ${now.getMonth() + 1}월 ${now.getDate()}일`;
  }, []);

  // 길게 눌러 선택 모드 → 다중 선택 → 삭제
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const pressTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);

  const startPress = (id: string) => {
    cancelPress();
    pressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = true;
      setSelectMode(true);
      setSelectedIds([id]);
    }, 450);
  };

  const cancelPress = () => {
    if (pressTimerRef.current !== null) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const handleCellClick = (id: string) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (selectMode) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
      );
    } else {
      navigate(`/stamps/${id}`);
    }
  };


  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds([]);
  };

  const confirmDelete = () => {
    selectedIds.forEach((id) => removeStamp(id));
    setShowDeleteConfirm(false);
    exitSelectMode();
  };
  const scrollRef = useRef<HTMLDivElement>(null);
  const columns = usePinchColumns(scrollRef, {
    min: MIN_COLUMNS,
    max: MAX_COLUMNS,
    initial: 3,
  });
  // 우표를 보고 돌아오면 보던 자리로 되돌린다
  useScrollMemory('gallery', scrollRef);

  const gridStyle = { gridTemplateColumns: `repeat(${columns}, 1fr)` };
  let rotationIndex = 0;

  // 통계: 실제 데이터 반영
  const albumCount = albums.length;
  const monthCount = useMemo(() => {
    const now = new Date();
    return stamps.filter((s) => {
      const d = new Date(s.createdAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
  }, [stamps]);

  return (
    <div className="gallery-page">
      <div className="gallery-page__scroll" ref={scrollRef}>
        <StatusBar />
        <div className="gallery-page__body">
          <div className="gallery-page__header">
            <div className="gallery-page__greeting">
              <h1 className="gallery-page__hello">
                {profile ? `안녕하세요, ${profile.name}님` : '안녕하세요'}
              </h1>
              <p className="gallery-page__sub">오늘은 어떤 순간을 붙여볼까요</p>
            </div>
            <div className="gallery-page__header-actions">
              <button
                type="button"
                className="gallery-page__bell"
                aria-label="우표 모양 선택"
                onClick={() => navigate('/camera')}
              >
                <StampShapeIcon size={19} />
              </button>
              <button
                type="button"
                className="gallery-page__bell"
                aria-label="사진 가져와 우표 만들기"
                onClick={() => navigate('/import')}
              >
                <ImagePlus size={19} />
              </button>
            </div>
          </div>

          <label className="gallery-page__search">
            <Search size={17} />
            <input
              className="gallery-page__search-input"
              type="text"
              value={query}
              placeholder="메모, 앨범, 날짜로 찾기"
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="gallery-page__search-clear"
                aria-label="검색어 지우기"
                onClick={() => setQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="gallery-page__stats">
            <div className="gallery-page__stat">
              <span className="gallery-page__stat-value gallery-page__stat-value--pink">
                {stamps.length}
              </span>
              <span className="gallery-page__stat-label">모은 우표</span>
            </div>
            <span className="gallery-page__stat-divider" />
            <div className="gallery-page__stat">
              <span className="gallery-page__stat-value gallery-page__stat-value--sky">
                {albumCount}
              </span>
              <span className="gallery-page__stat-label">앨범</span>
            </div>
            <span className="gallery-page__stat-divider" />
            <div className="gallery-page__stat">
              <span className="gallery-page__stat-value gallery-page__stat-value--yellow">
                {monthCount}
              </span>
              <span className="gallery-page__stat-label">이번 달</span>
            </div>
          </div>

        </div>

        <div className="gallery-page__collection">
          {realSections.map((section, sectionIndex) => (
            <section
              key={sectionIndex === 0 ? 'first-section' : section.dateLabel}
              className="gallery-page__section"
            >
              <div className="gallery-page__date-header">
                <span className={`gallery-page__dot gallery-page__dot--${section.dot}`} />
                <span className="gallery-page__date">{section.dateLabel}</span>
                {sectionIndex === 0 && (
                  <button
                    type="button"
                    className={`gallery-page__fav-toggle${favoritesOnly ? ' gallery-page__fav-toggle--on' : ''}`}
                    role="switch"
                    aria-checked={favoritesOnly}
                    aria-label="즐겨찾기만 보기"
                    onClick={() => setFavoritesOnly((v) => !v)}
                  >
                    <span className="gallery-page__fav-toggle-knob">
                      <Heart size={13} fill="currentColor" />
                    </span>
                  </button>
                )}
                <span className="gallery-page__count">{section.countLabel}</span>
              </div>
              <div
                key={`${columns}-${deferredFavorites}`}
                className="gallery-page__grid"
                style={gridStyle}
              >
                {section.stamps.map((stamp) => {
                  const rotation = REAL_ROTATIONS[rotationIndex++ % REAL_ROTATIONS.length];
                  const selected = selectedIds.includes(stamp.id);
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      className={`gallery-page__cell${selected ? ' gallery-page__cell--selected' : ''}`}
                      style={{ transform: `rotate(${-rotation}deg)` }}
                      onClick={() => handleCellClick(stamp.id)}
                      onTouchStart={() => startPress(stamp.id)}
                      onTouchMove={cancelPress}
                      onTouchEnd={cancelPress}
                      onTouchCancel={cancelPress}
                      onMouseDown={() => startPress(stamp.id)}
                      onMouseUp={cancelPress}
                      onMouseLeave={cancelPress}
                    >
                      <img
                        className="gallery-page__cell-img"
                        data-stamp-id={stamp.id}
                        src={stamp.imageUrl}
                        alt={stamp.memo ?? '우표'}
                      />
                      {stamp.favorite && (
                        <span className="gallery-page__cell-favorite" aria-label="즐겨찾기">
                          <Heart size={14} fill="currentColor" />
                        </span>
                      )}
                      {selectMode && (
                        <span
                          className={`gallery-page__cell-check${selected ? ' gallery-page__cell-check--on' : ''}`}
                        >
                          {selected && <Check size={12} />}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          {realSections.length === 0 && (
            <div className="gallery-page__date-header">
              <span className="gallery-page__dot gallery-page__dot--pink" />
              <span className="gallery-page__date">{todayLabel}</span>
              <button
                type="button"
                className={`gallery-page__fav-toggle${favoritesOnly ? ' gallery-page__fav-toggle--on' : ''}`}
                role="switch"
                aria-checked={favoritesOnly}
                aria-label="즐겨찾기만 보기"
                onClick={() => setFavoritesOnly((v) => !v)}
              >
                <span className="gallery-page__fav-toggle-knob">
                  <Heart size={13} fill="currentColor" />
                </span>
              </button>
              <span className="gallery-page__count">우표 0장</span>
            </div>
          )}

          {realSections.length === 0 && (
            <div key={deferredFavorites ? 'fav' : 'all'} className="gallery-page__empty">
              <span className="gallery-page__empty-icon">
                {keyword ? (
                  <Search size={26} />
                ) : deferredFavorites ? (
                  <Heart size={26} />
                ) : (
                  <StampShapeIcon size={30} strokeWidth={1.3} />
                )}
              </span>
              <p className="gallery-page__empty-title">
                {keyword
                  ? `‘${query.trim()}’와 맞는 우표가 없어요`
                  : deferredFavorites
                    ? '즐겨찾기한 우표가 없어요'
                    : '아직 모은 우표가 없어요'}
              </p>
              <p className="gallery-page__empty-sub">
                {keyword
                  ? '메모나 앨범 이름, 날짜로 찾아보세요'
                  : deferredFavorites
                    ? '우표 상세에서 하트를 눌러 담아보세요'
                    : '카메라로 첫 우표를 만들어 보세요'}
              </p>
            </div>
          )}
        </div>
      </div>

      {selectMode && (
        <div className="gallery-page__select-bar">
          <button type="button" className="gallery-page__select-cancel" onClick={exitSelectMode}>
            취소
          </button>
          <span className="gallery-page__select-count">{selectedIds.length}장 선택됨</span>
          <button
            type="button"
            className="gallery-page__select-delete"
            disabled={selectedIds.length === 0}
            onClick={() => setShowDeleteConfirm(true)}
          >
            <Trash2 size={15} />
            <span>삭제</span>
          </button>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="gallery-page__delete-dialog">
          <div
            className="gallery-page__delete-dim"
            onClick={() => setShowDeleteConfirm(false)}
          />
          <div className="gallery-page__delete-panel" role="alertdialog" aria-label="우표 삭제 확인">
            <span className="gallery-page__delete-icon">
              <Trash2 size={26} />
            </span>
            <h2 className="gallery-page__delete-title">
              우표 {selectedIds.length}장을 지울까요?
            </h2>
            <p className="gallery-page__delete-description">
              지운 우표는 다시 되돌릴 수 없어요.
            </p>
            <div className="gallery-page__delete-buttons">
              <button
                type="button"
                className="gallery-page__delete-confirm"
                onClick={confirmDelete}
              >
                삭제하기
              </button>
              <button
                type="button"
                className="gallery-page__delete-cancel"
                onClick={() => setShowDeleteConfirm(false)}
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

export default GalleryPage;
