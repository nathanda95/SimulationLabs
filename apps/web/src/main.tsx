import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './welcome.css';

const root = document.getElementById('root');
if (!root) throw new Error('Point de montage React introuvable.');

createRoot(root).render(
  <StrictMode>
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
          <p className="campaign-status">La campagne est en préparation.</p>
        </div>
      </section>
    </main>
  </StrictMode>,
);
