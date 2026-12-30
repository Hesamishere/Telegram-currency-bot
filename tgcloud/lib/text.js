import { CRYPTO, FIAT } from './rates.js';
import { em } from './emoji.js';

const NAMES = { ...CRYPTO, ...FIAT, irt: 'تومان' };

const ALIASES = {
  'تومان': 'irt', 'تومن': 'irt', irt: 'irt',
  'دلار': 'usd', 'یورو': 'eur', 'پوند': 'gbp', 'درهم': 'aed', 'لیر': 'try',
  'تتر': 'usdt', 'بیتکوین': 'btc', 'اتریوم': 'eth', 'گرام': 'gram', 'تون': 'gram', 'تونکوین': 'gram', ton: 'gram',
  'لایتکوین': 'ltc', 'چینلینک': 'link', 'آوالانچ': 'avax', 'پولکادات': 'dot',
  'بیت': 'btc', 'سولانا': 'sol', 'ریپل': 'xrp', 'کاردانو': 'ada', 'بایننسکوین': 'bnb',
  'ترون': 'trx', 'دوج': 'doge', 'دوجکوین': 'doge',
};

export const keyboard = {
  inline_keyboard: [[
    { text: '📈 تتر', callback_data: 'n:usdt' },
    { text: '📈 بیت‌کوین', callback_data: 'n:btc' },
    { text: '📈 گرام', callback_data: 'n:gram' },
  ], [
    { text: '💵 ارزها', callback_data: 'fiat' },
    { text: '🪙 کریپتو', callback_data: 'crypto' },
  ]],
};

export const HELP =
  'سلام 👋\n\n📈 برای نمودار اسم ارز را بفرست: بیت، تتر، گرام\n🏆 لیدربرد: /leaderboard\n🔄 تبدیل:\n\n' +
  '100 دلار\n1 تومن تتر\n500 تومن دلار\n2 میلیون و نیم به یورو';

const fmt = (n) => n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 0 : 6 });

export function priceList(rates, type, map) {
  const group = type === 'crypto' ? CRYPTO : FIAT;
  const lines = Object.keys(group)
    .filter((c) => rates[c])
    .map((c) => `${em(map, c)} ${group[c]}: ${fmt(rates[c])} تومان`);
  const note = type === 'fiat' ? '\n\n* تقریبی، بر اساس نرخ تتر' : '';
  return lines.join('\n') + note;
}

const WORDS = {
  'نیم': 0.5, 'یک': 1, 'یه': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6, 'شیش': 6,
  'هفت': 7, 'هشت': 8, 'نه': 9, 'ده': 10, 'یازده': 11, 'دوازده': 12, 'سیزده': 13,
  'چهارده': 14, 'پانزده': 15, 'پونزده': 15, 'شانزده': 16, 'شونزده': 16, 'هفده': 17,
  'هجده': 18, 'هیجده': 18, 'نوزده': 19, 'بیست': 20, 'سی': 30, 'چهل': 40, 'پنجاه': 50,
  'شصت': 60, 'هفتاد': 70, 'هشتاد': 80, 'نود': 90, 'صد': 100, 'دویست': 200, 'سیصد': 300,
  'چهارصد': 400, 'پانصد': 500, 'پونصد': 500, 'ششصد': 600, 'شیشصد': 600, 'هفتصد': 700,
  'هشتصد': 800, 'نهصد': 900,
};
const UNITS = {
  'هزار': 1e3, k: 1e3,
  'میلیون': 1e6, 'ملیون': 1e6, 'میلون': 1e6, 'م': 1e6,
  'میلیارد': 1e9, 'ملیارد': 1e9,
};
const FILLER = new Set(['به', 'to', 'چند', 'چنده', 'میشه', 'چقدر', 'چقدره', 'قیمت', 'است', 'هست', 'نمودار', 'چارت']);

