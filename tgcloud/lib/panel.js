import { api, kv } from 'sdk';
import { CRYPTO, FIAT } from './rates.js';
import { DEFAULTS, loadEmojis, saveEmojis, em, button } from './emoji.js';

const NAMES = { ...FIAT, ...CRYPTO };
const stateKey = (userId) => `panel:${userId}`;

function view(map) {
  const buttons = Object.keys(NAMES).map((c) => button(map, c, c.toUpperCase(), `e:${c}`));
  const rows = [];
  for (let i = 0; i < buttons.length; i += 3) rows.push(buttons.slice(i, i + 3));
  return {
    text: '⚙️ <b>پنل ایموجی</b>\nارزی که می‌خواهی ایموجی‌اش را عوض کنی انتخاب کن:',
    parse_mode: 'HTML',
    reply_markup: { inline_keyboard: rows },
  };
}

export async function openPanel(chat_id) {
  await api.sendMessage({ chat_id, ...view(await loadEmojis()) });
}

export async function panelCallback(chat_id, userId, action, coin) {
  if (!Object.hasOwn(NAMES, coin)) return;
  const map = await loadEmojis();

  if (action === 'r') {
    delete map[coin];
    await saveEmojis(map);
    await kv.delete(stateKey(userId));
    await api.sendMessage({ chat_id, text: `♻️ ایموجی ${coin.toUpperCase()} به پیش‌فرض برگشت: ${DEFAULTS[coin]}` });
    return openPanel(chat_id);
  }

  await kv.set(stateKey(userId), coin, { ttl: 600 });
  await api.sendMessage({
    chat_id,
    parse_mode: 'HTML',
    text: `ایموجی فعلی <b>${NAMES[coin]}</b>: ${em(map, coin)}\n\nایموجی جدید را در جواب همین پیام بفرست.\nلغو: /cancel`,
    reply_markup: { inline_keyboard: [[{ text: '♻️ بازگشت به پیش‌فرض', callback_data: `r:${coin}` }]] },
  });
}

// اگر سودو در حال تنظیم ایموجی بود true برمی‌گرداند
export async function panelMessage(message) {
  const chat_id = message.chat.id;
  const key = stateKey(message.from.id);
  const coin = await kv.get(key, { consistent: true });
  if (!coin) return false;

  const text = message.text?.trim() ?? '';
  if (text.startsWith('/')) {
    await kv.delete(key);
    if (text !== '/cancel') return false;
    await api.sendMessage({ chat_id, text: 'لغو شد.' });
    return true;
  }

  let value;
  const custom = message.entities?.find((e) => e.type === 'custom_emoji');
  if (custom) {
    value = {
      id: custom.custom_emoji_id,
      alt: message.text.slice(custom.offset, custom.offset + custom.length),
    };
  } else if (/\p{Extended_Pictographic}/u.test(text) && [...text].length <= 8 && !/[\p{L}\p{N}<>&]/u.test(text)) {
    value = { alt: text };
  } else {
    await api.sendMessage({ chat_id, text: 'فقط یک ایموجی بفرست. (لغو: /cancel)' });
    return true;
  }

  // هر ایموجی فقط برای یک ارز
  const map = await loadEmojis();
  const sign = (c) => map[c]?.id ?? map[c]?.alt ?? DEFAULTS[c];
  const owner = Object.keys(NAMES).find((c) => c !== coin && sign(c) === (value.id ?? value.alt));
  if (owner) {
    await api.sendMessage({ chat_id, text: `این ایموجی برای ${owner.toUpperCase()} استفاده شده. یکی دیگر بفرست.` });
    return true;
  }

  map[coin] = value;
  await saveEmojis(map);
  await kv.delete(key);
  await api.sendMessage({ chat_id, parse_mode: 'HTML', text: `✅ ثبت شد: ${em(map, coin)} ${coin.toUpperCase()}` });
  await openPanel(chat_id);
  return true;
}
