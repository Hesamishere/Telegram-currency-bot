import { kv } from 'sdk';

export const DEFAULTS = {
  usd: '💵', eur: '💶', gbp: '💷', aed: '🕌', try: '🌙',
  usdt: '🟢', btc: '🟠', eth: '🔷', gram: '💎', trx: '🔺', doge: '🐶', sol: '🟣',
  bnb: '🟡', xrp: '💧', ada: '🔵', ltc: '🥈', link: '🔗', avax: '🏔', dot: '⚪', bch: '🍀',
};

// مقدارهای تنظیم‌شده در پنل: { btc: { alt, id } }
export async function loadEmojis() {
  return (await kv.get('emojis', { consistent: true })) ?? {};
}
export const saveEmojis = (map) => kv.set('emojis', map);

export function em(map, coin) {
  const e = map[coin];
  if (!e) return DEFAULTS[coin] ?? '🪙';
  return e.id ? `<tg-emoji emoji-id="${e.id}">${e.alt}</tg-emoji>` : e.alt;
}

// ایموجی روی دکمه
export function button(map, coin, label, data) {
  const e = map[coin];
  if (e?.id) return { text: label, callback_data: data, icon_custom_emoji_id: e.id };
  return { text: `${e?.alt ?? DEFAULTS[coin] ?? '🪙'} ${label}`, callback_data: data };
}
