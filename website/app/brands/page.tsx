import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '../brand-logo';
import BrandsShowcase from '../../components/brands-showcase';
import styles from '../landing.module.css';

export const metadata: Metadata = {
  title: 'Our Brands | STINNZO',
  description: 'Discover BOS-MINI and the featured automotive hardware brands in the STINNZO showroom.',
};

export default function BrandsPage() {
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

      <main style={{ paddingTop: '76px' }}>
        <BrandsShowcase />
      </main>

      <footer className={styles.footer}>
        <Link href="/" className="brand" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <span className={styles.footerMeta}>BRANDS &amp; PRODUCT RANGES</span>
        <a href="#top" className={styles.footerTop}>BACK TO TOP ↑</a>
      </footer>
    </div>
  );
}
