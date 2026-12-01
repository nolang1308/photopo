import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Info, Check } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { stampPath } from '@/utils/stampPath';
import { CAMERA_SHAPES, findCameraShape } from '@/types/stamp';
import {
  DEFAULT_CAMERA_SHAPE_KEYS,
  MAX_CAMERA_SHAPES,
  loadCameraShapeKeys,
  saveCameraShapeKeys,
} from '@/store/cameraShapes';
import './ShapePickPage.scss';

/** 미리보기 사진 (Pencil 디자인 이미지) */
const PREVIEW_IMAGE =
  'https://images.unsplash.com/photo-1557409518-691ebcd96038?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w4NDM0ODN8MHwxfHJhbmRvbXx8fHx8fHx8fDE3ODc5MDg3NjR8&ixlib=rb-4.1.0&q=80&w=1080';

/**
 * 1 · 우표 모양 선택
 * 촬영 화면 칩에 올릴 우표 모양을 최대 5개까지 고르는 설정 페이지.
 * 저장하기를 누르면 카메라에 반영된다.
 */
function ShapePickPage() {
  const navigate = useNavigate();
  const clipId = useId();
  const [selectedKeys, setSelectedKeys] = useState<string[]>(DEFAULT_CAMERA_SHAPE_KEYS);
  const [previewKey, setPreviewKey] = useState('portrait');
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    loadCameraShapeKeys().then((keys) => {
      setSelectedKeys(keys);
      setPreviewKey(keys[0] ?? 'portrait');
    });
  }, []);

  const toggle = (key: string) => {
    setPreviewKey(key);
    setSelectedKeys((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length < MAX_CAMERA_SHAPES) return [...prev, key];
      return prev;
    });
  };

  const handleSave = () => {
    saveCameraShapeKeys(selectedKeys);
    navigate('/gallery');
  };

  const shape = findCameraShape(previewKey);
  const { preview } = shape;
  const previewPath = stampPath(
    preview.width,
    preview.height,
    preview.teethX,
    preview.teethY,
    preview.toothRadius,
  );

  return (
    <div className="shape-pick-page">
      <StatusBar />

      <div className="shape-pick-page__top-bar">
        <button
          type="button"
          className="shape-pick-page__round-button"
          aria-label="닫기"
          onClick={() => navigate('/gallery')}
        >
          <X size={19} />
        </button>
        <h1 className="shape-pick-page__title">우표 모양</h1>
        <button
          type="button"
          className="shape-pick-page__round-button shape-pick-page__round-button--help"
          aria-label="도움말"
          onClick={() => setShowHelp(true)}
        >
          <Info size={18} />
        </button>
      </div>

      <div className="shape-pick-page__content">
        <div className="shape-pick-page__preview">
          <div className="shape-pick-page__preview-box">
            <svg
              key={previewKey}
              className="shape-pick-page__preview-stamp"
              width={preview.width}
              height={preview.height}
              viewBox={`0 0 ${preview.width} ${preview.height}`}
              role="presentation"
            >
              <defs>
                <clipPath id={clipId}>
                  <path d={previewPath} />
                </clipPath>
              </defs>
              <image
                href={PREVIEW_IMAGE}
                width={preview.width}
                height={preview.height}
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${clipId})`}
              />
            </svg>
          </div>
          <span key={previewKey} className="shape-pick-page__caption">
            {shape.label} · {shape.ratioText} · {shape.description}
          </span>
        </div>

        <div className="shape-pick-page__section">
          <div className="shape-pick-page__section-header">
            <span className="shape-pick-page__section-label">카메라에 올릴 모양 고르기</span>
            <div className="shape-pick-page__section-tools">
              {selectedKeys.length > 0 && (
                <button
                  type="button"
                  className="shape-pick-page__clear"
                  onClick={() => setSelectedKeys([])}
                >
                  전체 해제
                </button>
              )}
              <span className="shape-pick-page__section-count">
                {selectedKeys.length} / {MAX_CAMERA_SHAPES}
              </span>
            </div>
          </div>

          <div className="shape-pick-page__grid">
            {CAMERA_SHAPES.map((s) => {
              const order = selectedKeys.indexOf(s.key);
              const active = order >= 0;
              const { icon } = s;
              return (
                <button
                  key={s.key}
                  type="button"
                  className={`shape-pick-page__shape${active ? ' shape-pick-page__shape--active' : ''}`}
                  onClick={() => toggle(s.key)}
                >
                  {active && <span className="shape-pick-page__shape-order">{order + 1}</span>}
                  <span className="shape-pick-page__shape-box">
                    <svg
                      width={icon.width}
                      height={icon.height}
                      viewBox={`0 0 ${icon.width} ${icon.height}`}
                      role="presentation"
                    >
                      <path
                        d={stampPath(icon.width, icon.height, icon.teethX, icon.teethY, icon.toothRadius)}
                        fill={active ? '#FFA9C4' : '#FFD3E0'}
                      />
                    </svg>
                  </span>
                  <span className="shape-pick-page__shape-name">{s.label}</span>
                  <span className="shape-pick-page__shape-ratio">{s.ratioText}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button type="button" className="shape-pick-page__cta" onClick={handleSave}>
          <Check size={18} />
          <span>저장하기</span>
        </button>
      </div>

      {showHelp && (
        <div className="shape-pick-page__help">
          <div className="shape-pick-page__help-dim" onClick={() => setShowHelp(false)} />
          <div className="shape-pick-page__help-panel" role="dialog" aria-label="우표 모양 도움말">
            <span className="shape-pick-page__help-icon">
              <Info size={26} />
            </span>
            <h2 className="shape-pick-page__help-title">우표 모양 고르기</h2>
            <ul className="shape-pick-page__help-list">
              <li>
                카드를 탭해 카메라에 올릴 우표 모양을
                <br />
                <b>최대 {MAX_CAMERA_SHAPES}개</b>까지 고를 수 있어요.
              </li>
              <li>선택한 번호 순서 그대로 촬영 화면의 모양 버튼에 표시돼요.</li>
              <li>
                <b>저장하기</b>를 눌러야 변경한 내용이 카메라에 적용돼요.
              </li>
            </ul>
            <button
              type="button"
              className="shape-pick-page__help-confirm"
              onClick={() => setShowHelp(false)}
            >
              알겠어요
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShapePickPage;
