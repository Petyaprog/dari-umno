import {
  AGES,
  BUDGETS,
  CHARACTERS,
  GIFTS,
  INTERESTS,
  RECIPIENTS,
  formatPrice,
  type AgeId,
  type BudgetId,
  type CharacterId,
  type Gift,
  type InterestId,
  type RecipientId,
} from './gifts'

export type QuizAnswers = {
  recipient: RecipientId | null
  occasion: string
  age: AgeId | null
  budget: BudgetId | null
  interests: InterestId[]
  character: CharacterId | null
  urgent: boolean
  details: string
}

export const EMPTY_ANSWERS: QuizAnswers = {
  recipient: null,
  occasion: '',
  age: null,
  budget: null,
  interests: [],
  character: null,
  urgent: false,
  details: '',
}

export type RankedGift = {
  gift: Gift
  score: number
  reason: string
  unbanality: number
  budgetMatch: 'in' | 'near' | 'far' | 'none'
  matchedInterests: InterestId[]
  matchedDetails: string[]
}

const STOP_PHRASES: { triggers: string[]; giftMatchers: RegExp[] }[] = [
  {
    triggers: ['алкогол', 'вино', 'пив', 'водк', 'коньяк', 'виск', 'шампанск', 'спиртн'],
    giftMatchers: [/алкогол/i, /\bвин/i, /дегустац/i],
  },
  {
    triggers: ['табак', 'сигарет', 'вейп', 'кальян', 'кур'],
    giftMatchers: [/табак/i, /кальян/i, /вейп/i],
  },
  {
    triggers: ['остр', 'перц', 'чили', 'халапень'],
    giftMatchers: [/остр/i, /чили/i],
  },
  {
    triggers: ['кошк', 'кот', 'котен', 'собак', 'щен', 'питом', 'животн', 'аллерг'],
    giftMatchers: [/питом/i, /кошк/i, /собак/i, /животн/i, /фотосессия с питомцем/i],
  },
  {
    triggers: ['запах', 'аромат', 'парфюм', 'дух', 'резк', 'отдушк', 'свеч'],
    giftMatchers: [/свеч/i, /аромат/i, /парфюм/i, /дух/i, /отдушк/i],
  },
  {
    triggers: ['сладк', 'сахар', 'шоколад', 'конфет'],
    giftMatchers: [/конфет/i, /шоколад/i, /сладк/i],
  },
  {
    triggers: ['минимализм', 'минималист', 'без лишн', 'не захламля', 'не пылесборн'],
    giftMatchers: [/суккулент/i, /кактус/i, /растен/i, /декор/i, /посуд/i, /бель/i],
  },
]

const POSITIVE_PHRASES: { triggers: string[]; label: string; regexes: RegExp[] }[] = [
  {
    triggers: ['машин', 'авто', 'водитель', 'рул', 'багажник', 'салон'],
    label: 'есть машина',
    regexes: [/авто/i, /машин/i, /багажник/i, /салон/i, /термокружк/i, /очки/i],
  },
  {
    triggers: ['минимализм', 'минималист', 'лаконич'],
    label: 'ценит минимализм',
    regexes: [
      /сертификат/i,
      /подписк/i,
      /билет/i,
      /картхолдер/i,
      /наушник/i,
      /ламп/i,
      /термокружк/i,
      /блокнот/i,
    ],
  },
  {
    triggers: ['лета', 'перелет', 'поездк', 'командировк', 'путешеств', 'дорог', 'самолет'],
    label: 'много ездит и летает',
    regexes: [/наушник/i, /термокружк/i, /рюкзак/i, /органайзер/i, /аудиокниг/i, /камер/i, /сертификат/i],
  },
  {
    triggers: ['кофе', 'кофеман'],
    label: 'любит кофе',
    regexes: [/кофе/i, /пуровер/i, /термокружк/i],
  },
  {
    triggers: ['чай', 'чаеман'],
    label: 'любит чай',
    regexes: [/чай/i, /пуэр/i, /термокружк/i],
  },
]

const NEGATIONS = new Set(['без', 'не', 'кроме', 'никаких', 'нельзя', 'исключить', 'нет', 'стоп'])

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stem(word: string): string {
  const cleaned = word.replace(/^-+|-+$/g, '')
  if (cleaned.length <= 4) return cleaned
  return cleaned.replace(
    /(ами|ями|ого|его|ому|ему|ыми|ими|ая|яя|ое|ее|ые|ие|ой|ей|ом|ем|ам|ям|ах|ях|у|ю|и|ы|а|я)$/u,
    '',
  )
}

