import { useLocale } from '../context/LocaleContext.js';

export function LanguagePicker() {
  const { locale, setLocale, t } = useLocale();

  return (
    <select
      className="civic-language"
      aria-label={t('Language', 'भाषा')}
      value={locale}
      onChange={(event) => setLocale(event.target.value === 'mr' ? 'mr' : 'en')}
    >
      <option value="en" lang="en">English</option>
      <option value="mr" lang="mr">मराठी</option>
    </select>
  );
}
