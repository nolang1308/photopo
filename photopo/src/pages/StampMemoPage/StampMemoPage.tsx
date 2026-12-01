import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, CloudCheck, Trash2 } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import StampPhoto from '@/components/StampPhoto';
import DeleteStampDialog from '@/components/DeleteStampDialog';
import { useStamps } from '@/store/StampContext';
import { formatKoreanDate } from '@/utils/formatDate';
import './StampMemoPage.scss';

const MAX_LENGTH = 200;

/** Pencil "3 · 메모 편집" 예시 데이터 */
const SAMPLE_MEMO = '골목 끝에서 갑자기 벚꽃이 쏟아졌다. 바람이 불 때마다 꽃잎이 어깨에 내려앉아서 한참을 그냥 서 있었다. 이 날의 공기를 오래';
const SAMPLE_PREVIEW_IMAGE =
  'https://images.unsplash.com/photo-1589479388920-1ab0d68f37a0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDczOTF8&ixlib=rb-4.1.0&q=80&w=1080';
const DELETE_THUMB_IMAGE =
  'https://images.unsplash.com/photo-1619974577273-34cca5a6c41f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDc0OTl8&ixlib=rb-4.1.0&q=80&w=1080';

const QUICK_TAGS = ['# 설렘', '# 포근함', '# 그리움', '# 산책 중'];


/** 3 · 메모 편집 */
function StampMemoPage() {
  const navigate = useNavigate();
  const { stampId } = useParams();
  const { stamps, updateStamp, removeStamp } = useStamps();

  const stamp = stamps.find((s) => s.id === stampId);
  const [text, setText] = useState(stamp ? (stamp.memo ?? '') : SAMPLE_MEMO);
  const [showDelete, setShowDelete] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const title = stamp ? '나의 우표' : '봄날의 골목길';
  const dateText = stamp
    ? formatKoreanDate(new Date(stamp.createdAt))
    : '2026년 4월 12일 · 서울 익선동';

  /** 빠른 문구를 커서 위치와 상관없이 끝에 덧붙인다 */
  const appendText = (value: string) => {
    setText((prev) => (prev + value).slice(0, MAX_LENGTH));
    textareaRef.current?.focus();
  };

  const handleSave = () => {
    if (stamp) updateStamp(stamp.id, { memo: text.trim() || undefined });
    navigate(-1);
  };

  const handleDelete = () => {
    if (stamp) removeStamp(stamp.id);
    navigate('/gallery');
  };

  return (
    <div className="stamp-memo-page">
      <div className="stamp-memo-page__blob" />

      <StatusBar />

      <div className="stamp-memo-page__top-bar">
        <button
          type="button"
          className="stamp-memo-page__back"
          aria-label="뒤로 가기"
          onClick={() => navigate(-1)}
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="stamp-memo-page__top-title">메모 쓰기</h1>
        <button type="button" className="stamp-memo-page__save" onClick={handleSave}>
          저장
        </button>
      </div>

      <div className="stamp-memo-page__content">
        <div className="stamp-memo-page__preview">
          {stamp ? (
            <img className="stamp-memo-page__preview-img" src={stamp.imageUrl} alt="" />
          ) : (
            <StampPhoto
              width={72}
              height={86}
              teethX={3}
              teethY={4}
              toothRadius={6}
              src={SAMPLE_PREVIEW_IMAGE}
              alt=""
            />
          )}
          <div className="stamp-memo-page__preview-text">
            <span className="stamp-memo-page__preview-title">{title}</span>
            <span className="stamp-memo-page__preview-date">{dateText}</span>
            <span className="stamp-memo-page__preview-badge">뒷면에 남기는 글</span>
          </div>
        </div>

        <div className="stamp-memo-page__editor">
          <textarea
            ref={textareaRef}
            className="stamp-memo-page__editor-input"
            value={text}
            maxLength={MAX_LENGTH}
            placeholder="이 우표에 남기고 싶은 이야기를 적어보세요"
            onChange={(e) => setText(e.target.value)}
          />
          <div className="stamp-memo-page__editor-footer">
            <span className="stamp-memo-page__autosave">
              <CloudCheck size={14} />
              <span>쓰는 동안 자동으로 보관돼요</span>
            </span>
            <span className="stamp-memo-page__char-count">
              {text.length} / {MAX_LENGTH}
            </span>
          </div>
        </div>

        <div className="stamp-memo-page__quick-tags">
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className="stamp-memo-page__quick-tag"
              onClick={() => appendText(`${text && !text.endsWith(' ') ? ' ' : ''}${tag}`)}
            >
              {tag}
            </button>
          ))}
        </div>

        <button type="button" className="stamp-memo-page__delete" onClick={() => setShowDelete(true)}>
          <Trash2 size={14} />
          <span>이 우표 삭제하기</span>
        </button>
      </div>

      {showDelete && (
        <DeleteStampDialog
          thumbnail={
            stamp ? (
              <img className="stamp-memo-page__delete-thumb" src={stamp.imageUrl} alt="" />
            ) : (
              <StampPhoto width={46} height={55} teethX={3} teethY={4} toothRadius={3.9} src={DELETE_THUMB_IMAGE} alt="" />
            )
          }
          title={title}
          dateText={stamp ? dateText : '2026년 4월 12일 · 익선동 산책'}
          onDelete={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </div>
  );
}

export default StampMemoPage;
