import { useMemo, useState } from 'react';
import { Album, Check, Search, X } from 'lucide-react';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import { useAlbums } from '@/store/AlbumContext';
import './AlbumPickerSheet.scss';

interface AlbumPickerSheetProps {
  /** 현재 담긴 앨범 id 목록 */
  albumIds: string[];
  onToggle: (albumId: string) => void;
  /** 닫힘 애니메이션이 끝난 뒤 호출 */
  onClosed: () => void;
}

/** 앨범을 검색해 담고 뺄 수 있는 바텀시트 */
function AlbumPickerSheet({ albumIds, onToggle, onClosed }: AlbumPickerSheetProps) {
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);
  const { albums } = useAlbums();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return albums;
    return albums.filter((a) => a.name.toLowerCase().includes(keyword));
  }, [albums, query]);

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} album-picker__panel`}
        role="dialog"
        aria-label="앨범에 담기"
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>

          <div className="album-picker__header">
            <h2 className="bottom-sheet__title">앨범에 담기</h2>
            <p className="bottom-sheet__subtitle">
              {albumIds.length > 0
                ? `${albumIds.length}개 앨범에 담겨 있어요`
                : '담을 앨범을 골라주세요'}
            </p>
          </div>
        </div>

        <label className="album-picker__search">
          <Search size={16} />
          <input
            className="album-picker__search-input"
            type="text"
            value={query}
            placeholder="앨범 이름 검색"
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="album-picker__search-clear"
              aria-label="검색어 지우기"
              onClick={() => setQuery('')}
            >
              <X size={14} />
            </button>
          )}
        </label>

        <div className="album-picker__list">
          {results.map((album) => {
            const checked = albumIds.includes(album.id);
            return (
              <button
                key={album.id}
                type="button"
                className={`album-picker__item${checked ? ' album-picker__item--on' : ''}`}
                onClick={() => onToggle(album.id)}
              >
                <span className={`album-picker__icon album-picker__icon--${album.tint}`}>
                  <Album size={15} />
                </span>
                <span className="album-picker__name">{album.name}</span>
                <span className={`album-picker__check${checked ? ' album-picker__check--on' : ''}`}>
                  {checked && <Check size={12} />}
                </span>
              </button>
            );
          })}

          {results.length === 0 && (
            <p className="album-picker__empty">‘{query}’와 맞는 앨범이 없어요</p>
          )}
        </div>

        <button type="button" className="album-picker__done" onClick={requestClose}>
          완료
        </button>
      </div>
    </div>
  );
}

export default AlbumPickerSheet;
