import { api } from 'sdk';
import { getMarket } from './market.js';
import { em, loadEmojis } from './emoji.js';
import { GECKO } from './market.js';
import { num, pct, tehranNow } from './format.js';

const PERIODS = { '1h': '1 ساعت', '24h': '24 ساعت', '7d': '7 روز', '30d': '1 ماه', '1y': '1 سال' };
export const isPeriod = (p) => Object.hasOwn(PERIODS, p);

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function build(period) {
  const field = `price_change_percentage_${period}_in_currency`;
  const top = (await getMarket())
    .filter((c) => Number.isFinite(c[field]))
    .sort((a, b) => b[field] - a[field])
    .slice(0, 10);
  const map = await loadEmojis().catch(() => ({}));
  const coinOf = Object.fromEntries(Object.entries(GECKO).map(([c, id]) => [id, c]));
  const medals = ['🥇', '🥈', '🥉'];
  const lines = top.map((c, i) =>
    `${medals[i] ?? `${i + 1}.`} ${em(map, coinOf[c.id])} <b>${escape(c.symbol.toUpperCase())}</b>  ${pct(c[field])}  |  $${num(c.current_price)}`);

  return {
    text: `🏆 <b>بیشترین سود - ${PERIODS[period]}</b>\nبین 100 ارز اول بازار\n\n${lines.join('\n')}\n\n🕒 ${tehranNow()} (ایران)`,
    reply_markup: {
      inline_keyboard: [Object.entries(PERIODS).map(([k, v]) => ({
        text: v, callback_data: `l:${k}`, ...(k === period ? { style: 'primary' } : {}),
      }))],
    },
    parse_mode: 'HTML',
  };
}

export async function sendLeaderboard(chat_id, period = '24h', message_id) {
  try {
    const content = await build(period);
    if (message_id) await api.editMessageText({ chat_id, message_id, ...content });
    else await api.sendMessage({ chat_id, ...content });
  } catch (e) {
    if (e.description?.includes('not modified')) return;
    console.error(e);
    await api.sendMessage({ chat_id, text: 'دریافت لیدربرد ناموفق بود. کمی بعد دوباره امتحان کن.' });
  }
}
