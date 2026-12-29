import {
  AGES,
  BUDGETS,
  CHARACTERS,
  GIFT_FALLBACK_IMAGE,
  GIFTS,
  INTERESTS,
  RECIPIENTS,
  formatPrice,
  type Gift,
  type InterestId,
  type RecipientId,
} from './gifts'
import { parseDetails, type QuizAnswers, type RecommendOptions } from './recommend'

type CatalogRecord = {
  id: string
  title: string
  description: string
  query: string
  price?: number | null
  url?: string | null
  image?: string | null
  autoImage?: string | null
  categories?: string[]
  tags?: string[]
  autoTags?: string[]
  keywords?: string[]
  popularity?: number
  recipients?: Gift['recipients']
  ages?: Gift['ages']
  interests?: Gift['interests']
  characters?: Gift['characters']
  fast?: boolean
  unbanality?: number
}

export type GiftMatch = {
  gift: Gift
  reason: string
  score: number
}

export type GiftMatchResult = {
  items: GiftMatch[]
  notice?: string
}

const LEGACY_GIFTS = new Map(GIFTS.map((gift) => [gift.id, gift]))
const RECIPIENT_WORDS: Record<RecipientId, string> = {
  partner: 'любимый партнер супруга муж жена',
  mom: 'мама маме мать',
  dad: 'папа папе отец',
  'friend-m': 'друг другу мужчина парень',
  'friend-f': 'подруга подруге женщина девушка',
  colleague: 'коллега коллеге коллеги',
  child: 'ребенок ребенок дети сын дочь',
  grandparent: 'бабушка дедушка бабушке дедушке',
}
const STOP_WORDS = new Set([
  'без',
  'бы',
  'быть',
  'в',
  'во',
  'для',
  'до',
  'и',
  'из',
  'или',
  'как',
  'к',
  'на',
  'над',
  'не',
  'но',
  'о',
  'от',
  'по',
  'под',
  'при',
  'с',
  'со',
  'у',
  'что',
  'это',
  'a',
  'an',
  'and',
  'for',
  'in',
  'of',
  'on',
  'or',
  'the',
  'to',
  'with',
])

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(value.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean)))
}

function validWebUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const url = value.trim()
  return /^https?:\/\/\S+$/i.test(url) ? url : undefined
}

function validImage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const image = value.trim()
  return /^https?:\/\/\S+$/i.test(image) || (image.startsWith('/') && !image.startsWith('//'))
    ? image
    : undefined
}

function toGift(raw: unknown): Gift | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Partial<CatalogRecord>
  if (
    typeof record.id !== 'string' ||
    typeof record.title !== 'string' ||
    typeof record.description !== 'string' ||
    typeof record.query !== 'string'
  ) {
    return null
  }

  const legacy = LEGACY_GIFTS.get(record.id)
  const manualImage = validImage(record.image)
  const autoImage = validImage(record.autoImage)
  const catalogKeywords = strings(record.keywords)
  const autoTags = strings(record.autoTags)
  const categories = strings(record.categories)
  const tags = strings(record.tags)
  const price =
    typeof record.price === 'number' && Number.isFinite(record.price) && record.price >= 0
      ? record.price
      : (legacy?.price ?? 0)
  const priceAvailable =
    (typeof record.price === 'number' && Number.isFinite(record.price) && record.price >= 0) || Boolean(legacy)

  return {
    id: record.id,
    title: record.title,
    description: record.description,
    query: record.query || record.title,
    price,
    priceAvailable,
    recipients: record.recipients ?? legacy?.recipients ?? [],
    ages: record.ages ?? legacy?.ages ?? [],
    interests: record.interests ?? legacy?.interests ?? [],
    characters: record.characters ?? legacy?.characters ?? [],
    fast: record.fast ?? legacy?.fast ?? false,
    unbanality: record.unbanality ?? legacy?.unbanality ?? 5,
    image: manualImage ?? autoImage ?? legacy?.image ?? GIFT_FALLBACK_IMAGE,
    fallback: legacy?.fallback ?? GIFT_FALLBACK_IMAGE,
    keywords: Array.from(new Set([...catalogKeywords, ...(legacy?.keywords ?? [])])),
    tags: Array.from(new Set([...tags, ...(legacy?.tags ?? [])])),
    categories,
    autoTags,
    url: validWebUrl(record.url),
  }
}

