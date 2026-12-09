import { setupCampaignAudio } from './audio/campaign-audio';
import { SettingsPage } from './settings/settings';
import { TrophiesPage } from './trophies/trophies';
import { DashboardPage } from './dashboard/dashboard';
import { MuseumPage } from './museum/museum';
import { JournalPage } from './journal/journal';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme.css';
import { Catalog } from './catalog';
import { CampaignPage } from './campaign/campaign';
import './welcome.css';

const root = document.getElementById('root');
if (!root) throw new Error('Point de montage React introuvable.');

function Welcome() {
  return (
    <main className="welcome">
      <section className="hero">
        <div className="orbit-field" aria-hidden="true">
          <div className="orbit orbit-wide" />
          <div className="orbit orbit-close" />
          <div className="planet" />
        </div>
        <div className="welcome-copy">
          <h1>Simulation Academy</h1>
          <p>
            Construire, expérimenter et découvrir dans un laboratoire de
            simulations.
          </p>
          <p>
            <a href="/dashboard">Ouvrir le QG</a>
          </p>
          <p className="campaign-status">
            <a href="/campaign">Explorer la campagne</a>
          </p>
          <p>
            <a href="/ui">Catalogue Singularity</a>
          </p>
        </div>
      </section>
    </main>
  );
}

const path = location.pathname.replace(/\/$/, '');
const worldRoute = /^\/campaign\/([a-z0-9-]+)$/.exec(path);
const labRoute = /^\/lab\/([a-z0-9-]+)$/.exec(path);
const itemRoute = /^\/museum\/([a-f0-9-]+)$/.exec(path);
const page =
  path === '/ui' ? (
    <Catalog />
  ) : path === '/dashboard' ? (
    <DashboardPage />
  ) : path === '/journal' ? (
    <JournalPage />
  ) : path === '/museum' || itemRoute ? (
    <MuseumPage itemId={itemRoute?.[1]} />
  ) : path === '/achievements' || path === '/medals' || path === '/skills' ? (
    <TrophiesPage
      view={
        path === '/medals'
          ? 'medals'
          : path === '/skills'
            ? 'skills'
            : 'achievements'
      }
    />
  ) : path === '/settings' ? (
    <SettingsPage />
  ) : path === '/quests' ? (
    <CampaignPage quests />
  ) : path === '/campaign' || worldRoute || labRoute ? (
    <CampaignPage worldId={worldRoute?.[1]} labId={labRoute?.[1]} />
  ) : (
    <Welcome />
  );

setupCampaignAudio(path === '/campaign' || Boolean(worldRoute));

createRoot(root).render(<StrictMode>{page}</StrictMode>);
