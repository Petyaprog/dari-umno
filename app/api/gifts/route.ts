import { NextResponse } from 'next/server'
import {
  AGES,
  BUDGETS,
  CHARACTERS,
  GIFTS,
  INTERESTS,
  RECIPIENTS,
  formatPrice,
  type Gift,
  type InterestId,
} from '@/lib/gifts'
import {
  EMPTY_ANSWERS,
  isGiftForbiddenByDetails,
  pickDiverse,
  rankGifts,
  type QuizAnswers,
} from '@/lib/recommend'

export const runtime = 'nodejs'

const GEMINI_MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash'
const GROQ_MODEL = process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile'
const GIFT_IDS = new Set(GIFTS.map((g) => g.id))

function oneOf<T extends string>(value: unknown, list: readonly { id: T }[]): T | null {
  return typeof value === 'string' && list.some((item) => item.id === value) ? (value as T) : null
}

function idList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string' && GIFT_IDS.has(v)).slice(0, 300)
    : []
}

function sanitizeAnswers(raw: unknown): QuizAnswers {
  const a = (raw ?? {}) as Record<string, unknown>
  return {
    ...EMPTY_ANSWERS,
    recipient: oneOf(a.recipient, RECIPIENTS),
    age: oneOf(a.age, AGES),
    budget: oneOf(a.budget, BUDGETS),
    character: oneOf(a.character, CHARACTERS),
    interests: Array.isArray(a.interests)
      ? Array.from(
          new Set(
            a.interests
              .map((i) => oneOf(i, INTERESTS))
              .filter((i): i is InterestId => i !== null),
          ),
        )
      : [],
    urgent: a.urgent === true,
    details: typeof a.details === 'string' ? a.details.slice(0, 500) : '',
  }
}

function label(list: readonly { id: string; label: string }[], id: string | null) {
  return list.find((item) => item.id === id)?.label ?? 'не указано'
}

function describe(answers: QuizAnswers) {
  return [
    `Кому: ${label(RECIPIENTS, answers.recipient)}`,
    `Возраст: ${label(AGES, answers.age)}`,
    `Бюджет: ${label(BUDGETS, answers.budget)}`,
    `Интересы: ${answers.interests.map((i) => label(INTERESTS, i)).join(', ') || 'не указаны'}`,
    `Характер: ${label(CHARACTERS, answers.character)}`,
    `Горят сроки: ${answers.urgent ? 'да, нужно купить сегодня' : 'нет'}`,
    `Детали и исключения: ${answers.details || 'нет'}`,
  ].join('\n')
}

type AiPick = { id: string; reason?: string; unbanality?: number }

function buildPrompt(answers: QuizAnswers, candidates: Gift[]): string {
  const catalog = candidates
    .map(
      (g) =>
        `${g.id} | ${g.title} | ${formatPrice(g.price)} | fast=${g.fast ? 'да' : 'нет'} | небанальность=${g.unbanality}/10 | ${g.description}`,
    )
    .join('\n')

  return `Ты — помощник по выбору подарков «ДариУмно». Выбери ровно 5 самых подходящих и разнообразных подарков ТОЛЬКО из списка кандидатов.
Строго соблюдай бюджет и все запреты/стоп-слова из поля «Детали и исключения».
Для каждого подарка верни:
- id из списка кандидатов
- reason (до 140 символов, на русском, обращение на «вы»): конкретно свяжи роль, возраст, интересы или детали, бюджет и срочность (без пустых штампов)
- unbanality (целое число от 5 до 9)

Анкета:
${describe(answers)}

Кандидаты:
${catalog}`
}

async function askGemini(apiKey: string, answers: QuizAnswers, candidates: Gift[]): Promise<AiPick[]> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: buildPrompt(answers, candidates) }] }],
        generationConfig: {
          temperature: 0.65,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              picks: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'STRING' },
                    reason: { type: 'STRING' },
                    unbanality: { type: 'INTEGER' },
                  },
                  required: ['id', 'reason', 'unbanality'],
                },
              },
            },
            required: ['picks'],
          },
        },
      }),
    },
  )
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
  const data = await res.json()
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini вернул пустой ответ')
  const parsed = JSON.parse(text) as { picks?: AiPick[] }
  return parsed.picks ?? []
}

