'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import BrandLogo from '../app/brand-logo';
import { products } from '../app/products/catalog';
import styles from '../app/landing.module.css';

const studios = [
  { id: 'explore', name: 'Explore Androids', type: 'MODEL GALLERY', text: 'Browse sample infotainment systems.' },
  { id: 'build', name: 'Build My Android', type: 'HARDWARE CONFIGURATOR', text: 'Choose the components in your system.' },
  { id: 'sim', name: 'Experience Android', type: '3D CABIN & SIMULATOR', text: 'Get in the driver’s seat and try the in-dash display.' },
  { id: 'compare', name: 'Compare Technology', type: 'TECHNICAL COMPARISON', text: 'Inspect up to four systems side by side.' },
  { id: 'box', name: 'Build My Box', type: 'PACKAGING STUDIO', text: 'Design a signature retail package.' },
  { id: 'oem', name: 'OEM & ODM Studio', type: 'PRIVATE LABEL', text: 'Develop an illustrative system for your brand.' },
];

export default function LandingSections() {
  return (
    <>
      <section className={styles.sectionBlock} id="products">
        <motion.div
          className={styles.sectionHeader}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <div>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>THE CONCEPT COLLECTION</span>
            </div>
            <h2 className={styles.sectionTitle}>Meet the <em>possibilities.</em></h2>
          </div>
          <Link className={styles.sectionLink} href="/products">
            Explore hardware <span aria-hidden="true">↗</span>
          </Link>
        </motion.div>

        <div className={styles.productGrid}>
          {products.map((product, index) => (
            <motion.article
              key={product.name}
              className={styles.productCard}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.65, delay: index * 0.08, ease: 'easeOut' }}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.985 }}
            >
              <Link className={styles.productCardLink} href={product.href}>
                <div className={styles.productMedia}>
                  <Image
                    src={product.image}
                    alt={`${product.name} hardware concept`}
                    fill
                    sizes="(max-width: 768px) 92vw, 31vw"
                    className={styles.productMediaImg}
                  />
                  <span className={styles.cardMeta}>{product.label}</span>
                  <span className={styles.cardTag}>3D VIEW</span>
                </div>
                <div className={styles.productBody}>
                  <div>
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                  </div>
                  <span className={styles.cardArrow} aria-hidden="true">↗</span>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      <section className={styles.sectionBlock} id="studios">
        <motion.div
          className={styles.sectionHeader}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <div>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>SIX INTERACTIVE STUDIOS</span>
            </div>
            <h2 className={styles.sectionTitle}>Choose your <em>experience.</em></h2>
          </div>
          <p className={styles.sectionLead}>
            Move from first impressions to detailed hardware and cabin simulation in one showroom.
          </p>
        </motion.div>

        <div className={styles.studioGrid}>
          {studios.map((studio, index) => (
            <motion.div
              key={studio.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.6, delay: (index % 3) * 0.07, ease: 'easeOut' }}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.985 }}
            >
              <Link
                className={styles.studioCard}
                href={studio.id === 'oem' ? '/stinnzo-studio' : `/studios?studio=${studio.id}`}
              >
                <div className={styles.studioArt}>
                  <Image
                    src={`/experiences/${studio.id}.webp`}
                    alt=""
                    width={1200}
                    height={600}
                    sizes="(max-width: 640px) 92vw, (max-width: 960px) 46vw, 30vw"
                    className={styles.studioArtImg}
                  />
                </div>
                <div className={styles.studioCopy}>
                  <span className={styles.studioCategory}>{studio.type}</span>
                  <div className={styles.studioTitleRow}>
                    <h3>{studio.name}</h3>
                    <span className={styles.cardArrow} aria-hidden="true">↗</span>
                  </div>
                  <p>{studio.text}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className={styles.footer}>
        <Link href="/" className="brand" aria-label="Stinnzo home">
          <BrandLogo />
        </Link>
        <span className={styles.footerMeta}>STINNZO WORLD · INTERACTIVE AUTOMOTIVE SHOWROOM</span>
        <a href="#top" className={styles.footerTop}>BACK TO TOP ↑</a>
      </footer>
    </>
  );
}

