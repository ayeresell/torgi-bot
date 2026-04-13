<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat&logo=playwright&logoColor=white" />
  <img src="https://img.shields.io/badge/Telegram_Bot-26A5E4?style=flat&logo=telegram&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white" />
</p>

<h1 align="center">torgi-bot</h1>
<p align="center">Telegram bot that automates application submissions on the Moscow Region government portal via Gosuslugi authentication and headless browser.</p>

---

## How It Works

1. User sends a lot link to the bot in Telegram
2. Bot launches a headless Chromium browser via Playwright
3. Authenticates on Gosuslugi (ESIA) — handles SMS confirmation interactively via Telegram
4. Navigates to the auction lot and submits the application automatically
5. Session state is persisted to skip re-authentication on next run

## Features

- Full Gosuslugi (ESIA) OAuth login flow with SMS code relay
- Headless browser automation with Playwright
- Session persistence — no repeated logins
- Interactive Telegram interface for user input during the flow

## Tech Stack

| | |
|---|---|
| Language | TypeScript + Node.js |
| Bot framework | Telegraf |
| Browser automation | Playwright (Chromium) |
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

Run:

```bash
npm run dev      # development
npm run build && npm start   # production
```
