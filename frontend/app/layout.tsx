import type { Metadata } from 'next'
import { Be_Vietnam_Pro } from 'next/font/google'
import { Providers } from './providers'
import '@fontsource/material-symbols-outlined'
import './globals.css'

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'AiQan',
  description: 'AiQan — 人與人互動即可訂閱',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW" suppressHydrationWarning className={beVietnamPro.variable}>
      <body className="bg-surface text-on-surface min-h-screen antialiased transition-colors">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
