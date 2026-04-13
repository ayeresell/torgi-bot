# torgi-bot

Telegram bot that automates applications on the Moscow Region government services portal (uslugi.mosreg.ru) using browser automation.

## What it does

- Logs in via Gosuslugi (ESIA) authentication
- Navigates the portal and submits applications automatically
- Handles SMS confirmation flow interactively via Telegram
- Persists session state to avoid repeated logins

## Tech Stack

- **TypeScript** + Node.js
- **Telegraf** — Telegram Bot framework
- **Playwright** — headless browser automation
- **dotenv** — environment config

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your credentials:
   ```
   BOT_TOKEN=your_telegram_bot_token
   GOSUSLUGI_LOGIN=your_login
   GOSUSLUGI_PASSWORD=your_password
   ```

3. Run in dev mode:
   ```bash
   npm run dev
   ```
