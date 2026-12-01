import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Repeat,
  Heart,
  Smile,
  Coffee,
  CloudRain,
  Moon,
  Sun,
  Cloud,
  Snowflake,
  ImagePlus,
  Tag,
  X,
  TriangleAlert,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { useStamps } from '@/store/StampContext';
import { useDiaries } from '@/store/DiaryContext';
import { DIARY_MOODS, DIARY_WEATHERS } from '@/types/diary';
import type { DiaryMood, DiaryWeather } from '@/types/diary';
import { formatDiaryFullDate } from '@/utils/formatDate';
import { EMPTY_DRAFT, type DiaryDraft } from './draft';
import './DiaryWritePage.scss';

const BODY_MAX = 1000;

const MOOD_ICONS: Record<DiaryMood, typeof Heart> = {
  설렘: Heart,
  기쁨: Smile,
  잔잔: Coffee,
  울적: CloudRain,
  고요: Moon,
};

const WEATHER_ICONS: Record<DiaryWeather, typeof Sun> = {
  맑음: Sun,
  구름: Cloud,
  비: CloudRain,
  눈: Snowflake,
};

interface WriteState {
  /** 우표 고르기에서 돌아오며 전달된 우표 */
  stampId?: string;
  /** 덧붙이기에서 한 번에 고른 우표들 */
  stampIds?: string[];
  mode?: 'swap' | 'add';
  draft?: DiaryDraft;
  /** 수정 중인 일기 */
  entryId?: string;
}

