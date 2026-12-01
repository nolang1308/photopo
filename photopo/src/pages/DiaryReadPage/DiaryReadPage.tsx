import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  Ellipsis,
  Heart,
  Smile,
  Coffee,
  CloudRain,
  Moon,
  Sun,
  Cloud,
  Snowflake,
  MapPin,
  PenLine,
  Trash2,
  Lock,
} from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import StampSwiper from '@/components/StampSwiper';
import { useBottomSheet } from '@/hooks/useBottomSheet';
import { useDiaries } from '@/store/DiaryContext';
import { useStamps } from '@/store/StampContext';
import type { DiaryMood, DiaryWeather } from '@/types/diary';
import { formatDiaryFullDate, formatKoreanDateTime } from '@/utils/formatDate';
import './DiaryReadPage.scss';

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

/** 쓴 지 이만큼 지나면 고치거나 지울 수 없다 */
const EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** 4 · 일기 읽기 */
function DiaryReadPage() {
  const navigate = useNavigate();
  const { entryId } = useParams();
  const { entries, removeEntry } = useDiaries();
  const { stamps } = useStamps();

  const [showMenu, setShowMenu] = useState(false);
  // 우표를 탭하면 이 일기의 우표들을 좌우로 넘겨본다
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [showDelete, setShowDelete] = useState(false);

  const entry = entries.find((e) => e.id === entryId);

  if (!entry) {
    return (
      <div className="diary-read-page">
        <StatusBar />
        <div className="diary-read-page__missing">
          <p>일기를 찾을 수 없어요</p>
          <button type="button" onClick={() => navigate('/diary')}>
            일기 목록으로
          </button>
        </div>
      </div>
    );
  }

  const stampsOfEntry = entry.stampIds
    .map((id) => stamps.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => !!s);
  const mainStamp = stampsOfEntry[0];
  const extraStamps = stampsOfEntry.slice(1);

  const MoodIcon = MOOD_ICONS[entry.mood];
  const WeatherIcon = WEATHER_ICONS[entry.weather];

  const orderIndex = entries.length - entries.findIndex((e) => e.id === entry.id);
  const meta = `${formatKoreanDateTime(new Date(entry.createdAt))}에 남김 · ${orderIndex}번째 일기`;

  // 쓴 지 24시간이 지나면 고치거나 지울 수 없다
  const editable = Date.now() - new Date(entry.createdAt).getTime() < EDIT_WINDOW_MS;

  const goEdit = () => navigate('/diary/write', { state: { entryId: entry.id } });

  const handleDelete = () => {
    removeEntry(entry.id);
    navigate('/diary', { replace: true });
  };

  return (
    <div className="diary-read-page">
      <StatusBar />

      <div className="diary-read-page__top-bar">
        <button
          type="button"
          className="diary-read-page__round-button"
          aria-label="뒤로 가기"
          onClick={() => navigate('/diary')}
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="diary-read-page__top-title">
          {formatDiaryFullDate(new Date(entry.date))}
        </h1>
        <button
          type="button"
          className="diary-read-page__round-button diary-read-page__round-button--more"
          aria-label="더 보기"
          onClick={() => setShowMenu(true)}
        >
          <Ellipsis size={18} />
        </button>
      </div>

      <div className="diary-read-page__content">
        <div className="diary-read-page__stamp-panel">
          {mainStamp ? (
            <button
              type="button"
              className="diary-read-page__stamp-button"
              onClick={() => setViewerIndex(0)}
            >
              <img
                className="diary-read-page__stamp"
                src={mainStamp.imageUrl}
                alt={entry.title}
              />
            </button>
          ) : (
            <span className="diary-read-page__stamp-missing">우표가 삭제되었어요</span>
          )}

          {extraStamps.length > 0 && (
            <div className="diary-read-page__extras">
              {extraStamps.map((stamp, i) => (
                <button
                  key={stamp.id}
                  type="button"
                  className="diary-read-page__extra"
                  onClick={() => setViewerIndex(i + 1)}
                >
                  <img
                    className="diary-read-page__extra-img"
                    src={stamp.imageUrl}
                    alt="덧붙인 우표"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="diary-read-page__chips">
            <span className="diary-read-page__chip">
              <MoodIcon size={12} className="diary-read-page__chip-icon--pink" />
              <span>{entry.mood}</span>
            </span>
            <span className="diary-read-page__chip">
              <WeatherIcon size={12} className="diary-read-page__chip-icon--yellow" />
              <span>{entry.weather}</span>
            </span>
            {entry.place && (
              <span className="diary-read-page__chip">
                <MapPin size={12} className="diary-read-page__chip-icon--sky" />
                <span>{entry.place}</span>
              </span>
            )}
          </div>
        </div>

        <div className="diary-read-page__title-block">
          <h2 className="diary-read-page__title">{entry.title || '제목 없음'}</h2>
          <span className="diary-read-page__meta">{meta}</span>
        </div>

        <div className="diary-read-page__body-card">
          {entry.body.split('\n').map((paragraph, i) =>
            paragraph.trim() ? (
              <p key={i} className="diary-read-page__paragraph">
                {paragraph}
              </p>
            ) : null,
          )}
        </div>

        {entry.tags && entry.tags.length > 0 && (
          <div className="diary-read-page__tags">
            {entry.tags.map((tag) => (
              <span key={tag} className="diary-read-page__tag">
                #{tag}
              </span>
            ))}
          </div>
        )}

      </div>

      {viewerIndex !== null && (
        <StampSwiper
          stamps={stampsOfEntry}
          startIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onOpenDetail={(stampId) =>
            navigate(`/stamps/${stampId}`, { state: { from: `/diary/${entry.id}` } })
          }
        />
      )}

      {showMenu && (
        <DiaryMenuSheet
          editable={editable}
          onClosed={() => setShowMenu(false)}
          onEdit={goEdit}
          onDelete={() => setShowDelete(true)}
        />
      )}

      {showDelete && (
        <div className="diary-read-page__dialog">
          <div
            className="diary-read-page__dialog-dim"
            onClick={() => setShowDelete(false)}
          />
          <div className="diary-read-page__dialog-panel" role="dialog" aria-label="일기 삭제">
            <span className="diary-read-page__dialog-icon">
              <Trash2 size={26} />
            </span>
            <p className="diary-read-page__dialog-title">이 일기를 삭제할까요?</p>
            <p className="diary-read-page__dialog-desc">
              적어둔 마음은 되돌릴 수 없어요.
              <br />
              우표는 사진첩에 그대로 남아요.
            </p>
            <div className="diary-read-page__dialog-buttons">
              <button
                type="button"
                className="diary-read-page__dialog-confirm"
                onClick={handleDelete}
              >
                삭제하기
              </button>
              <button
                type="button"
                className="diary-read-page__dialog-cancel"
                onClick={() => setShowDelete(false)}
              >
                그대로 둘래요
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** ⋯ 메뉴 (수정 · 삭제) */
function DiaryMenuSheet({
  editable,
  onClosed,
  onEdit,
  onDelete,
}: {
  editable: boolean;
  onClosed: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { rootClassName, panelProps, dragHandleProps, requestClose } = useBottomSheet(onClosed);
  const [notice, setNotice] = useState('');

  const run = (action: () => void, blocked: string) => {
    if (!editable) {
      setNotice(blocked);
      return;
    }
    requestClose();
    window.setTimeout(action, 240);
  };

  return (
    <div className={rootClassName}>
      <div className="bottom-sheet__dim" onClick={requestClose} />
      <div
        {...panelProps}
        className={`${panelProps.className} diary-menu__panel`}
        role="dialog"
        aria-label="일기 메뉴"
      >
        <div className="bottom-sheet__handle" {...dragHandleProps}>
          <div className="bottom-sheet__grabber-area">
            <span className="bottom-sheet__grabber" />
          </div>
        </div>
        <div className="diary-menu__list">
          <button
            type="button"
            className={`diary-menu__item${editable ? '' : ' diary-menu__item--locked'}`}
            onClick={() => run(onEdit, '24시간이 지난 일기이므로 수정이 불가능합니다.')}
          >
            <span className="diary-menu__icon diary-menu__icon--pink">
              <PenLine size={17} />
            </span>
            <span className="diary-menu__label">일기 수정</span>
            {!editable && <Lock size={15} className="diary-menu__lock" />}
          </button>
          <button
            type="button"
            className={`diary-menu__item diary-menu__item--danger${editable ? '' : ' diary-menu__item--locked'}`}
            onClick={() => run(onDelete, '24시간이 지난 일기이므로 삭제가 불가능합니다.')}
          >
            <span className="diary-menu__icon diary-menu__icon--danger">
              <Trash2 size={17} />
            </span>
            <span className="diary-menu__label">일기 삭제</span>
            {!editable && <Lock size={15} className="diary-menu__lock" />}
          </button>
        </div>

        {notice && <p className="diary-menu__notice">{notice}</p>}
      </div>
    </div>
  );
}

export default DiaryReadPage;
