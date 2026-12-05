import styles from './x80.module.css';

// This boundary can later host the approved GLB scene and its camera controls.
export default function ProductVisual() {
  return <figure className={styles.visual}>
    <div className={styles.visualTop}><span>CONCEPT STUDY / X80</span><span>STILL IMAGE</span></div>
    <img src="/x80.webp" alt="X80 infotainment concept render" />
    <figcaption><span>01 / THE PRODUCT</span><span>Illustrative concept render</span></figcaption>
  </figure>;
}
