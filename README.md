# Telegram-currency-bot

ربات تلگرامی تبدیل ارز و کریپتو به تومان، با JavaScript روی Telegram Serverless (tgcloud).

## راه‌اندازی
Serverless را در BotFather روشن کنید، سپس داخل پوشه‌ی پروژه:

```bash
npm create @tgcloud/bot .
npx tgcloud login
npx tgcloud push
npx tgcloud webhook sync
```

## نمونه ورودی
`100 دلار` · `1 تومن تتر` · `2 میلیون و نیم به یورو` · `گرام` (نمودار)

وقتی واحد گفته نشود، عدد زیر 100 «میلیون تومان» و 100 تا 999 «هزار تومان» حساب می‌شود.

## منابع قیمت
Nobitex و CoinGecko، نمودارها با QuickChart، و [ExchangeRate-API](https://www.exchangerate-api.com). نرخ ارزهای فیات تقریبی است (دلار برابر تتر).
