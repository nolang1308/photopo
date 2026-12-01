import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, Check, X } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { useStamps } from '@/store/StampContext';
import { useAlbums } from '@/store/AlbumContext';
import { formatKoreanDate } from '@/utils/formatDate';
import './AlbumAddStampsPage.scss';

/** 앨범에 담을 우표를 고르는 전용 페이지 */
function AlbumAddStampsPage() {
  const navigate = useNavigate();
  const { albumId = '' } = useParams();
  const { stamps, updateStamp } = useStamps();
  const { albums } = useAlbums();

  const album = albums.find((a) => a.id === albumId);

  // 현재 담긴 상태로 시작해서, 완료를 누를 때 한 번에 반영한다
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    stamps.filter((s) => s.albumIds?.includes(albumId)).map((s) => s.id),
  );
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return stamps;
    return stamps.filter((s) => {
      const memo = s.memo?.toLowerCase() ?? '';
      const date = formatKoreanDate(new Date(s.createdAt));
      return memo.includes(keyword) || date.includes(keyword);
    });
  }, [stamps, query]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  const handleDone = () => {
    stamps.forEach((stamp) => {
      const current = stamp.albumIds ?? [];
      const wasIn = current.includes(albumId);
      const willBeIn = selectedIds.includes(stamp.id);
      if (wasIn === willBeIn) return;
      updateStamp(stamp.id, {
        albumIds: willBeIn ? [...current, albumId] : current.filter((id) => id !== albumId),
      });
    });
    navigate(`/albums/${albumId}`);
  };

  return (
    <div className="album-add-page">
      <StatusBar />

      <div className="album-add-page__top-bar">
        <button
          type="button"
          className="album-add-page__cancel"
          onClick={() => navigate(`/albums/${albumId}`)}
        >
          취소
        </button>
        <h1 className="album-add-page__title">우표 담기</h1>
        <button type="button" className="album-add-page__done" onClick={handleDone}>
          완료
        </button>
      </div>

      <div className="album-add-page__meta">
        <span className="album-add-page__album-name">{album?.name ?? '앨범'}</span>
        <span className="album-add-page__count">{selectedIds.length}장 선택됨</span>
      </div>

      <label className="album-add-page__search">
        <Search size={16} />
        <input
          className="album-add-page__search-input"
          type="text"
          value={query}
          placeholder="메모나 날짜로 찾기"
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="album-add-page__search-clear"
            aria-label="검색어 지우기"
            onClick={() => setQuery('')}
          >
            <X size={14} />
          </button>
        )}
      </label>

      <div className="album-add-page__grid">
        {results.map((stamp) => {
          const checked = selectedIds.includes(stamp.id);
          return (
            <button
              key={stamp.id}
              type="button"
              className={`album-add-page__cell${checked ? ' album-add-page__cell--on' : ''}`}
              onClick={() => toggle(stamp.id)}
            >
              <img
                className="album-add-page__cell-img"
                src={stamp.imageUrl}
                alt={stamp.memo ?? '우표'}
              />
              <span className={`album-add-page__check${checked ? ' album-add-page__check--on' : ''}`}>
                {checked && <Check size={12} />}
              </span>
            </button>
          );
        })}

        {results.length === 0 && (
          <p className="album-add-page__empty">
            {query
              ? `‘${query}’와 맞는 우표가 없어요`
              : '아직 모은 우표가 없어요. 카메라로 첫 우표를 만들어 보세요.'}
          </p>
        )}
      </div>
    </div>
  );
}

export default AlbumAddStampsPage;
