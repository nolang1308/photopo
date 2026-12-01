import { useEffect } from 'react';
import { Check, ChevronRight, ImageDown, Sticker } from 'lucide-react';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import './SaveStampSheet.scss';

const SAVE_OPTIONS = [
  {
    key: 'original',
    tint: 'sky',
    Icon: ImageDown,
    title: '원본 사진으로 저장',
    desc: '우표 모양 없이 원본 그대로',
  },
  {
    key: 'stamp',
    tint: 'pink',
    Icon: Sticker,
    title: '우표로 저장',
    desc: '톱니 모양 그대로',
  },
] as const;

export type SaveKind = (typeof SAVE_OPTIONS)[number]['key'];
export type SaveResult = 'idle' | 'saving' | 'done' | 'failed';

interface SaveStampSheetProps {
  subtitle: string;
  result: SaveResult;
  /** 방금 저장한 항목 (완료 화면 문구용) */
  savedKind: SaveKind | null;
  onSave: (kind: SaveKind) => void;
  onClosed: () => void;
  /** 저장 성공 후 자동으로 닫기 위한 신호 */
  closeSignal: number;
}

/** 사진 보관함 저장 옵션 바텀시트 */
function SaveStampSheet({
  subtitle,
  result,
  savedKind,
  onSave,
  onClosed,
  closeSignal,
}: SaveStampSheetProps) {
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);

  // 부모가 신호를 올리면 닫힘 애니메이션을 시작한다
  useEffect(() => {
    if (closeSignal > 0) requestClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeSignal]);

  const savedLabel = savedKind === 'original' ? '원본 사진' : '우표';
  const finished = result === 'done' || result === 'failed';

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} save-sheet__panel`}
        role="dialog"
        aria-label="사진 보관함에 저장"
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>

          <div className="save-sheet__header">
            <h2 className="bottom-sheet__title">사진 보관함에 저장</h2>
            <p className="bottom-sheet__subtitle">
              {result === 'saving' ? '저장하는 중이에요…' : subtitle}
            </p>
          </div>
        </div>

        <div className="save-sheet__body">
          <div className={`save-sheet__list${finished ? ' save-sheet__list--hidden' : ''}`}>
            {SAVE_OPTIONS.map(({ key, tint, Icon, title, desc }) => (
              <button
                key={key}
                type="button"
                className="save-sheet__item"
                disabled={result === 'saving'}
                onClick={() => onSave(key)}
              >
                <span className={`save-sheet__icon save-sheet__icon--${tint}`}>
                  <Icon size={18} />
                </span>
                <span className="save-sheet__text">
                  <span className="save-sheet__title">{title}</span>
                  <span className="save-sheet__desc">{desc}</span>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>

          {finished && (
            <div
              className={`save-sheet__result${result === 'failed' ? ' save-sheet__result--failed' : ''}`}
            >
              <span className="save-sheet__result-badge">
                <Check size={30} />
              </span>
              <span className="save-sheet__result-title">
                {result === 'done' ? `${savedLabel}을 저장했어요` : '저장하지 못했어요'}
              </span>
              <span className="save-sheet__result-sub">
                {result === 'done' ? '사진 보관함 · 포토포 앨범' : '잠시 후 다시 시도해 주세요'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SaveStampSheet;
