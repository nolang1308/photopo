import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { ChevronLeft, ImagePlus, Scissors, RotateCcw, MapPin } from 'lucide-react';
import StatusBar from '@/components/StatusBar';
import { stampPath } from '@/utils/stampPath';
import { cropRegionToStamp } from '@/utils/stampCrop';
import { sourceToDataUrl } from '@/utils/imageFiles';
import { CAMERA_SHAPES, findCameraShape, type StampLocation } from '@/types/stamp';
import { locationFromExif, locationFromJpeg } from '@/utils/exifLocation';
import './ImportCropPage.scss';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
    img.src = src;
  });
}

/** 갤러리에서 사진을 가져와 우표로 자르는 화면 */
function ImportCropPage() {
  const navigate = useNavigate();

  const [photo, setPhoto] = useState<string | null>(null);
  const [shapeKey, setShapeKey] = useState('portrait');
  const [error, setError] = useState('');
  // 사진에 남아 있는 촬영 위치
  const [spot, setSpot] = useState<StampLocation | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  // 사진을 끌고 확대해 담을 자리를 맞춘다
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const pinchRef = useRef<{ distance: number; scale: number } | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const shape = findCameraShape(shapeKey);
  const { guide } = shape;
  const guidePathD = stampPath(
    guide.width,
    guide.height,
    guide.teethX,
    guide.teethY,
    guide.toothRadius,
  );

  /** 기기 갤러리에서 사진을 고른다 */
  const pickPhoto = async () => {
    setError('');
    try {
      const result = await Camera.getPhoto({
        source: CameraSource.Photos,
        resultType: CameraResultType.DataUrl,
        quality: 92,
        correctOrientation: true,
        // 촬영 위치를 읽기 위해 사진에 담긴 정보도 함께 받는다
        saveToGallery: false,
      });
      if (result.dataUrl) {
        setPhoto(result.dataUrl);
        setOffset({ x: 0, y: 0 });
        setScale(1);
        // 사진이 기억하고 있는 촬영 위치를 함께 가져온다
        setSpot(locationFromExif(result.exif) ?? locationFromJpeg(result.dataUrl));
      }
    } catch {
      // 사용자가 고르기를 취소한 경우 - 조용히 넘어간다
    }
  };

  // 들어오자마자 바로 고를 수 있게 한다
  useEffect(() => {
    pickPhoto();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const distanceOf = (touches: React.TouchList) =>
    Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY,
    );

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchRef.current = { distance: distanceOf(e.touches), scale };
      dragRef.current = null;
      return;
    }
    dragRef.current = {
      x: e.touches[0].clientX - offset.x,
      y: e.touches[0].clientY - offset.y,
    };
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const ratio = distanceOf(e.touches) / pinchRef.current.distance;
      setScale(Math.min(4, Math.max(0.6, pinchRef.current.scale * ratio)));
      return;
    }
    if (!dragRef.current) return;
    setOffset({
      x: e.touches[0].clientX - dragRef.current.x,
      y: e.touches[0].clientY - dragRef.current.y,
    });
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) pinchRef.current = null;
    if (e.touches.length === 0) dragRef.current = null;
  };

  const reset = () => {
    setOffset({ x: 0, y: 0 });
    setScale(1);
  };

  /** 가이드 안에 들어온 만큼만 잘라 우표로 만든다 */
  const makeStamp = async () => {
    const guideEl = guideRef.current;
    const imgEl = imgRef.current;
    if (!photo || !guideEl || !imgEl) return;

    setBusy(true);
    setError('');
    try {
      const source = await loadImage(photo);
      const imgRect = imgEl.getBoundingClientRect();
      const guideRect = guideEl.getBoundingClientRect();
      // 화면에 그려진 크기 → 원본 픽셀로 되돌린다
      const ratio = source.naturalWidth / imgRect.width;

      const region = {
        x: (guideRect.left - imgRect.left) * ratio,
        y: (guideRect.top - imgRect.top) * ratio,
        width: guideRect.width * ratio,
        height: guideRect.height * ratio,
      };

      const imageUrl = cropRegionToStamp(source, region, {
        key: shape.key,
        label: shape.label,
        guideWidth: guide.width,
        guideHeight: guide.height,
        teethX: guide.teethX,
        teethY: guide.teethY,
        toothRadius: guide.toothRadius,
        outputScale: shape.outputScale,
      });

      const originalUrl = sourceToDataUrl(
        source,
        source.naturalWidth,
        source.naturalHeight,
      );

      navigate('/camera/preview', {
        state: {
          shots: [
            {
              id: 'import-0',
              imageUrl,
              originalUrl,
              shapeKey: shape.key,
              takenAt: new Date().toISOString(),
              location: spot,
            },
          ],
        },
      });
    } catch {
      setError('사진을 자르지 못했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="import-crop-page">
      <StatusBar />

      <div className="import-crop-page__top-bar">
        <button
          type="button"
          className="import-crop-page__round-button"
          aria-label="뒤로 가기"
          onClick={() => navigate('/gallery')}
        >
          <ChevronLeft size={19} />
        </button>
        <h1 className="import-crop-page__title">사진 가져오기</h1>
        <button
          type="button"
          className="import-crop-page__round-button"
          aria-label="사진 다시 고르기"
          onClick={pickPhoto}
        >
          <ImagePlus size={17} />
        </button>
      </div>

      <div className="import-crop-page__stage" ref={frameRef}>
        {photo ? (
          <>
            <img
              ref={imgRef}
              className="import-crop-page__photo"
              src={photo}
              alt=""
              draggable={false}
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              onTouchCancel={onTouchEnd}
            />
            <span className="import-crop-page__dim" />
            <div
              className="import-crop-page__guide"
              ref={guideRef}
              style={{ width: guide.width, height: guide.height }}
            >
              <svg
                className="import-crop-page__perforation"
                viewBox={`0 0 ${guide.width} ${guide.height}`}
                role="presentation"
              >
                <path d={guidePathD} fill="#FFFFFF14" stroke="#FFFFFF" strokeWidth={2.5} />
              </svg>
            </div>
            <div className="import-crop-page__hint">
              {spot ? <MapPin size={14} /> : <Scissors size={14} />}
              <span>
                {spot
                  ? '사진에 남은 촬영 위치도 함께 담겨요'
                  : '사진을 끌고 오므려 담을 자리를 맞춰요'}
              </span>
            </div>
          </>
        ) : (
          <button type="button" className="import-crop-page__empty" onClick={pickPhoto}>
            <span className="import-crop-page__empty-icon">
              <ImagePlus size={28} />
            </span>
            <span className="import-crop-page__empty-title">사진을 골라주세요</span>
            <span className="import-crop-page__empty-sub">
              기기에 저장된 사진을 우표로 만들 수 있어요
            </span>
          </button>
        )}
      </div>

      <div className="import-crop-page__controls">
        <div className="import-crop-page__chips">
          {CAMERA_SHAPES.filter((s) => s.inChips).map((s) => (
            <button
              key={s.key}
              type="button"
              className={`import-crop-page__chip${s.key === shapeKey ? ' import-crop-page__chip--on' : ''}`}
              onClick={() => setShapeKey(s.key)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {error && <p className="import-crop-page__error">{error}</p>}

        <div className="import-crop-page__actions">
          <button
            type="button"
            className="import-crop-page__reset"
            disabled={!photo}
            onClick={reset}
          >
            <RotateCcw size={16} />
            <span>맞춤 되돌리기</span>
          </button>
          <button
            type="button"
            className="import-crop-page__submit"
            disabled={!photo || busy}
            onClick={makeStamp}
          >
            {busy ? '자르는 중…' : '우표로 자르기'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ImportCropPage;
