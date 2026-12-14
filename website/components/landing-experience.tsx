'use client';

import { useCallback, useLayoutEffect, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../app/brand-logo';
import Hero3DStage from './hero-3d-stage';
import ShowroomPodium3D from './showroom-podium-3d';
import BrandsShowcase from './brands-showcase';
import styles from '../app/landing.module.css';

export default function LandingExperience({ initialEntered = false }: { initialEntered?: boolean }) {
  const [hasEnteredPortal, setHasEnteredPortal] = useState(initialEntered);

  const handlePortalComplete = useCallback(() => {
    setHasEnteredPortal(true);
  }, []);

  useLayoutEffect(() => {
    if (hasEnteredPortal && !initialEntered) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [hasEnteredPortal, initialEntered]);

  return (
    <div id="top" className={styles.landingRoot}>
      {hasEnteredPortal && (
        <header className={styles.landingHeader}>
          <Link className="brand" href="/?home=1" aria-label="Stinnzo home">
            <BrandLogo />
          </Link>
          <nav className={styles.landingNav} aria-label="Main navigation">
            <Link href="/?home=1" aria-current="page">Home</Link>
            <Link href="/products">Products</Link>
            <Link href="/brands">Brands</Link>
            <Link href="/studios">The showroom</Link>
            <Link href="/enquiry">Enquiry</Link>
          </nav>
        </header>
      )}

      {!hasEnteredPortal && <Hero3DStage onPortalComplete={handlePortalComplete} />}

      <main>
        <div className={hasEnteredPortal ? undefined : styles.podiumPinnedUnderPortal}>
          <ShowroomPodium3D />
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
