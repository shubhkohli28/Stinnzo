'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { products, type ProductCategory } from '../app/products/catalog';
import ProductsHero3D, { type SpotlightProductId } from './products-hero-3d';
import styles from './products-archive.module.css';

type CategoryFilter = 'all' | ProductCategory;

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Models' },
  { id: 'android', label: 'Android Systems' },
  { id: 'other', label: 'Accessories' },
];

const SPOTLIGHTS: { id: SpotlightProductId; num: string; name: string; href: string }[] = [
  { id: 'x80', num: '01', name: 'X80', href: '/products/x80' },
  { id: 'diamond', num: '02', name: 'Diamond', href: '/showroom/diamond' },
  { id: 'ts7', num: '03', name: 'TS7', href: '/showroom/ts7' },
];

export default function ProductsShowcase() {
  const [spotlightId, setSpotlightId] = useState<SpotlightProductId>('x80');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState('');

  const searchTerm = search.trim().toLowerCase();
  const visibleProducts = products.filter((product) => {
    const matchesCategory = category === 'all' || product.category === category;
    const haystack = `${product.name} ${product.label} ${product.description} ${product.category}`.toLowerCase();
    return matchesCategory && (!searchTerm || haystack.includes(searchTerm));
  });

  const activeSpotlight = SPOTLIGHTS.find((s) => s.id === spotlightId) ?? SPOTLIGHTS[0];

  return (
    <main className={styles.productsArchiveMain}>
      {/* Architectural Hero with 3D Hardware Stage */}
      <section className={styles.productsArchiveHero}>
        <motion.div
          className={styles.productsArchiveCopy}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className={styles.enquiryKicker}>STINNZO HARDWARE ARCHIVE</span>
          <h1 className={styles.productsArchiveTitle}>
            Precision <em>hardware.</em>
          </h1>
          <p className={styles.productsArchiveLead}>
            Interactive 3D concepts and upcoming catalog lines. Drag the unit to inspect or select a system below.
          </p>

          <div className={styles.spotlightSelectorRow} role="group" aria-label="Select 3D preview model">
            {SPOTLIGHTS.map((item) => {
              const isSelected = spotlightId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSpotlightId(item.id)}
                  className={isSelected ? `${styles.spotlightSwitch} ${styles.spotlightSwitchActive}` : styles.spotlightSwitch}
                >
                  <span>{item.num}</span>
                  <strong>{item.name}</strong>
                </button>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          className={styles.productsArchiveStage}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.65, delay: 0.08 }}
        >
          <ProductsHero3D activeId={spotlightId} />
          <div className={styles.productsArchiveStageMeta}>
            <span>DRAG TO ROTATE · {activeSpotlight.name.toUpperCase()}</span>
            <Link href={activeSpotlight.href} className={styles.productsInlineLink}>
              Inspect {activeSpotlight.name} <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Catalog Index Toolbar */}
      <section className={styles.catalogArchiveSection} aria-labelledby="catalog-index-title">
        <div className={styles.catalogArchiveTop}>
          <div className={styles.catalogArchiveToolbar}>
            <div className={styles.catalogArchiveHeading}>
              <span className={styles.enquiryPartLabel}>CATALOG INDEX</span>
              <h2 id="catalog-index-title">All Systems</h2>
            </div>

            <div className={styles.catalogArchiveFilters}>
              <div className={styles.catalogTabsBar} role="tablist" aria-label="Filter by product category">
                {CATEGORY_TABS.map((tab) => {
                  const isSelected = category === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setCategory(tab.id)}
                      className={isSelected ? `${styles.catalogTab} ${styles.catalogTabActive}` : styles.catalogTab}
                    >
                      <span>{tab.label}</span>
                      {isSelected && (
                        <motion.span
                          layoutId="catalogCategoryRule"
                          className={styles.catalogTabRule}
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

<label className={styles.catalogSearchWrap} htmlFor="catalog-search">
                <span className={styles.catalogSearchControl}>
                  <svg
                    className={styles.catalogSearchIcon}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <input
                    id="catalog-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.currentTarget.value)}
                    placeholder="Search..."
                    className={styles.catalogSearchInput}
                  />
                  {search && (
                    <button
                      type="button"
                      className={styles.catalogClearButton}
                      onClick={() => setSearch('')}
                      aria-label="Clear catalog search"
                    >
                      Clear
                    </button>
                  )}
                </span>
              </label>
            </div>

            <div className={styles.catalogArchiveCount} aria-live="polite">
              {visibleProducts.length} {visibleProducts.length === 1 ? 'model' : 'models'}
            </div>
          </div>

          {visibleProducts.length > 0 ? (
            <motion.div layout className={styles.catalogArchiveGrid}>
              <AnimatePresence mode="popLayout">
                {visibleProducts.map((product, index) => (
                  <motion.article
                    key={product.name}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.36, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    className={styles.catalogArchiveCell}
                  >
                    <Link href={product.href} className={styles.catalogArchiveLink}>
                      <div className={styles.catalogArchiveIndexRow}>
                        <span>{product.label}</span>
                        <span className={styles.catalogArchiveArrow} aria-hidden="true">↗</span>
                      </div>

                      <div className={styles.catalogArchiveMedia}>
                        <Image
                          src={product.image}
                          alt={`${product.name} hardware concept`}
                          fill
                          sizes="(max-width: 768px) 92vw, 31vw"
                          className={styles.catalogArchiveImg}
                        />
                      </div>

                      <div className={styles.catalogArchiveFooter}>
                        <h3>{product.name}</h3>
                        <p>{product.description}</p>
                      </div>
                    </Link>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <div className={styles.catalogArchiveEmpty} role="status">
              <p>{searchTerm ? `No models match “${search}”.` : 'Upcoming models in this category will appear here.'}</p>
              <span>More product lines will be added to this catalog shortly.</span>
              <button
                type="button"
                className={styles.ghostBtn}
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                }}
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className={styles.productsArchiveCtaBand}>
        <div className={styles.productsArchiveCtaCopy}>
          <span className={styles.productsArchiveCtaLabel}>NEXT STEP</span>
          <h2 className={styles.productsArchiveCtaTitle}>Commission custom specs or dealer pricing.</h2>
        </div>
        <div className={styles.productsArchiveCtaActions}>
          <Link href="/enquiry" className={styles.productsArchiveCtaPrimary}>
            <span>Enquiry Desk</span>
            <span className={styles.enquiryActionArrow} aria-hidden="true">↗</span>
          </Link>
          <Link href="/studios" className={styles.productsArchiveCtaSecondary}>
            The Showroom ↗
          </Link>
        </div>
      </section>
    </main>
  );
}
