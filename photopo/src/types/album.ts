export type AlbumTint = 'pink' | 'sky' | 'yellow';

/** 처음 제공하는 기본 분류 — 사용자가 더하거나 뺄 수 있다 */
export const DEFAULT_ALBUM_CATEGORIES = ['여행', '일상', '계절', '음식'];
export type AlbumCategory = string;

export interface Album {
  id: string;
  name: string;
  category: AlbumCategory;
  tint: AlbumTint;
  createdAt: string;
}

export const ALBUM_TINTS: AlbumTint[] = ['pink', 'sky', 'yellow'];
