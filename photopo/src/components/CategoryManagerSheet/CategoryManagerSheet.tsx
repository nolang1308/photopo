import { useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import { useAlbums } from '@/store/AlbumContext';
import './CategoryManagerSheet.scss';

/** 앨범 분류를 만들고, 이름을 고치고, 지우는 바텀시트 */
function CategoryManagerSheet({ onClosed }: { onClosed: () => void }) {
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);
  const { albums, categories, addCategory, removeCategory, renameCategory } = useAlbums();

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [pendingRemove, setPendingRemove] = useState<string | null>(null);
  const composingRef = useRef(false);

  const countOf = (category: string) => albums.filter((a) => a.category === category).length;
  const fallback = pendingRemove ? categories.find((c) => c !== pendingRemove) : undefined;

  const commitAdd = () => {
    const value = newName.trim();
    setNewName('');
    setAdding(false);
    if (value) addCategory(value);
  };

  const commitRename = () => {
    if (editingKey) renameCategory(editingKey, editingName);
    setEditingKey(null);
    setEditingName('');
  };

  /** 한글 조합 중 엔터는 글자를 확정하는 용도다 */
  const onEnter = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key !== 'Enter') return;
    if (composingRef.current || (e.nativeEvent as { isComposing?: boolean }).isComposing) return;
    e.preventDefault();
    action();
  };

  const composition = {
    onCompositionStart: () => {
      composingRef.current = true;
    },
    onCompositionEnd: () => {
      composingRef.current = false;
    },
  };

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} category-manager__panel`}
        role="dialog"
        aria-label="분류 관리"
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>
          <div className="category-manager__header">
            <h2 className="bottom-sheet__title">분류 관리</h2>
            <p className="bottom-sheet__subtitle">앨범을 묶는 주제를 정리해요</p>
          </div>
        </div>

        <div className="category-manager__list">
          {categories.map((category) => {
            const count = countOf(category);
            const editing = editingKey === category;
            const removing = pendingRemove === category;

            if (removing) {
              return (
                <div key={category} className="category-manager__row category-manager__row--warn">
                  <div className="category-manager__warn-text">
                    <span className="category-manager__name">‘{category}’ 분류를 지울까요?</span>
                    <span className="category-manager__meta">
                      {count > 0
                        ? `이 분류의 앨범 ${count}개는 ‘${fallback}’으로 옮겨져요`
                        : '이 분류를 쓰는 앨범은 없어요'}
                    </span>
                  </div>
                  <div className="category-manager__warn-actions">
                    <button
                      type="button"
                      className="category-manager__warn-cancel"
                      onClick={() => setPendingRemove(null)}
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      className="category-manager__warn-confirm"
                      onClick={() => {
                        removeCategory(category);
                        setPendingRemove(null);
                      }}
                    >
                      지우기
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={category} className="category-manager__row">
                {editing ? (
                  <>
                    <input
                      className="category-manager__input"
                      type="text"
                      value={editingName}
                      maxLength={8}
                      autoFocus
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => onEnter(e, commitRename)}
                      {...composition}
                    />
                    <button
                      type="button"
                      className="category-manager__icon category-manager__icon--ok"
                      aria-label="이름 저장"
                      onClick={commitRename}
                    >
                      <Check size={16} />
                    </button>
                    <button
                      type="button"
                      className="category-manager__icon"
                      aria-label="이름 바꾸기 취소"
                      onClick={() => setEditingKey(null)}
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="category-manager__text">
                      <span className="category-manager__name">{category}</span>
                      <span className="category-manager__meta">앨범 {count}개</span>
                    </div>
                    <button
                      type="button"
                      className="category-manager__icon"
                      aria-label={`${category} 이름 바꾸기`}
                      onClick={() => {
                        setEditingKey(category);
                        setEditingName(category);
                      }}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="category-manager__icon category-manager__icon--danger"
                      aria-label={`${category} 분류 지우기`}
                      disabled={categories.length <= 1}
                      onClick={() => setPendingRemove(category)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {adding ? (
          <div className="category-manager__row">
            <input
              className="category-manager__input"
              type="text"
              value={newName}
              maxLength={8}
              autoFocus
              placeholder="새 분류 이름"
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => onEnter(e, commitAdd)}
              onBlur={commitAdd}
              {...composition}
            />
            <button
              type="button"
              className="category-manager__icon category-manager__icon--ok"
              aria-label="분류 추가"
              onClick={commitAdd}
            >
              <Check size={16} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="category-manager__add"
            onClick={() => setAdding(true)}
          >
            <Plus size={16} />
            <span>새 분류 만들기</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default CategoryManagerSheet;
