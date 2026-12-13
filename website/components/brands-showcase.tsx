'use client';

import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import styles from '../app/landing.module.css';

export type BosMiniModel = {
  id: 'crystal' | 'onyx' | 'neo';
  name: string;
  badge: string;
  image: string;
  catalogPage: number;
  summary: string;
  specs: string[];
};

export const BOS_MINI_MODELS: BosMiniModel[] = [
  {
    id: 'crystal',
    name: 'Crystal',
    badge: '01 · PURE CLARITY',
    image: '/brands/catalog/crystal.webp',
    catalogPage: 3,
    summary: 'Edge-to-edge 6-inch in-cell smart motorcycle display with dual front & rear recording.',
    specs: ['6-inch in-cell display', 'Front & rear cameras', 'Wireless CarPlay & Android Auto'],
  },
  {
    id: 'onyx',
    name: 'Onyx',
    badge: '02 · ALL-WEATHER',
    image: '/brands/catalog/onyx.webp',
    catalogPage: 4,
    summary: 'Integrated anti-glare sunshade engineered for extreme heat and bright highway rides.',
    specs: ['6-inch in-cell display', 'Integrated sunshade', 'High-temperature resistance'],
  },
  {
    id: 'neo',
    name: 'Neo',
    badge: '03 · HELMET SYNC',
    image: '/brands/catalog/neo.webp',
    catalogPage: 5,
    summary: 'Dual-camera riding cockpit with instant Bluetooth helmet intercom and audio pairing.',
    specs: ['6-inch in-cell display', 'Front & rear cameras', 'Bluetooth helmet connection'],
  },
];

export default function BrandsShowcase() {
  const [activeId, setActiveId] = useState<BosMiniModel['id']>('crystal');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const activeModel = BOS_MINI_MODELS.find((m) => m.id === activeId) ?? BOS_MINI_MODELS[0];

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 12, ry: px * 14 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section className={styles.brandsSection} id="brands" aria-labelledby="our-brands-title">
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
            <span>PARTNER DIRECTORY · 01 FEATURED BRAND</span>
          </div>
          <h2 id="our-brands-title" className={styles.brandsMainHeading}>
            Our <em>Brands.</em>
          </h2>
        </div>
        <Link className={styles.sectionLink} href="/brands">
          Open brand directory <span aria-hidden="true">↗</span>
        </Link>
      </motion.div>

      <div className={styles.brandStageGrid}>
        {/* Left column: brand identity + interactive model selector */}
        <motion.div
          className={styles.brandInfoPanel}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, delay: 0.08, ease: 'easeOut' }}
        >
          <div className={styles.brandLogoBadge}>
            <Image
              src="/brands/bos-mini-logo-on-dark.png"
              alt="BOS-MINI"
              width={480}
              height={104}
              className={styles.bosMiniLogoImg}
            />
          </div>

          <p className={styles.brandLead}>
            Smart motorcycle cockpit screens engineered for high-glare rides. Select a model below to inspect it in 3D perspective.
          </p>

          <div className={styles.brandModelTabs} role="tablist" aria-label="BOS-MINI models">
            {BOS_MINI_MODELS.map((model) => {
              const isSelected = model.id === activeId;
              return (
                <motion.button
                  key={model.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setActiveId(model.id)}
                  className={isSelected ? `${styles.brandTab} ${styles.brandTabActive}` : styles.brandTab}
                >
                  <span>{model.name}</span>
                  <small>{model.badge.split('·')[0].trim()}</small>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeModel.id}
              className={styles.brandSpecBox}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <p className={styles.brandSpecSummary}>{activeModel.summary}</p>
              <ul className={styles.brandSpecList}>
                {activeModel.specs.map((spec) => (
                  <li key={spec}>
                    <span className={styles.specBullet} aria-hidden="true" />
                    {spec}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          <div className={styles.brandActionRow}>
            <Link href="/brands/bos-mini" className={styles.primaryBrandBtn}>
              Explore BOS-MINI interactive page <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </motion.div>

        {/* Right column: interactive 3D-tilting showcase card */}
        <motion.div
          ref={cardRef}
          className={styles.brandTiltOuter}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7, delay: 0.14, ease: 'easeOut' }}
        >
          <motion.div
            className={styles.brandTiltStage}
            animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          >
            <div className={styles.brandStageTop}>
              <span>{activeModel.badge}</span>
              <span>MOVE POINTER TO TILT</span>
            </div>

            <div className={styles.brandStageMedia}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeModel.id}
                  className={styles.brandStageImgWrap}
                  initial={{ opacity: 0, scale: 0.94, rotateY: -8 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  exit={{ opacity: 0, scale: 0.95, rotateY: 8 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Image
                    src={activeModel.image}
                    alt={`BOS-MINI ${activeModel.name}`}
                    fill
                    sizes="(max-width: 900px) 90vw, 44vw"
                    className={styles.brandStageImg}
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className={styles.brandStageFooter}>
              <div>
                <strong>{activeModel.name}</strong>
                <span>2025 Smart Motorcycle Screen</span>
              </div>
              <a
                href={`/brands/bos-mini-catalog.pdf#page=${activeModel.catalogPage}`}
                target="_blank"
                rel="noreferrer"
                className={styles.brandCatalogBtn}
              >
                Catalog p.{activeModel.catalogPage} ↗
              </a>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

