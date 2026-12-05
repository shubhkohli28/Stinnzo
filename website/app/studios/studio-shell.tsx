'use client';

import { useState } from 'react';
import styles from './studios.module.css';

const studios = [
  { id: 'explore', number: '01', title: 'Explore Androids', category: 'Model gallery', description: 'Browse sample infotainment systems and concept directions.' },
  { id: 'build', number: '02', title: 'Build My Android', category: 'Hardware configurator', description: 'Choose components and inspect your system as you build.' },
  { id: 'sim', number: '03', title: 'Experience Android', category: 'Software simulator', description: 'Try the interface in a working, interactive simulator.' },
  { id: 'compare', number: '04', title: 'Compare Technology', category: 'Technical comparison', description: 'Compare up to four systems side by side.' },
  { id: 'box', number: '05', title: 'Build My Box', category: 'Packaging studio', description: 'Design a branded retail package and explore its panels.' },
  { id: 'oem', number: '06', title: 'OEM & ODM Studio', category: 'Private label', description: 'Shape a starting brief for a branded system.' },
] as const;

type StudioId = (typeof studios)[number]['id'];

export default function StudioShell({ initialStudio }: { initialStudio: string }) {
  const valid = studios.some((studio) => studio.id === initialStudio);
  const [active, setActive] = useState<StudioId>(valid ? initialStudio as StudioId : 'explore');

  function selectStudio(id: StudioId) {
    setActive(id);
    window.history.replaceState(null, '', `/studios?studio=${id}`);
  }

  const selected = studios.find((studio) => studio.id === active)!;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <a href="/" className={styles.brand} aria-label="Stinnzo home">
          <svg viewBox="0 0 38 30" aria-hidden="true"><path d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z" /></svg>
          STINNZO <span>EXPERIENCE</span>
        </a>
        <div className={styles.headerRight}>
          <span>INTERACTIVE SHOWROOM / 06 STUDIOS</span>
          <a href="/#products">← Concept collection</a>
        </div>
      </header>

      <section className={styles.intro}>
        <p className={styles.eyebrow}><i /> STINNZO EXPERIENCE DIRECTORY</p>
        <div className={styles.introRow}>
          <div>
            <h1>The showroom<span>.</span></h1>
            <p>Explore six connected tools for product discovery, configuration and brand development.</p>
          </div>
          <span className={styles.counter}>{selected.number} / 06 &nbsp; · &nbsp; {selected.category}</span>
        </div>
        <nav className={styles.studioNav} aria-label="Choose a showroom experience">
          {studios.map((studio) => (
            <button key={studio.id} type="button" onClick={() => selectStudio(studio.id)} aria-pressed={active === studio.id}>
              <span>{studio.number}</span>{studio.title}<b aria-hidden="true">↗</b>
            </button>
          ))}
        </nav>
      </section>

      <section className={styles.workspace} aria-label={selected.title}>
        <div className={styles.workspaceHead}>
          <div><span>{selected.category}</span><h2>{selected.title}</h2></div>
          <p>{selected.description}</p>
        </div>
        <iframe
          key={active}
          className={styles.frame}
          src={`/STINNZO-Experience.html#${active}`}
          title={`STINNZO ${selected.title} interactive experience`}
          allow="fullscreen"
          allowFullScreen
        />
      </section>

      <footer className={styles.footer}>
        <a href="/">STINNZO</a><span>ILLUSTRATIVE CONCEPT EXPERIENCES</span><a href="/#top">BACK TO HOME ↑</a>
      </footer>
    </main>
  );
}
