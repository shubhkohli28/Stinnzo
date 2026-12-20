import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '../brand-logo';
import ProductsShowcase from '../../components/products-showcase';
import styles from '../../components/products-archive.module.css';

export const metadata: Metadata = {
  title: 'Products | STINNZO',
  description: 'Explore the STINNZO hardware lineup in interactive 3D and filter the full product catalog.',
};

export default function ProductsPage() {
  return (
    <div id="top">
      <ProductsShowcase />

      <footer className={styles.productsArchiveFooter}>
        <Link href="/?home=1" className="brand" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <span className={styles.productsArchiveFooterMeta}>STINNZO HARDWARE ARCHIVE</span>
        <a href="#top" className={styles.productsArchiveFooterTop}>BACK TO TOP ↑</a>
      </footer>
    </div>
  );
}
