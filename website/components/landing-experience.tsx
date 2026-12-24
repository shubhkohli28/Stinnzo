'use client';

import { geist } from '../app/landing-font';
import { useCallback, useLayoutEffect, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../app/brand-logo';
import Hero3DStage from './hero-3d-stage';
import ShowroomPodium3D from './showroom-podium-3d';
import BrandsShowcase from './brands-showcase';
import styles from '../app/landing.module.css';

export default function LandingExperience({ initialEntered = false }: { initialEntered?: boolean }) {
  const [hasEnteredPortal, setHasEnteredPortal] = useState(initialEntered);
  const [portalDiving, setPortalDiving] = useState(false);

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
          <ShowroomPodium3D active={hasEnteredPortal || portalDiving} />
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
