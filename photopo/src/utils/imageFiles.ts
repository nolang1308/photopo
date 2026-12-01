import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * 우표 이미지를 파일시스템에 보관한다.
 * 설정 저장소(Preferences)에는 파일 경로만 남겨 용량 문제를 피한다.
 */
const DIRECTORY = Directory.Data;
const FOLDER = 'stamps';

function extensionOf(dataUrl: string): string {
  return dataUrl.startsWith('data:image/jpeg') ? 'jpg' : 'png';
}

function mimeOf(path: string): string {
  return path.endsWith('.jpg') ? 'image/jpeg' : 'image/png';
}

async function ensureFolder() {
  try {
    await Filesystem.mkdir({ path: FOLDER, directory: DIRECTORY, recursive: true });
  } catch {
    // 이미 있으면 무시
  }
}

/** dataURL을 파일로 저장하고 상대 경로를 돌려준다 */
export async function writeImageFile(dataUrl: string, name: string): Promise<string> {
  await ensureFolder();
  const path = `${FOLDER}/${name}.${extensionOf(dataUrl)}`;
  await Filesystem.writeFile({
    path,
    directory: DIRECTORY,
    data: dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl,
  });
  return path;
}

/** 파일 경로를 <img src>에 쓸 수 있는 URL로 바꾼다 */
export async function resolveImageFile(path: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.getUri({ path, directory: DIRECTORY });
    return Capacitor.convertFileSrc(uri);
  }
  const { data } = await Filesystem.readFile({ path, directory: DIRECTORY });
  if (typeof data === 'string') return `data:${mimeOf(path)};base64,${data}`;
  return URL.createObjectURL(data);
}

/** 우표를 지울 때 파일도 함께 정리한다 */
export async function deleteImageFile(path: string): Promise<void> {
  try {
    await Filesystem.deleteFile({ path, directory: DIRECTORY });
  } catch {
    // 이미 없으면 무시
  }
}

/** 이미지 요소·비디오 프레임 전체를 dataURL로 만든다 (원본 보관용) */
export function sourceToDataUrl(
  source: CanvasImageSource,
  width: number,
  height: number,
  options?: { mirrored?: boolean; quality?: number },
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context를 생성할 수 없습니다.');
  ctx.imageSmoothingQuality = 'high';
  if (options?.mirrored) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', options?.quality ?? 0.92);
}