export async function loadGiftCatalog(): Promise<Gift[]> {
  const response = await fetch('/data/gifts.json')
  if (!response.ok) {
    throw new Error(`Catalog request failed with HTTP ${response.status}`)
  }

  const data: unknown = await response.json()
  if (!Array.isArray(data)) {
    throw new Error('Gift catalog must be a JSON array')
  }

  const gifts = data.map(toGift).filter((gift): gift is Gift => gift !== null)
  if (gifts.length === 0) {
    throw new Error('Gift catalog contains no valid entries')
  }
  return gifts
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim()
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))
}

function prefixes(word: string): Set<string> {
  const result = new Set([word])
  if (word.length >= 4) result.add(word.slice(0, 4))
  if (word.length >= 5) result.add(word.slice(0, 5))
  return result
}

function sameWord(left: string, right: string): boolean {
  const leftForms = prefixes(left)
  return Array.from(prefixes(right)).some((form) => leftForms.has(form))
}

function matchingTerms(queryTerms: string[], text: string): string[] {
  const textTerms = tokenize(text)
  return queryTerms.filter((term) => textTerms.some((candidate) => sameWord(term, candidate)))
}

function giftText(gift: Gift): string {
  return [
    gift.title,
    gift.description,
    gift.query,
    ...gift.keywords,
    ...(gift.tags ?? []),
    ...(gift.categories ?? []),
    ...(gift.autoTags ?? []),
  ].join(' ')
}

function isForbidden(gift: Gift, details: ReturnType<typeof parseDetails>): boolean {
  const corpus = normalize(giftText(gift))
  const terms = tokenize(corpus)
  return (
    details.excluded.some((excluded) => terms.some((term) => sameWord(excluded, term))) ||
    details.forbiddenRegexes.some((expression) => expression.test(corpus))
  )
}

function budgetScore(price: number, budgetId: QuizAnswers['budget']): number {
  if (!budgetId) return 0
  const budget = BUDGETS.find((item) => item.id === budgetId)
  if (!budget) return 0
  if (price >= budget.min && price <= budget.max) return 24
  if (price < budget.min && price >= budget.min * 0.75) return 11
  if (price > budget.max && price <= budget.max * 1.25) return 11
  return -12
}

function makeReason(
  gift: Gift,
  answers: QuizAnswers,
  budgetPoints: number,
  matchedTerms: string[],
  occasionMatched: boolean,
): string {
  const parts: string[] = []
  const recipient = RECIPIENTS.find((item) => item.id === answers.recipient)?.label
  if (recipient) parts.push(`подходит ${recipient.toLowerCase()}`)
  if (occasionMatched && answers.occasion.trim()) parts.push(`учитывает повод «${answers.occasion.trim()}»`)
  if (matchedTerms.length > 0) parts.push(`совпадает по теме «${matchedTerms.slice(0, 2).join(', ')}»`)
  if (gift.priceAvailable !== false && budgetPoints >= 20) parts.push(`в бюджете (${formatPrice(gift.price)})`)
  else if (gift.priceAvailable !== false && budgetPoints > 0) parts.push(`рядом с бюджетом (${formatPrice(gift.price)})`)
  if (parts.length === 0) return `Популярная идея из каталога — ${gift.description}`
  return parts.join(' · ') + '.'
}

type ScoredGift = GiftMatch & {
  relevance: number
  forbidden: boolean
  order: number
}

