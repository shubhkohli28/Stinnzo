'use client';

import { useState } from 'react';
import type { PointerEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { BOS_MINI_MODELS, type BosMiniModel } from './brands-showcase';
import styles from '../app/landing.module.css';

export default function BosMiniInteractive({ showBackLink = true }: { showBackLink?: boolean }) {
  const [selected, setSelected] = useState<BosMiniModel>(BOS_MINI_MODELS[0]);
  const [tilt, setTilt] = useState<{ id: string | null; rx: number; ry: number }>({
    id: null,
    rx: 0,
    ry: 0,
  });

  const handleCardMove = (id: string, e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ id, rx: -py * 12, ry: px * 14 });
  };

  return (
    <div className={styles.bosPageBody}>
      <section className={styles.bosHero}>
        {showBackLink && (
          <Link href="/brands" className={styles.bosBackLink}>
            ← ALL BRANDS
          </Link>
        )}
        <div className={styles.bosHeroGrid}>
          <div>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>BOS-MINI · 2025 SMART MOTORCYCLE SCREENS</span>
            </div>
            <h1 className={styles.bosHeading}>
              Built for the <em>open road.</em>
            </h1>
            <p className={styles.bosSummary}>
              Select any BOS-MINI model below to inspect it in interactive 3D tilt, compare specs, or jump straight to its page in the 2025 catalog.
            </p>
            <div className={styles.brandActionRow}>
              <a
                href={`/brands/bos-mini-catalog.pdf#page=${selected.catalogPage}`}
                target="_blank"
                rel="noreferrer"
                className={styles.primaryBrandBtn}
              >
                Open {selected.name} in catalog (p.{selected.catalogPage}) <span aria-hidden="true">↗</span>
              </a>
              <a href="/brands/bos-mini-catalog.pdf" download className={styles.ghostBtn}>
                Download full PDF ↓
              </a>
            </div>
          </div>

          <motion.div
            className={styles.bosSpotlightCard}
            onPointerMove={(e) => handleCardMove('spotlight', e)}
            onPointerLeave={() => setTilt({ id: null, rx: 0, ry: 0 })}
            animate={{
              rotateX: tilt.id === 'spotlight' ? tilt.rx : 0,
              rotateY: tilt.id === 'spotlight' ? tilt.ry : 0,
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          >
            <div className={styles.bosSpotlightHeader}>
              <Image
                src="/brands/bos-mini-logo-on-dark.png"
                alt="BOS-MINI"
                width={360}
                height={78}
                className={styles.bosMiniLogoImg}
              />
              <span>{selected.badge}</span>
            </div>
            <div className={styles.bosSpotlightMedia}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={selected.id}
                  className={styles.brandStageImgWrap}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.28 }}
                >
                  <Image
                    src={selected.image}
                    alt={`BOS-MINI ${selected.name}`}
                    fill
                    sizes="(max-width: 900px) 90vw, 40vw"
                    className={styles.brandStageImg}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className={styles.bosSpotlightFooter}>
              <strong>{selected.name}</strong>
              <p>{selected.summary}</p>
            </div>
          </motion.div>
        </div>
      </section>

      <section className={styles.bosRangeSection}>
        <div className={styles.sectionHeader}>
          <div>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>INTERACTIVE MODEL LINEUP</span>
            </div>
            <h2 className={styles.sectionTitle}>
              Compare the <em>three screens.</em>
            </h2>
          </div>
        </div>

        <div className={styles.bosCardsGrid}>
          {BOS_MINI_MODELS.map((model, idx) => {
            const isSelected = selected.id === model.id;
            return (
              <motion.div
                key={model.id}
                className={styles.brandTiltOuter}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.6, delay: idx * 0.08 }}
                onPointerMove={(e) => handleCardMove(model.id, e)}
                onPointerLeave={() => setTilt({ id: null, rx: 0, ry: 0 })}
              >
                <motion.article
                  onClick={() => setSelected(model)}
                  animate={{
                    rotateX: tilt.id === model.id ? tilt.rx : 0,
                    rotateY: tilt.id === model.id ? tilt.ry : 0,
                  }}
                  whileHover={{ y: -6 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 22 }}
                  className={isSelected ? `${styles.bosModelCard} ${styles.bosModelCardActive}` : styles.bosModelCard}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelected(model);
                    }
                  }}
                >
                  <div className={styles.bosCardMedia}>
                    <Image
                      src={model.image}
                      alt={`BOS-MINI ${model.name}`}
                      fill
                      sizes="(max-width: 768px) 92vw, 30vw"
                      className={styles.brandStageImg}
                    />
                  </div>
                  <div className={styles.bosCardBody}>
                    <div className={styles.studioTitleRow}>
                      <h3>{model.name}</h3>
                      <span className={styles.cardArrow}>{isSelected ? 'ACTIVE' : 'SELECT ↗'}</span>
                    </div>
                    <ul className={styles.brandSpecList}>
                      {model.specs.map((s) => (
                        <li key={s}>
                          <span className={styles.specBullet} aria-hidden="true" />
                          {s}
                        </li>
                      ))}
                    </ul>
                    <a
                      href={`/brands/bos-mini-catalog.pdf#page=${model.catalogPage}`}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.brandCatalogBtn}
                      onClick={(e) => e.stopPropagation()}
                    >
                      View catalog page {model.catalogPage} ↗
                    </a>
                  </div>
                </motion.article>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

