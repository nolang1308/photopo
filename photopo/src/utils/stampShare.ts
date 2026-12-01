import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Media } from '@capacitor-community/media';

const IS_NATIVE = Capacitor.isNativePlatform();
/** 사진 보관함 안의 앨범 이름 */
const ALBUM_NAME = '포토포';

/** dataURL·파일 URL 모두 base64 문자열로 바꾼다 */
async function toBase64(url: string): Promise<{ base64: string; extension: string }> {
  if (url.startsWith('data:')) {
    return {
      base64: url.split(',')[1],
      extension: url.startsWith('data:image/jpeg') ? 'jpg' : 'png',
    };
  }

  const blob = await (await fetch(url)).blob();
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('이미지를 읽지 못했습니다.'));
    reader.readAsDataURL(blob);
  });
  return { base64, extension: blob.type === 'image/jpeg' ? 'jpg' : 'png' };
}

/** 임시 파일로 써서 네이티브가 다룰 수 있는 URI를 얻는다 */
async function writeTempFile(url: string): Promise<string> {
  const { base64, extension } = await toBase64(url);
  const { uri } = await Filesystem.writeFile({
    path: `photopo-${Date.now()}.${extension}`,
    data: base64,
    directory: Directory.Cache,
  });
  return uri;
}

/** 웹에서 파일을 내려받는 폴백 */
async function downloadUrl(url: string) {
  const blob = await (await fetch(url)).blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `photopo-${Date.now()}.${blob.type === 'image/jpeg' ? 'jpg' : 'png'}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

/** 네이티브 공유 시트를 띄운다 (메시지·메일·에어드롭 등은 여기서 고른다) */
export async function shareStamp(url: string, title: string): Promise<void> {
  if (IS_NATIVE) {
    const uri = await writeTempFile(url);
    await Share.share({ title, files: [uri] });
    return;
  }

  const blob = await (await fetch(url)).blob();
  const file = new File([blob], `photopo.${blob.type === 'image/jpeg' ? 'jpg' : 'png'}`, {
    type: blob.type || 'image/png',
  });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ title, files: [file] });
    return;
  }
  await downloadUrl(url);
}

/** 사진 보관함(포토포 앨범)에 이미지를 저장한다 */
export async function saveStampToPhotos(url: string): Promise<void> {
  if (!IS_NATIVE) {
    await downloadUrl(url);
    return;
  }

  const uri = await writeTempFile(url);

  // 포토포 앨범이 없으면 만들고, 실패하면 기본 보관함에 저장한다
  let albumIdentifier: string | undefined;
  try {
    const { albums } = await Media.getAlbums();
    const album = albums.find((a) => a.name === ALBUM_NAME);
    if (album) {
      albumIdentifier = album.identifier;
    } else {
      await Media.createAlbum({ name: ALBUM_NAME });
      const { albums: next } = await Media.getAlbums();
      albumIdentifier = next.find((a) => a.name === ALBUM_NAME)?.identifier;
    }
  } catch {
    albumIdentifier = undefined;
  }

  await Media.savePhoto({ path: uri, albumIdentifier });
}
