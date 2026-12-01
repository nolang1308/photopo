import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronRight, Plus, X, Ellipsis } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import AlbumFormSheet from '@/components/AlbumFormSheet';
import CategoryManagerSheet from '@/components/CategoryManagerSheet';
import { usePinchColumns } from '@/hooks/usePinchColumns';
import { useScrollMemory } from '@/hooks/useScrollMemory';
import { useStamps } from '@/store/StampContext';
import { useAlbums } from '@/store/AlbumContext';
import type { Album } from '@/types/album';
import './AlbumListPage.scss';

/** 앨범 목록 */
function AlbumListPage() {
  const navigate = useNavigate();
  const { stamps } = useStamps();
  const { albums, addAlbum, categories } = useAlbums();

  const [category, setCategory] = useState('전체');
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  // 두 손가락으로 벌리고 오므려 앨범 바둑판 크기를 바꾼다
  const scrollRef = useRef<HTMLDivElement>(null);
  const columns = usePinchColumns(scrollRef, { min: 1, max: 3, initial: 2 });
  // 앨범을 보고 돌아오면 보던 자리로 되돌린다
  useScrollMemory('albums', scrollRef);
  const [showCategories, setShowCategories] = useState(false);

  /** 앨범에 실제로 담긴 우표 (최신순) */
  const stampsOf = (albumId: string) =>
    stamps.filter((s) => s.albumIds?.includes(albumId));

  const countOf = (albumId: string) => stampsOf(albumId).length;

  /** 표지: 가장 최근에 담은 우표, 없으면 기본 표지 */
  /** 표지는 그 앨범에 실제로 담긴 우표 중 가장 최근 것 */
  const coverOf = (album: Album) => stampsOf(album.id)[0]?.imageUrl;

  // 검색창이 열릴 때 바로 입력할 수 있게 한다
  useEffect(() => {
    if (searching) searchInputRef.current?.focus();
  }, [searching]);

  const visibleAlbums = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return albums.filter((album) => {
      const matchCategory = category === '전체' || album.category === category;
      const matchQuery = !keyword || album.name.toLowerCase().includes(keyword);
      return matchCategory && matchQuery;
    });
  }, [albums, category, query]);

  // 가장 많이 모은 앨범을 대표로 보여준다
  const featured = useMemo(() => {
    if (visibleAlbums.length === 0) return null;
    return [...visibleAlbums].sort((a, b) => countOf(b.id) - countOf(a.id))[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleAlbums, stamps]);


  return (
    <div className="album-list-page">
      <StatusBar />

      <div className="album-list-page__scroll" ref={scrollRef}>
        <div className="album-list-page__body">
          <div className="album-list-page__header">
            <div className="album-list-page__title-group">
              <h1 className="album-list-page__title">앨범</h1>
              <p className="album-list-page__sub">주제별로 우표를 모아두었어요</p>
            </div>
            <button
              type="button"
              className="album-list-page__add"
              aria-label="새 앨범 만들기"
              onClick={() => setShowForm(true)}
            >
              <Plus size={20} />
            </button>
            <button
              type="button"
              className="album-list-page__more"
              aria-label="분류 관리"
              onClick={() => setShowCategories(true)}
            >
              <Ellipsis size={19} />
            </button>
            <button
              type="button"
              className={`album-list-page__search${searching ? ' album-list-page__search--on' : ''}`}
              aria-label={searching ? '검색 닫기' : '앨범 검색'}
              onClick={() => {
                setSearching((v) => !v);
                setQuery('');
              }}
            >
              {searching ? <X size={19} /> : <Search size={19} />}
            </button>
          </div>

          <div
            className={`album-list-page__collapse${searching ? ' album-list-page__collapse--open' : ''}`}
          >
            <div className="album-list-page__collapse-inner">
              <label className="album-list-page__search-field">
                <Search size={16} />
                <input
                  ref={searchInputRef}
                  className="album-list-page__search-input"
                  type="text"
                  value={query}
                  placeholder="앨범 이름 검색"
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="album-list-page__chips">
            {['전체', ...categories].map((label) => (
              <button
                key={label}
                type="button"
                className={`album-list-page__chip${label === category ? ' album-list-page__chip--active' : ''}`}
                onClick={() => setCategory(label)}
              >
                {label}
              </button>
            ))}
          </div>

          {featured && (
            <button
              type="button"
              className={`album-list-page__featured album-list-page__featured--${featured.tint}`}
              onClick={() => navigate(`/albums/${featured.id}`)}
            >
              {coverOf(featured) ? (
                <img
                  className="album-list-page__cover album-list-page__cover--featured"
                  src={coverOf(featured) as string}
                  alt={featured.name}
                />
              ) : (
                <span className="album-list-page__featured-empty">아직 담긴 우표가 없어요</span>
              )}
              <span className="album-list-page__featured-info">
                <span className="album-list-page__featured-text">
                  <span className="album-list-page__featured-name">{featured.name}</span>
                  <span className="album-list-page__featured-meta">
                    우표 {countOf(featured.id)}장 · {featured.category}
                  </span>
                </span>
                <span className="album-list-page__featured-open">
                  <ChevronRight size={18} />
                </span>
              </span>
            </button>
          )}

          <div className="album-list-page__all">
            <div className="album-list-page__grid-label">
              <span className="album-list-page__grid-title">모든 앨범</span>
              <span className="album-list-page__grid-count">{visibleAlbums.length}개</span>
            </div>

            {visibleAlbums.length === 0 && (
              <p className="album-list-page__empty">
                {query ? `‘${query}’와 맞는 앨범이 없어요` : '이 분류에는 앨범이 없어요'}
              </p>
            )}

            <div
              className="album-list-page__album-grid"
              style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
            >
              {visibleAlbums.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  className={`album-list-page__album album-list-page__album--${album.tint}`}
                  onClick={() => navigate(`/albums/${album.id}`)}
                >
                  {coverOf(album) ? (
                    <img
                      className="album-list-page__cover"
                      src={coverOf(album) as string}
                      alt={album.name}
                    />
                  ) : (
                    <span className="album-list-page__album-empty" />
                  )}
                  <span className="album-list-page__album-info">
                    <span className="album-list-page__album-name">{album.name}</span>
                    <span className="album-list-page__album-count">
                      우표 {countOf(album.id)}장
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showCategories && <CategoryManagerSheet onClosed={() => setShowCategories(false)} />}

      {showForm && (
        <AlbumFormSheet
          onSubmit={({ name, category: albumCategory }) => {
            const album = addAlbum({ name, category: albumCategory });
            navigate(`/albums/${album.id}`);
          }}
          onClosed={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

export default AlbumListPage;
