const UNITS = ['', '첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
const TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];

/** 순우리말 서수 관형사: 1 → "첫", 23 → "스물세", 20 → "스무" */
export function koreanOrdinal(n: number): string {
  if (n < 1 || n > 99) return `${n}`;
  const tens = Math.floor(n / 10);
  const units = n % 10;
  if (n === 20) return '스무';
  return `${TENS[tens]}${UNITS[units]}`;
}
