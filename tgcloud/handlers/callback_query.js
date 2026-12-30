import { api } from 'sdk';
import { getRates } from '../lib/rates.js';
import { keyboard, priceList } from '../lib/text.js';
import { buildChart, chartCoin, RANGES } from '../lib/chart.js';
import { isSudo } from '../lib/config.js';
import { panelCallback } from '../lib/panel.js';
import { loadEmojis } from '../lib/emoji.js';
import { sendChart } from '../lib/send.js';
import { sendLeaderboard, isPeriod } from '../lib/leaderboard.js';

export default async function (query) {
  await api.answerCallbackQuery({ callback_query_id: query.id });
  if (!query.message) return;
  const chat_id = query.message.chat.id;
  const message_id = query.message.message_id;
  const [action, a, range, quote] = (query.data ?? '').split(':');

  if (action === 'e' || action === 'r') {
    if (isSudo(query.from)) await panelCallback(chat_id, query.from.id, action, a);
    return;
  }

  if (action === 'n' && chartCoin(a)) return sendChart(chat_id, a);

  if (action === 'l' && isPeriod(a)) {
    // زیر عکس پیام جدید، در خود لیدربرد ویرایش
    return sendLeaderboard(chat_id, a, query.message.photo ? undefined : message_id);
  }

  if (action === 'c' && chartCoin(a) && Object.hasOwn(RANGES, range) && ['irt', 'usdt'].includes(quote)) {
    try {
      const { url, caption, reply_markup } = await buildChart(a, range, quote);
      await api.editMessageMedia({
        chat_id,
        message_id,
        media: { type: 'photo', media: url, caption, parse_mode: 'HTML' },
        reply_markup,
      });
    } catch (e) {
      if (!e.description?.includes('not modified')) console.error(e);
    }
    return;
  }

  if (action !== 'fiat' && action !== 'crypto') return;
  try {
    const text = priceList(await getRates(), action, await loadEmojis());
    await api.editMessageText({ chat_id, message_id, text, reply_markup: keyboard });
  } catch (e) {
    if (!e.description?.includes('not modified')) console.error(e);
  }
}
