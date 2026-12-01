/** 일기 한 편 */
export interface DiaryEntry {
  id: string;
  /** 일기에 붙인 우표들 (첫 번째가 대표 우표) */
  stampIds: string[];
  title: string;
  body: string;
  mood: DiaryMood;
  weather: DiaryWeather;
  place?: string;
  tags?: string[];
  /** 일기가 담는 날짜 (대표 우표를 찍은 날) */
  date: string;
  createdAt: string;
  updatedAt: string;
}

export const DIARY_MOODS = ['설렘', '기쁨', '잔잔', '울적', '고요'] as const;
export const DIARY_WEATHERS = ['맑음', '구름', '비', '눈'] as const;

export type DiaryMood = (typeof DIARY_MOODS)[number];
export type DiaryWeather = (typeof DIARY_WEATHERS)[number];

/** 목록 카드의 감정 배지 색 */
export const MOOD_TINTS: Record<DiaryMood, 'pink' | 'sky' | 'yellow'> = {
  설렘: 'pink',
  기쁨: 'yellow',
  잔잔: 'sky',
  울적: 'sky',
  고요: 'sky',
};
