import { createContext, useContext } from 'react'
import type { Bilingual, Locale } from '@/types'

export interface LanguageContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  t: (key: string, vars?: Record<string, string | number>) => string
  /** Resolves a locale key that holds an array of strings. */
  tList: (key: string) => string[]
  tx: (value: Bilingual | undefined | null, fallback?: string) => string
  /** Bilingual objects whose `hi` is still missing — used for parity audits. */
  isTranslated: (value: Bilingual | undefined | null) => boolean
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a <LanguageProvider>')
  }
  return context
}
