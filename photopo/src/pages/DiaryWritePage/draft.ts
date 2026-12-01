import type { DiaryMood, DiaryWeather } from '@/types/diary';

/** 우표를 고르러 다녀오는 동안 들고 다니는 작성 중인 일기 */
export interface DiaryDraft {
  stampIds: string[];
  title: string;
  body: string;
  mood: DiaryMood;
  weather: DiaryWeather;
  place: string;
  tags: string[];
}

export const EMPTY_DRAFT: DiaryDraft = {
  stampIds: [],
  title: '',
  body: '',
  mood: '설렘',
  weather: '맑음',
  place: '',
  tags: [],
};