async function askGroq(apiKey: string, answers: QuizAnswers, candidates: Gift[]): Promise<AiPick[]> {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.65,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: `${buildPrompt(answers, candidates)}\n\nВерни строго JSON вида {"picks":[{"id":"...","reason":"...","unbanality":7}]}.`,
        },
      ],
    }),
  })
  if (!res.ok) throw new Error(`Groq HTTP ${res.status}`)
  const data = await res.json()
  const text: string | undefined = data?.choices?.[0]?.message?.content
  if (!text) throw new Error('Groq вернул пустой ответ')
  const parsed = JSON.parse(text) as { picks?: AiPick[] }
  return parsed.picks ?? []
}

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Некорректный JSON' }, { status: 400 })
  }

  const answers = sanitizeAnswers(body.answers)
  const stopList = idList(body.stopList)
  const antiRepeatIds = idList(body.antiRepeatIds)
  const avoidInterests = Array.isArray(body.avoidInterests)
    ? body.avoidInterests.map((i) => oneOf(i, INTERESTS)).filter((i): i is InterestId => i !== null)
    : undefined

  const blockedIds = new Set([...stopList, ...antiRepeatIds])
  const rankedScored = rankGifts(answers, { stopList, antiRepeatIds, avoidInterests })
  const rankedGifts = rankedScored.map((s) => s.gift)
  const baselineGifts = pickDiverse(rankedGifts, 5)
  const scoredById = new Map(rankedScored.map((s) => [s.gift.id, s]))

  const baselineItems = baselineGifts.map((g) => {
    const info = scoredById.get(g.id)
    return {
      id: g.id,
      reason: info?.reason ?? g.description,
      unbanality: info?.unbanality ?? Math.max(5, Math.min(9, g.unbanality)),
    }
  })

  const candidateMap = new Map(rankedGifts.slice(0, 24).map((g) => [g.id, g]))
  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  const groqKey = process.env.GROQ_API_KEY?.trim()

  if (geminiKey || groqKey) {
    try {
      const rawPicks = geminiKey
        ? await askGemini(geminiKey, answers, Array.from(candidateMap.values()))
        : await askGroq(groqKey!, answers, Array.from(candidateMap.values()))

      const seen = new Set<string>()
      const validPicks: { id: string; reason: string; unbanality: number }[] = []

      for (const p of rawPicks) {
        if (validPicks.length >= 5) break
        if (!p || typeof p.id !== 'string' || seen.has(p.id)) continue
        if (blockedIds.has(p.id)) continue
        const gift = candidateMap.get(p.id)
        if (!gift) continue
        if (isGiftForbiddenByDetails(gift, answers.details)) continue

        seen.add(p.id)
        const baseInfo = scoredById.get(gift.id)
        const reason =
          typeof p.reason === 'string' && p.reason.trim().length >= 8
            ? p.reason.trim().slice(0, 180)
            : (baseInfo?.reason ?? gift.description)
        const rawUnb =
          typeof p.unbanality === 'number' && Number.isFinite(p.unbanality)
            ? p.unbanality
            : (baseInfo?.unbanality ?? gift.unbanality)

        validPicks.push({
          id: gift.id,
          reason,
          unbanality: Math.max(5, Math.min(9, Math.round(rawUnb))),
        })
      }

      for (const item of baselineItems) {
        if (validPicks.length >= 5) break
        if (!validPicks.some((v) => v.id === item.id)) {
          validPicks.push(item)
        }
      }

      return NextResponse.json({
        source: geminiKey ? 'gemini' : 'groq',
        items: validPicks.slice(0, 5),
      })
    } catch (error) {
      console.error('[gifts] AI error, using local fallback:', error instanceof Error ? error.message : error)
    }
  }

  return NextResponse.json({
    source: 'base',
    notice:
      geminiKey || groqKey
        ? 'ИИ временно недоступен — показан ТОП-5 из базы (42 идеи) с учётом фильтров и баллов.'
        : 'ИИ не подключён — показан ТОП-5 из базы (42 идеи) с учётом фильтров и баллов.',
    items: baselineItems,
  })
}