import { Telegraf, Markup } from 'telegraf';
import { chromium, BrowserContext, Page, Browser } from 'playwright';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Загружаем переменные окружения
dotenv.config();

const BOT_TOKEN = process.env.BOT_TOKEN;
const GOSUSLUGI_LOGIN = process.env.GOSUSLUGI_LOGIN;
const GOSUSLUGI_PASSWORD = process.env.GOSUSLUGI_PASSWORD;

if (!BOT_TOKEN) {
    throw new Error('BOT_TOKEN не задан в файле .env');
}

const bot = new Telegraf(BOT_TOKEN);
const STATE_FILE = path.join(__dirname, '../state.json');

// Глобальное состояние
let smsResolve: ((code: string) => void) | null = null;
let waitingForSms: boolean = false;
let lastChatId: number | string | null = null;

// Состояние для подачи заявки
let waitingForLotLink: boolean = false;
let waitingForCadastral: boolean = false;
let currentLotLink: string = '';
let activeApplicationPage: Page | null = null;
let activeBrowser: Browser | null = null;

// Функция для фонового обновления сессии
async function refreshSession() {
    if (!fs.existsSync(STATE_FILE)) return;
    const browser = await chromium.launch({ headless: true });
    try {
        const context = await browser.newContext({ storageState: STATE_FILE });
        const page = await context.newPage();
        await page.goto('https://uslugi.mosreg.ru/lk/petitions', { waitUntil: 'networkidle', timeout: 60000 });
        if (page.url().includes('/lk/petitions')) {
            await context.storageState({ path: STATE_FILE });
        } else if (lastChatId) {
            await bot.telegram.sendMessage(lastChatId, '⚠️ Сессия истекла. Пожалуйста, выполните /login.');
        }
    } catch (e) { console.error('[Refresh] Error:', e); } finally { await browser.close(); }
}
setInterval(refreshSession, 12 * 60 * 1000);

async function askUserNextStep(ctx: any, page: Page) {
    try {
        await page.waitForTimeout(2000);
        const screenshot = await page.screenshot();
        const elements = await page.evaluate(() => {
            const interactive = Array.from(document.querySelectorAll('button, a.btn, input[type="radio"], select, .base-checkbox, [role="button"]'));
            return interactive.map((el, index) => {
                let text = (el.textContent || (el as HTMLInputElement).value || (el as HTMLElement).innerText || 'Элемент ' + index).trim();
                text = text.replace(/\s+/g, ' ');
                return { index, text: text.substring(0, 30) || 'Кнопка ' + index };
            }).filter(el => el.text.length > 0).slice(0, 10);
        });
        const keyboard = elements.map(el => [Markup.button.callback(el.text, `step_${el.index}`)]);
        await ctx.replyWithPhoto({ source: screenshot }, { caption: 'Выберите действие:', ...Markup.inlineKeyboard(keyboard) });
    } catch (e) { console.error(e); }
}

async function performLogin(ctx: any) {
    lastChatId = ctx.chat.id;
    await ctx.reply('🚀 Запуск авторизации...');
    const browser = await chromium.launch({ headless: false });
    try {
        const context = await browser.newContext(fs.existsSync(STATE_FILE) ? { storageState: STATE_FILE } : {});
        const page = await context.newPage();
        await page.goto('https://uslugi.mosreg.ru/lk/petitions', { waitUntil: 'networkidle' });
        if (!page.url().includes('/lk/petitions')) {
            await page.waitForSelector('button:has-text("Войти")', { timeout: 20000 });
            await page.keyboard.press('Escape');
            await page.locator('button:has-text("Войти")').first().evaluate(b => (b as HTMLElement).click());
            let authFrame = null;
            for (let i = 0; i < 20; i++) {
                authFrame = page.frames().find(f => f.url().includes('sso.mosreg.ru') || f.url().includes('AuthnEngine'));
                if (authFrame) break;
                await page.waitForTimeout(1000);
            }
            if (!authFrame) throw new Error("Iframe не найден");
            await authFrame.locator('a.btn--esia, a[href*="esiaoauth/login"]').first().evaluate(b => (b as HTMLElement).click());
            await page.waitForURL('**/esia.gosuslugi.ru/**', { timeout: 30000 });
            await page.waitForSelector('input[id="login"], input[id="password"]');
            const loginInput = page.locator('input[id="login"]');
            if (await loginInput.isVisible()) await loginInput.fill(GOSUSLUGI_LOGIN || '');
            await page.locator('input[id="password"]').fill(GOSUSLUGI_PASSWORD || '');
            await page.locator('button:has-text("Войти"), button:has-text("Продолжить")').first().click();
            try {
                await page.waitForTimeout(3000);
                const smsInput = page.locator('input:not([type="hidden"]):not([id="login"]):not([id="password"])').first();
                await smsInput.waitFor({ state: 'visible', timeout: 15000 });
                await ctx.reply('Введите код СМС:');
                waitingForSms = true;
                const code = await new Promise<string>(r => smsResolve = r);
                await smsInput.fill(code);
                waitingForSms = false;
            } catch (e) {}
            await page.waitForURL('**/uslugi.mosreg.ru/**', { timeout: 60000 });
            await context.storageState({ path: STATE_FILE });
            await ctx.reply('✅ Готово!');
        } else { await ctx.reply('✅ Уже в системе!'); }
    } catch (e) { await ctx.reply(`❌ Ошибка: ${e}`); } finally { await browser.close(); }
}

