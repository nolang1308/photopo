import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  CalendarDays,
  PenLine,
  X,
  ChevronLeft,
  ChevronRight,
  NotebookPen,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { useDiaries } from '@/store/DiaryContext';
import { useStamps } from '@/store/StampContext';
import { MOOD_TINTS } from '@/types/diary';
import { dayKey, formatDiaryDate } from '@/utils/formatDate';
import './DiaryPage.scss';

const WEEK_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

/** "YYYY-MM" → "8월" */
function monthLabel(key: string) {
  return `${Number(key.slice(5, 7))}월`;
}

/** 1 · 일기 홈 */
function DiaryPage() {
  const navigate = useNavigate();
  const { entries } = useDiaries();
  const { stamps } = useStamps();

  const today = dayKey(new Date());
  const todayStampCount = stamps.filter((s) => s.createdAt.slice(0, 10) === today).length;

  // 일기가 있는 달 (최신순)
  const months = useMemo(() => {
    const set = new Set(entries.map((e) => e.date.slice(0, 7)));
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [entries]);

  const [month, setMonth] = useState<string>('all');
  const [day, setDay] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // 검색창이 열릴 때 바로 입력할 수 있게 한다
  useEffect(() => {
    if (searching) searchInputRef.current?.focus();
  }, [searching]);

  // 달력이 보고 있는 달
  const calendarMonth = month === 'all' ? today.slice(0, 7) : month;
  const [calYear, calMonthNum] = calendarMonth.split('-').map(Number);

  const keyword = query.trim().toLowerCase();

  const visibleEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (day) {
        if (entry.date.slice(0, 10) !== day) return false;
      } else if (month !== 'all' && entry.date.slice(0, 7) !== month) {
        return false;
      }
      if (!keyword) return true;
      const haystack = [
        entry.title,
        entry.body,
        entry.mood,
        entry.weather,
        entry.place ?? '',
        ...(entry.tags ?? []),
        formatDiaryDate(new Date(entry.date)),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });
  }, [entries, month, day, keyword]);

  // 달력 격자: 그 달 1일의 요일만큼 빈 칸을 앞에 둔다
  const calendarCells = useMemo(() => {
    const first = new Date(calYear, calMonthNum - 1, 1);
    const lastDate = new Date(calYear, calMonthNum, 0).getDate();
    const cells: (number | null)[] = Array.from({ length: first.getDay() }, () => null);
    for (let d = 1; d <= lastDate; d += 1) cells.push(d);
    return cells;
  }, [calYear, calMonthNum]);

  const daysWithEntry = useMemo(
    () => new Set(entries.map((e) => e.date.slice(0, 10))),
    [entries],
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonthNum - 1 + delta, 1);
    setMonth(`${next.getFullYear()}-${`${next.getMonth() + 1}`.padStart(2, '0')}`);
    setDay(null);
  };

  const stampOf = (entry: { stampIds: string[] }) =>
    stamps.find((s) => s.id === entry.stampIds[0]);

  const listLabel = day
    ? `${formatDiaryDate(new Date(day))}의 일기`
    : month === 'all'
      ? '모든 일기'
      : `${monthLabel(month)}의 일기`;

  // 지금 보고 있는 달보다 이전에 일기가 있는 달
  const previousMonth = month === 'all' ? undefined : months.find((m) => m < month);

  return (
    <div className="diary-page">
      <div className="diary-page__scroll">
        <StatusBar />

        <div className="diary-page__header">
          <div className="diary-page__header-left">
            <h1 className="diary-page__title">일기</h1>
            <span className="diary-page__sub">우표에 남긴 마음 {entries.length}편</span>
          </div>
          <div className="diary-page__header-actions">
            <button
              type="button"
              className={`diary-page__round-button${searching ? ' diary-page__round-button--on' : ''}`}
              aria-label={searching ? '검색 닫기' : '일기 검색'}
              onClick={() => {
                setSearching((v) => !v);
                setQuery('');
              }}
            >
              {searching ? <X size={18} /> : <Search size={18} />}
            </button>
            <button
              type="button"
              className={`diary-page__round-button${showCalendar ? ' diary-page__round-button--on' : ''}`}
              aria-label="달력으로 찾기"
              onClick={() => setShowCalendar((v) => !v)}
            >
              <CalendarDays size={18} />
            </button>
          </div>
        </div>

        <div className="diary-page__content">
          <div
            className={`diary-page__collapse${searching ? ' diary-page__collapse--open' : ''}`}
          >
            <div className="diary-page__collapse-inner">
            <label className="diary-page__search-field">
              <Search size={16} />
              <input
                ref={searchInputRef}
                className="diary-page__search-input"
                type="text"
                value={query}
                placeholder="제목, 내용, 태그로 찾기"
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="diary-page__search-clear"
                  aria-label="검색어 지우기"
                  onClick={() => setQuery('')}
                >
                  <X size={14} />
                </button>
              )}
            </label>
            </div>
          </div>

          <div
            className={`diary-page__collapse${showCalendar ? ' diary-page__collapse--open' : ''}`}
          >
            <div className="diary-page__collapse-inner">
            <div className="diary-page__calendar">
              <div className="diary-page__calendar-head">
                <button
                  type="button"
                  className="diary-page__calendar-arrow"
                  aria-label="이전 달"
                  onClick={() => shiftMonth(-1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="diary-page__calendar-title">
                  {calYear}년 {calMonthNum}월
                </span>
                <button
                  type="button"
                  className="diary-page__calendar-arrow"
                  aria-label="다음 달"
                  onClick={() => shiftMonth(1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="diary-page__calendar-week">
                {WEEK_LABELS.map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <div className="diary-page__calendar-grid">
                {calendarCells.map((date, i) => {
                  if (date === null) return <span key={`blank-${i}`} />;
                  const key = `${calendarMonth}-${`${date}`.padStart(2, '0')}`;
                  const has = daysWithEntry.has(key);
                  const isToday = key === today;
                  const on = day === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`diary-page__calendar-day${has ? ' diary-page__calendar-day--has' : ''}${isToday ? ' diary-page__calendar-day--today' : ''}${on ? ' diary-page__calendar-day--on' : ''}`}
                      onClick={() => setDay(on ? null : key)}
                    >
                      {date}
                    </button>
                  );
                })}
              </div>
              <div className="diary-page__calendar-legend">
                <span className="diary-page__legend">
                  <i className="diary-page__legend-dot" />
                  일기 쓴 날
                </span>
                <span className="diary-page__legend">
                  <i className="diary-page__legend-today" />
                  오늘
                </span>
              </div>
            </div>
            </div>
          </div>

          <button
            type="button"
            className="diary-page__write-cta"
            onClick={() => navigate(stamps.length > 0 ? '/diary/pick' : '/camera')}
          >
            <span className="diary-page__cta-text">
              <span className="diary-page__cta-line1">
                {stamps.length === 0
                  ? '아직 모은 우표가 없어요'
                  : todayStampCount > 0
                    ? `오늘 모은 우표가 ${todayStampCount}장 있어요`
                    : `모은 우표 ${stamps.length}장이 기다리고 있어요`}
              </span>
              <span className="diary-page__cta-line2">
                {stamps.length === 0
                  ? '카메라로 첫 우표를 만들어 보세요'
                  : '우표를 고르고 그날의 마음을 적어보세요'}
              </span>
            </span>
            <span className="diary-page__cta-button">
              <PenLine size={20} />
            </span>
          </button>

          {months.length > 0 && (
            <div className="diary-page__month-chips">
              {['all', ...months].map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`diary-page__month-chip${key === month ? ' diary-page__month-chip--active' : ''}`}
                  onClick={() => {
                    setMonth(key);
                    setDay(null);
                  }}
                >
                  {key === 'all' ? '전체' : monthLabel(key)}
                </button>
              ))}
            </div>
          )}

          <span className="diary-page__list-label">{listLabel}</span>

          <div className="diary-page__list">
            {visibleEntries.map((entry) => {
              const stamp = stampOf(entry);
              return (
                <button
                  key={entry.id}
                  type="button"
                  className="diary-page__card"
                  onClick={() => navigate(`/diary/${entry.id}`)}
                >
                  {stamp ? (
                    <img
                      className="diary-page__card-stamp"
                      src={stamp.imageUrl}
                      alt={entry.title}
                    />
                  ) : (
                    <span className="diary-page__card-noimage">
                      <NotebookPen size={20} />
                    </span>
                  )}
                  <span className="diary-page__card-text">
                    <span className="diary-page__card-meta">
                      <span className="diary-page__card-date">
                        {formatDiaryDate(new Date(entry.date))}
                      </span>
                      <span
                        className={`diary-page__mood diary-page__mood--${MOOD_TINTS[entry.mood]}`}
                      >
                        {entry.mood}
                      </span>
                    </span>
                    <span className="diary-page__card-title">{entry.title || '제목 없음'}</span>
                    <span className="diary-page__card-body">{entry.body}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {visibleEntries.length === 0 && (
            <div className="diary-page__empty">
              <span className="diary-page__empty-icon">
                {keyword ? <Search size={24} /> : <NotebookPen size={24} />}
              </span>
              <p className="diary-page__empty-title">
                {keyword
                  ? `‘${query.trim()}’와 맞는 일기가 없어요`
                  : entries.length === 0
                    ? '아직 쓴 일기가 없어요'
                    : '이 기간에 쓴 일기가 없어요'}
              </p>
              <p className="diary-page__empty-sub">
                {entries.length === 0
                  ? '우표를 고르고 그날의 마음을 적어보세요'
                  : '다른 달이나 날짜를 골라보세요'}
              </p>
            </div>
          )}

          {previousMonth && (
            <button
              type="button"
              className="diary-page__more"
              onClick={() => {
                setMonth(previousMonth);
                setDay(null);
              }}
            >
              {monthLabel(previousMonth)} 일기 보기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default DiaryPage;