/** 3 · 일기 쓰기 */
function DiaryWritePage() {
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as WriteState;
  const { stamps } = useStamps();
  const { entries, addEntry, updateEntry } = useDiaries();

  const editing = entries.find((e) => e.id === state.entryId);

  // 우표 고르기에 다녀왔다면 그때 들고 간 초안을 이어서 쓴다
  const [draft, setDraft] = useState<DiaryDraft>(() => {
    const base: DiaryDraft = state.draft
      ? state.draft
      : editing
        ? {
            stampIds: editing.stampIds,
            title: editing.title,
            body: editing.body,
            mood: editing.mood,
            weather: editing.weather,
            place: editing.place ?? '',
            tags: editing.tags ?? [],
          }
        : EMPTY_DRAFT;

    // 덧붙이기에서 고른 목록으로 대표 우표 뒤를 통째로 바꾼다
    if (state.mode === 'add' && state.stampIds) {
      const main = base.stampIds[0];
      const extras = state.stampIds.filter((id) => id !== main);
      return { ...base, stampIds: main ? [main, ...extras] : extras };
    }
    if (!state.stampId) return base;
    if (state.mode === 'add') {
      return base.stampIds.includes(state.stampId)
        ? base
        : { ...base, stampIds: [...base.stampIds, state.stampId] };
    }
    return { ...base, stampIds: [state.stampId, ...base.stampIds.slice(1)] };
  });

  const [showPlace, setShowPlace] = useState(!!draft.place);
  const [showTags, setShowTags] = useState(draft.tags.length > 0);
  const [tagInput, setTagInput] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  // 한글 조합 중에 엔터가 들어오면 마지막 글자가 다시 남아 태그가 두 번 만들어진다
  const composingRef = useRef(false);

  const patch = (next: Partial<DiaryDraft>) => setDraft((prev) => ({ ...prev, ...next }));

  const mainStamp = stamps.find((s) => s.id === draft.stampIds[0]);
  const extraStamps = draft.stampIds
    .slice(1)
    .map((id) => stamps.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => !!s);

  const stampDate = mainStamp ? new Date(mainStamp.createdAt) : new Date();
  // 적어둔 게 하나라도 있으면 그냥 나가지 않는다
  const hasContent =
    draft.title.trim().length > 0 ||
    draft.body.trim().length > 0 ||
    draft.place.trim().length > 0 ||
    draft.tags.length > 0 ||
    draft.stampIds.length > 1;
  const canSave = draft.stampIds.length > 0 && draft.body.trim().length > 0;

  /** 우표를 고르러 갈 때 지금까지 쓴 내용을 함께 들고 간다 */
  const goPick = (mode: 'swap' | 'add') => {
    navigate('/diary/pick', { state: { mode, draft, entryId: state.entryId } });
  };

  const addTag = () => {
    const value = tagInput.trim().replace(/^#/, '');
    if (!value || draft.tags.includes(value)) {
      setTagInput('');
      return;
    }
    patch({ tags: [...draft.tags, value] });
    setTagInput('');
  };

  const handleSave = () => {
    if (!canSave) return;
    const payload = {
      stampIds: draft.stampIds,
      title: draft.title.trim(),
      body: draft.body.trim(),
      mood: draft.mood,
      weather: draft.weather,
      place: draft.place.trim() || undefined,
      tags: draft.tags.length > 0 ? draft.tags : undefined,
      date: (mainStamp?.createdAt ?? new Date().toISOString()).slice(0, 10),
    };

    if (editing) {
      updateEntry(editing.id, payload);
      navigate(`/diary/${editing.id}`, { replace: true });
      return;
    }
    const created = addEntry(payload);
    navigate(`/diary/${created.id}`, { replace: true });
  };

  return (
    <div className="diary-write-page">
      <StatusBar />

      <div className="diary-write-page__top-bar">
        <button
          type="button"
          className="diary-write-page__cancel"
          onClick={() => (hasContent ? setConfirmLeave(true) : navigate('/diary'))}
        >
          취소
        </button>
        <h1 className="diary-write-page__page-title">{editing ? '일기 수정' : '일기 쓰기'}</h1>
        <button
          type="button"
          className="diary-write-page__save"
          disabled={!canSave}
          onClick={handleSave}
        >
          저장
        </button>
      </div>

      {confirmLeave && (
        <div className="diary-write-page__dialog">
          <div
            className="diary-write-page__dialog-dim"
            onClick={() => setConfirmLeave(false)}
          />
          <div className="diary-write-page__dialog-panel" role="dialog" aria-label="일기 나가기">
            <span className="diary-write-page__dialog-icon">
              <TriangleAlert size={26} />
            </span>
            <p className="diary-write-page__dialog-title">나가시겠어요?</p>
            <p className="diary-write-page__dialog-desc">
              지금 나가면 적어둔 일기가
              <br />
              저장되지 않고 사라져요.
            </p>
            <div className="diary-write-page__dialog-buttons">
              <button
                type="button"
                className="diary-write-page__dialog-keep"
                onClick={() => setConfirmLeave(false)}
              >
                계속 쓸래요
              </button>
              <button
                type="button"
                className="diary-write-page__dialog-leave"
                onClick={() => navigate('/diary')}
              >
                나가기
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="diary-write-page__content">
        <div className="diary-write-page__selected">
          {mainStamp ? (
            <img
              className="diary-write-page__stamp"
              src={mainStamp.imageUrl}
              alt="선택한 우표"
            />
          ) : (
            <span className="diary-write-page__no-stamp">우표 없음</span>
          )}
          <div className="diary-write-page__stamp-info">
            <span className="diary-write-page__stamp-date">
              {formatDiaryFullDate(stampDate)}
            </span>
            {draft.place && (
              <span className="diary-write-page__stamp-place">
                <MapPin size={13} />
                <span>{draft.place}</span>
              </span>
            )}
            <button
              type="button"
              className="diary-write-page__swap"
              onClick={() => goPick('swap')}
            >
              <Repeat size={13} />
              <span>우표 바꾸기</span>
            </button>
          </div>
        </div>

        {extraStamps.length > 0 && (
          <div className="diary-write-page__extras">
            {extraStamps.map((stamp) => (
              <span key={stamp.id} className="diary-write-page__extra">
                <img
                  className="diary-write-page__extra-img"
                  src={stamp.imageUrl}
                  alt="덧붙인 우표"
                />
                <button
                  type="button"
                  className="diary-write-page__extra-remove"
                  aria-label="우표 빼기"
                  onClick={() =>
                    patch({ stampIds: draft.stampIds.filter((id) => id !== stamp.id) })
                  }
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}

        <section className="diary-write-page__section">
          <span className="diary-write-page__section-label">오늘의 마음</span>
          <div className="diary-write-page__mood-row">
            {DIARY_MOODS.map((key) => {
              const Icon = MOOD_ICONS[key];
              const active = key === draft.mood;
              return (
                <button
                  key={key}
                  type="button"
                  className={`diary-write-page__mood${active ? ' diary-write-page__mood--active' : ''}`}
                  onClick={() => patch({ mood: key })}
                >
                  <span className="diary-write-page__mood-circle">
                    <Icon size={21} />
                  </span>
                  <span className="diary-write-page__mood-label">{key}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="diary-write-page__section">
          <span className="diary-write-page__section-label">날씨</span>
          <div className="diary-write-page__weather-row">
            {DIARY_WEATHERS.map((key) => {
              const Icon = WEATHER_ICONS[key];
              const active = key === draft.weather;
              return (
                <button
                  key={key}
                  type="button"
                  className={`diary-write-page__weather${active ? ' diary-write-page__weather--active' : ''}`}
                  onClick={() => patch({ weather: key })}
                >
                  <Icon size={15} />
                  <span>{key}</span>
                </button>
              );
            })}
          </div>
        </section>

        <input
          className="diary-write-page__title-field"
          type="text"
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder="제목을 적어주세요"
        />

        <div className="diary-write-page__body-field">
          <textarea
            className="diary-write-page__body-input"
            value={draft.body}
            maxLength={BODY_MAX}
            onChange={(e) => patch({ body: e.target.value })}
            placeholder="그날의 마음을 적어보세요"
          />
          <span className="diary-write-page__counter">
            {draft.body.length} / {BODY_MAX}
          </span>
        </div>

        {showTags && (
          <div className="diary-write-page__field">
            <div className="diary-write-page__tag-list">
              {draft.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="diary-write-page__tag"
                  onClick={() => patch({ tags: draft.tags.filter((t) => t !== tag) })}
                >
                  <span>#{tag}</span>
                  <X size={11} />
                </button>
              ))}
            </div>
            <input
              className="diary-write-page__field-input"
              type="text"
              value={tagInput}
              placeholder="태그를 적고 엔터를 눌러주세요"
              onChange={(e) => setTagInput(e.target.value)}
              onCompositionStart={() => {
                composingRef.current = true;
              }}
              onCompositionEnd={() => {
                composingRef.current = false;
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                // 조합이 끝나지 않았다면 이번 엔터는 글자를 확정하는 용도다
                if (composingRef.current || e.nativeEvent.isComposing) return;
                e.preventDefault();
                addTag();
              }}
              onBlur={addTag}
            />
          </div>
        )}

        {showPlace && (
          <div className="diary-write-page__field">
            <input
              className="diary-write-page__field-input"
              type="text"
              value={draft.place}
              placeholder="어디에서 있었던 일인가요"
              onChange={(e) => patch({ place: e.target.value })}
            />
          </div>
        )}

        <div className="diary-write-page__toolbar">
          <button
            type="button"
            className="diary-write-page__tool"
            onClick={() => goPick('add')}
          >
            <ImagePlus size={15} />
            <span>우표 덧붙이기</span>
          </button>
          <button
            type="button"
            className={`diary-write-page__tool${showTags ? ' diary-write-page__tool--on' : ''}`}
            onClick={() => setShowTags((v) => !v)}
          >
            <Tag size={15} />
            <span>태그</span>
          </button>
          <button
            type="button"
            className={`diary-write-page__tool${showPlace ? ' diary-write-page__tool--on' : ''}`}
            onClick={() => setShowPlace((v) => !v)}
          >
            <MapPin size={15} />
            <span>장소</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default DiaryWritePage;
