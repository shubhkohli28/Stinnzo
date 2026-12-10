import Image from 'next/image';
import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '../brand-logo';
import styles from './brands.module.css';

export const metadata: Metadata = {
  title: 'Brands | STINNZO',
  description: 'Discover the brands and product ranges featured in the STINNZO showroom.',
};

export default function BrandsPage() {
  return <>
    <header className="header">
      <a className="brand" href="/" aria-label="Stinnzo home"><BrandLogo/></a>
      <nav aria-label="Main navigation">
        <a href="/products">Products</a>
        <a href="/catalog">Large catalog</a>
        <a href="/brands" aria-current="page">Brands</a>
        <a href="/studios">The showroom</a>
        <a href="/stinnzo-studio">Studio</a>
      </nav>
      <Link className="header-link" href="/brands/bos-mini">Explore BOS-MINI <span>↗</span></Link>
    </header>

    <main className={styles.page} id="top">
      <section className={styles.intro} aria-labelledby="brands-title">
        <p className={styles.eyebrow}><i/> BRAND DIRECTORY</p>
        <div className={styles.introRow}>
          <h1 id="brands-title">Brands, in<br/><em>focus.</em></h1>
          <p>Meet the names behind the products. Start with BOS-MINI smart motorcycle screens, then explore the full range.</p>
        </div>
      </section>

      <section className={styles.feature} aria-label="Featured brand: BOS-MINI">
        <div className={styles.logoPanel}>
          <Image
            src="/brands/bos-mini-logo-transparent.png"
            alt="BOS-MINI"
            width={1182}
            height={255}
            sizes="(max-width: 800px) 88vw, 40vw"
          />
        </div>
        <div className={styles.featureCopy}>
          <p className={styles.featureLabel}>01 &nbsp; / &nbsp; FEATURED BRAND</p>
          <p>Discover the BOS-MINI smart motorcycle screen range and browse its original catalog.</p>
          <Link className={styles.exploreLink} href="/brands/bos-mini">
            Explore BOS-MINI <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </main>

    <footer className={styles.footer}>
      <a className="brand" href="/"><BrandLogo/></a>
      <span>BRANDS &amp; PRODUCT RANGES</span>
      <a href="#top">BACK TO TOP ↑</a>
    </footer>
  </>;
}
