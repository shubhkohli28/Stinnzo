'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../brand-logo';
import CabinStudio from './cabin-studio';
import styles from './studios.module.css';

const studios = [
  { id: 'explore', number: '01', title: 'Explore Androids', category: 'Model gallery', description: 'Browse sample infotainment systems and concept directions.' },
  { id: 'build', number: '02', title: 'Build My Android', category: 'Hardware configurator', description: 'Choose components and inspect your system as you build.' },
  { id: 'sim', number: '03', title: 'Experience Android', category: 'Cabin & software', description: 'Explore the 3D cabin and try the Android interface.' },
  { id: 'compare', number: '04', title: 'Compare Technology', category: 'Technical comparison', description: 'Compare up to four systems side by side.' },
  { id: 'box', number: '05', title: 'Build My Box', category: 'Packaging studio', description: 'Design a branded retail package and explore its panels.' },
  { id: 'oem', number: '06', title: 'OEM & ODM Studio', category: 'Private label', description: 'Shape a starting brief for a branded system.' },
] as const;

const showroomStudios = studios.filter((studio) => studio.id !== 'oem');
type StudioId = (typeof studios)[number]['id'];

export default function StudioShell({ initialStudio, initialConcept, standalone = false }: { initialStudio: string; initialConcept: string; standalone?: boolean }) {
  const first = studios.find((studio) => studio.id === initialStudio)?.id ?? 'explore';
  const [active, setActive] = useState<StudioId>(first);
  const [androidMode, setAndroidMode] = useState<'cabin' | 'software'>('cabin');
  const frameRef = useRef<HTMLIFrameElement>(null);
  const cabinRef = useRef<HTMLDivElement>(null);
  const showCabin = active === 'sim' && androidMode === 'cabin';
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
      if (studio.id === 'sim' && activeRef.current !== 'sim') setAndroidMode('cabin');
      setActive(studio.id);
      updateAddress(studio.id);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  function updateAddress(id: StudioId) {
    if (standalone) {
      window.history.replaceState(null, '', '/stinnzo-studio');
      return;
    }
    const params = new URLSearchParams({ studio: id });
    if (id === 'build' && initialConcept === 'x80') params.set('concept', 'x80');
    window.history.replaceState(null, '', `/studios?${params.toString()}`);
  }

  function selectStudio(id: StudioId) {
    if (id === 'sim') setAndroidMode('cabin');
    setActive(id);
    updateAddress(id);
    const child = frameRef.current?.contentWindow;
    if (child) child.location.hash = id;
  }

  function enterFullscreen() {
    const experience = showCabin ? cabinRef.current : frameRef.current;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void experience?.requestFullscreen?.();
  }

  const selected = studios.find((studio) => studio.id === active)!;
  const pageTitleId = standalone ? 'stinnzo-studio-title' : 'showroom-title';

  return (
    <>
      <header className="header">
        <Link className="brand" href="/?home=1" aria-label="Stinnzo home"><BrandLogo/></Link>
        <nav aria-label="Main navigation"><Link href="/?home=1">Home</Link><Link href="/products">Products</Link><Link href="/brands">Brands</Link><Link href="/studios" aria-current={standalone ? undefined : 'page'}>The showroom</Link><Link href="/enquiry" aria-current={standalone ? 'page' : undefined}>Enquiry</Link></nav>
        <Link className="header-link" href="/products">Concept collection <span>↗</span></Link>
      </header>

      <main className={styles.page} id="top">
        {standalone ? (
          <section className={styles.intro} aria-labelledby={pageTitleId}>
            <p className="eyebrow dark"><i/> PRIVATE LABEL PROGRAMME</p>
            <div className={styles.introRow}>
              <div><h1 id={pageTitleId}>STINNZO Studio<span>.</span></h1><p>Explore an illustrative OEM/ODM workspace for shaping a product direction across hardware, software, identity and packaging.</p></div>
              <span className={styles.counter}>OEM / ODM &nbsp; · &nbsp; INTERACTIVE CONCEPT</span>
            </div>
          </section>
        ) : (
          <section className={styles.intro} aria-labelledby={pageTitleId}>
            <p className="eyebrow dark"><i/> SIX INTERACTIVE STUDIOS</p>
            <div className={styles.introRow}>
              <div><h1 id={pageTitleId}>The showroom<span>.</span></h1><p>Choose a concept experience and explore the system from product design to software and brand development.</p></div>
              <span className={styles.counter}>{selected.number} / 05 &nbsp; · &nbsp; {selected.category}</span>
            </div>
          </section>
        )}

        {!standalone && (
          <nav className={styles.studioNav} aria-label="Choose a showroom experience">
            {showroomStudios.map((studio) => (
              <button key={studio.id} type="button" onClick={() => selectStudio(studio.id)} aria-pressed={active === studio.id}>
                <span className={styles.studioNumber}>{studio.number}</span><span className={styles.studioTitle}>{studio.title}</span><b aria-hidden="true">↗</b>
              </button>
            ))}
          </nav>
        )}

        <section className={styles.workspace} aria-label={selected.title}>
          <div className={styles.workspaceTop}>
            <div><span>NOW EXPLORING / {selected.number}</span><strong>{active === 'sim' ? (showCabin ? '3D cabin' : 'Software simulator') : selected.category}</strong></div>
            <button type="button" onClick={enterFullscreen}>Expand experience ↗</button>
          </div>
          {active === 'sim' && (
            <div className={styles.androidModes} role="group" aria-label="Experience Android mode">
              <button type="button" aria-pressed={showCabin} onClick={() => setAndroidMode('cabin')}>3D cabin</button>
              <button type="button" aria-pressed={!showCabin} onClick={() => setAndroidMode('software')}>Software simulator</button>
            </div>
          )}
          {showCabin && (
            <div className={styles.cabinViewport} ref={cabinRef}>
              <CabinStudio />
            </div>
          )}
          <iframe
            ref={frameRef}
            className={styles.frame}
            hidden={showCabin}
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
        <Link className="brand" href="/"><BrandLogo/></Link><span>ILLUSTRATIVE CONCEPT EXPERIENCES</span><Link href="/#top">BACK TO HOME ↑</Link>
      </footer>
    </>
  );
}
