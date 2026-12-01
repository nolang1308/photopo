import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, PenLine, Check } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { useStamps } from '@/store/StampContext';
import { useDiaries } from '@/store/DiaryContext';
import type { DiaryDraft } from '@/pages/DiaryWritePage/draft';
import './DiaryPickPage.scss';

const FILTER_CHIPS = ['전체', '이번 주', '일기 없는 우표'];

interface PickState {
  /** swap = 대표 우표 교체, add = 우표 더 붙이기 */
  mode?: 'swap' | 'add';
  draft?: DiaryDraft;
  entryId?: string;
}

/** "8월 24일" */
function dateLabel(iso: string) {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

/** 2 · 일기 쓸 우표 고르기 */
function DiaryPickPage() {
  const navigate = useNavigate();
  const { stamps } = useStamps();
  const { entries } = useDiaries();
  const state = (useLocation().state ?? {}) as PickState;

  const adding = state.mode === 'add';

  const [filter, setFilter] = useState('전체');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // 일기에 이미 쓰인 우표
  const usedIds = useMemo(
    () => new Set(entries.flatMap((e) => e.stampIds)),
    [entries],
  );

  // 덧붙이기는 대표 우표를 찍은 그날의 우표만 보여준다
  const mainStampId = state.draft?.stampIds[0];
  const mainStamp = stamps.find((s) => s.id === mainStampId);
  const diaryDay = mainStamp?.createdAt.slice(0, 10);

  const visibleStamps = useMemo(() => {
    const list = [...stamps].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (adding) {
      return list.filter(
        (s) => s.id !== mainStampId && (!diaryDay || s.createdAt.slice(0, 10) === diaryDay),
      );
    }
    if (filter === '이번 주') {
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      return list.filter((s) => new Date(s.createdAt).getTime() >= weekAgo);
    }
    if (filter === '일기 없는 우표') return list.filter((s) => !usedIds.has(s.id));
    return list;
  }, [stamps, filter, usedIds, adding, mainStampId, diaryDay]);

  // 덧붙이기는 여러 장을 한 번에 고른다 (이미 붙인 우표는 미리 선택된 상태)
  const [selectedIds, setSelectedIds] = useState<string[]>(
    () => state.draft?.stampIds.slice(1) ?? [],
  );

  const toggle = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );

  // 한 장만 고르는 모드에서는 목록이 바뀌어도 항상 유효한 우표를 가리킨다
  const selected =
    visibleStamps.find((s) => s.id === selectedId) ?? visibleStamps[0] ?? null;

  const canSubmit = adding ? selectedIds.length > 0 : !!selected;

  const goWrite = () => {
    if (!canSubmit) return;
    navigate('/diary/write', {
      state: {
        stampId: adding ? undefined : selected?.id,
        stampIds: adding ? selectedIds : undefined,
        mode: state.mode ?? 'swap',
        draft: state.draft,
        entryId: state.entryId,
      },
      replace: true,
    });
  };

  return (
    <div className="diary-pick-page">
      <StatusBar />

      <div className="diary-pick-page__top-bar">
        <button type="button" className="diary-pick-page__cancel" onClick={() => navigate(-1)}>
          취소
        </button>
        <h1 className="diary-pick-page__title">우표 고르기</h1>
        <span className="diary-pick-page__right" />
      </div>

      <div className="diary-pick-page__content">
        <div className="diary-pick-page__guide">
          <Sparkles size={18} />
          <span>
            {adding
              ? `${diaryDay ? dateLabel(diaryDay) : '그날'}에 찍은 우표를 골라주세요`
              : '일기를 남길 우표를 하나 골라주세요'}
          </span>
        </div>

        {!adding && (
        <div className="diary-pick-page__chips">
          {FILTER_CHIPS.map((label) => (
            <button
              key={label}
              type="button"
              className={`diary-pick-page__chip${label === filter ? ' diary-pick-page__chip--active' : ''}`}
              onClick={() => setFilter(label)}
            >
              {label}
            </button>
          ))}
        </div>
        )}

        <div className="diary-pick-page__grid">
          {visibleStamps.map((stamp) => {
            const active = adding
              ? selectedIds.includes(stamp.id)
              : selected?.id === stamp.id;
            const date = new Date(stamp.createdAt);
            return (
              <button
                key={stamp.id}
                type="button"
                className={`diary-pick-page__cell${active ? ' diary-pick-page__cell--on' : ''}`}
                onClick={() => (adding ? toggle(stamp.id) : setSelectedId(stamp.id))}
              >
                <span className="diary-pick-page__stamp-box">
                  <img className="diary-pick-page__stamp" src={stamp.imageUrl} alt="" />
                  {active && (
                    <span className="diary-pick-page__check">
                      <Check size={11} />
                    </span>
                  )}
                </span>
                <span
                  className={`diary-pick-page__date${active ? ' diary-pick-page__date--active' : ''}`}
                >
                  {date.getMonth() + 1}월 {date.getDate()}일
                </span>
              </button>
            );
          })}

          {visibleStamps.length === 0 && (
            <p className="diary-pick-page__empty">
              {adding
                ? '그날 찍은 다른 우표가 없어요.'
                : stamps.length === 0
                  ? '아직 모은 우표가 없어요.\n카메라로 첫 우표를 만들어 보세요.'
                  : '이 조건에 맞는 우표가 없어요.'}
            </p>
          )}
        </div>

      </div>

      <div className="diary-pick-page__footer">
        <button
          type="button"
          className="diary-pick-page__cta"
          disabled={!canSubmit}
          onClick={goWrite}
        >
          <PenLine size={18} />
          <span>
            {adding
              ? `우표 ${selectedIds.length}장 붙이기`
              : '이 우표로 일기 쓰기'}
          </span>
        </button>
      </div>
    </div>
  );
}

export default DiaryPickPage;
