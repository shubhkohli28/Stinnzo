'use client';

import { useEffect, useRef } from 'react';
import styles from './studios.module.css';

export default function CabinStudio() {
  const stage = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const view = useRef<HTMLSelectElement>(null);
  const model = useRef<HTMLSelectElement>(null);
  const feedback = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const elements = {
      stage: stage.current!,
      status: status.current!,
      view: view.current!,
      model: model.current!,
      feedback: feedback.current!,
    };
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('./cabin-viewer.js').then(({ mountCabin }) => {
      if (!cancelled) dispose = mountCabin(elements);
    }).catch(() => {
      if (!cancelled) elements.status.textContent = 'The 3D cabin could not load. You can still open the software simulator.';
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div className={styles.cabin}>
      <div className={styles.cabinToolbar}>
        <label>View <select aria-label="Camera view" ref={view} disabled /></label>
        <label>Android model <select ref={model} disabled /></label>
      </div>
      <div className={styles.cabinStage} ref={stage}>
        <p className={styles.cabinStatus} ref={status} role="status">Loading the 3D cabin…</p>
      </div>
      <p className={styles.cabinHelp} id="cabin-instructions">Tap the Android screen to open an app. Choose Android display in the view menu for a closer look. With the viewer focused, use 1–4 for screen controls, Esc for Home, or the arrow keys to steer.</p>
      <span ref={feedback} role="status" className={styles.cabinFeedback} />
    </div>
  );
}
