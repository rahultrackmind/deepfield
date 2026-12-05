const SUP: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** Number with sensible significant figures; switches to a × 10ⁿ outside 0.001–999,999. */
export function fmt(v: number, sig = 3): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e6) {
    const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(a)));
    return v.toLocaleString(undefined, {
      maximumFractionDigits: Math.min(digits, 6),
    });
  }
  const e = Math.floor(Math.log10(a));
  const m = v / 10 ** e;
  return `${m.toFixed(Math.max(0, sig - 1))} × 10${String(e)
    .split('')
    .map((c) => SUP[c])
    .join('')}`;
}

/** Seconds → readable duration. */
export function fmtDuration(s: number): string {
  if (!Number.isFinite(s)) return '∞';
  const a = Math.abs(s);
  if (a < 1e-6) return `${fmt(s * 1e9)} ns`;
  if (a < 1e-3) return `${fmt(s * 1e6)} μs`;
  if (a < 1) return `${fmt(s * 1e3)} ms`;
  if (a < 120) return `${fmt(s)} s`;
  if (a < 7200) return `${fmt(s / 60)} min`;
  if (a < 172_800) return `${fmt(s / 3600)} h`;
  if (a < 3.15576e7 * 2) return `${fmt(s / 86_400)} days`;
  return `${fmt(s / 3.15576e7)} years`;
}

/** Metres → readable distance. */
export function fmtDistance(m: number): string {
  const a = Math.abs(m);
  if (a < 1) return `${fmt(m * 100)} cm`;
  if (a < 1e4) return `${fmt(m)} m`;
  if (a < 1e10) return `${fmt(m / 1e3)} km`;
  if (a < 9.4607e14) return `${fmt(m / 1.495978707e11)} AU`;
  return `${fmt(m / 9.4607304725808e15)} ly`;
}

/** Joules → readable energy. */
export function fmtEnergy(j: number): string {
  const a = Math.abs(j);
  if (a < 1e3) return `${fmt(j)} J`;
  if (a < 1e6) return `${fmt(j / 1e3)} kJ`;
  if (a < 1e9) return `${fmt(j / 1e6)} MJ`;
  if (a < 1e12) return `${fmt(j / 1e9)} GJ`;
  if (a < 1e15) return `${fmt(j / 1e12)} TJ`;
  if (a < 1e18) return `${fmt(j / 1e15)} PJ`;
  return `${fmt(j / 1e18)} EJ`;
}

export const fmtSpeed = (ms: number): string =>
  Math.abs(ms) < 1000 ? `${fmt(ms)} m/s` : `${fmt(ms / 1000)} km/s`;
