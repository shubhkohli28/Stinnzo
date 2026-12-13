import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '../../brand-logo';
import BosMiniInteractive from '../../../components/bos-mini-interactive';
import styles from '../../landing.module.css';

export const metadata: Metadata = {
  title: 'BOS-MINI Motorcycle Screens | STINNZO',
  description: 'Explore the 2025 BOS-MINI Crystal, Onyx and Neo smart motorcycle screen lineup.',
};

export default function BosMiniPage() {
  return (
    <div id="top" className={styles.landingRoot}>
      <header className={styles.landingHeader}>
        <Link className="brand" href="/" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <nav className={styles.landingNav} aria-label="Main navigation">
          <Link href="/products">Products</Link>
          <Link href="/catalog">Large catalog</Link>
          <Link href="/brands" aria-current="page">Brands</Link>
          <Link href="/studios">The showroom</Link>
          <Link href="/stinnzo-studio">Studio</Link>
        </nav>
      </header>

      <main>
        <BosMiniInteractive />
      </main>

      <footer className={styles.footer}>
        <Link href="/" className="brand" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <span className={styles.footerMeta}>BOS-MINI · SMART MOTORCYCLE SCREENS</span>
        <a href="#top" className={styles.footerTop}>BACK TO TOP ↑</a>
      </footer>
    </div>
  );
}
