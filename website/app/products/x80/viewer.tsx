'use client';

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import styles from './x80.module.css';

export default function ProductVisual({ id, name }: { id: string; name: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const controller = useRef<{ view: (name: string) => void; turn: (yaw: number, pitch: number) => void } | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  useEffect(() => {
    const abort = new AbortController();
    const target = stage.current!;
    import('../product-scene').then(({ mountProduct }) => {
      if (!abort.signal.aborted) return mountProduct(target, id, abort.signal);
    }).then(scene => {
      if (!scene || abort.signal.aborted) return;
      controller.current = scene;
      setStatus('ready');
    }).catch(() => {
      if (!abort.signal.aborted) setStatus('fallback');
    });
    return () => {
      controller.current = null;
      abort.abort();
    };
  }, [id]);

  function rotate(event: KeyboardEvent<HTMLDivElement>) {
    if (!controller.current) return;
    const turns: Record<string, [number, number]> = {
      ArrowLeft: [-.17,0], ArrowRight: [.17,0], ArrowUp: [0,.15], ArrowDown: [0,-.15],
    };
    const change = turns[event.key];
    if (!change) return;
    event.preventDefault();
    controller.current.turn(...change);
  }

  return (
    <figure className={styles.visual} aria-label={`${name} product visual`}>
      <div className={styles.visualTop}><span>PRODUCT VIEW / {name.toUpperCase()}</span></div>
      <div
        className={styles.modelStage}
        ref={stage}
        role="group"
        aria-label={`Rotate ${name} concept model`}
        aria-describedby="product-model-instructions"
        tabIndex={status === 'ready' ? 0 : undefined}
        onKeyDown={rotate}
      >
        {status !== 'ready' && <img src={`/collection/${id}.webp`} alt={`${name} concept preview`} draggable={false} />}
      </div>
      <figcaption>
        <span id="product-model-instructions" role="status">
          {status === 'ready' ? 'Drag or use arrow keys to rotate' : status === 'loading' ? 'Loading 3D model…' : 'Product image preview'}
        </span>
        {status === 'ready' && (
          <div className={styles.modelViews} aria-label="Model views" role="group">
            <button type="button" onClick={() => controller.current?.view('front')}>Front</button>
            <button type="button" onClick={() => controller.current?.view('rear')}>Rear</button>
            <button type="button" onClick={() => controller.current?.view('opening')}>Reset view</button>
          </div>
        )}
      </figcaption>
    </figure>
  );
}
