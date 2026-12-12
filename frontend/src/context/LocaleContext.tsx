import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Locale = 'en' | 'mr';

const LocaleContext = createContext({
  locale: 'en' as Locale,
  setLocale: (_locale: Locale) => {},
  t: (english: string, _marathi: string) => english,
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      return localStorage.getItem('nexusgate_locale') === 'mr' ? 'mr' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem('nexusgate_locale', locale);
    } catch {
      // The language switch also works when browser storage is disabled.
    }
  }, [locale]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: (english, marathi) => locale === 'mr' ? marathi : english }}>
      {children}
    </LocaleContext.Provider>
  );
}

export const useLocale = () => useContext(LocaleContext);
