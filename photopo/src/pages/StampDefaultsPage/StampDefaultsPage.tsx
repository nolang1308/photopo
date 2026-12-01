import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Check } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { stampPath } from '@/utils/stampPath';
import './StampDefaultsPage.scss';

const PREVIEW_IMAGE =
  'https://images.unsplash.com/photo-1774974074435-92e8f5dd766c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDczMzN8&ixlib=rb-4.1.0&q=80&w=1080';

const SHAPES = [
  { key: 'portrait', label: '세로형', width: 168, height: 200, teethX: 5, teethY: 6, r: 9.33, iconW: 34, iconH: 42 },
  { key: 'landscape', label: '가로형', width: 200, height: 152, teethX: 7, teethY: 5, r: 8, iconW: 42, iconH: 34 },
  { key: 'square', label: '정사각', width: 176, height: 176, teethX: 4, teethY: 4, r: 12.3, iconW: 38, iconH: 38 },
];

const PERFORATION_SIZES = [
  { key: 'fine', label: '촘촘하게', scale: 0.65 },
  { key: 'normal', label: '보통', scale: 1 },
  { key: 'chunky', label: '큼직하게', scale: 1.45 },
];

const TONES = [
  { key: 'original', label: '원본', color: null },
  { key: 'pink', label: '핑크', color: '#FFD3E0' },
  { key: 'sky', label: '하늘', color: '#CBEAF8' },
  { key: 'yellow', label: '노랑', color: '#FFEDBE' },
  { key: 'cream', label: '크림', color: '#F3E9DC' },
];

/** 우표 기본 설정 */
function StampDefaultsPage() {
  const navigate = useNavigate();
  const clipId = useId();

  const [shapeKey, setShapeKey] = useState('portrait');
  const [sizeKey, setSizeKey] = useState('normal');
  const [toneKey, setToneKey] = useState('original');

  const shape = SHAPES.find((s) => s.key === shapeKey) ?? SHAPES[0];
  const size = PERFORATION_SIZES.find((s) => s.key === sizeKey) ?? PERFORATION_SIZES[1];
  const tone = TONES.find((t) => t.key === toneKey) ?? TONES[0];

  const previewPath = stampPath(
    shape.width,
    shape.height,
    shape.teethX,
    shape.teethY,
    shape.r * size.scale,
  );

  return (
    <div className="stamp-defaults-page">
      <StatusBar />

      <div className="stamp-defaults-page__top-bar">
        <button
          type="button"
          className="stamp-defaults-page__back"
          aria-label="뒤로 가기"
          onClick={() => navigate('/settings')}
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="stamp-defaults-page__title">우표 기본 설정</h1>
      </div>

      <div className="stamp-defaults-page__content">
        <div className="stamp-defaults-page__preview">
          <svg
            className="stamp-defaults-page__preview-stamp"
            width={shape.width}
            height={shape.height}
            viewBox={`0 0 ${shape.width} ${shape.height}`}
            role="presentation"
          >
            <defs>
              <clipPath id={clipId}>
                <path d={previewPath} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clipId})`}>
              <image
                href={PREVIEW_IMAGE}
                width={shape.width}
                height={shape.height}
                preserveAspectRatio="xMidYMid slice"
              />
              {tone.color && (
                <rect
                  width={shape.width}
                  height={shape.height}
                  fill={tone.color}
                  style={{ mixBlendMode: 'multiply' }}
                  opacity={0.55}
                />
              )}
            </g>
          </svg>
          <span className="stamp-defaults-page__preview-caption">
            {shape.label} · 톱니 {size.label === '보통' ? '보통' : size.label} · {tone.label} 톤
          </span>
        </div>

        <section className="stamp-defaults-page__section">
          <span className="stamp-defaults-page__section-label">우표 모양</span>
          <div className="stamp-defaults-page__shape-options">
            {SHAPES.map((s) => {
              const active = s.key === shapeKey;
              return (
                <button
                  key={s.key}
                  type="button"
                  className={`stamp-defaults-page__shape${active ? ' stamp-defaults-page__shape--active' : ''}`}
                  onClick={() => setShapeKey(s.key)}
                >
                  <span className="stamp-defaults-page__shape-icon-wrap">
                    <svg
                      width={s.iconW}
                      height={s.iconH}
                      viewBox={`0 0 ${s.iconW} ${s.iconH}`}
                      role="presentation"
                    >
                      <path
                        d={stampPath(s.iconW, s.iconH, 3, 3, 3)}
                        fill={active ? '#FFA9C4' : '#FFD3E0'}
                      />
                    </svg>
                  </span>
                  <span className="stamp-defaults-page__shape-label">{s.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="stamp-defaults-page__section">
          <span className="stamp-defaults-page__section-label">톱니 크기</span>
          <div className="stamp-defaults-page__segmented">
            {PERFORATION_SIZES.map((s) => {
              const active = s.key === sizeKey;
              return (
                <button
                  key={s.key}
                  type="button"
                  className={`stamp-defaults-page__segment${active ? ' stamp-defaults-page__segment--active' : ''}`}
                  onClick={() => setSizeKey(s.key)}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="stamp-defaults-page__section">
          <span className="stamp-defaults-page__section-label">사진 톤</span>
          <div className="stamp-defaults-page__swatches">
            {TONES.map((t) => {
              const active = t.key === toneKey;
              return (
                <button
                  key={t.key}
                  type="button"
                  className={`stamp-defaults-page__swatch${active ? ' stamp-defaults-page__swatch--active' : ''}`}
                  style={{ background: t.color ?? '#FFFFFF' }}
                  aria-label={`${t.label} 톤`}
                  onClick={() => setToneKey(t.key)}
                >
                  {active && <Check size={18} />}
                </button>
              );
            })}
          </div>
        </section>

        <button
          type="button"
          className="stamp-defaults-page__save"
          onClick={() => navigate('/settings')}
        >
          이 설정으로 저장하기
        </button>
      </div>
    </div>
  );
}

export default StampDefaultsPage;
