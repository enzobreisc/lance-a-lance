import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Locale = 'pt' | 'en'

export type Vars = Record<string, string | number>

/** Um namespace de textos: `en` tem exatamente as chaves de `pt`. */
export type Messages<K extends string = string> = {
  readonly pt: Record<K, string>
  readonly en: Record<K, string>
}

const STORAGE_KEY = 'lal-locale'
const DEFAULT_LOCALE: Locale = 'pt'

function isLocale(value: unknown): value is Locale {
  return value === 'pt' || value === 'en'
}

function readStoredLocale(): Locale {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (isLocale(stored)) return stored
  } catch {
    // Armazenamento indisponível (modo privado, SSR de teste): usa o padrão.
  }
  return DEFAULT_LOCALE
}

/** Substitui `{nome}` pelos valores de `vars`. Chaves sem valor ficam como estão. */
export function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  )
}

interface LocaleContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)

  useEffect(() => {
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en'
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, next)
    } catch {
      // Sem armazenamento a escolha vale só nesta sessão.
    }
  }, [])

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext)
  if (!context) throw new Error('useLocale precisa de <LocaleProvider>')
  return context
}

/**
 * Devolve `t(key, vars?)` para o namespace dado. `K` vem das chaves de `pt` e
 * `en` juntas, então uma chave inexistente ou faltando em uma das línguas é erro de tipo.
 */
export function useT<K extends string>(messages: Messages<K>): (key: K, vars?: Vars) => string {
  const { locale } = useLocale()
  return useCallback(
    (key: K, vars?: Vars) => interpolate(messages[locale][key], vars),
    [locale, messages],
  )
}
