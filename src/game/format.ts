// How numbers and times read on screen. Plain functions, no browser.

const SHORT: readonly [number, string][] = [
  [1e33, 'Dc'], [1e30, 'No'], [1e27, 'Oc'], [1e24, 'Sp'], [1e21, 'Sx'], [1e18, 'Qi'], [1e15, 'Qa'],
  [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K'],
];

/** 1234 → "1,23K". With rate, small numbers keep one decimal; past 1e36, scientific. */
export function fmt(v: number, rate = false): string {
  if (v >= 1e36) return v.toExponential(2).replace('.', ',').replace('+', '');
  for (const [n, s] of SHORT) if (v >= n) {
    const q = v / n;
    if (Number.isInteger(q)) return q + s;
    const k = q < 10 ? 100 : 10;
    return (Math.floor(q * k) / k).toFixed(q < 10 ? 2 : 1).replace('.', ',') + s;
  }
  if (rate && v > 0 && v < 1) return v.toFixed(2).replace('.', ',');
  return rate && v < 100 ? (Math.round(v * 10) / 10).toFixed(1).replace('.', ',') : String(Math.floor(v + 1e-9));
}

/** 0.125 → "12,5%"; whole numbers show no decimal. */
export function percent(v: number): string {
  return `${(Math.round(v * 1000) / 10).toString().replace('.', ',')}%`;
}

/** Seconds as "1h 5min", "2min 3s" or "9s". */
export function span(sec: number): string {
  if (!Number.isFinite(sec)) return '-';
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = Math.floor(sec % 60);
  return h ? `${h}h ${m}min` : m ? `${m}min ${s}s` : `${s}s`;
}
