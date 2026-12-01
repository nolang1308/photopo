import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

/**
 * 글을 네이티브 공유 시트로 내보낸다.
 * 공유를 쓸 수 없으면 클립보드에 복사하고 false를 돌려준다.
 */
export async function shareText(title: string, text: string): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({ title, text });
      return true;
    }
    if (navigator.share) {
      await navigator.share({ title, text });
      return true;
    }
  } catch {
    // 사용자가 취소했거나 공유를 쓸 수 없는 경우 아래로 내려간다
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // 클립보드도 막혀 있으면 조용히 넘어간다
  }
  return false;
}
