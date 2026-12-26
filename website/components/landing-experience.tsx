'use client';

import { geist } from '../app/landing-font';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../app/brand-logo';
import Hero3DStage from './hero-3d-stage';
import dynamic from 'next/dynamic';
import BrandsShowcase from './brands-showcase';
import styles from '../app/landing.module.css';

const loadShowroom = () => import('./showroom-podium-3d');
const ShowroomPodium3D = dynamic(loadShowroom);

export default function LandingExperience({ initialEntered = false }: { initialEntered?: boolean }) {
  const [hasEnteredPortal, setHasEnteredPortal] = useState(initialEntered);
  const [portalDiving, setPortalDiving] = useState(false);

  // Only the intro owns the animation loop until the portal has dissolved.
  const preview = useRef<((start: number, now: number) => void) | null>(null);
  const warming = useRef(false);
  const warmAssets = useCallback(() => {
    if (warming.current) return;
    warming.current = true;
    void Promise.all([
      loadShowroom(),
      import('../lib/glb-cache').then(cache => cache.preloadShowroomGlbs()),
    ]).catch(() => { warming.current = false; });
  }, []);

  const handleDiveStart = useCallback(() => {
    setPortalDiving(true);
  }, []);

  const handlePortalComplete = useCallback(() => {
    setHasEnteredPortal(true);
    setPortalDiving(false);
  }, []);

  useLayoutEffect(() => {
    const portalActive = !hasEnteredPortal;
    document.body.dataset.portalActive = portalActive ? 'true' : 'false';
    window.dispatchEvent(new CustomEvent('stinnzo-portal', { detail: { active: portalActive } }));

    if (hasEnteredPortal && !initialEntered) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [hasEnteredPortal, initialEntered]);

  return (
    <div id="top" className={`${geist.variable} ${styles.landingRoot}`}>
      {!hasEnteredPortal && (
        <Hero3DStage preview={preview} onIntent={warmAssets} onDiveStart={handleDiveStart} onPortalComplete={handlePortalComplete} />
      )}

      <main>
        <div className={hasEnteredPortal ? undefined : styles.podiumPinnedUnderPortal}>
          {(hasEnteredPortal || portalDiving) && (
            <ShowroomPodium3D preview={preview} active={hasEnteredPortal} />
          )}
        </div>

        {hasEnteredPortal && <BrandsShowcase overlapStage />}
      </main>

      {hasEnteredPortal && (
        <footer className={styles.footer}>
          <Link href="/?home=1" className="brand" aria-label="Stinnzo home">
            <BrandLogo />
          </Link>
          <span className={styles.footerMeta}>STINNZO WORLD · INTERACTIVE AUTOMOTIVE SHOWROOM</span>
          <a href="#top" className={styles.footerTop}>BACK TO TOP ↑</a>
        </footer>
      )}
    </div>
  );
}
