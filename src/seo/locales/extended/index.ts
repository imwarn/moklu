/**
 * [INPUT]: depends on ExtendedLocaleBundle and LocaleCode types from ../../types.ts; dynamically imports ./en.ts, ./zh.ts, ./ja.ts, or ./ko.ts on demand
 * [OUTPUT]: exports importExtendedSeoLocale(locale) returning the requested per-locale ExtendedLocaleBundle chunk without statically bundling any locale data
 * [POS]: lazy-loading dynamic-import dispatcher for src/seo/locales/extended, consumed by src/seo/i18n.ts so existing 168 core pages never download extended SEO copy
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedLocaleBundle, LocaleCode } from '../../types.ts'

export function importExtendedSeoLocale(locale: LocaleCode): Promise<ExtendedLocaleBundle> {
  switch (locale) {
    case 'zh':
      return import('./zh.ts').then((m) => m.ZH_EXTENDED_LOCALE)
    case 'ja':
      return import('./ja.ts').then((m) => m.JA_EXTENDED_LOCALE)
    case 'ko':
      return import('./ko.ts').then((m) => m.KO_EXTENDED_LOCALE)
    case 'en':
    default:
      return import('./en.ts').then((m) => m.EN_EXTENDED_LOCALE)
  }
}
