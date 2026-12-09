import { useEffect, useState } from 'react';
import { routes } from './site-routes';
import type { Language, Page } from './site-routes';

export const language: Language = location.pathname.startsWith('/en/')
  ? 'en'
  : 'fr';
export const local = (french: string, english: string) =>
  language === 'en' ? english : french;
export const pageUrl = (page: Page) => routes[language][page];

export function LanguageSwitch({ page }: { page: Page }) {
  const other: Language = language === 'fr' ? 'en' : 'fr';
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return (
    <a
      className="language-switch"
      hrefLang={other}
      lang={other}
      href={routes[other][page] + hash}
      onClick={(event) => {
        event.currentTarget.href = routes[other][page] + location.hash;
      }}
      aria-label={other === 'en' ? 'English' : 'Français'}
    >
      {other.toUpperCase()}
    </a>
  );
}
