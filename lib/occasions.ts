import type { UserOccasion } from './storage'

export type Occasion = {
  id: string
  title: string
  person: string
  date: Date
  daysLeft: number
  custom: boolean
}

const DAY = 24 * 60 * 60 * 1000

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function lastSundayOfNovember(year: number) {
  const date = new Date(year, 10, 30)
  while (date.getDay() !== 0) date.setDate(date.getDate() - 1)
  return date
}

const FIXED: { id: string; title: string; person: string; month: number; day: number }[] = [
  { id: 'new-year', title: 'Новый год', person: 'Близким и коллегам', month: 0, day: 1 },
  { id: 'valentine', title: 'День всех влюблённых', person: 'Любимому человеку', month: 1, day: 14 },
  { id: 'feb-23', title: '23 Февраля', person: 'Папе, друзьям, коллегам', month: 1, day: 23 },
  { id: 'mar-8', title: '8 Марта', person: 'Маме, подругам, коллегам', month: 2, day: 8 },
  { id: 'sep-1', title: 'День знаний', person: 'Детям и учителям', month: 8, day: 1 },
  { id: 'teacher', title: 'День учителя', person: 'Учителям', month: 9, day: 5 },
]

function nextOccurrence(month: number, day: number, today: Date) {
  const thisYear = new Date(today.getFullYear(), month, day)
  return thisYear >= today ? thisYear : new Date(today.getFullYear() + 1, month, day)
}

function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY)
}

export function getUpcomingOccasions(custom: UserOccasion[], now = new Date()): Occasion[] {
  const today = startOfDay(now)
  const list: Occasion[] = FIXED.map((item) => {
    const date = nextOccurrence(item.month, item.day, today)
    return { ...item, date, daysLeft: daysBetween(today, date), custom: false }
  })

  let motherDay = lastSundayOfNovember(today.getFullYear())
  if (motherDay < today) motherDay = lastSundayOfNovember(today.getFullYear() + 1)
  list.push({
    id: 'mother-day',
    title: 'День матери',
    person: 'Маме и бабушке',
    date: motherDay,
    daysLeft: daysBetween(today, motherDay),
    custom: false,
  })

  for (const item of custom) {
    const [y, m, d] = item.date.split('-').map(Number)
    if (!y || !m || !d) continue
    let date = new Date(y, m - 1, d)
    if (item.yearly) date = nextOccurrence(m - 1, d, today)
    const daysLeft = daysBetween(today, date)
    if (daysLeft < 0) continue
    list.push({ id: item.id, title: item.title, person: item.person, date, daysLeft, custom: true })
  }

  return list.sort((a, b) => a.daysLeft - b.daysLeft)
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }).format(date)
}

export function daysLabel(days: number) {
  if (days === 0) return 'Сегодня'
  if (days === 1) return 'Завтра'
  const mod10 = days % 10
  const mod100 = days % 100
  const word =
    mod10 === 1 && mod100 !== 11
      ? 'день'
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? 'дня'
        : 'дней'
  return `через ${days} ${word}`
}
