import { fetch, cache } from 'sdk';
import { CRYPTO, getRates } from './rates.js';
import { getCoin } from './market.js';
import { em, button as emojiButton, loadEmojis } from './emoji.js';
import { num, compact, pct, tehranNow } from './format.js';

export const RANGES = {
  '1d': { label: '24 ساعت', seconds: 86400, resolution: '15' },
  '7d': { label: '7 روز', seconds: 7 * 86400, resolution: '60' },
  '30d': { label: '1 ماه', seconds: 30 * 86400, resolution: '240' },
  '1y': { label: '1 سال', seconds: 365 * 86400, resolution: 'D' },
};

export const chartCoin = (code) => (code === 'usd' ? 'usdt' : Object.hasOwn(CRYPTO, code) ? code : null);

export function chartKeyboard(coin, range, quote, map) {
  const button = (text, r, q, active) => ({
    text, callback_data: `c:${coin}:${r}:${q}`, ...(active ? { style: 'primary' } : {}),
  });
  const rows = [Object.entries(RANGES).map(([k, v]) => button(v.label, k, quote, k === range))];
  // تتر را نمی‌شود با خودش سنجید
  if (coin !== 'usdt') {
    rows.push([
      button('تومان', range, 'irt', quote === 'irt'),
      button('USDT', range, 'usdt', quote === 'usdt'),
    ]);
  }
  rows.push([
    emojiButton(map, coin, '🔄 به‌روزرسانی', `c:${coin}:${range}:${quote}`),
    { text: '🏆 لیدربرد', callback_data: `l:${range === '1y' ? '1y' : '24h'}` },
  ]);
  return { inline_keyboard: rows };
}

function label(unix, range) {
  const iso = new Date((unix + 12600) * 1000).toISOString();
  if (range === '1d') return iso.slice(11, 16);
  if (range === '1y') return iso.slice(0, 7);
  return iso.slice(5, 10);
}

async function drawChart(coin, range, quote) {
  const key = `img:${coin}:${range}:${quote}`;
  const saved = await cache.get(key);
  if (saved) return saved;

  const { seconds, resolution } = RANGES[range];
  const to = Math.floor(Date.now() / 1000);
  const res = await fetch(
    `https://apiv2.nobitex.ir/market/udf/history?symbol=${coin.toUpperCase()}${quote.toUpperCase()}&resolution=${resolution}&from=${to - seconds}&to=${to}`,
  );
  const data = await res.json();
  if (data.s !== 'ok' || !data.c?.length) throw new Error(`no history for ${coin}/${quote}`);

  const prices = data.c.map(Number);
  const max = prices.indexOf(Math.max(...prices));
  const min = prices.indexOf(Math.min(...prices));
  const marks = (i) => (i === max || i === min ? 7 : i === prices.length - 1 ? 5 : 0);
  const glow = (width, alpha) => ({
    data: prices, borderColor: `rgba(37,99,235,${alpha})`, borderWidth: width,
    pointRadius: 0, tension: 0.4, fill: false, datalabels: { display: false },
  });
  const json = JSON.stringify;
  const unit = quote === 'irt' ? 'Toman' : 'USDT';

  // به صورت رشته تا توابع QuickChart کار کنند
  const config = `{
    type: 'line',
    data: { labels: ${json(data.t.map((x) => label(x, range)))}, datasets: [
      {
        data: ${json(prices)}, borderColor: '#2563eb', borderWidth: 3, tension: 0.4, fill: true,
        backgroundColor: getGradientFillHelper('vertical', ['rgba(37,99,235,0.35)', 'rgba(37,99,235,0)']),
        pointRadius: ${json(prices.map((_, i) => marks(i)))},
        pointBorderWidth: 3, pointBackgroundColor: '#ffffff',
        pointBorderColor: ${json(prices.map((_, i) => (i === max ? '#16a34a' : i === min ? '#dc2626' : '#2563eb')))},
        datalabels: {
          display: (c) => c.dataIndex === ${max} || c.dataIndex === ${min},
          align: (c) => (c.dataIndex === ${max} ? 'top' : 'bottom'),
          backgroundColor: (c) => (c.dataIndex === ${max} ? '#16a34a' : '#dc2626'),
          color: '#ffffff', borderRadius: 9, padding: 6, clamp: true,
          formatter: (v) => v.toLocaleString('en-US'),
        },
      },
      ${json(glow(8, 0.14))}, ${json(glow(14, 0.07))}
    ] },
    options: {
      layout: { padding: { top: 34, right: 20, bottom: 12, left: 20 } },
      plugins: {
        legend: { display: false },
        title: { display: true, text: '${coin.toUpperCase()} / ${unit}', color: '#3b2a1e', font: { size: 22 }, padding: { bottom: 30 } },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#8a7565', maxTicksLimit: 6, maxRotation: 0 } },
        y: { position: 'right', grace: '8%', grid: { color: '#efe7e0' }, ticks: { color: '#8a7565' } },
      },
    },
  }`;

  const chartRes = await fetch('https://quickchart.io/chart/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: json({ version: '4', width: 800, height: 500, backgroundColor: '#ffffff', chart: config }),
  });
  const chart = await chartRes.json();
  if (!chart.url) throw new Error('chart service failed');

  const change = ((prices.at(-1) - prices[0]) / prices[0]) * 100;
  const result = { url: chart.url, change };
  await cache.set(key, result, { ttl: 60 });
  return result;
}

export async function buildChart(coin, range, quote = 'irt') {
  if (coin === 'usdt') quote = 'irt';
  const [image, rates, market, map] = await Promise.all([
    drawChart(coin, range, quote),
    getRates().catch(() => ({})),
    getCoin(coin).catch(() => null),
    loadEmojis().catch(() => ({})),
  ]);
  const m = market ?? {};
  const p = (k) => pct(m[`price_change_percentage_${k}_in_currency`]);
  const unit = quote === 'irt' ? 'تومان' : 'USDT';

  const caption = [
    `${em(map, coin)} <b>${CRYPTO[coin]}</b> (${coin.toUpperCase()})`,
    '',
    `💵 قیمت دلاری: <b>$${num(m.current_price)}</b>`,
    `💰 قیمت تومانی: <b>${num(rates[coin])}</b> تومان`,
    `📊 تغییر نمودار (${RANGES[range].label}، ${unit}): ${pct(image.change)}`,
    '',
    '<b>تغییرات دلاری</b>',
    `<blockquote>1h: ${p('1h')}\n24h: ${p('24h')}\n7d: ${p('7d')}\n30d: ${p('30d')}\n1y: ${p('1y')}</blockquote>`,
    `🏅 رتبه مارکت کپ: ${m.market_cap_rank ? `#${m.market_cap_rank}` : '—'}`,
    `🏦 مارکت کپ: $${compact(m.market_cap)}`,
    `🔁 حجم 24 ساعت: $${compact(m.total_volume)}`,
    `🪙 عرضه در گردش: ${compact(m.circulating_supply)}`,
    `📦 عرضه کل: ${compact(m.total_supply)}`,
    `🔒 حداکثر عرضه: ${m.max_supply ? compact(m.max_supply) : 'نامحدود'}`,
    '',
    `🕒 ${tehranNow()} (ایران)`,
  ].join('\n');

  return { url: image.url, caption, reply_markup: chartKeyboard(coin, range, quote, map) };
}
