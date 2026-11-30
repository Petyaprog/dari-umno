'use client'

import { Copy, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Gift, RecipientId } from '@/lib/gifts'
import { POSTCARD_OCCASIONS, generatePostcard, type PostcardOccasion } from '@/lib/postcard'
import { cn } from '@/lib/utils'
import { Modal } from '../modal'
import { useToast } from '../toast'

type PostcardModalProps = {
  gift: Gift | null
  recipient: RecipientId | null
  onClose: () => void
}

export function PostcardModal({ gift, recipient, onClose }: PostcardModalProps) {
  return (
    <Modal open={gift !== null} onClose={onClose} title="Открытка к подарку">
      {gift && <PostcardBody key={gift.id} gift={gift} recipient={recipient} />}
    </Modal>
  )
}

function PostcardBody({ gift, recipient }: { gift: Gift; recipient: RecipientId | null }) {
  const toast = useToast()
  const [occasion, setOccasion] = useState<PostcardOccasion>('birthday')
  const [variant, setVariant] = useState(0)
  const [text, setText] = useState(() => generatePostcard(recipient, 'birthday', gift.title))

  const regenerate = (nextOccasion: PostcardOccasion, nextVariant: number) => {
    setOccasion(nextOccasion)
    setVariant(nextVariant)
    setText(generatePostcard(recipient, nextOccasion, gift.title, nextVariant))
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Повод">
        {POSTCARD_OCCASIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={occasion === item.id}
            onClick={() => regenerate(item.id, 0)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs transition-colors',
              occasion === item.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border hover:bg-accent',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-background p-1">
        <label htmlFor="postcard-text" className="sr-only">
          Текст открытки
        </label>
        <textarea
          id="postcard-text"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full resize-none rounded-xl bg-transparent p-4 font-serif text-base italic leading-relaxed focus-visible:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => regenerate(occasion, variant + 1)} className="h-11 rounded-full">
          <RefreshCw aria-hidden="true" />
          Другой вариант
        </Button>
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              toast('Текст открытки скопирован')
            } catch {
              toast('Не удалось скопировать — выделите текст вручную')
            }
          }}
          className="h-11 rounded-full hover:bg-primary/90"
        >
          <Copy aria-hidden="true" />
          Скопировать
        </Button>
      </div>
    </div>
  )
}
