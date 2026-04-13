<p align="center">
  <img src="https://app-eta-seven-61.vercel.app/banner-torgibot.svg" width="900"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat&logo=playwright&logoColor=white"/>
  <img src="https://img.shields.io/badge/Telegram_Bot-26A5E4?style=flat&logo=telegram&logoColor=white"/>
</p>

<h2 align="center">torgi-bot — Government Portal Automation Bot</h2>
<p align="center">Telegram bot that automates the full application submission flow on the Moscow Region government portal via Gosuslugi authentication and headless browser.</p>

---

## How It Works

```
User in Telegram
      │
      ▼  /start + lot link
 torgi-bot (Telegraf)
      │
      ▼
Playwright (headless Chromium)
      │
      ├─▶ Gosuslugi (ESIA) OAuth login
      │         │
      │         ▼
      │   SMS code → bot asks user → enters automatically
      │
      ├─▶ Navigate to uslugi.mosreg.ru
      │
      └─▶ Fill and submit application
                │
                ▼
      Success notification in Telegram
```

## Features

- Full Gosuslugi (ESIA) OAuth flow with interactive SMS relay via Telegram
- Headless browser automation — zero manual steps
- Session persistence — no repeated logins
- Interactive Telegram dialog for data input during the flow

## Tech Stack

| | |
|---|---|
| Language | TypeScript + Node.js |
| Bot framework | Telegraf 4 |
| Browser | Playwright (Chromium) |
| Config | dotenv |

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:
```env
BOT_TOKEN=your_telegram_bot_token
GOSUSLUGI_LOGIN=your_phone_or_snils
GOSUSLUGI_PASSWORD=your_password
```

```bash
npm run dev                      # development
npm run build && npm start       # production
```
