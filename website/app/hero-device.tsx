'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import styles from './hero-device.module.css';

const openingPose = { pitch: 4, yaw: 40 };
const openingStyle = {
  '--pitch': `${openingPose.pitch}deg`,
  '--yaw': `${openingPose.yaw}deg`,
} as CSSProperties;
const front = { pitch: 4, yaw: 18 };
const rear = { pitch: 4, yaw: 198 };
type Pose = typeof front;

export default function HeroDevice() {
  const model = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const pose = useRef<Pose>(openingPose);
  const frame = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; pose: Pose } | null>(null);

  useEffect(() => {
    const display = screen.current;
    if (!display) return;
    // Fit the perspective-corrected artwork to the physical display face.
    const fitArtwork = () => display.style.setProperty('--texture-scale', String(display.clientWidth / 480));
    fitArtwork();
    const observer = new ResizeObserver(fitArtwork);
    observer.observe(display);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  function setPose(next: Pose) {
    pose.current = next;
    if (frame.current) return;
    // Apply at most one transform per frame, even on high-frequency pointers.
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const { pitch, yaw } = pose.current;
      model.current?.style.setProperty('--pitch', pitch + 'deg');
      model.current?.style.setProperty('--yaw', yaw + 'deg');
    });
  }

  function showView(target: Pose) {
    const turn = ((target.yaw - pose.current.yaw + 180) % 360 + 360) % 360 - 180;
    setPose({ pitch: target.pitch, yaw: pose.current.yaw + turn });
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (drag.current || event.button !== 0 || !model.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Resume from the visible orientation if a preset is still animating.
    const transform = getComputedStyle(model.current).transform;
    if (transform !== 'none') {
      const matrix = new DOMMatrixReadOnly(transform);
      const yaw = Math.atan2(matrix.m31, matrix.m11) * 180 / Math.PI;
      const pitch = Math.atan2(matrix.m23, matrix.m22) * 180 / Math.PI;
      pose.current = { pitch, yaw };
      model.current.style.setProperty('--pitch', pitch + 'deg');
      model.current.style.setProperty('--yaw', yaw + 'deg');
    }
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, pose: pose.current };
    model.current.dataset.dragging = 'true';
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    setPose({
      yaw: start.pose.yaw + (event.clientX - start.x) * 0.55,
      pitch: Math.max(-55, Math.min(55, start.pose.pitch - (event.clientY - start.y) * 0.45)),
    });
  }

  function stop(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (model.current) delete model.current.dataset.dragging;
  }

  function selectTouchView(event: PointerEvent<HTMLButtonElement>, target: Pose) {
    if (event.pointerType === 'touch') showView(target);
  }

  function rotateWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10],
    };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const [yaw, pitch] = offsets[event.key];
    setPose({ yaw: pose.current.yaw + yaw, pitch: Math.max(-55, Math.min(55, pose.current.pitch + pitch)) });
  }

  return (
    <div className={styles.stage}>
      <div
        className={styles.orbit}
        role="group"
        aria-label="Rotatable X80 infotainment concept"
        aria-describedby="x80-rotation-help"
        tabIndex={0}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        onKeyDown={rotateWithKeys}
      >
        <div className={styles.shadow} aria-hidden="true" />
        <div className={styles.device} ref={model} style={openingStyle} aria-hidden="true">
          <div className={styles.front}>
            <div className={styles.screen} ref={screen}><div className={styles.texture} /></div>
            <span className={styles.wordmark}>STINNZO</span>
          </div>
          <div className={styles.rear}>
            <div className={styles.fins} />
            <div className={styles.ports}><i/><i/><i/></div>
          </div>
          <div className={styles.left}><i/><i/></div>
          <div className={styles.right}><i/><i/></div>
          <div className={styles.top} />
          <div className={styles.bottom} />
        </div>
      </div>
      <div className={styles.controls}>
        <span id="x80-rotation-help">Drag or use arrow keys to rotate</span>
        <div className={styles.views}>
          <button type="button" onPointerUp={(event) => selectTouchView(event, front)} onClick={() => showView(front)}>Front</button>
          <button type="button" onPointerUp={(event) => selectTouchView(event, rear)} onClick={() => showView(rear)}>Rear</button>
        </div>
      </div>
    </div>
  );
}
