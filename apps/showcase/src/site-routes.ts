export type Language = 'fr' | 'en';
export type Page = 'home' | 'case' | 'demo';

export const routes = {
  fr: { home: '/', case: '/etude-de-cas/', demo: '/demo/' },
  en: { home: '/en/', case: '/en/case-study/', demo: '/en/demo/' },
} as const satisfies Record<Language, Record<Page, string>>;
