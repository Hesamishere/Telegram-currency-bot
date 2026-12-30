import { api } from 'sdk';
import { chartCoin } from '../lib/chart.js';
import { sendLeaderboard } from '../lib/leaderboard.js';
import { isSudo } from '../lib/config.js';
import { openPanel, panelMessage } from '../lib/panel.js';
import { sendChart } from '../lib/send.js';
import { getRates } from '../lib/rates.js';
import { HELP, keyboard, parseQuery, convert } from '../lib/text.js';

export default async function (message) {
  if (!message.text) return;
  const chat_id = message.chat.id;

  if (message.text === '/id') {
    await api.sendMessage({ chat_id, text: String(message.from.id) });
    return;
  }
  if (message.chat.type === 'private' && isSudo(message.from)) {
    if (message.text === '/panel') return openPanel(chat_id);
    if (await panelMessage(message)) return;
  }
  if (/^(\/leaderboard|\/top|لیدربرد)(@\w+)?$/i.test(message.text.trim())) {
    await sendLeaderboard(chat_id);
    return;
  }

  const query = parseQuery(message.text);

  if (!query) {
    // در گروه‌ها به پیام‌های نامربوط جواب نده
    if (message.chat.type !== 'private' && !message.text.startsWith('/start')) return;
    await api.sendMessage({ chat_id, text: HELP, reply_markup: keyboard });
    return;
  }

  // «گرام» یا «۱ تتر» ← نمودار
  const coin = chartCoin(query.from);
  if (coin && query.amount === 1 && query.to === 'irt') {
    await sendChart(chat_id, coin);
    return;
  }

  let text;
  try {
    text = convert(await getRates(), query);
  } catch (e) {
    console.error(e);
    text = 'دریافت قیمت ناموفق بود. کمی بعد دوباره امتحان کن.';
  }
  await api.sendMessage({ chat_id, text });
}
