import styles from './x80.module.css';

/**
 * X80 viewer boundary. Replace the preview with separate product and in-car
 * scenes when their approved GLBs and controls are implemented. See
 * VIEWER.md for the intended interaction and fallback contract.
 */
export default function ProductVisual() {
  return <figure className={styles.visual} aria-label="X80 product visual">
    <div className={styles.visualTop}><span>CONCEPT STUDY / X80</span><span>TEMPORARY PREVIEW</span></div>
    <img src="/x80.webp" alt="Illustrative X80 device concept render" draggable={false} />
    <figcaption><span>PRODUCT VIEW / CONCEPT</span><span>Static image · 3D viewer coming later</span></figcaption>
  </figure>;
}