export function matchGifts(
  catalog: Gift[],
  answers: QuizAnswers,
  options: RecommendOptions,
  count = 5,
): GiftMatchResult {
  if (catalog.length === 0 || count <= 0) {
    return { items: [] }
  }

  const details = parseDetails(answers.details)
  const occasionTerms = tokenize(answers.occasion)
  const freeTextTerms = details.wanted
  const blocked = new Set([...options.stopList, ...options.antiRepeatIds])
  const avoidedInterests = new Set(options.avoidInterests ?? [])

  const scored: ScoredGift[] = catalog.map((gift, order) => {
    const text = giftText(gift)
    const titleHits = matchingTerms([...occasionTerms, ...freeTextTerms], gift.title)
    const queryHits = matchingTerms([...occasionTerms, ...freeTextTerms], gift.query)
    const tagText = [...(gift.categories ?? []), ...(gift.tags ?? []), ...(gift.autoTags ?? [])].join(' ')
    const tagHits = matchingTerms([...occasionTerms, ...freeTextTerms], tagText)
    const descriptionHits = matchingTerms([...occasionTerms, ...freeTextTerms], gift.description)
    const keywordHits = matchingTerms([...occasionTerms, ...freeTextTerms], gift.keywords.join(' '))
    const matchedTerms = Array.from(new Set([...titleHits, ...queryHits, ...tagHits, ...descriptionHits, ...keywordHits]))

    let score =
      titleHits.length * 14 +
      queryHits.length * 12 +
      tagHits.length * 10 +
      keywordHits.length * 8 +
      descriptionHits.length * 5
    let relevance = matchedTerms.length
    const recipient = RECIPIENTS.find((item) => item.id === answers.recipient)
    if (recipient && gift.recipients.length > 0) {
      if (gift.recipients.includes(recipient.id)) {
        score += 18
        relevance += 1
      } else {
        score -= 6
      }
    } else if (recipient) {
      const recipientHits = matchingTerms(
        tokenize(RECIPIENT_WORDS[recipient.id]),
        [...(gift.categories ?? []), ...(gift.tags ?? []), gift.title, gift.description].join(' '),
      )
      if (recipientHits.length > 0) {
        score += 18
        relevance += 1
      }
    }

    if (answers.age && gift.ages.length > 0) {
      score += gift.ages.includes(answers.age) ? 10 : -4
      if (gift.ages.includes(answers.age)) relevance += 1
    }

    const interestMatches = answers.interests.filter((interest) => gift.interests.includes(interest))
    score += interestMatches.length * 12
    relevance += interestMatches.length
    if (answers.character && gift.characters.length > 0) {
      score += gift.characters.includes(answers.character) ? 8 : -3
      if (gift.characters.includes(answers.character)) relevance += 1
    }
    if (answers.urgent) score += gift.fast ? 8 : -4

    const pricePoints = gift.priceAvailable === false ? 0 : budgetScore(gift.price, answers.budget)
    score += pricePoints

    const categoryText = [...(gift.categories ?? []), ...(gift.tags ?? []), ...(gift.autoTags ?? [])].join(' ')
    const occasionMatched =
      occasionTerms.length > 0 &&
      matchingTerms(occasionTerms, categoryText + ' ' + gift.title + ' ' + gift.query + ' ' + gift.description).length > 0
    for (const positive of details.positiveMatchers) {
      if (positive.regex.test(normalize(text))) score += 8
    }
    const avoided = gift.interests.filter((interest) => avoidedInterests.has(interest) && !answers.interests.includes(interest))
    score -= avoided.length * 7

    const reason = makeReason(gift, answers, pricePoints, matchedTerms, occasionMatched)
    return {
      gift,
      reason,
      score,
      relevance,
      forbidden: isForbidden(gift, details),
      order,
    }
  })

  const sorted = (items: ScoredGift[]) =>
    [...items].sort((a, b) => b.score - a.score || a.order - b.order)

  let candidates = scored.filter((item) => !blocked.has(item.gift.id) && !item.forbidden)
  let notice: string | undefined

  if (candidates.length < count) {
    candidates = scored.filter((item) => !item.forbidden)
    if (candidates.length > 0) {
      notice = 'Стоп-лист и история скрыли часть идей — показаны варианты повторно.'
    }
  }
  if (candidates.length < count) {
    candidates = scored
    notice = 'Подходящих идей с этими исключениями нет — проверьте описания в запасных вариантах.'
  }

  const ordered = sorted(candidates)
  const exact = ordered.filter((item) => item.relevance > 0)
  const selected = exact.slice(0, count)
  const selectedIds = new Set(selected.map((item) => item.gift.id))

  if (selected.length < count) {
    const fallback = ordered.filter((item) => !selectedIds.has(item.gift.id))
    selected.push(...fallback.slice(0, count - selected.length))
    if (!notice) {
      notice =
        exact.length === 0
          ? 'Точных совпадений нет — показаны лучшие идеи по бюджету и каталогу.'
          : 'Точных совпадений мало — остальные идеи подобраны по бюджету и каталогу.'
    }
  }

  return {
    items: selected.map(({ gift, reason, score }) => ({ gift, reason, score })),
    notice,
  }
}