async function startApplicationProcess(ctx: any, lotLink: string, hasCadastral: boolean) {
    await ctx.reply('🚀 Начинаю подготовку формы...');
    const browser = await chromium.launch({ headless: false });
    activeBrowser = browser;
    const context = await browser.newContext({ storageState: STATE_FILE });
    const page = await context.newPage();
    activeApplicationPage = page;

    try {
        await page.goto('https://uslugi.mosreg.ru/services/23193', { waitUntil: 'networkidle' });
        
        try {
            const cookieBtn = page.locator('button:has-text("Принять")').first();
            if (await cookieBtn.isVisible()) await cookieBtn.click({ force: true });
        } catch (e) {}

        const selectValue = async (placeholder: string, regex: RegExp) => {
            const container = page.locator('mpgu-select, .mpgu-select').filter({ hasText: new RegExp(placeholder, 'i') }).first();
            await container.waitFor({ state: 'visible', timeout: 15000 });
            const dropdown = container.locator('div.group\\/select, .base-select__placeholder').first();
            await dropdown.scrollIntoViewIfNeeded();
            await dropdown.click({ force: true });
            await page.waitForTimeout(2000);
            
            // Ищем опцию в выпадающем окне
            const item = page.locator('[role="option"], .base-select__item, .cdk-overlay-pane div').filter({ hasText: regex }).first();
            await item.waitFor({ state: 'visible', timeout: 10000 });
            await item.click({ force: true });
            await page.waitForTimeout(1500);
        };

        await ctx.reply('🎯 Выбираю цель...');
        // Исправленный Regex: внесены БЕЗ слова "не" перед ним
        const targetRegex = hasCadastral ? /39\.18.*(?<!не )внесены в ЕГРН/i : /39\.18.*не внесены в ЕГРН/i;
        await selectValue('Цель вашего обращения', targetRegex);
        
        await page.waitForTimeout(3000); // Даем время Angular обновить зависимости
        
        // Проверяем "Подходящий случай" - если он не выбрался сам, кликаем
        try {
            const caseSelect = page.locator('mpgu-select').filter({ hasText: /Подходящий случай/i }).locator('div.group\\/select').first();
            if (await caseSelect.isVisible()) {
                const caseText = await caseSelect.innerText();
                if (caseText.includes('Выберите случай')) {
                    await ctx.reply('🧩 Уточняю случай...');
                    await caseSelect.click({ force: true });
                    await page.waitForTimeout(1000);
                    await page.locator('[role="option"]').first().click({ force: true });
                    await page.waitForTimeout(1000);
                }
            }
        } catch (e) {}

        await ctx.reply('👤 Выбираю категорию...');
        await selectValue('Категория заявителя', /^Физическое лицо$/i);

        await ctx.reply('🚀 Нажимаю "Получить услугу"...');
        const startBtn = page.locator('button:has-text("Получить услугу")').first();
        await startBtn.waitFor({ state: 'visible' });
        await startBtn.evaluate(b => (b as HTMLElement).click());
        
        await page.waitForTimeout(5000);
        await page.evaluate((link) => {
            const lotInput = Array.from(document.querySelectorAll('input')).find(i => i.placeholder?.toLowerCase().includes('лот') || i.name?.toLowerCase().includes('lot'));
            if (lotInput) {
                lotInput.value = link;
                lotInput.dispatchEvent(new Event('input', { bubbles: true }));
                lotInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }, lotLink);
        await askUserNextStep(ctx, page);
    } catch (e: any) {
        const screenshot = await page.screenshot().catch(() => null);
        if (screenshot) await ctx.replyWithPhoto({ source: screenshot }, { caption: `❌ Ошибка: ${e.message.substring(0, 500)}` });
        else await ctx.reply(`❌ Ошибка: ${e.message.substring(0, 500)}`);
        if (activeBrowser) { await activeBrowser.close(); activeBrowser = null; }
    }
}

bot.start(ctx => ctx.reply('Привет! Команды: /login, /apply, /cancel'));
bot.command('login', ctx => performLogin(ctx));
bot.command('cancel', async ctx => {
    waitingForLotLink = waitingForCadastral = waitingForSms = false;
    if (activeBrowser) { await activeBrowser.close(); activeBrowser = null; }
    ctx.reply('❌ Отменено');
});
bot.command('apply', ctx => {
    if (!fs.existsSync(STATE_FILE)) return ctx.reply('⚠️ Сначала /login');
    waitingForLotLink = true;
    ctx.reply('🔗 Пришлите ссылку на лот:');
});

bot.on('callback_query', async ctx => {
    const data = (ctx.callbackQuery as any).data;
    if (data.startsWith('cad_') && waitingForCadastral) {
        waitingForCadastral = false;
        startApplicationProcess(ctx, currentLotLink, data === 'cad_yes').catch(console.error);
    } else if (data.startsWith('step_') && activeApplicationPage) {
        const index = parseInt(data.split('_')[1]);
        await activeApplicationPage.evaluate(idx => {
            const els = Array.from(document.querySelectorAll('button, a.btn, input[type="radio"], select, .base-checkbox, [role="button"]'));
            (els[idx] as HTMLElement)?.click();
        }, index);
        await askUserNextStep(ctx, activeApplicationPage);
    }
    await ctx.answerCbQuery();
});

bot.on('text', async ctx => {
    const text = ctx.message.text.trim();
    if (waitingForSms && smsResolve) { smsResolve(text); return; }
    if (waitingForLotLink) {
        if (!text.includes('torgi.gov.ru') || !text.includes('/lot/')) return ctx.reply('❌ Неверная ссылка');
        waitingForLotLink = false; currentLotLink = text; waitingForCadastral = true;
        await ctx.reply('Уточните ЕГРН:', Markup.inlineKeyboard([[Markup.button.callback('Внесен', 'cad_yes')], [Markup.button.callback('Не внесен', 'cad_no')]]));
        return;
    }
    ctx.reply('Используйте меню');
});

bot.launch().then(() => console.log('Бот запущен!'));
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