export function parseDetails(text: string) {
  const norm = normalize(text)
  const rawWords = norm ? norm.split(/\s+/).filter(Boolean) : []

  const excluded: string[] = []
  const wanted: string[] = []
  const forbiddenRegexes: RegExp[] = []

  let negate = false
  for (const word of rawWords) {
    if (NEGATIONS.has(word)) {
      negate = true
      continue
    }
    if (word.length < 3) continue
    const st = stem(word)
    if (negate) {
      excluded.push(st)
      const escaped = st.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      forbiddenRegexes.push(new RegExp(escaped, 'i'))
    } else {
      wanted.push(st)
    }
    negate = false
  }

  for (const rule of STOP_PHRASES) {
    if (rule.triggers.some((trig) => norm.includes(trig) || rawWords.some((w) => stem(w).startsWith(trig)))) {
      forbiddenRegexes.push(...rule.giftMatchers)
    }
  }

  const positiveMatchers: { label: string; regex: RegExp }[] = []
  for (const pos of POSITIVE_PHRASES) {
    if (pos.triggers.some((trig) => norm.includes(trig) || rawWords.some((w) => stem(w).startsWith(trig)))) {
      for (const rx of pos.regexes) {
        positiveMatchers.push({ label: pos.label, regex: rx })
      }
    }
  }

  return { norm, excluded, wanted, forbiddenRegexes, positiveMatchers }
}

function haystack(gift: Gift): string {
  return normalize([gift.title, gift.description, ...gift.keywords, ...(gift.tags ?? [])].join(' '))
}

export function isGiftForbiddenByDetails(gift: Gift, text: string): boolean {
  const { excluded, forbiddenRegexes } = parseDetails(text)
  if (excluded.length === 0 && forbiddenRegexes.length === 0) return false
  const corpus = haystack(gift)
  return (
    excluded.some((w) => w.length >= 3 && corpus.includes(w)) ||
    forbiddenRegexes.some((rx) => rx.test(corpus))
  )
}

export type RecommendOptions = {
  stopList: string[]
  antiRepeatIds: string[]
  avoidInterests?: InterestId[]
}

function evaluateBudget(price: number, budgetId: BudgetId | null): {
  points: number
  match: 'in' | 'near' | 'far' | 'none'
} {
  if (!budgetId) return { points: 4, match: 'none' }
  const b = BUDGETS.find((item) => item.id === budgetId)
  if (!b) return { points: 4, match: 'none' }

  if (b.max === Number.POSITIVE_INFINITY) {
    if (price >= b.min) return { points: 24, match: 'in' }
    if (price >= b.min * 0.75) return { points: 11, match: 'near' }
    return { points: -18, match: 'far' }
  }

  if (b.min === 0) {
    if (price <= b.max) return { points: 24, match: 'in' }
    if (price <= b.max * 1.25) return { points: 11, match: 'near' }
    return { points: -18, match: 'far' }
  }

  if (price >= b.min && price <= b.max) return { points: 24, match: 'in' }
  if (price < b.min && price >= b.min * 0.75) return { points: 12, match: 'near' }
  if (price > b.max && price <= b.max * 1.25) return { points: 12, match: 'near' }
  return { points: -16, match: 'far' }
}

function evaluateRoleAndAge(gift: Gift, recipient: RecipientId | null, age: AgeId | null): number {
  let points = 0

  if (recipient) {
    points += gift.recipients.includes(recipient) ? 18 : -12
    if (recipient === 'colleague') {
      if (gift.characters.includes('romantic')) points -= 16
      if (gift.characters.includes('practical') || gift.fast) points += 4
    }
  }

  if (age) {
    points += gift.ages.includes(age) ? 14 : -10
    if (age === 'senior') {
      if (gift.id === 'smart-home' || gift.id === 'gaming-light') points -= 12
      if (gift.ages.includes('senior')) points += 4
    }
  }

  return points
}

function computeUnbanality(gift: Gift, answers: QuizAnswers, matchedInterestsCount: number): number {
  let value = gift.unbanality
  if (answers.character === 'aesthete' || answers.character === 'adventurer') value += 1
  if (matchedInterestsCount >= 2) value += 1
  if (answers.recipient === 'colleague' && gift.fast) value -= 1
  return Math.max(5, Math.min(9, Math.round(value)))
}

