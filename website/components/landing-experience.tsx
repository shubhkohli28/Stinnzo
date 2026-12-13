'use client';

import { useCallback, useLayoutEffect, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../app/brand-logo';
import Hero3DStage from './hero-3d-stage';
import ShowroomPodium3D from './showroom-podium-3d';
import BrandsShowcase from './brands-showcase';
import styles from '../app/landing.module.css';

export default function LandingExperience() {
  const [hasEnteredPortal, setHasEnteredPortal] = useState(false);

  const handlePortalComplete = useCallback(() => {
    setHasEnteredPortal(true);
  }, []);

  // Snap to y=0 immediately after unmounting the portal track so ShowroomPodium3D stays locked in place.
  useLayoutEffect(() => {
    if (hasEnteredPortal) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [hasEnteredPortal]);

  return (
    <div id="top" className={styles.landingRoot}>
      {hasEnteredPortal && (
        <header className={styles.landingHeader}>
          <Link className="brand" href="/" aria-label="Stinnzo home">
            <BrandLogo />
          </Link>
          <nav className={styles.landingNav} aria-label="Main navigation">
            <Link href="/products">Products</Link>
            <Link href="/catalog">Large catalog</Link>
            <Link href="/brands">Brands</Link>
            <Link href="/studios">The showroom</Link>
            <Link href="/stinnzo-studio">Studio</Link>
          </nav>
        </header>
      )}

      {!hasEnteredPortal && <Hero3DStage onPortalComplete={handlePortalComplete} />}

      <main>
        {/* Pinned behind the O portal during the intro dive, then becomes the permanent top section */}
        <div className={hasEnteredPortal ? undefined : styles.podiumPinnedUnderPortal}>
          <ShowroomPodium3D />
        </div>

        {hasEnteredPortal && <BrandsShowcase />}
      </main>

      {hasEnteredPortal && (
        <footer className={styles.footer}>
          <Link href="/" className="brand" aria-label="Stinnzo home">
            <BrandLogo />
          </Link>
          <span className={styles.footerMeta}>STINNZO WORLD · INTERACTIVE AUTOMOTIVE SHOWROOM</span>
          <a href="#top" className={styles.footerTop}>BACK TO TOP ↑</a>
        </footer>
      )}
    </div>
  );
}

