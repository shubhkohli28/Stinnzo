import { geist } from '../landing-font';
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
    <div id="top" className={`${geist.variable} ${styles.landingRoot}`}>
      <main>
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
