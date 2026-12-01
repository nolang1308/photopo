import type { Album } from '@/types/album';

/** 처음 실행할 때 만들어지는 기본 앨범 (이후에는 사용자가 자유롭게 추가·삭제) */
export const SEED_ALBUMS: Album[] = [
  {
    id: 'travel',
    name: '여행의 조각',
    category: '여행',
    tint: 'pink',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'daily',
    name: '매일의 일상',
    category: '일상',
    tint: 'sky',
    createdAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'season',
    name: '계절 수집',
    category: '계절',
    tint: 'yellow',
    createdAt: '2026-01-03T00:00:00.000Z',
  },
  {
    id: 'sweet',
    name: '달콤한 순간',
    category: '음식',
    tint: 'pink',
    createdAt: '2026-01-04T00:00:00.000Z',
  },
  {
    id: 'sky',
    name: '하늘 모음',
    category: '계절',
    tint: 'sky',
    createdAt: '2026-01-05T00:00:00.000Z',
  },
];
