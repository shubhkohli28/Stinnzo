'use client';

import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'motion/react';
import styles from './brands-amphitheater.module.css';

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

export default function BrandsShowcase({ overlapStage = false }: { overlapStage?: boolean }) {
  const [activeId, setActiveId] = useState<BosMiniModel['id']>('crystal');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const activeModel = BOS_MINI_MODELS.find((m) => m.id === activeId) ?? BOS_MINI_MODELS[0];

  // Silky GPU-composited scroll progress driving the high-end entrance & 3D tilt-in.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.92', 'start 0.28'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    restDelta: 0.001,
  });

  const lineScaleX = useTransform(smoothProgress, [0, 1], [0.05, 1]);
  const headingY = useTransform(smoothProgress, [0, 1], [52, 0]);
  const headingOpacity = useTransform(smoothProgress, [0, 0.55, 1], [0.1, 0.85, 1]);
  const panelY = useTransform(smoothProgress, [0, 1], [68, 0]);
  const panelOpacity = useTransform(smoothProgress, [0, 0.5, 1], [0.08, 0.82, 1]);
  const stageY = useTransform(smoothProgress, [0, 1], [86, 0]);
  const stageScale = useTransform(smoothProgress, [0, 1], [0.91, 1]);
  const stageRotateX = useTransform(smoothProgress, [0, 1], [12, 0]);
  const stageOpacity = useTransform(smoothProgress, [0, 0.45, 1], [0.08, 0.85, 1]);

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
    <section
      ref={sectionRef}
      className={
        overlapStage
          ? `${styles.brandsAmph} ${styles.brandsAmphOverlap}`
          : styles.brandsAmph
      }
      id="brands"
      aria-labelledby="our-brands-title"
    >
      <motion.div className={styles.brandsAmphLine} style={{ scaleX: lineScaleX }} aria-hidden="true" />

      <motion.div
        className={styles.brandsAmphHeader}
        style={{ y: headingY, opacity: headingOpacity, willChange: 'transform, opacity' }}
      >
        <div className={styles.brandsAmphHeaderCopy}>
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            <span>PARTNER DIRECTORY · 01 FEATURED BRAND</span>
          </div>
          <h2 id="our-brands-title" className={styles.brandsAmphTitle}>
            Our <em>Brands.</em>
          </h2>
        </div>
        <Link className={styles.brandsDirectoryLink} href="/brands">
          Open brand directory <span aria-hidden="true">↗</span>
        </Link>
      </motion.div>

      <div className={styles.brandsAmphGrid}>
        {/* Left column: brand identity + interactive model selector */}
        <motion.div
          className={styles.brandsAmphPanel}
          style={{ y: panelY, opacity: panelOpacity, willChange: 'transform, opacity' }}
        >
          <div className={styles.brandsAmphLogoCard}>
            <Image
              src="/brands/bos-mini-logo-on-dark.png"
              alt="BOS-MINI"
              width={480}
              height={104}
              className={styles.brandsAmphLogoImg}
            />
          </div>

          <p className={styles.brandsAmphLead}>
            Smart motorcycle cockpit screens engineered for high-glare rides. Select a model below to inspect it in 3D perspective.
          </p>

          <div className={styles.brandsAmphTabs} role="tablist" aria-label="BOS-MINI models">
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
                  className={isSelected ? `${styles.brandsAmphTab} ${styles.brandsAmphTabActive}` : styles.brandsAmphTab}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="bosMiniActiveTab"
                      className={styles.brandsAmphTabGlow}
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      aria-hidden="true"
                    />
                  )}
                  <span className={styles.brandsAmphTabText}>{model.name}</span>
                  <small className={styles.brandsAmphTabCode}>{model.badge.split('·')[0].trim()}</small>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeModel.id}
              className={styles.brandsAmphSpec}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className={styles.brandsAmphSpecSummary}>{activeModel.summary}</p>
              <ul className={styles.brandsAmphSpecList}>
                {activeModel.specs.map((spec) => (
                  <li key={spec}>
                    <span className={styles.brandsAmphBullet} aria-hidden="true" />
                    {spec}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          <div className={styles.brandsAmphActions}>
            <Link href="/brands/bos-mini" className={styles.brandsAmphCta}>
              Explore BOS-MINI interactive page <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </motion.div>

        {/* Right column: interactive 3D-tilting showcase card with scroll perspective entrance */}
        <motion.div
          ref={cardRef}
          className={styles.brandsAmphTiltOuter}
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          style={{
            y: stageY,
            scale: stageScale,
            rotateX: stageRotateX,
            opacity: stageOpacity,
            willChange: 'transform, opacity',
          }}
        >
          <motion.div
            className={styles.brandsAmphTilt}
            animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          >
            <div className={styles.brandsAmphStageTop}>
              <span>{activeModel.badge}</span>
              <span>MOVE POINTER TO TILT ✥</span>
            </div>

            <div className={styles.brandsAmphMedia}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeModel.id}
                  className={styles.brandsAmphImgWrap}
                  initial={{ opacity: 0, scale: 0.94, rotateY: -8 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  exit={{ opacity: 0, scale: 0.95, rotateY: 8 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Image
                    src={activeModel.image}
                    alt={`BOS-MINI ${activeModel.name}`}
                    fill
                    sizes="(max-width: 900px) 90vw, 44vw"
                    className={styles.brandsAmphImg}
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className={styles.brandsAmphFooter}>
              <div>
                <strong>{activeModel.name}</strong>
                <span>2025 Smart Motorcycle Screen</span>
              </div>
              <a
                href={`/brands/bos-mini-catalog.pdf#page=${activeModel.catalogPage}`}
                target="_blank"
                rel="noreferrer"
                className={styles.brandsAmphCatalog}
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
