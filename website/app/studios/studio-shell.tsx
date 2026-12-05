'use client';

import { useEffect, useRef, useState } from 'react';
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

function BrandMark() {
  return <span className="mark" aria-hidden="true"><svg viewBox="0 0 38 30"><path d="M12 2h25l-5 7H18l-2 3H4zm-8 12h22l-5 6H0zm19-2h11L22 28H1l5-7h11z" /></svg></span>;
}

export default function StudioShell({ initialStudio, initialConcept }: { initialStudio: string; initialConcept: string }) {
  const first = studios.find((studio) => studio.id === initialStudio)?.id ?? 'explore';
  const [active, setActive] = useState<StudioId>(first);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const activeRef = useRef<StudioId>(first);
  activeRef.current = active;

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const frame = frameRef.current;
      if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
      const data = event.data as { type?: string; route?: string };
      if (data?.type !== 'stinnzo-studio-route') return;
      const studio = studios.find((item) => item.id === data.route);
      if (!studio) return;
      setActive(studio.id);
      updateAddress(studio.id);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  function updateAddress(id: StudioId) {
    const params = new URLSearchParams({ studio: id });
    if (id === 'build' && initialConcept === 'x80') params.set('concept', 'x80');
    window.history.replaceState(null, '', `/studios?${params.toString()}`);
  }

  function selectStudio(id: StudioId) {
    setActive(id);
    updateAddress(id);
    const child = frameRef.current?.contentWindow;
    if (child) child.location.hash = id;
  }

  function enterFullscreen() {
    const frame = frameRef.current;
    if (!frame) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.requestFullscreen?.();
  }

  const selected = studios.find((studio) => studio.id === active)!;

  return (
    <>
      <header className="header">
        <a className="brand" href="/" aria-label="Stinnzo home"><BrandMark/><span>STINNZO</span><small>EXPERIENCE</small></a>
        <nav aria-label="Main navigation"><a href="/#story">Our vision</a><a href="/#products">Products</a><a href="/studios" aria-current="page">The showroom</a></nav>
        <a className="header-link" href="/#products">Concept collection <span>↗</span></a>
      </header>

      <main className={styles.page} id="top">
        <section className={styles.intro} aria-labelledby="showroom-title">
          <p className="eyebrow dark"><i/> SIX INTERACTIVE STUDIOS</p>
          <div className={styles.introRow}>
            <div><h1 id="showroom-title">The showroom<span>.</span></h1><p>Choose a concept experience and explore the system from product design to software and brand development.</p></div>
            <span className={styles.counter}>{selected.number} / 06 &nbsp; · &nbsp; {selected.category}</span>
          </div>
        </section>

        <nav className={styles.studioNav} aria-label="Choose a showroom experience">
          {studios.map((studio) => (
            <button key={studio.id} type="button" onClick={() => selectStudio(studio.id)} aria-pressed={active === studio.id}>
              <span className={styles.studioNumber}>{studio.number}</span><span className={styles.studioTitle}>{studio.title}</span><b aria-hidden="true">↗</b>
            </button>
          ))}
        </nav>

        <section className={styles.workspace} aria-label={selected.title}>
          <div className={styles.workspaceTop}>
            <div><span>NOW EXPLORING / {selected.number}</span><strong>{selected.category}</strong></div>
            <button type="button" onClick={enterFullscreen}>Expand experience ↗</button>
          </div>
          <iframe
            ref={frameRef}
            className={styles.frame}
            src={`/STINNZO-Experience.html?embed=1${initialConcept === 'x80' ? '&concept=x80' : ''}#${first}`}
            onLoad={() => {
              const child = frameRef.current?.contentWindow;
              if (child && child.location.hash.slice(1) !== activeRef.current) child.location.hash = activeRef.current;
            }}
            title={`STINNZO ${selected.title} interactive experience`}
            allow="fullscreen"
            allowFullScreen
          />
        </section>
      </main>

      <footer className={styles.footer}>
        <a href="/">STINNZO</a><span>ILLUSTRATIVE CONCEPT EXPERIENCES</span><a href="/#top">BACK TO HOME ↑</a>
      </footer>
    </>
  );
}
