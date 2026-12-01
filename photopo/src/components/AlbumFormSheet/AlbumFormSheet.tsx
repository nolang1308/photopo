import { useState } from 'react';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import { useAlbums } from '@/store/AlbumContext';
import type { AlbumCategory } from '@/types/album';
import './AlbumFormSheet.scss';

interface AlbumFormSheetProps {
  /** 값이 있으면 이름 바꾸기, 없으면 새 앨범 만들기 */
  initial?: { name: string; category: AlbumCategory };
  onSubmit: (value: { name: string; category: AlbumCategory }) => void;
  onClosed: () => void;
}

/** 앨범을 만들거나 이름·분류를 고치는 바텀시트 */
function AlbumFormSheet({ initial, onSubmit, onClosed }: AlbumFormSheetProps) {
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);
  const { categories } = useAlbums();

  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState<AlbumCategory>(
    initial?.category ?? categories[0] ?? '일상',
  );

  const isEdit = Boolean(initial);
  const canSubmit = name.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({ name: name.trim(), category });
    requestClose();
  };

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} album-form__panel`}
        role="dialog"
        aria-label={isEdit ? '앨범 수정' : '새 앨범 만들기'}
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>
          <div className="album-form__header">
            <h2 className="bottom-sheet__title">{isEdit ? '앨범 수정' : '새 앨범 만들기'}</h2>
            <p className="bottom-sheet__subtitle">모으고 싶은 주제를 정해보세요</p>
          </div>
        </div>

        <label className="album-form__field">
          <span className="album-form__label">앨범 이름</span>
          <input
            className="album-form__input"
            type="text"
            value={name}
            maxLength={20}
            placeholder="예) 바다 모음"
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <div className="album-form__field">
          <span className="album-form__label">분류</span>

          <div className="album-form__chips">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={`album-form__chip${item === category ? ' album-form__chip--on' : ''}`}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}

          </div>
        </div>

        <button
          type="button"
          className="album-form__submit"
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {isEdit ? '저장하기' : '앨범 만들기'}
        </button>
      </div>
    </div>
  );
}

export default AlbumFormSheet;
