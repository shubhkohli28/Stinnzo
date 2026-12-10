import Image from 'next/image';
import type { Metadata } from 'next';
import BrandLogo from '../brand-logo';
import CatalogFilter from './catalog-filter';
import styles from './products.module.css';

export const metadata: Metadata = {
  title: 'Products | STINNZO',
  description: 'Explore the STINNZO concept collection and discover the design ideas behind Diamond, X80 and TS7.',
};

export default function ProductsPage() {
  return <>
    <header className="header">
      <a className="brand" href="/" aria-label="Stinnzo home"><BrandLogo/></a>
      <nav aria-label="Main navigation">
        <a href="/products" aria-current="page">Products</a>
        <a href="/catalog">Large catalog</a>
        <a href="/brands">Brands</a>
        <a href="/studios">The showroom</a>
        <a href="/stinnzo-studio">Studio</a>
      </nav>
    </header>

    <main className={styles.page} id="top">
      <section className={styles.intro} aria-labelledby="products-title">
        <p className="eyebrow"><i/> THE STINNZO COLLECTION</p>
        <div className={styles.introRow}>
          <h1 id="products-title">Products for<br/><em>the road ahead.</em></h1>
          <div className={styles.productStack} aria-hidden="true">
            <span className={styles.stackLeft}><Image src="/collection/diamond.webp" alt="" fill sizes="(max-width: 800px) 48vw, 24vw" /></span>
            <span className={styles.stackRight}><Image src="/collection/ts7.webp" alt="" fill sizes="(max-width: 800px) 48vw, 24vw" /></span>
            <span className={styles.stackCenter}><Image src="/collection/x80.webp" alt="" fill sizes="(max-width: 800px) 56vw, 28vw" /></span>
          </div>
        </div>
        <div className={styles.collectionMeta}><span>03 ANDROID CONCEPTS</span><span>ILLUSTRATIVE DESIGN STUDIES</span></div>
      </section>

      <section className={styles.collection} aria-labelledby="collection-title">
        <div className={styles.collectionHeading}>
          <div>
            <p className={styles.eyebrow}><i/> THE CONCEPT COLLECTION</p>
            <h2 id="collection-title">Choose a <em>perspective.</em></h2>
          </div>
        </div>
        <CatalogFilter/>
      </section>

      <section className={styles.showroom} aria-labelledby="showroom-title">
        <div>
          <p className={styles.eyebrow}><i/> CONTINUE EXPLORING</p>
          <h2 id="showroom-title">Go beyond the <em>product.</em></h2>
        </div>
        <div className={styles.showroomCopy}>
          <p>Visit the interactive showroom to explore product discovery, system building and the in-car experience.</p>
          <a className="button light" href="/studios">Explore the showroom <span>↗</span></a>
        </div>
      </section>
    </main>

    <footer className={styles.footer}>
      <a className="brand" href="/"><BrandLogo/></a>
      <span>ILLUSTRATIVE CONCEPT COLLECTION</span>
      <a href="#top">BACK TO TOP ↑</a>
    </footer>
  </>;
}
