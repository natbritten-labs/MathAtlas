/** A number to fixed decimals with a true minus sign. */
export function num(x: number, digits = 2): string {
  const s = x.toFixed(digits);
  // avoid "−0.00"
  return Number(s) === 0 ? (0).toFixed(digits) : s.replace('-', '−');
}

/** Tick marks at multiples of π/2 across [from, to], with their labels. */
export function piTicks(from: number, to: number): { ticks: number[]; fmt: (v: number) => string } {
  const ticks: number[] = [];
  for (let i = Math.ceil(from / (Math.PI / 2) - 1e-9); i * (Math.PI / 2) <= to + 1e-9; i++) ticks.push((i * Math.PI) / 2);
  const fmt = (v: number) => {
    const h = Math.round(v / (Math.PI / 2));
    if (h === 0) return '0';
    const sign = h < 0 ? '−' : '';
    const a = Math.abs(h);
    return a === 2 ? `${sign}π` : a === 1 ? `${sign}π/2` : `${sign}${a}π/2`;
  };
  return { ticks, fmt };
}
