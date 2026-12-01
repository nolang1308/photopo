/** Pencil 우표 크기별 톱니 사양 (00 · 공용 컴포넌트 기준) */
const SPECS: Record<string, { teethX: number; teethY: number; toothRadius: number }> = {
  '300x356': { teethX: 9, teethY: 9, toothRadius: 9.33 },
  '232x176': { teethX: 7, teethY: 5, toothRadius: 9.28 },
  '168x200': { teethX: 5, teethY: 6, toothRadius: 9.33 },
  '100x120': { teethX: 3, teethY: 4, toothRadius: 8.4 },
};

export function stampSpec(width: number, height: number) {
  return SPECS[`${width}x${height}`] ?? { teethX: 5, teethY: 6, toothRadius: 9.33 };
}
