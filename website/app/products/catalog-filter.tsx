'use client';

import { useState } from 'react';
import Image from 'next/image';
import { products, type ProductCategory } from './catalog';
import styles from './products.module.css';

type CategoryFilter = 'all' | ProductCategory;

export default function CatalogFilter() {
  const [category, setCategory] = useState<CategoryFilter>('android');
  const visibleProducts = products.filter((product) => category === 'all' || product.category === category);

  return <>
    <div className={styles.filterBar}>
      <span className={styles.resultCount} aria-live="polite">
        {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}
      </span>
      <label className={styles.filterControl}>
        <span>SHOW</span>
        <select
          aria-label="Filter products by type"
          value={category}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (value === 'all' || value === 'android' || value === 'other') setCategory(value);
          }}
        >
          <option value="all">All products</option>
          <option value="android">Android systems</option>
          <option value="other">Other products</option>
        </select>
      </label>
    </div>
    {visibleProducts.length > 0 ? (
      <div className={styles.productGrid}>
        {visibleProducts.map((product) => (
          <article className={styles.productCard} key={product.name}>
            <a className={styles.productLink} href={product.href} aria-label={`Explore the ${product.name} concept`}>
              <div className={styles.productImage}>
                <Image
                  src={product.image}
                  alt={`${product.name} infotainment concept`}
                  fill
                  sizes="(max-width: 700px) 90vw, (max-width: 1000px) 45vw, 30vw"
                />
                <span className={styles.productLabel}>{product.label}</span>
                <span className={styles.conceptBadge}>CONCEPT</span>
              </div>
              <div className={styles.productInfo}>
                <div>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                </div>
                <span className={styles.arrow} aria-hidden="true">↗</span>
              </div>
              <span className={styles.cardAction}>Explore {product.name} <span aria-hidden="true">↗</span></span>
            </a>
          </article>
        ))}
      </div>
    ) : (
      <p className={styles.emptyState} role="status">
        Other products will appear here as they are added to the collection.
      </p>
    )}
  </>;
}
