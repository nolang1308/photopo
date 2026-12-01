import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Stamp } from '@/types/stamp';
import './StampSwiper.scss';

interface StampSwiperProps {
  stamps: Stamp[];
  /** 처음 보여줄 우표 */
  startIndex?: number;
  onClose: () => void;
  /** 지금 보고 있는 우표의 상세로 이동 */
  onOpenDetail?: (stampId: string) => void;
}

/** 우표를 좌우로 넘겨보는 전체 화면 뷰어 */
function StampSwiper({ stamps, startIndex = 0, onClose, onOpenDetail }: StampSwiperProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(startIndex);

  // 탭한 우표부터 보여준다
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollLeft = track.clientWidth * startIndex;
  }, [startIndex]);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const next = Math.round(track.scrollLeft / track.clientWidth);
    setIndex((prev) => (prev === next ? prev : next));
  };

  const current = stamps[index];

  return (
    <div className="stamp-swiper">
      <div className="stamp-swiper__dim" onClick={onClose} />

      <button
        type="button"
        className="stamp-swiper__close"
        aria-label="닫기"
        onClick={onClose}
      >
        <X size={20} />
      </button>

      {stamps.length > 1 && (
        <span className="stamp-swiper__counter">
          {index + 1} / {stamps.length}
        </span>
      )}

      <div className="stamp-swiper__track" ref={trackRef} onScroll={handleScroll}>
        {stamps.map((stamp) => (
          <div key={stamp.id} className="stamp-swiper__slide">
            <img
              className="stamp-swiper__image"
              src={stamp.imageUrl}
              alt={stamp.memo ?? '우표'}
            />
          </div>
        ))}
      </div>

      <div className="stamp-swiper__bottom">
        {stamps.length > 1 && (
          <div className="stamp-swiper__dots">
            {stamps.map((stamp, i) => (
              <span
                key={stamp.id}
                className={`stamp-swiper__dot${i === index ? ' stamp-swiper__dot--on' : ''}`}
              />
            ))}
          </div>
        )}
        {current && onOpenDetail && (
          <button
            type="button"
            className="stamp-swiper__detail"
            onClick={() => onOpenDetail(current.id)}
          >
            우표 상세 보기
          </button>
        )}
      </div>
    </div>
  );
}

export default StampSwiper;
