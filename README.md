<p align="center">
  <img src="https://app-eta-seven-61.vercel.app/banner-torgibot.svg" width="900"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat&logo=playwright&logoColor=white"/>
  <img src="https://img.shields.io/badge/Telegram_Bot-26A5E4?style=flat&logo=telegram&logoColor=white"/>
  <img src="https://img.shields.io/badge/Gosuslugi-0066CC?style=flat"/>
</p>

<h2 align="center">torgi-bot — автоматизация заявок на госпортале</h2>
<p align="center">Telegram-бот, который берёт на себя весь процесс подачи заявки на портале Московской области — от авторизации через Госуслуги до финального подтверждения.</p>

---

## Как это работает

```
Пользователь в Telegram
        │
        ▼  /start + ссылка на лот
   torgi-bot (Telegraf)
        │
        ▼
  Playwright (headless Chromium)
        │
        ├─▶ Авторизация на Госуслугах (ESIA)
        │         │
        │         ▼
        │   SMS-код → бот запрашивает у пользователя → вводит автоматически
        │
        ├─▶ Переход на uslugi.mosreg.ru
        │
        └─▶ Заполнение и отправка заявки
                  │
                  ▼
        Уведомление об успехе в Telegram
```

## Возможности

- Полный цикл авторизации через Госуслуги (ESIA OAuth) с relay SMS-кода
- Headless-автоматизация браузера — никаких ручных действий
- Сохранение сессии — повторная авторизация не требуется
- Интерактивный диалог в Telegram для ввода данных во время процесса

## Стек

| | |
|---|---|
| Язык | TypeScript + Node.js |
| Telegram | Telegraf 4 |
| Браузер | Playwright (Chromium) |
| Окружение | dotenv |

## Запуск

```bash
npm install
cp .env.example .env
```

Заполни `.env`:
```env
BOT_TOKEN=токен_telegram_бота
GOSUSLUGI_LOGIN=номер_телефона_или_СНИЛС
GOSUSLUGI_PASSWORD=пароль
```

```bash
npm run dev        # разработка
npm run build && npm start  # продакшн
```
