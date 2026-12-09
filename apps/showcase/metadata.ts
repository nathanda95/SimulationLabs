import { relative } from 'node:path';
import type { Plugin } from 'vite';
import { routes } from './src/site-routes.ts';
import type { Language, Page } from './src/site-routes.ts';

const origin = 'https://showcase.nathanda95.fr';

const content = {
  fr: {
    home: [
      'La science en mouvement',
      'Découvrez SimulationLabs, un projet d’ingénierie logicielle qui transforme l’apprentissage des simulations en campagne d’exploration scientifique.',
    ],
    case: [
      'Étude de cas technique',
      'Explorez l’architecture de SimulationLabs : monorepo, progression pédagogique, compilation C++ et chaînes de livraison WebAssembly.',
    ],
    demo: [
      'Démonstration interactive',
      'Explorez une galaxie fictive, observez les interférences dans un champ d’ondes WebAssembly et gagnez une médaille de démonstration.',
    ],
  },
  en: {
    home: [
      'Science in motion',
      'Discover SimulationLabs, a software engineering project that turns learning to build simulations into a scientific exploration campaign.',
    ],
    case: [
      'Engineering case study',
      'Explore the SimulationLabs architecture: a shared monorepo, learning progress, C++ builds and WebAssembly delivery pipelines.',
    ],
    demo: [
      'Interactive demo',
      'Explore a fictional galaxy, run the WebAssembly wave field and earn a demo medal.',
    ],
  },
} satisfies Record<Language, Record<Page, [string, string]>>;

const locales = ['fr', 'en'] as const;
const pages = ['home', 'case', 'demo'] as const;
const entries = locales.flatMap((language) =>
  pages.map((page) => ({
    language,
    page,
    filename: routes[language][page].slice(1) + 'index.html',
  })),
);
export const htmlInputs = entries.map(({ filename }) => filename);

export function showcaseMetadata(): Plugin {
  return {
    name: 'showcase-metadata',
    transformIndexHtml(html, { filename }) {
      const entry = entries.find(
        (candidate) =>
          candidate.filename ===
          relative(import.meta.dirname, filename).replaceAll('\\', '/'),
      );
      if (!entry) return html;
      const { language, page } = entry;
      const other = language === 'fr' ? 'en' : 'fr';
      const [heading, description] = content[language][page];
      const title = `${heading} | SimulationLabs`;
      const canonical = origin + routes[language][page];
      const imageAlt =
        language === 'fr'
          ? 'Une planète éclairée sur fond étoilé, avec le nom SimulationLabs.'
          : 'An illuminated planet against a star field, with the SimulationLabs name.';
      const tags: import('vite').HtmlTagDescriptor[] = [
        { tag: 'title', children: title },
        ...Object.entries({
          description,
          robots: page === 'demo' ? 'noindex,follow' : 'index,follow',
          'twitter:card': 'summary_large_image',
        }).map(([name, value]) => ({
          tag: 'meta',
          attrs: { name, content: value },
        })),
        { tag: 'link', attrs: { rel: 'canonical', href: canonical } },
        ...[...locales, 'x-default' as const].map((lang) => ({
          tag: 'link',
          attrs: {
            rel: 'alternate',
            hreflang: lang,
            href: origin + routes[lang === 'x-default' ? 'fr' : lang][page],
          },
        })),
        ...Object.entries({
          'og:type': 'website',
          'og:site_name': 'SimulationLabs',
          'og:title': title,
          'og:description': description,
          'og:url': canonical,
          'og:locale': language === 'fr' ? 'fr_FR' : 'en_GB',
          'og:locale:alternate': other === 'fr' ? 'fr_FR' : 'en_GB',
          'og:image': origin + '/share/showcase.jpg',
          'og:image:type': 'image/jpeg',
          'og:image:width': '1200',
          'og:image:height': '630',
          'og:image:alt': imageAlt,
        }).map(([property, value]) => ({
          tag: 'meta',
          attrs: { property, content: value },
        })),
        {
          tag: 'noscript',
          injectTo: 'body',
          children: [
            {
              tag: 'main',
              attrs: { class: 'frame section' },
              children: [
                { tag: 'h1', children: heading },
                { tag: 'p', children: description },
                {
                  tag: 'p',
                  children:
                    language === 'fr'
                      ? 'La démonstration interactive nécessite JavaScript.'
                      : 'The interactive demo requires JavaScript.',
                },
                {
                  tag: 'a',
                  attrs: {
                    href: routes[other][page],
                    lang: other,
                    hreflang: other,
                  },
                  children: other === 'en' ? 'English' : 'Français',
                },
              ],
            },
          ],
        },
      ];
      return { html, tags: tags.map((tag) => ({ injectTo: 'head', ...tag })) };
    },
    generateBundle() {
      const urls = entries
        .filter(({ page }) => page !== 'demo')
        .map(({ language, page }) => {
          const alternates = [...locales, 'x-default' as const].map(
            (lang) =>
              `<xhtml:link rel="alternate" hreflang="${lang}" href="${origin + routes[lang === 'x-default' ? 'fr' : lang][page]}"/>`,
          );
          return `<url><loc>${origin + routes[language][page]}</loc>${alternates.join('')}</url>`;
        });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`,
      });
    },
  };
}
