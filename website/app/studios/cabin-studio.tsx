'use client';

import { useEffect, useRef } from 'react';
import styles from './studios.module.css';

export default function CabinStudio() {
  const stage = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const view = useRef<HTMLSelectElement>(null);
  const model = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    const elements = {
      stage: stage.current!,
      status: status.current!,
      view: view.current!,
      model: model.current!,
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
      <p className={styles.cabinHelp}>Drag to look around. Inside, drag the steering wheel or focus the viewer and use the arrow keys. Select a front door, seat, or gear selector to move it.</p>
    </div>
  );
}
