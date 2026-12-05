import styles from './configurator.module.css';
// The standalone X80 hardware GLB is separate from the car-interior model.
// Enable these controls only when supported by the actual assembly viewer.
export default function AssemblyViewer() {
  return <figure className={styles.visual}><img src="/x80.webp" alt="Illustrative X80 concept render" draggable={false}/><div className={styles.imageTop}>X80 / ASSEMBLY VIEWER</div><figcaption><strong>STATIC CONCEPT PREVIEW</strong><br/>The standalone X80 assembly model is not available. Choices do not change this image.<div className={styles.viewerControls} aria-label="Assembly controls unavailable until the X80 hardware model is ready">{['Front','Rear','Board','Explode','Rotate','Zoom in','Zoom out','Reset'].map(label=><button type="button" disabled key={label}>{label}</button>)}</div></figcaption></figure>;
}