function buildReason(
  gift: Gift,
  answers: QuizAnswers,
  matchedInterests: InterestId[],
  matchedDetails: string[],
  budgetMatch: 'in' | 'near' | 'far' | 'none',
): string {
  const parts: string[] = []
  const recLabel = RECIPIENTS.find((r) => r.id === answers.recipient)?.label
  const ageLabel = AGES.find((a) => a.id === answers.age)?.label
  const charLabel = CHARACTERS.find((c) => c.id === answers.character)?.label

  if (recLabel || ageLabel) {
    const who = [recLabel, ageLabel ? `${ageLabel} лет` : null].filter(Boolean).join(', ')
    parts.push(`Для получателя (${who})`)
  }

  if (matchedInterests.length > 0) {
    const names = matchedInterests
      .map((id) => INTERESTS.find((item) => item.id === id)?.label)
      .filter((x): x is string => Boolean(x))
      .slice(0, 2)
    parts.push(`попадает в интересы «${names.join('» + «')}»`)
  } else if (matchedDetails.length > 0) {
    parts.push(`учитывает деталь «${Array.from(new Set(matchedDetails)).slice(0, 2).join(', ')}»`)
  } else if (charLabel) {
    parts.push(`подходит под характер «${charLabel}»`)
  }

  if (budgetMatch === 'in') {
    parts.push(`в бюджете (${formatPrice(gift.price)})`)
  } else if (budgetMatch === 'near') {
    parts.push(`с небольшим зазором по бюджету (${formatPrice(gift.price)})`)
  }

  if (answers.urgent && gift.fast) {
    parts.push('легко купить сегодня')
  }

  if (parts.length === 0) {
    return `${gift.description} (${formatPrice(gift.price)}).`
  }

  const text = parts.join(' — ')
  return text.endsWith('.') ? text : `${text}.`
}

export function rankGifts(answers: QuizAnswers, options: RecommendOptions): RankedGift[] {
  const { wanted, excluded, forbiddenRegexes, positiveMatchers } = parseDetails(answers.details)
  const blocked = new Set([...options.stopList, ...options.antiRepeatIds])
  const avoidSet = new Set(options.avoidInterests ?? [])

  const withoutBlocked = GIFTS.filter((gift) => !blocked.has(gift.id))
  const strictlyFiltered = withoutBlocked.filter((gift) => {
    const corpus = haystack(gift)
    const hitNeg =
      excluded.some((w) => w.length >= 3 && corpus.includes(w)) ||
      forbiddenRegexes.some((rx) => rx.test(corpus))
    return !hitNeg
  })

  const pool = strictlyFiltered.length > 0 ? strictlyFiltered : withoutBlocked

  return pool
    .map((gift) => {
      let score = 0
      const corpus = haystack(gift)

      const budgetRes = evaluateBudget(gift.price, answers.budget)
      score += budgetRes.points

      score += evaluateRoleAndAge(gift, answers.recipient, answers.age)

      const matchedInterests = answers.interests.filter((i) => gift.interests.includes(i))
      score += matchedInterests.length * 16
      if (matchedInterests.length >= 2) {
        score += 10 * (matchedInterests.length - 1)
      }

      if (avoidSet.size > 0) {
        const overlap = gift.interests.filter((i) => avoidSet.has(i) && !answers.interests.includes(i)).length
        score -= overlap * 10
        score += gift.unbanality * 0.5
      }

      if (answers.character) {
        score += gift.characters.includes(answers.character) ? 12 : -4
      }

      if (answers.urgent) {
        score += gift.fast ? 16 : -14
      }

      const matchedDetails: string[] = []
      for (const pos of positiveMatchers) {
        if (pos.regex.test(corpus)) {
          score += 10
          matchedDetails.push(pos.label)
        }
      }
      for (const word of wanted) {
        if (word.length >= 3 && corpus.includes(word)) {
          score += 6
        }
      }

      const unbanality = computeUnbanality(gift, answers, matchedInterests.length)
      const reason = buildReason(gift, answers, matchedInterests, matchedDetails, budgetRes.match)

      return {
        gift,
        score,
        reason,
        unbanality,
        budgetMatch: budgetRes.match,
        matchedInterests,
        matchedDetails,
      }
    })
    .sort((a, b) => b.score - a.score || b.unbanality - a.unbanality)
}

export function pickDiverse(ranked: Gift[], count: number): Gift[] {
  const picked: Gift[] = []
  const usedPrimaryInterest = new Map<string, number>()

  for (const gift of ranked) {
    const key = gift.interests[0] ?? 'any'
    const used = usedPrimaryInterest.get(key) ?? 0
    if (used >= 2) continue
    picked.push(gift)
    usedPrimaryInterest.set(key, used + 1)
    if (picked.length === count) return picked
  }

  for (const gift of ranked) {
    if (picked.length === count) break
    if (!picked.includes(gift)) picked.push(gift)
  }

  return picked
}

export function recommendGifts(answers: QuizAnswers, options: RecommendOptions): Gift[] {
  return pickDiverse(rankGifts(answers, options).map((s) => s.gift), 5)
}

// export function isGiftForbiddenByDetails(gift: Gift, text: string): boolean {
//   const { excluded } = parseDetails(text)
//   if (excluded.length === 0) return false

//   const corpus = [gift.title, gift.description, ...gift.keywords]
//     .join(' ')
//     .toLowerCase()
//     .replace(/ё/g, 'е')

//   return excluded.some((word) => word.length >= 3 && corpus.includes(word))
// }