import type { ReactNode } from 'react';

export type NavigationItem = {
  href: string;
  label: string;
  symbol: string;
  current?: boolean;
};

export function AppShell({
  brandHref,
  navigation,
  sidebarFooter,
  children,
}: {
  brandHref: string;
  navigation: readonly NavigationItem[];
  sidebarFooter?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="sa-shell">
      <a className="sa-skip" href="#main-content">
        Aller au contenu
      </a>
      <aside className="sa-sidebar">
        <a className="sa-brand" href={brandHref}>
          <span className="sa-brand-mark" aria-hidden="true" />
          <span>
            Simulation
            <br />
            <strong>Academy</strong>
          </span>
        </a>
        <nav className="sa-nav" aria-label="Navigation principale">
          {navigation.map(({ href, label, symbol, current }) => (
            <a
              key={href}
              href={href}
              aria-current={current ? 'location' : undefined}
            >
              <span aria-hidden="true">{symbol}</span>
              {label}
            </a>
          ))}
        </nav>
        {sidebarFooter && (
          <div className="sa-sidebar-footer">{sidebarFooter}</div>
        )}
      </aside>
      <main id="main-content" className="sa-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
