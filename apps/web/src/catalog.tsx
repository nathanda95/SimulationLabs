import { useEffect, useRef, useState } from 'react';
import {
  AchievementToast,
  AppShell,
  Badge,
  Button,
  Card,
  Medal,
  ProgressBar,
  RewardDialog,
  WorldNode,
  XPBar,
} from '@simulation-academy/ui';
import './catalog.css';

const sections = [
  { href: '#orbites', label: 'Orbites', symbol: '◎' },
  { href: '#composants', label: 'Composants', symbol: '◇' },
  { href: '#recompenses', label: 'Récompenses', symbol: '✧' },
] as const;

const worlds = [
  { number: '01', label: 'Secteur 01', state: 'available' },
  { number: '02', label: 'Secteur 02', state: 'completed' },
  { number: '03', label: 'Secteur 03', state: 'locked' },
] as const;

const palette = [
  ['background', 'Fond'],
  ['surface', 'Surface'],
  ['raised', 'Relief'],
  ['border', 'Bordure'],
  ['primary', 'Cyan'],
  ['discovery', 'Violet'],
  ['success', 'Succès'],
  ['warning', 'Attention'],
  ['danger', 'Erreur'],
  ['text', 'Texte'],
  ['muted', 'Secondaire'],
  ['locked', 'Verrouillé'],
  ['bronze', 'Bronze'],
  ['silver', 'Argent'],
  ['gold', 'Or'],
] as const;

export function Catalog() {
  const [activeSection, setActiveSection] = useState(location.hash);
  const [selectedWorld, setSelectedWorld] = useState<(typeof worlds)[number]>(
    worlds[0],
  );
  const [pressed, setPressed] = useState(false);
  const [message, setMessage] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const update = () => setActiveSection(location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return (
    <AppShell
      brandHref="/"
      navigation={[
        { href: '/campaign', label: 'Retour à la campagne', symbol: '←' },
        ...sections.map((section, index) => ({
          ...section,
          current:
            activeSection === section.href || (!activeSection && index === 0),
        })),
      ]}
      sidebarFooter={
        <Card>
          <XPBar value={620} max={750} />
        </Card>
      }
    >
      <div className="catalog">
        <header className="catalog-header">
          <div className="sa-eyebrow">Centre de recherche / Design system</div>
          <Badge tone="discovery">Données fictives</Badge>
        </header>
        <h1>Catalogue Singularity</h1>
        <section id="orbites" aria-labelledby="orbites-title">
          <Card tone="orbital" className="catalog-map">
            <div className="catalog-map-header">
              <div>
                <h2 id="orbites-title">Navigation orbitale</h2>
                <p className="text-muted">
                  Sélectionne un secteur pour inspecter son état.
                </p>
              </div>
              <Badge
                tone={
                  selectedWorld.state === 'completed' ? 'success' : 'available'
                }
              >
                {selectedWorld.label} sélectionné
              </Badge>
            </div>
            <div className="catalog-orbit-track">
              <div aria-hidden="true" className="catalog-trajectory" />
              {worlds.map((world) => (
                <WorldNode
                  key={world.number}
                  {...world}
                  selected={selectedWorld.number === world.number}
                  onSelect={() => setSelectedWorld(world)}
                />
              ))}
            </div>
          </Card>
        </section>
        <section id="composants" aria-labelledby="composants-title">
          <h2 id="composants-title">Composants</h2>
          <div className="catalog-grid">
            <Card>
              <h3>Boutons</h3>
              <div className="catalog-row">
                <Button
                  variant="primary"
                  onClick={() => setMessage('Signal émis.')}
                >
                  Émettre un signal
                </Button>
                <Button
                  aria-pressed={pressed}
                  onClick={() => setPressed(!pressed)}
                >
                  Suivi orbital
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setMessage('');
                    setPressed(false);
                  }}
                >
                  Réinitialiser
                </Button>
                <Button disabled>Indisponible</Button>
              </div>
              <AchievementToast message={message} />
            </Card>
            <Card tone="raised">
              <h3>États</h3>
              <div className="catalog-row">
                <Badge tone="available">Disponible</Badge>
                <Badge tone="discovery">Découverte</Badge>
                <Badge tone="success">Terminé</Badge>
                <Badge tone="warning">Attention</Badge>
                <Badge tone="danger">Erreur</Badge>
                <Badge tone="locked">Verrouillé</Badge>
              </div>
            </Card>
            <Card>
              <h3>Palette</h3>
              <ul className="catalog-palette">
                {palette.map(([token, label]) => (
                  <li key={token}>
                    <span
                      style={{ backgroundColor: `var(--sa-${token})` }}
                      aria-hidden="true"
                    />
                    {label}
                  </li>
                ))}
              </ul>
            </Card>
            <Card tone="raised">
              <h3>Typographies</h3>
              <dl className="catalog-fonts">
                <dt>Space Grotesk</dt>
                <dd className="font-display">Centre de recherche</dd>
                <dt>Inter</dt>
                <dd>Journal de mission</dd>
                <dt>JetBrains Mono</dt>
                <dd className="font-mono">T+00:42 · 620 XP</dd>
              </dl>
            </Card>
          </div>
        </section>
        <section id="recompenses" aria-labelledby="recompenses-title">
          <h2 id="recompenses-title">Récompenses</h2>
          <div className="catalog-grid">
            <Card>
              <h3>Médailles</h3>
              <div className="catalog-row catalog-medals">
                <Medal tier="bronze" />
                <Medal tier="silver" />
                <Medal tier="gold" />
              </div>
              <Button
                variant="primary"
                onClick={() => dialogRef.current?.showModal()}
              >
                Aperçu de la récompense
              </Button>
              <RewardDialog
                dialogRef={dialogRef}
                tier="bronze"
                title="Médaille obtenue"
                xp={100}
              />
            </Card>
            <Card tone="raised">
              <h3>Progression</h3>
              <div className="catalog-progress">
                <ProgressBar label="Objectifs" value={2} max={3} />
                <XPBar value={620} max={750} />
              </div>
            </Card>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
