import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Album, Images, Camera } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import StampPhoto from '@/components/StampPhoto';
import { useStamps } from '@/store/StampContext';
import { stampPath } from '@/utils/stampPath';
import { koreanOrdinal } from '@/utils/koreanOrdinal';
import type { StampShapeKey } from '@/types/stamp';
import './StampSavedPage.scss';

/** 촬영 데이터 없이 직접 접근했을 때 표시하는 예시 이미지 (Pencil 디자인 이미지) */
const FALLBACK_STAMP_IMAGE =
  'https://images.unsplash.com/photo-1690897912044-a3f9ed1836af?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDc0MjB8&ixlib=rb-4.1.0&q=80&w=1080';

interface SavedState {
  imageUrl?: string;
  /** 이번에 담은 우표 수 */
  count?: number;
  shapeKey?: StampShapeKey;
}

/** 3 · 저장 완료 */
function StampSavedPage() {
  const navigate = useNavigate();
  const { stamps } = useStamps();
  const state = (useLocation().state ?? {}) as SavedState;

  const now = new Date();
  const monthCount = stamps.filter((s) => {
    const d = new Date(s.createdAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
  const ordinal = koreanOrdinal(Math.max(monthCount, 1));

  return (
    <div className="stamp-saved-page">
      <div className="stamp-saved-page__blob stamp-saved-page__blob--sky" />
      <div className="stamp-saved-page__blob stamp-saved-page__blob--yellow" />

      <StatusBar />

      <div className="stamp-saved-page__body">
        <div className="stamp-saved-page__highlight">
          <span className="stamp-saved-page__soft-circle" />

          <svg
            className="stamp-saved-page__old-stamp"
            width={168}
            height={200}
            viewBox="0 0 168 200"
            role="presentation"
          >
            <path d={stampPath(168, 200, 5, 6, 9.33)} fill="#CBEAF8" />
          </svg>

          <div className="stamp-saved-page__new-stamp">
            {state.imageUrl ? (
              <img src={state.imageUrl} alt="새로 저장한 우표" />
            ) : (
              <StampPhoto
                width={168}
                height={200}
                teethX={5}
                teethY={6}
                toothRadius={9.33}
                src={FALLBACK_STAMP_IMAGE}
                alt="새로 저장한 우표"
              />
            )}
          </div>

          <div className="stamp-saved-page__badge">
            <span className="stamp-saved-page__badge-inner">
              <Check size={26} />
            </span>
          </div>
        </div>

        <div className="stamp-saved-page__copy">
          <h1 className="stamp-saved-page__title">
            {(state.count ?? 1) > 1 ? `우표 ${state.count}장을 담았어요` : '포토포에 담았어요'}
          </h1>
          <p className="stamp-saved-page__description">
            오늘의 우표가 사진첩에 도착했어요.
            <br />
            이번 달에 모은 {ordinal} 번째 우표예요.
          </p>
        </div>

        <div className="stamp-saved-page__album-tag">
          <Album size={15} />
          <span>{now.getMonth() + 1}월의 우표 앨범에 저장됨</span>
        </div>
      </div>

      <div className="stamp-saved-page__actions">
        <button
          type="button"
          className="stamp-saved-page__go-gallery"
          onClick={() => navigate('/gallery')}
        >
          <Images size={19} />
          <span>사진첩으로 가기</span>
        </button>
        <button
          type="button"
          className="stamp-saved-page__more"
          onClick={() => navigate('/camera')}
        >
          <Camera size={18} />
          <span>우표 더 찍기</span>
        </button>
      </div>

    </div>
  );
}

export default StampSavedPage;
