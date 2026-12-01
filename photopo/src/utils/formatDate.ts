/** "2026년 4월 12일" 형식으로 포맷 */
export function formatKoreanDate(date: Date): string {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

/** "2026년 8월 28일 오후 3시 24분" 형식으로 포맷 */
export function formatKoreanDateTime(date: Date): string {
  const hours = date.getHours();
  const meridiem = hours < 12 ? '오전' : '오후';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${meridiem} ${hour12}시 ${date.getMinutes()}분`;
}

/** "8월 24일 토" 형식 (일기 카드) */
export function formatDiaryDate(date: Date): string {
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${weekday}`;
}

/** "8월 24일 토요일" 형식 (일기 상단) */
export function formatDiaryFullDate(date: Date): string {
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${weekday}요일`;
}

/** Date → "YYYY-MM-DD" (로컬 기준) */
export function dayKey(date: Date): string {
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}
