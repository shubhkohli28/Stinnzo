import styles from './configurator.module.css';

// Replace this boundary with the standalone X80 hardware GLB scene once it is
// available. Front/rear, board, exploded, orbit, zoom and reset controls must
// only appear when they work. The car-interior GLB is a separate experience.
export default function AssemblyViewer() {
  return <figure className={styles.visual}><img src="/x80.webp" alt="Illustrative X80 concept render" draggable={false}/><div className={styles.imageTop}>X80 / ASSEMBLY VIEWER</div><figcaption><strong>STATIC CONCEPT PREVIEW</strong><br/>The standalone hardware model and assembly controls are not available yet. Choices do not change this image.</figcaption></figure>;
}
