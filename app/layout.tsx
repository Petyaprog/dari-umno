import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
})

const playfair = Playfair_Display({
  subsets: ['latin', 'cyrillic'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
})
  
export const metadata: Metadata = {
  title: 'ДариУмно — умный помощник по подаркам и поводам',
  description:
    'Подберите 5 точных идей подарка за минуту, ведите календарь поводов и получайте напоминания в Telegram или на email. YMReferral',
  generator: 'v0.app',
  other: {
    'perfluence-verification': '9a984a3fe11e',
    'mitgo-verification': 'a2dbdf37-1d12-4dde-a743-703cd9cd9730',
    'takprodam-verification': '88cf06c5-698a-4e1d-a436-08f914cf6948',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#F6F5F0',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ru" className={`${inter.variable} ${playfair.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}