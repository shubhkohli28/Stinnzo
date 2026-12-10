import Image from 'next/image';
import type { Metadata } from 'next';
import Link from 'next/link';
import BrandLogo from '../../brand-logo';
import styles from './bos-mini.module.css';

export const metadata: Metadata = {
  title: 'BOS-MINI Motorcycle Screens | STINNZO',
  description: 'Explore the 2025 BOS-MINI Crystal, Onyx and Neo smart motorcycle screen lineup.',
};

const models = [
  {
    name: 'Crystal',
    image: '/brands/catalog/crystal.webp',
    page: 3,
    features: ['6-inch in-cell display', 'Front & rear cameras', 'CarPlay & Android Auto'],
  },
  {
    name: 'Onyx',
    image: '/brands/catalog/onyx.webp',
    page: 4,
    features: ['6-inch in-cell display', 'Integrated sunshade', 'High-temperature resistance'],
  },
  {
    name: 'Neo',
    image: '/brands/catalog/neo.webp',
    page: 5,
    features: ['6-inch in-cell display', 'Front & rear cameras', 'Bluetooth helmet connection'],
  },
];

export default function BosMiniPage() {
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
      <Link className="header-link" href="/brands">All brands <span>↗</span></Link>
    </header>

    <main className={styles.page} id="top">
      <section className={styles.intro} aria-labelledby="bos-mini-title">
        <Link className={styles.backLink} href="/brands">← &nbsp; ALL BRANDS</Link>
        <div className={styles.introGrid}>
          <div>
            <p className={styles.eyebrow}><i/> BOS-MINI &nbsp; / &nbsp; 2025 SMART MOTORCYCLE SCREENS</p>
            <h1 id="bos-mini-title">A closer look<br/>at <em>BOS-MINI.</em></h1>
            <p className={styles.summary}>Explore the BOS-MINI smart motorcycle screen lineup in the original 2025 catalog. Browse it here, or open the full document separately.</p>
            <div className={styles.actions}>
              <a className={styles.primaryAction} href="#catalog">Browse the catalog <span aria-hidden="true">↓</span></a>
              <a className={styles.secondaryAction} href="/brands/bos-mini-catalog.pdf" target="_blank" rel="noreferrer">Open full catalog <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <div className={styles.logoCard}>
            <Image
              src="/brands/bos-mini-logo-on-dark.png"
              alt="BOS-MINI"
              width={1182}
              height={255}
              sizes="(max-width: 800px) 88vw, 32vw"
            />
            <span>THE BOS-MINI RANGE</span>
          </div>
        </div>
      </section>

      <section className={styles.catalog} id="catalog" aria-labelledby="catalog-title">
        <div className={styles.catalogHeader}>
          <div>
            <p className={styles.sectionLabel}>2025 SMART MOTORCYCLE SCREENS</p>
            <h2 id="catalog-title">Explore the <em>range.</em></h2>
          </div>
          <a className={styles.downloadLink} href="/brands/bos-mini-catalog.pdf" download>
            Download catalog <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className={styles.productGrid}>
          {models.map((model) => (
            <article className={styles.productCard} key={model.name}>
              <a
                className={styles.productLink}
                href={`/brands/bos-mini-catalog.pdf#page=${model.page}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`View ${model.name} in the BOS-MINI catalog`}
              >
                <div className={styles.productPreview}>
                  <Image
                    src={model.image}
                    alt={`${model.name} product page from the BOS-MINI catalog`}
                    fill
                    sizes="(max-width: 700px) 90vw, (max-width: 1000px) 45vw, 30vw"
                  />
                </div>
                <div className={styles.productInfo}>
                  <div className={styles.productTitle}>
                    <h3>{model.name}</h3>
                    <span aria-hidden="true">↗</span>
                  </div>
                  <ul className={styles.features}>
                    {model.features.map((feature) => <li key={feature}>{feature}</li>)}
                  </ul>
                </div>
              </a>
            </article>
          ))}
        </div>
        <p className={styles.catalogNote}>Select a model to open its page in the original BOS-MINI 2025 catalog.</p>
      </section>
    </main>

    <footer className={styles.footer}>
      <a className="brand" href="/"><BrandLogo/></a>
      <span>BOS-MINI &nbsp; / &nbsp; PRODUCT CATALOG</span>
      <Link href="/brands">BACK TO BRANDS ↑</Link>
    </footer>
  </>;
}
