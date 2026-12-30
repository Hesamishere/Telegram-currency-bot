// همه‌ی اعداد با رقم انگلیسی
export const num = (n, digits) =>
  Number.isFinite(n)
    ? n.toLocaleString('en-US', { maximumFractionDigits: digits ?? (n >= 100 ? 0 : n >= 1 ? 2 : 6) })
    : '—';

export const compact = (n) => {
  if (!Number.isFinite(n)) return '—';
  for (const [size, unit] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']]) {
    if (n >= size) return `${(n / size).toFixed(2)}${unit}`;
  }
  return num(n, 0);
};

export const pct = (p) =>
  Number.isFinite(p) ? `${p >= 0 ? '🟢 +' : '🔴 -'}${Math.abs(p).toFixed(2)}%` : '—';

// تاریخ شمسی و ساعت تهران (UTC+3:30)
export function tehranNow(ms = Date.now()) {
  const d = new Date(ms + 12600000);
  const gy = d.getUTCFullYear(), gm = d.getUTCMonth() + 1, gd = d.getUTCDate();
  const offsets = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) + gd + offsets[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  const p = (x) => String(x).padStart(2, '0');
  return `${jy}/${p(jm)}/${p(jd)} - ${d.toISOString().slice(11, 19)}`;
}
