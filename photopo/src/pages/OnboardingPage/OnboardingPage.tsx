import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import StampPhoto from '@/components/StampPhoto';
import PrimaryButton from '@/components/PrimaryButton';
import './OnboardingPage.scss';

const U = (id: string, sig: string) =>
  `https://images.unsplash.com/${id}?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=${sig}&ixlib=rb-4.1.0&q=80&w=1080`;

/** 우표 사진 한 장을 히어로 안 정해진 자리에 놓는다 */
function Stamp({
  x,
  y,
  width,
  height,
  teethX,
  teethY,
  toothRadius,
  rotation,
  src,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  teethX: number;
  teethY: number;
  toothRadius: number;
  rotation?: number;
  src: string;
}) {
  return (
    <div className="onboarding-page__pinned" style={{ left: x, top: y }}>
      <StampPhoto
        width={width}
        height={height}
        teethX={teethX}
        teethY={teethY}
        toothRadius={toothRadius}
        rotation={rotation}
        src={src}
        alt="예시 우표"
      />
    </div>
  );
}

/** 1 · 찍은 사진이 작은 우표가 돼요 */
function HeroIntro() {
  return (
    <>
      <Stamp
        x={14}
        y={14}
        width={238}
        height={130}
        teethX={7}
        teethY={4}
        toothRadius={9.1}
        rotation={4}
        src={U('photo-1572537165377-627a37043464', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDg2OTR8')}
      />
      <Stamp
        x={264}
        y={4}
        width={110}
        height={172}
        teethX={3}
        teethY={5}
        toothRadius={9.63}
        rotation={-6}
        src={U('photo-1612182857156-b3af41251cbe', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDg2OTR8')}
      />
      <Stamp
        x={34}
        y={170}
        width={134}
        height={134}
        teethX={4}
        teethY={4}
        toothRadius={9.38}
        rotation={-5}
        src={U('photo-1700127272763-b775d79ecd8c', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDg3NDB8')}
      />
      <Stamp
        x={198}
        y={196}
        width={96}
        height={118}
        teethX={3}
        teethY={3}
        toothRadius={8.96}
        rotation={7}
        src={U('photo-1554692936-82776f9406db', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDg2OTV8')}
      />
    </>
  );
}

/** 2 · 우표 모양을 골라서 찍어요 */
const SHAPE_OPTIONS = [
  { key: 'portrait', label: '세로형', w: 30, h: 42 },
  { key: 'mini', label: '미니', w: 20, h: 25 },
  { key: 'square', label: '정사각', w: 40, h: 40 },
  { key: 'landscape', label: '가로형', w: 52, h: 36 },
  { key: 'panorama', label: '파노라마', w: 62, h: 32, active: true },
];

function HeroShapes() {
  return (
    <>
      <Stamp
        x={8}
        y={16}
        width={238}
        height={130}
        teethX={7}
        teethY={4}
        toothRadius={9.1}
        rotation={3}
        src={U('photo-1724055651461-a2bc8f7cf808', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU4MDN8')}
      />
      <Stamp
        x={262}
        y={18}
        width={110}
        height={172}
        teethX={3}
        teethY={5}
        toothRadius={9.63}
        rotation={4}
        src={U('photo-1748543679944-fa70e4955c25', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU4MDR8')}
      />
      <Stamp
        x={88}
        y={144}
        width={66}
        height={80}
        teethX={2}
        teethY={3}
        toothRadius={8}
        rotation={-9}
        src={U('photo-1650419424455-d0513aaf0dd6', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU4MDV8')}
      />

      <div className="onboarding-page__shape-card" style={{ left: 20, top: 236 }}>
        <div className="onboarding-page__shape-row">
          {SHAPE_OPTIONS.map(({ key, label, w, h, active }) => (
            <div key={key} className="onboarding-page__shape">
              <span
                className={`onboarding-page__shape-box${active ? ' onboarding-page__shape-box--on' : ''}`}
                style={{ width: w, height: h }}
              />
              <span
                className={`onboarding-page__shape-label${active ? ' onboarding-page__shape-label--on' : ''}`}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** 3 · 모은 우표를 앨범으로 정리해요 */
function HeroAlbums() {
  return (
    <>
      <span
        className="onboarding-page__album-tab onboarding-page__album-tab--yellow"
        style={{ left: 238, top: 46, transform: 'rotate(5deg)' }}
      >
        계절
      </span>
      <span
        className="onboarding-page__album-card onboarding-page__album-card--yellow"
        style={{ left: 58, top: 68, width: 282, height: 212, transform: 'rotate(5deg)' }}
      />
      <span
        className="onboarding-page__album-tab onboarding-page__album-tab--sky"
        style={{ left: 96, top: 66, transform: 'rotate(-2.5deg)' }}
      >
        일상
      </span>
      <span
        className="onboarding-page__album-card onboarding-page__album-card--sky"
        style={{ left: 50, top: 90, width: 298, height: 202, transform: 'rotate(-2.5deg)' }}
      />

      <div
        className="onboarding-page__album-front"
        style={{ left: 36, top: 104, width: 318, height: 208 }}
      >
        <div className="onboarding-page__album-header">
          <span className="onboarding-page__album-name">여행</span>
          <span className="onboarding-page__album-count">우표 24장</span>
        </div>
        <Stamp
          x={20}
          y={58}
          width={100}
          height={120}
          teethX={3}
          teethY={4}
          toothRadius={8.4}
          rotation={-3}
          src={U('photo-1711903005183-b500b1f571d2', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU2MjZ8')}
        />
        <Stamp
          x={108}
          y={54}
          width={100}
          height={120}
          teethX={3}
          teethY={4}
          toothRadius={8.4}
          rotation={2}
          src={U('photo-1742691857691-f223c6711b62', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU2MDF8')}
        />
        <Stamp
          x={200}
          y={60}
          width={100}
          height={120}
          teethX={3}
          teethY={4}
          toothRadius={8.4}
          rotation={-3}
          src={U('photo-1600273970168-c3db62dcf905', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU2MjV8')}
        />
      </div>
    </>
  );
}

/** 4 · 우표 한 장에 그날의 일기를 적어요 */
function HeroDiary() {
  return (
    <>
      <Stamp
        x={26}
        y={71}
        width={168}
        height={200}
        teethX={5}
        teethY={6}
        toothRadius={9.33}
        rotation={-5}
        src={U('photo-1764423805989-ec426dfb8de8', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU2MTd8')}
      />

      <div
        className="onboarding-page__diary-card"
        style={{ left: 184, top: 125, width: 187, transform: 'rotate(-4deg)' }}
      >
        <div className="onboarding-page__diary-header">
          <span className="onboarding-page__diary-date">9월 12일</span>
          <span className="onboarding-page__diary-mood">설렘</span>
        </div>
        <span className="onboarding-page__diary-time">금요일 · 오후 6시 20분</span>
        <span className="onboarding-page__diary-divider" />
        <p className="onboarding-page__diary-body">
          오래 걸었던 골목길, 노란 간판 앞에서 한 컷.
        </p>
      </div>

      <span className="onboarding-page__diary-check" style={{ left: 11, top: 56 }}>
        <Check size={16} />
      </span>
    </>
  );
}

/** 5 · 이제 나만의 포토포를 시작해요 */
const START_STAMPS = [
  ['photo-1563306206-900cc99112fc', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU1MjN8'],
  ['photo-1694396724332-7c40703fdc99', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU1MjR8'],
  ['photo-1564327367587-8808ebf012fe', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU1MjV8'],
  ['photo-1657055931395-5651b0b5b631', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU1MjZ8'],
  ['photo-1686419639074-a6e1784fe2a3', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU1MjZ8'],
  ['photo-1650098665386-2b37bbe4e357', 'M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5OTU1Mjd8'],
];

function HeroStart() {
  return (
    <div
      className="onboarding-page__box-card"
      style={{ left: 45, top: 36, width: 300 }}
    >
      <div className="onboarding-page__box-header">
        <span className="onboarding-page__box-title">나의 포토포</span>
        <span className="onboarding-page__box-count">128장</span>
      </div>
      {[0, 1].map((row) => (
        <div key={row} className="onboarding-page__box-row">
          {START_STAMPS.slice(row * 3, row * 3 + 3).map(([id, sig]) => (
            <StampPhoto
              key={id}
              width={82}
              height={98}
              teethX={3}
              teethY={3}
              toothRadius={8}
              src={U(id, sig)}
              alt="모은 우표"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

interface Slide {
  key: string;
  badge: string;
  badgeTint?: 'pink';
  title: ReactNode;
  description: ReactNode;
  hero: ReactNode;
}

const SLIDES: Slide[] = [
  {
    key: 'intro',
    badge: '첫 번째 이야기',
    title: (
      <>
        찍은 사진이
        <br />
        작은 우표가 돼요
      </>
    ),
    description: (
      <>
        카메라로 담은 순간을 우표 모양 그대로 오려
        <br />
        포토포에 차곡차곡 모아보세요.
      </>
    ),
    hero: <HeroIntro />,
  },
  {
    key: 'shapes',
    badge: '두 번째 이야기',
    title: (
      <>
        우표 모양을
        <br />
        골라서 찍어요
      </>
    ),
    description: (
      <>
        세로형부터 파노라마까지, 원하는 비율을
        <br />
        먼저 고르고 셔터를 누르면 돼요.
      </>
    ),
    hero: <HeroShapes />,
  },
  {
    key: 'albums',
    badge: '세 번째 이야기',
    title: (
      <>
        모은 우표를
        <br />
        앨범으로 정리해요
      </>
    ),
    description: (
      <>
        여행, 일상, 계절처럼 마음 가는 주제로
        <br />
        우표를 묶어 나만의 앨범을 만들어요.
      </>
    ),
    hero: <HeroAlbums />,
  },
  {
    key: 'diary',
    badge: '네 번째 이야기',
    title: (
      <>
        우표 한 장에
        <br />
        그날의 일기를 적어요
      </>
    ),
    description: (
      <>
        마음에 드는 우표를 고르고 날짜와 기분,
        <br />
        그날의 짧은 문장을 함께 남겨보세요.
      </>
    ),
    hero: <HeroDiary />,
  },
  {
    key: 'start',
    badge: '마지막 이야기',
    badgeTint: 'pink',
    title: (
      <>
        이제 나만의
        <br />
        포토포를 시작해요
      </>
    ),
    description: (
      <>
        오늘 찍은 첫 사진이
        <br />
        당신의 첫 번째 우표가 될 거예요.
      </>
    ),
    hero: <HeroStart />,
  },
];

/** 2~6 · 온보딩 (좌우로 넘겨보는 다섯 장) */
function OnboardingPage() {
  const navigate = useNavigate();
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const last = index === SLIDES.length - 1;

  const scrollTo = (next: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: track.clientWidth * next, behavior: 'smooth' });
  };

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const next = Math.round(track.scrollLeft / track.clientWidth);
    setIndex((prev) => (prev === next ? prev : next));
  };

  const handleNext = () => {
    if (last) {
      navigate('/signup');
      return;
    }
    scrollTo(index + 1);
  };

  return (
    <div className="onboarding-page">
      <div className="onboarding-page__blob onboarding-page__blob--sky" />
      <div className="onboarding-page__blob onboarding-page__blob--pink" />

      <StatusBar />

      <div className="onboarding-page__top">
        <button
          type="button"
          className="onboarding-page__skip"
          onClick={() => navigate('/login')}
        >
          건너뛰기
        </button>
      </div>

      <div className="onboarding-page__track" ref={trackRef} onScroll={handleScroll}>
        {SLIDES.map((slide) => (
          <div key={slide.key} className="onboarding-page__slide">
            <div className="onboarding-page__hero">{slide.hero}</div>

            <div className="onboarding-page__copy">
              <span
                className={`onboarding-page__badge${slide.badgeTint === 'pink' ? ' onboarding-page__badge--pink' : ''}`}
              >
                {slide.badge}
              </span>
              <h2 className="onboarding-page__title">{slide.title}</h2>
              <p className="onboarding-page__description">{slide.description}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="onboarding-page__bottom">
        <div className="onboarding-page__indicators">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.key}
              type="button"
              className={`onboarding-page__indicator${i === index ? ' onboarding-page__indicator--active' : ''}`}
              aria-label={`${i + 1}번째 이야기`}
              onClick={() => scrollTo(i)}
            />
          ))}
        </div>
        <PrimaryButton onClick={handleNext}>
          {last ? '시작하기' : '다음'}
          <ArrowRight size={18} />
        </PrimaryButton>
        <button
          type="button"
          className="onboarding-page__login-link"
          onClick={() => navigate('/login')}
        >
          이미 계정이 있어요
        </button>
      </div>
    </div>
  );
}

export default OnboardingPage;
