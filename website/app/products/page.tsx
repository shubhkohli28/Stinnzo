import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '../brand-logo';
import ProductsShowcase from '../../components/products-showcase';
import styles from '../landing.module.css';

export const metadata: Metadata = {
  title: 'Products | STINNZO',
  description: 'Explore the STINNZO hardware lineup in interactive 3D and filter the full product catalog.',
};

export default function ProductsPage() {
  return (
    <div id="top" className={styles.landingRoot}>
      <header className={styles.landingHeader}>
        <Link className="brand" href="/?home=1" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <nav className={styles.landingNav} aria-label="Main navigation">
          <Link href="/?home=1">Home</Link>
          <Link href="/products" aria-current="page">Products</Link>
          <Link href="/brands">Brands</Link>
          <Link href="/studios">The showroom</Link>
          <Link href="/enquiry">Enquiry</Link>
        </nav>
      </header>

      <ProductsShowcase />

      <footer className={styles.footer}>
        <Link href="/?home=1" className="brand" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <span className={styles.footerMeta}>STINNZO HARDWARE ARCHIVE</span>
        <a href="#top" className={styles.footerTop}>BACK TO TOP ↑</a>
      </footer>
    </div>
  );
}
