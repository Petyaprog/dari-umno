import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'

export const runtime = 'nodejs'

type Status = 'sent' | 'not_configured' | 'invalid_recipient' | 'error'

type NotifyPreview = {
  subject: string
  text: string
}

type NotifyInput = {
  channel?: 'telegram' | 'email'
  recipient?: string
  daysBefore?: number | string
  mode?: 'test' | 'reminder'
  eventTitle?: string
  eventDate?: string
  recipientId?: string
}

const TELEGRAM_CHAT = /^(-?\d{5,20}|@[A-Za-z][A-Za-z0-9_]{4,31})$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/
const ALLOWED_DAYS = new Set([1, 3, 7, 14])

function normalizeDays(raw: unknown): number {
  const num = Number(raw)
  return ALLOWED_DAYS.has(num) ? num : 3
}

function getHttpsSiteUrl(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
  const cleaned = raw.replace(/\/+$/, '')
  return cleaned.startsWith('https://') ? cleaned : null
}

function buildGiftPickerUrl(recipientId?: string): string | null {
  const base = getHttpsSiteUrl()
  if (!base) return null
  const params = new URLSearchParams({ tab: 'gifts' })
  if (recipientId && /^[a-z0-9-]+$/i.test(recipientId.trim())) {
    params.set('recipient', recipientId.trim())
  }
  return `${base}/?${params.toString()}`
}

function buildPreview(daysBefore: number, input: Pick<NotifyInput, 'mode' | 'eventTitle' | 'eventDate'>): NotifyPreview {
  const title = typeof input.eventTitle === 'string' ? input.eventTitle.trim() : ''
  const dateStr = typeof input.eventDate === 'string' ? input.eventDate.trim() : ''

  if (input.mode === 'reminder' && title) {
    const subject = `ДариУмно: через ${daysBefore} дн. — ${title}`
    const lines = [
      '🔔 Напоминание от ДариУмно',
      '',
      `Через ${daysBefore} дн. — важный повод: «${title}».`,
    ]
    if (dateStr) {
      lines.push(`Дата: ${dateStr}`)
    }
    lines.push('', 'Самое время подобрать подарок и оформить открытку или доставку без спешки.')
    return { subject, text: lines.join('\n') }
  }

  const subject = 'ДариУмно: тестовое напоминание о поводе'
  const text = [
    'Здравствуйте! Это тестовое уведомление от ДариУмно.',
    '',
    `Так будет выглядеть напоминание за ${daysBefore} дн. до важного повода:`,
    title ? `«${title} — самое время выбрать подарок.»` : '«Скоро день рождения мамы — самое время выбрать подарок.»',
    ...(dateStr ? [`Дата повода: ${dateStr}`] : []),
    '',
    'Подобрать идеи: откройте ДариУмно → «Подбор подарка».',
  ].join('\n')

  return { subject, text }
}

function reply(status: Status, message: string, preview: NotifyPreview, httpStatus = 200) {
  return NextResponse.json(
    {
      status,
      delivered: status === 'sent',
      message,
      preview,
    },
    { status: httpStatus },
  )
}

async function sendTelegram(chatId: string, text: string, giftUrl: string | null) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
  if (!token) {
    return {
      status: 'not_configured' as const,
      message: 'TELEGRAM_BOT_TOKEN не задан на сервере — уведомление не отправлено.',
    }
  }

  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  }

  if (giftUrl) {
    payload.reply_markup = {
      inline_keyboard: [[{ text: '🎁 Подобрать подарок', url: giftUrl }]],
    }
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify(payload),
  })

  const data = (await res.json().catch(() => null)) as { ok?: boolean; description?: string } | null
  if (data?.ok) {
    return { status: 'sent' as const, message: 'Сообщение доставлено в Telegram.' }
  }

  const description = data?.description ?? `HTTP ${res.status}`
  if (/chat not found|bot was blocked|user is deactivated|have no rights|forbidden/i.test(description)) {
    return {
      status: 'invalid_recipient' as const,
      message:
        'Telegram не нашёл чат или бот не имеет доступа. Откройте бота, нажмите /start и укажите числовой chat ID (или @канал, где бот — администратор).',
    }
  }

  return { status: 'error' as const, message: `Telegram отклонил запрос: ${description}` }
}

async function sendEmail(to: string, subject: string, text: string) {
  const resendKey = process.env.RESEND_API_KEY?.trim()
  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendKey}` },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM_EMAIL?.trim() || 'ДариУмно <onboarding@resend.dev>',
        to: [to],
        subject,
        text,
      }),
    })
    if (res.ok) {
      return { status: 'sent' as const, message: `Письмо отправлено через Resend на ${to}.` }
    }
    const data = (await res.json().catch(() => null)) as { message?: string } | null
    return {
      status: 'error' as const,
      message: `Resend отклонил запрос: ${data?.message ?? `HTTP ${res.status}`}`,
    }
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env
  if (SMTP_HOST?.trim() && SMTP_USER?.trim() && SMTP_PASS?.trim()) {
    const port = Number(SMTP_PORT ?? 465)
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST.trim(),
      port,
      secure: port === 465,
      auth: { user: SMTP_USER.trim(), pass: SMTP_PASS },
    })
    await transporter.sendMail({
      from: SMTP_FROM?.trim() || SMTP_USER.trim(),
      to,
      subject,
      text,
    })
    return { status: 'sent' as const, message: `Письмо отправлено через SMTP на ${to}.` }
  }

  return {
    status: 'not_configured' as const,
    message: 'Почта не настроена на сервере (нет RESEND_API_KEY или SMTP_*) — письмо не отправлено.',
  }
}

export async function POST(request: Request) {
  let body: NotifyInput
  try {
    body = (await request.json()) as NotifyInput
  } catch {
    return NextResponse.json({ error: 'Некорректный JSON' }, { status: 400 })
  }

  const channel = body.channel === 'email' ? 'email' : 'telegram'
  const recipient = typeof body.recipient === 'string' ? body.recipient.trim() : ''
  const daysBefore = normalizeDays(body.daysBefore)
  const preview = buildPreview(daysBefore, body)

  if (!recipient) {
    return reply('invalid_recipient', 'Получатель не указан — отправлять некуда.', preview)
  }

  try {
    if (channel === 'telegram') {
      if (!TELEGRAM_CHAT.test(recipient)) {
        return reply(
          'invalid_recipient',
          'Укажите числовой chat ID (например, 123456789) или @канал.',
          preview,
        )
      }

      const giftUrl = buildGiftPickerUrl(body.recipientId)
      const telegramText = giftUrl
        ? `${preview.subject}\n\n${preview.text}\n\nПодобрать подарок: ${giftUrl}`
        : `${preview.subject}\n\n${preview.text}`

      const result = await sendTelegram(recipient, telegramText, giftUrl)
      return reply(result.status, result.message, preview)
    }

    if (!EMAIL.test(recipient)) {
      return reply('invalid_recipient', 'Некорректный email получателя.', preview)
    }

    const giftUrl = buildGiftPickerUrl(body.recipientId)
    const emailText = giftUrl ? `${preview.text}\n\nПодобрать подарок: ${giftUrl}` : preview.text
    const result = await sendEmail(recipient, preview.subject, emailText)
    return reply(result.status, result.message, preview)
  } catch (error) {
    console.error('[notify] send error:', error instanceof Error ? error.message : error)
    return reply(
      'error',
      'Не удалось связаться с сервисом доставки. Попробуйте позже.',
      preview,
      502,
    )
  }
}