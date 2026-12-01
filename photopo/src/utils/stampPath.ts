/**
 * 우표 모양 SVG path 생성기.
 * Pencil 디자인의 우표 geometry와 동일한 규칙:
 * - 사각형 가장자리를 따라 반원(반지름 r) 톱니를 안쪽으로 파낸다
 * - 한 변의 길이 L, 톱니 개수 n일 때 톱니 사이 간격 g = (L - 2rn) / n,
 *   변의 시작/끝 여백은 g / 2
 */
/** 우표 모양을 CSS mask로 쓸 수 있는 data URL로 만든다 */
export function stampMaskUrl(
  width: number,
  height: number,
  teethX: number,
  teethY: number,
  toothRadius: number,
): string {
  const d = stampPath(width, height, teethX, teethY, toothRadius);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='none'><path d='${d}' fill='#000'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function stampPath(
  width: number,
  height: number,
  teethX: number,
  teethY: number,
  toothRadius: number,
): string {
  const r = toothRadius;
  const d = r * 2;
  const gx = (width - teethX * d) / teethX;
  const gy = (height - teethY * d) / teethY;
  const sx = gx / 2;
  const sy = gy / 2;
  const f = (n: number) => String(Math.round(n * 100) / 100);

  let p = `M0 0l${f(sx)} 0`;
  for (let i = 0; i < teethX; i++) {
    p += `a${f(r)} ${f(r)} 0 0 0 ${f(d)} 0`;
    p += `l${f(i < teethX - 1 ? gx : sx)} 0`;
  }
  p += `l0 ${f(sy)}`;
  for (let i = 0; i < teethY; i++) {
    p += `a${f(r)} ${f(r)} 0 0 0 0 ${f(d)}`;
    p += `l0 ${f(i < teethY - 1 ? gy : sy)}`;
  }
  p += `l-${f(sx)} 0`;
  for (let i = 0; i < teethX; i++) {
    p += `a${f(r)} ${f(r)} 0 0 0 -${f(d)} 0`;
    p += `l-${f(i < teethX - 1 ? gx : sx)} 0`;
  }
  p += `l0 -${f(sy)}`;
  for (let i = 0; i < teethY; i++) {
    p += `a${f(r)} ${f(r)} 0 0 0 0 -${f(d)}`;
    if (i < teethY - 1) p += `l0 -${f(gy)}`;
  }
  return p + 'z';
}
