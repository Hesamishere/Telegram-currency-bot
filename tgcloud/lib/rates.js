import { fetch, cache } from 'sdk';

export const CRYPTO = {
  usdt: 'تتر', btc: 'بیت‌کوین', eth: 'اتریوم',
  gram: 'گرام (تون)', trx: 'ترون', doge: 'دوج‌کوین', sol: 'سولانا',
  bnb: 'بایننس‌کوین', xrp: 'ریپل', ada: 'کاردانو',
  ltc: 'لایت‌کوین', link: 'چین‌لینک', avax: 'آوالانچ', dot: 'پولکادات', bch: 'بیت‌کوین کش',
};
export const FIAT = {
  usd: 'دلار آمریکا', eur: 'یورو', gbp: 'پوند', aed: 'درهم امارات', try: 'لیر ترکیه',
};

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  return res.json();
}

// قیمت هر واحد به تومان
export async function getRates() {
  const saved = await cache.get('rates');
  if (saved) return saved;

  const [nobitex, forex] = await Promise.all([
    getJson(`https://apiv2.nobitex.ir/market/stats?srcCurrency=${Object.keys(CRYPTO).join(',')}&dstCurrency=rls`),
    getJson('https://open.er-api.com/v6/latest/USD'),
  ]);

  const rates = {};
  for (const code of Object.keys(CRYPTO)) {
    const rial = Number(nobitex.stats?.[`${code}-rls`]?.latest);
    if (rial > 0) rates[code] = rial / 10;
  }
  if (!rates.usdt) throw new Error('USDT price missing');

  // ارزهای فیات: با فرض دلار ≈ تتر
  for (const code of Object.keys(FIAT)) {
    const perUsd = forex.rates?.[code.toUpperCase()];
    if (perUsd > 0) rates[code] = rates.usdt / perUsd;
  }

  await cache.set('rates', rates, { ttl: 60 });
  return rates;
}