function tokenize(text) {
  return text
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[,٬]/g, '')
    .replace(/[٫\/](?=\d)/g, '.')
    .replace(/[؟?!]/g, ' ')
    .toLowerCase()
    .replace(/(\d)(?=[^\d.\s])/g, '$1 ')
    .replace(/بیت[\s\u200c]*کوین/g, 'بیتکوین')
    .replace(/(تون|دوج)[\s\u200c]+کوین/g, '$1کوین')
    .replace(/می[\s\u200c]+شه/g, 'میشه')
    .replace(/(لایت)[\s\u200c]+کوین/g, '$1کوین')
    .replace(/چین[\s\u200c]+لینک/g, 'چینلینک')
    .replace(/بایننس[\s\u200c]*کوین/g, 'بایننسکوین')
    .split(/[\s\u200c]+/)
    .filter(Boolean);
}

const toCode = (w) => ALIASES[w] ?? (Object.hasOwn(NAMES, w) ? w : null);
const toNumber = (w) =>
  /^\d+(\.\d+)?$/.test(w) ? Number(w) : Object.hasOwn(WORDS, w) ? WORDS[w] : null;

// مقدار را از ابتدای پیام می‌خواند: «دو میلیون و پانصد هزار»
function readAmount(tokens) {
  let i = 0, total = 0, group = 0, lastUnit = 0, hasUnit = false;
  const parts = [];
  for (; i < tokens.length; i++) {
    const t = tokens[i];
    const n = toNumber(t);
    if (n !== null) {
      // «دو میلیون و نیم»
      if (n === 0.5 && lastUnit && group === 0) total += lastUnit / 2;
      else { group += n; parts.push(n); }
    } else if (Object.hasOwn(UNITS, t)) {
      lastUnit = UNITS[t];
      total += (group || 1) * lastUnit;
      group = 0;
      hasUnit = true;
    } else if (!(t === 'و' && i > 0)) {
      break;
    }
  }
  if (i === 0) return null;
  return { value: total + group, parts, hasUnit, rest: tokens.slice(i) };
}

// اختصار بازاری: «۱ تومن» = ۱ میلیون، «۵۰۰ تومن» = ۵۰۰ هزار
function expandToman({ value, parts, hasUnit }) {
  if (hasUnit) return value;
  const [a, b] = parts;
  // «۲ و ۵۰۰ تومن» = دو میلیون و پانصد هزار
  if (parts.length === 2 && a < 100 && b >= 100 && b < 1000) return a * 1e6 + b * 1e3;
  if (value < 100) return value * 1e6;
  if (value < 1000) return value * 1e3;
  return value;
}

export function parseQuery(text) {
  const tokens = tokenize(text);
  while (['قیمت', 'نمودار', 'چارت'].includes(tokens[0])) tokens.shift();
  const amount = readAmount(tokens);
  const rest = (amount ? amount.rest : tokens).filter((t) => !FILLER.has(t));
  const codes = rest.map(toCode);
  if (codes.length > 2 || codes.includes(null)) return null;

  // «دلار چنده»
  if (!amount) {
    return codes.length === 1 && codes[0] !== 'irt'
      ? { amount: 1, from: codes[0], to: 'irt' }
      : null;
  }
  // «۱ میلیون» بدون نام ارز یعنی تومان
  if (!codes.length && !amount.hasUnit) return null;

  // «۲ میلیون به یورو»: ارز بعد از «به» مقصد است
  const onlyTarget = codes.length === 1 && ['به', 'to'].includes(amount.rest[0]);
  const from = onlyTarget ? 'irt' : codes[0] ?? 'irt';
  const to = onlyTarget ? codes[0] : codes[1] ?? (from === 'irt' ? 'usdt' : 'irt');
  const value = from === 'irt' ? expandToman(amount) : amount.value;
  if (!(value > 0)) return null;
  return { amount: value, from, to, short: value !== amount.value };
}

export function convert(rates, { amount, from, to, short }) {
  const price = (c) => (c === 'irt' ? 1 : rates[c]);
  if (!price(from) || !price(to)) return 'قیمت این ارز الان در دسترس نیست.';
  const result = (amount * price(from)) / price(to);
  const out = `${fmt(amount)} ${NAMES[from]} = ${fmt(result)} ${NAMES[to]}`;
  return short ? `${out}\n\n(مبلغ کوتاه‌شده را ${fmt(amount)} تومان حساب کردم)` : out;
}
