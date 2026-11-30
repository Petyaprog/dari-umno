'use client'

import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react'

const CHANGE_EVENT = 'dariumno:storage'

export const STORAGE_KEYS = {
  stopList: 'dariumno:stop-list',
  history: 'dariumno:history',
  proOrder: 'dariumno:pro-order',
  antiRepeat: 'dariumno:anti-repeat',
  wishlist: 'dariumno:wishlist',
  events: 'dariumno:events',
  notify: 'dariumno:notify',
} as const

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(CHANGE_EVENT, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(CHANGE_EVENT, callback)
  }
}

function parse<T>(raw: string | null, fallback: T): T {
  if (raw == null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const initialRef = useRef(initialValue)
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key),
    () => null,
  )

  const value = useMemo(() => parse(raw, initialRef.current), [raw])

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = parse(window.localStorage.getItem(key), initialRef.current)
      const resolved =
        typeof next === 'function' ? (next as (p: T) => T)(prev) : next
      window.localStorage.setItem(key, JSON.stringify(resolved))
      window.dispatchEvent(new Event(CHANGE_EVENT))
    },
    [key],
  )

  return [value, setValue] as const
}

export type HistoryEntry = {
  id: string
  giftId: string
  title: string
  price: number
  recipient: string
  savedAt: string
}

export type WishItem = {
  id: string
  title: string
  person: string
  note: string
}

export type UserOccasion = {
  id: string
  title: string
  person: string
  date: string
  yearly: boolean
}

export type ProOrder = {
  id: string
  planId: string
  planTitle: string
  amount: number
  email: string
  createdAt: string
  confirmedAt: string
  paymentMode: 'test'
}

export type NotifySettings = {
  channel: 'telegram' | 'email'
  telegram: string
  email: string
  daysBefore: number
}
