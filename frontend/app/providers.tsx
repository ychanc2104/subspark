'use client'

import { ThemeProvider } from 'next-themes'
import { LanguageProvider } from '@/lib/i18n'
import { ViewerRoleProvider } from '@/lib/viewerRole'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <LanguageProvider>
        <ViewerRoleProvider>
          {children}
        </ViewerRoleProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}
