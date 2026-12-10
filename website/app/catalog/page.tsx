import type { Metadata } from 'next';
import BrandLogo from '../brand-logo';
import CatalogBrowser from './catalog-browser';
import styles from './catalog.module.css';

export const metadata: Metadata = {
  title: 'Large Catalog | STINNZO',
  description: 'Browse the current STINNZO product concepts by name and category. The catalog can expand as confirmed product information becomes available.',
};

export default function LargeCatalogPage() {
  return <>
    <header className="header">
      <a className="brand" href="/" aria-label="Stinnzo home"><BrandLogo/></a>
      <nav aria-label="Main navigation">
        <a href="/products">Products</a>
        <a href="/catalog" aria-current="page">Large catalog</a>
        <a href="/brands">Brands</a>
        <a href="/studios">The showroom</a>
        <a href="/stinnzo-studio">Studio</a>
      </nav>
      <a className="header-link" href="/products">Featured concepts <span>↗</span></a>
    </header>

    <main className={styles.page} id="top">
      <section className={styles.intro} aria-labelledby="catalog-title">
        <p className={styles.eyebrow}><i/> THE FULL PRODUCT INDEX</p>
        <div className={styles.introRow}>
          <h1 id="catalog-title">Every concept,<br/><em>in one place.</em></h1>
          <div className={styles.introCopy}>
            <p>Browse current STINNZO concepts by name and category. Additional product entries can be added here as confirmed catalog information becomes available.</p>
            <span className={styles.introMeta}>CURRENT CONCEPTS &nbsp; / &nbsp; ILLUSTRATIVE STUDIES</span>
          </div>
        </div>
      </section>

      <CatalogBrowser/>
    </main>

    <footer className={styles.footer}>
      <a className="brand" href="/"><BrandLogo/></a>
      <span>FULL PRODUCT CATALOG</span>
      <a href="#top">BACK TO TOP ↑</a>
    </footer>
  </>;
}
