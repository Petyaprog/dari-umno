import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

type TelegramUser = {
  id: number
  first_name?: string
  username?: string
}

type TelegramChat = {
  id: number
  type?: string
}

type TelegramMessage = {
  message_id: number
  text?: string
  from?: TelegramUser
  chat: TelegramChat
}

type TelegramCallbackQuery = {
  id: string
  data?: string
  from: TelegramUser
  message?: TelegramMessage
}

type TelegramUpdate = {
  message?: TelegramMessage
  callback_query?: TelegramCallbackQuery
}

function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'http://localhost:3000'
  return raw.replace(/\/+$/, '')
}

function mainKeyboard() {
  return {
    keyboard: [
      [{ text: '🆔 Мой Chat ID' }, { text: '🎁 Подобрать подарок' }],
      [{ text: '📅 Календарь поводов' }, { text: '❓ Как подключить' }],
    ],
    resize_keyboard: true,
    is_persistent: true,
  }
}

function startInlineKeyboard(siteUrl: string) {
  return {
    inline_keyboard: [
      [
        { text: '🎁 Подобрать подарок', url: `${siteUrl}/?tab=gifts` },
        { text: '📅 Календарь поводов', url: `${siteUrl}/?tab=calendar` },
      ],
      [{ text: '🔔 Пример уведомления', callback_data: 'demo_notify' }],
    ],
  }
}

function linksInlineKeyboard(siteUrl: string, target: 'gifts' | 'calendar') {
  const url = target === 'gifts' ? `${siteUrl}/?tab=gifts` : `${siteUrl}/?tab=calendar`
  const label = target === 'gifts' ? '🎁 Открыть подбор подарков' : '📅 Открыть календарь поводов'
  return {
    inline_keyboard: [
      [{ text: label, url }],
      [{ text: '🆔 Мой Chat ID', callback_data: 'show_id' }],
    ],
  }
}

async function tgRequest(token: string, method: string, payload: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    console.error(`[tg-webhook] ${method} HTTP ${res.status}:`, errText)
  }
}

async function sendText(
  token: string,
  chatId: number | string,
  text: string,
  replyMarkup?: Record<string, unknown>,
) {
  await tgRequest(token, 'sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  })
}

function formatStartMessage(chatId: number | string, firstName?: string): string {
  const greetName = firstName ? `, ${escapeHtml(firstName)}` : ''
  return [
    `👋 Привет${greetName}! Я бот <b>ДариУмно</b>.`,
    '',
    'Помогаю заранее вспоминать о днях рождения и важных датах близких и быстро находить идеи подарков без банальностей.',
    '',
    '<b>Ваш Chat ID для подключения уведомлений:</b>',
    `<code>${chatId}</code> <i>(нажмите на цифры, чтобы скопировать)</i>`,
    '',
    '<b>Быстрые команды:</b>',
    '• /start — приветствие и ваш Chat ID',
    '• /gift — перейти к подбору подарка на сайте',
    '• /calendar — открыть календарь поводов',
    '• /id — показать ваш Chat ID',
    '• /help — инструкция по привязке уведомлений',
  ].join('\n')
}

function formatIdMessage(chatId: number | string): string {
  return [
    '🆔 <b>Ваш Telegram Chat ID:</b>',
    `<code>${chatId}</code>`,
    '',
    'Скопируйте это число и вставьте в поле Telegram в настройках уведомлений на сайте <b>ДариУмно</b>.',
  ].join('\n')
}

function formatHelpMessage(chatId: number | string): string {
  return [
    '❓ <b>Как подключить уведомления за 15 секунд:</b>',
    '',
    `1. Скопируйте ваш Chat ID: <code>${chatId}</code>`,
    '2. Откройте на сайте раздел <b>«Календарь поводов»</b> → настройки уведомлений.',
    '3. Выберите канал <b>Telegram</b>, укажите интервал (1, 3, 7 или 14 дней) и вставьте Chat ID.',
    '4. Нажмите <b>«Отправить тест»</b> — вам придёт проверочное сообщение сюда.',
  ].join('\n')
}

function formatDemoNotify(): string {
  return [
    '🔔 <b>Пример уведомления от ДариУмно</b>',
    '',
    'Через <b>3 дн.</b> — важный повод: <i>«День рождения мамы»</i>.',
    'Самое время выбрать подарок и оформить доставку или сертификат без спешки.',
  ].join('\n')
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function extractCommand(text: string): string {
  const firstToken = text.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  if (!firstToken.startsWith('/')) return ''
  return firstToken.split('@')[0]
}

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
  if (!token) {
    return NextResponse.json({ ok: false, error: 'TELEGRAM_BOT_TOKEN не задан' }, { status: 500 })
  }

  let update: TelegramUpdate
  try {
    update = (await request.json()) as TelegramUpdate
  } catch {
    return NextResponse.json({ ok: false, error: 'Некорректный JSON' }, { status: 400 })
  }

  const siteUrl = getSiteUrl()

  try {
    if (update.callback_query) {
      const cq = update.callback_query
      const chatId = cq.message?.chat?.id ?? cq.from.id

      await tgRequest(token, 'answerCallbackQuery', {
        callback_query_id: cq.id,
      })

      if (cq.data === 'show_id') {
        await sendText(token, chatId, formatIdMessage(chatId), mainKeyboard())
      } else if (cq.data === 'demo_notify') {
        await sendText(token, chatId, formatDemoNotify(), linksInlineKeyboard(siteUrl, 'gifts'))
      }

      return NextResponse.json({ ok: true })
    }

    const msg = update.message
    if (!msg?.text) {
      return NextResponse.json({ ok: true })
    }

    const chatId = msg.chat.id
    const rawText = msg.text.trim()
    const command = extractCommand(rawText)

    if (command === '/start' || rawText === 'Запустить' || rawText === 'Старт') {
      await sendText(token, chatId, formatStartMessage(chatId, msg.from?.first_name), {
        ...mainKeyboard(),
      })
      await sendText(
        token,
        chatId,
        'Выберите нужный раздел или проверьте тестовое напоминание:',
        startInlineKeyboard(siteUrl),
      )
      return NextResponse.json({ ok: true })
    }

    if (command === '/id' || rawText === '🆔 Мой Chat ID') {
      await sendText(token, chatId, formatIdMessage(chatId), mainKeyboard())
      return NextResponse.json({ ok: true })
    }

    if (command === '/gift' || rawText === '🎁 Подобрать подарок') {
      await sendText(
        token,
        chatId,
        '🎁 Откройте раздел подбора подарков на сайте — укажите роль, возраст, бюджет и интересы, чтобы получить ТОП-5 идей:',
        linksInlineKeyboard(siteUrl, 'gifts'),
      )
      return NextResponse.json({ ok: true })
    }

    if (command === '/calendar' || rawText === '📅 Календарь поводов') {
      await sendText(
        token,
        chatId,
        '📅 Откройте календарь поводов, чтобы добавить важные даты и настроить напоминания заранее:',
        linksInlineKeyboard(siteUrl, 'calendar'),
      )
      return NextResponse.json({ ok: true })
    }

    if (command === '/help' || rawText === '❓ Как подключить') {
      await sendText(token, chatId, formatHelpMessage(chatId), startInlineKeyboard(siteUrl))
      return NextResponse.json({ ok: true })
    }

    await sendText(
      token,
      chatId,
      'Используйте кнопки меню ниже или команду /start, чтобы посмотреть свой Chat ID и ссылки на разделы сайта.',
      mainKeyboard(),
    )

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[tg-webhook] error:', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: true })
  }
}