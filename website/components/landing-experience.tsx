'use client';

import { geist } from '../app/landing-font';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../app/brand-logo';
import Hero3DStage from './hero-3d-stage';
import dynamic from 'next/dynamic';
import { preloadShowroomGlbs } from '../lib/glb-cache';
import BrandsShowcase from './brands-showcase';
import styles from '../app/landing.module.css';

const loadShowroom = () => import('./showroom-podium-3d');
const ShowroomPodium3D = dynamic(loadShowroom);

export default function LandingExperience({ initialEntered = false }: { initialEntered?: boolean }) {
  const [hasEnteredPortal, setHasEnteredPortal] = useState(initialEntered);
  const [portalDiving, setPortalDiving] = useState(false);

  // Fetch assets while the wordmark enters. Leave the second WebGL context,
  // reflection captures and PMREM setup out of the opening animation.
  const [warmRoom, setWarmRoom] = useState(false);
  useEffect(() => {
    if (initialEntered) return;
    void loadShowroom();
    preloadShowroomGlbs();
    const timer = window.setTimeout(() => setWarmRoom(true), 1650);
    return () => window.clearTimeout(timer);
  }, [initialEntered]);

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
        <Hero3DStage onDiveStart={handleDiveStart} onPortalComplete={handlePortalComplete} />
      )}

      <main>
        <div className={hasEnteredPortal ? undefined : styles.podiumPinnedUnderPortal}>
          {(warmRoom || hasEnteredPortal || portalDiving) && (
            <ShowroomPodium3D active={hasEnteredPortal || portalDiving} />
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
