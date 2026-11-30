import type { RecipientId } from './gifts'

export const POSTCARD_OCCASIONS = [
  { id: 'birthday', label: 'День рождения' },
  { id: 'new-year', label: 'Новый год' },
  { id: 'holiday', label: '8 Марта / 23 Февраля' },
  { id: 'anniversary', label: 'Годовщина' },
  { id: 'just-because', label: 'Просто так' },
] as const

export type PostcardOccasion = (typeof POSTCARD_OCCASIONS)[number]['id']

const GREETINGS: Record<RecipientId, string> = {
  partner: 'Любимый человек',
  mom: 'Мама',
  dad: 'Папа',
  'friend-m': 'Дружище',
  'friend-f': 'Дорогая подруга',
  colleague: 'Дорогой коллега',
  child: 'Солнышко',
  grandparent: 'Родные мои',
}

const OPENERS: Record<PostcardOccasion, string[]> = {
  birthday: [
    'С днём рождения! Пусть этот год будет щедрым на поводы улыбаться.',
    'Поздравляю с днём рождения! Желаю, чтобы мечты сбывались быстрее, чем успеваешь их загадать.',
  ],
  'new-year': [
    'С Новым годом! Пусть он принесёт тепло, спокойствие и много хороших новостей.',
    'С наступающим! Пусть в новом году будет больше счастливых мелочей и смелых решений.',
  ],
  holiday: [
    'С праздником! Спасибо, что ты есть и делаешь мир вокруг лучше.',
    'Поздравляю! Ты достоин(на) самого лучшего — сегодня и всегда.',
  ],
  anniversary: [
    'С нашей годовщиной! Каждый день рядом с тобой — мой любимый.',
    'Ещё один год вместе — и я снова выбираю тебя.',
  ],
  'just-because': [
    'Без повода — просто хотелось напомнить, как ты важен(на) для меня.',
    'Иногда лучший повод — это его отсутствие. Просто так, с теплом.',
  ],
}

export function generatePostcard(
  recipient: RecipientId | null,
  occasion: PostcardOccasion,
  giftTitle: string,
  variant = 0,
) {
  const greeting = recipient ? GREETINGS[recipient] : 'Дорогой человек'
  const options = OPENERS[occasion]
  const opener = options[variant % options.length]
  return `${greeting}!\n\n${opener}\n\nЭтот подарок — «${giftTitle.toLowerCase()}» — я выбирал(а) с мыслью о тебе. Надеюсь, он будет радовать каждый день.\n\nС любовью и теплом ♡`
}
