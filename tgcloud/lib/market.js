import { fetch, cache } from 'sdk';

export const GECKO = {
  usdt: 'tether', btc: 'bitcoin', eth: 'ethereum', gram: 'the-open-network',
  trx: 'tron', doge: 'dogecoin', sol: 'solana', bnb: 'binancecoin', xrp: 'ripple', ada: 'cardano',
  ltc: 'litecoin', link: 'chainlink', avax: 'avalanche-2', dot: 'polkadot', bch: 'bitcoin-cash',
};

// ۱۰۰ ارز اول بازار (کش ۲ دقیقه)
export async function getMarket(extraId) {
  const key = `market:${extraId ?? 'top'}`;
  const saved = await cache.get(key);
  if (saved) return saved;

  const res = await fetch(
    'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=100' +
      (extraId ? `&ids=${extraId}` : '&order=market_cap_desc') +
      '&price_change_percentage=1h,24h,7d,30d,1y',
    { headers: { Accept: 'application/json', 'User-Agent': 'currency-bot' } },
  );
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  const data = await res.json();
  await cache.set(key, data, { ttl: 120 });
  return data;
}

export const getCoin = async (coin) => (await getMarket(GECKO[coin]))[0] ?? null;
