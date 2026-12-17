import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import tr from './locales/tr.json';

export const Languages = ['tr', 'en'] as const;
export type Language = (typeof Languages)[number];

const LanguageKey = 'embarance.language';

const initial = (): Language => {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LanguageKey) : null;
  return saved === 'en' || saved === 'tr' ? saved : 'tr';
};

void i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: initial(),
  fallbackLng: 'tr',
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on('languageChanged', (language) => {
  localStorage.setItem(LanguageKey, language);
  document.documentElement.lang = language;
});

export default i18n;
