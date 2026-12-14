'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { products, type ProductCategory } from '../products/catalog';
import productStyles from '../products/products.module.css';
import styles from './catalog.module.css';

type CategoryFilter = 'all' | ProductCategory;

const categoryLabels: Record<ProductCategory, string> = {
  android: 'Android system',
  other: 'Other product',
};

export default function CatalogBrowser() {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState('');
  const searchTerm = search.trim().toLowerCase();

  const visibleProducts = products.filter((product) => {
    const matchesCategory = category === 'all' || product.category === category;
    const searchableText = `${product.name} ${product.label} ${product.description} ${product.category}`.toLowerCase();
    return matchesCategory && (!searchTerm || searchableText.includes(searchTerm));
  });

  return (
    <section className={styles.catalog} aria-labelledby="catalog-list-title">
      <div className={styles.catalogHeading}>
        <div>
          <p className={styles.sectionLabel}>BROWSE THE CATALOG</p>
          <h2 id="catalog-list-title">Find a <em>concept.</em></h2>
        </div>
        <p>Search by product name, description or category.</p>
      </div>

      <div className={styles.controls}>
        <label className={styles.field}>
          <span>Search catalog</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Try Diamond or Android"
          />
        </label>
        <label className={styles.field}>
          <span>Category</span>
          <select
            value={category}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === 'all' || value === 'android' || value === 'other') setCategory(value);
            }}
          >
            <option value="all">All categories</option>
            <option value="android">Android systems</option>
            <option value="other">Other products</option>
          </select>
        </label>
        <p className={styles.resultCount} aria-live="polite">
          {visibleProducts.length} {visibleProducts.length === 1 ? 'result' : 'results'}
        </p>
      </div>

      {visibleProducts.length > 0 ? (
        <div className={styles.productGrid}>
          {visibleProducts.map((product) => (
            <article className={productStyles.productCard} key={product.name}>
              <Link className={productStyles.productLink} href={product.href} aria-label={`Explore the ${product.name} concept`}>
                <div className={productStyles.productImage}>
                  <Image
                    src={product.image}
                    alt={`${product.name} infotainment concept`}
                    fill
                    sizes="(max-width: 700px) 90vw, (max-width: 1000px) 45vw, 30vw"
                  />
                  <span className={productStyles.productLabel}>{product.label}</span>
                  <span className={productStyles.conceptBadge}>CONCEPT</span>
                </div>
                <div className={productStyles.productInfo}>
                  <div>
                    <span className={styles.categoryLabel}>{categoryLabels[product.category]}</span>
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                  </div>
                  <span className={productStyles.arrow} aria-hidden="true">↗</span>
                </div>
                <span className={productStyles.cardAction}>Explore {product.name} <span aria-hidden="true">↗</span></span>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.emptyState} role="status">
          <p>{searchTerm ? 'No products match your search.' : 'No products in this category yet.'}</p>
          <span>More catalog entries can be added as product information is confirmed.</span>
          <button type="button" onClick={() => { setSearch(''); setCategory('all'); }}>Reset filters</button>
        </div>
      )}
    </section>
  );
}
