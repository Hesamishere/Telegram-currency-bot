import { api } from 'sdk';
import { buildChart } from './chart.js';

export async function sendChart(chat_id, coin, range = '1d', quote = 'irt') {
  try {
    const { url, caption, reply_markup } = await buildChart(coin, range, quote);
    await api.sendPhoto({ chat_id, photo: url, caption, parse_mode: 'HTML', reply_markup });
  } catch (e) {
    console.error(e);
    await api.sendMessage({ chat_id, text: 'ساخت نمودار ناموفق بود. کمی بعد دوباره امتحان کن.' });
  }
}
