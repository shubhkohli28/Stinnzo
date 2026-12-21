'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './studios.module.css';

type DisplayControls = {
  page: string;
  buttons: { id: string; title: string; selected?: boolean }[];
  activate: (id: string) => boolean;
};

const driverSeat = 'cam_driver_eye';
const displayView = 'cam_screen_closeup';

export default function CabinStudio({ onFallback }: { onFallback?: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const view = useRef<HTMLSelectElement>(null);
  const model = useRef<HTMLSelectElement>(null);
  const feedback = useRef<HTMLSpanElement>(null);
  const display = useRef<HTMLIFrameElement>(null);
  const [hasCockpit, setHasCockpit] = useState(false);
  const [camera, setCamera] = useState(driverSeat);
  const [controls, setControls] = useState<DisplayControls>();
  const isFocused = camera === displayView;

  useEffect(() => {
    const elements = {
      stage: stage.current!,
      status: status.current!,
      view: view.current!,
      model: model.current!,
      feedback: feedback.current!,
      display: display.current!,
      onViewChange: setCamera,
      onControlsChange: setControls,
    };
    const ready = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === elements.display.contentWindow && event.data?.type === 'stinnzo-cockpit-ready') {
        setHasCockpit(true);
      }
    };
    window.addEventListener('message', ready);
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('./cabin-viewer.js').then(({ mountCabin }) => {
      if (!cancelled) dispose = mountCabin(elements, onFallback);
    }).catch(() => {
      if (!cancelled) {
        elements.status.textContent = 'The 3D cabin could not load. Switching to the software simulator.';
        onFallback?.();
      }
    });
    return () => {
      cancelled = true;
      window.removeEventListener('message', ready);
      dispose?.();
    };
  }, []);

  function showCamera(cameraId: string) {
    const select = view.current;
    if (!select || select.disabled || select.value === cameraId) return;
    select.value = cameraId;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  return (
    <div className={styles.cabin}>
      <div className={styles.cabinToolbar}>
        <div className={styles.cabinOptions}>
          <label>Model <select aria-label="Android model" ref={model} disabled /></label>
          <label>View <select aria-label="Camera view" ref={view} disabled /></label>
        </div>
        <button className={styles.focusDisplay} type="button" disabled={!controls} onClick={() => showCamera(isFocused ? driverSeat : displayView)}>
          {isFocused ? 'Back to driver’s seat' : 'Focus display'}
        </button>
      </div>
      <div className={styles.cabinStage} data-focused={isFocused} ref={stage}>
        <p className={styles.cabinStatus} ref={status} role="status">Loading the 3D cabin…</p>
        <iframe
          ref={display}
          className={styles.cockpitScreen}
          title="Interactive STINNZO cockpit"
          allow="fullscreen"
          allowFullScreen
          tabIndex={-1}
        />
      </div>
      {hasCockpit && (
        <div className={styles.cockpitActions}>
          <button className={styles.fullDisplay} type="button" onClick={() => {
            const request = display.current?.requestFullscreen?.();
            if (request) void request.catch(() => showCamera(displayView));
            else showCamera(displayView);
          }}>Expand touchscreen</button>
        </div>
      )}
      {controls && !hasCockpit && (
        <div className={styles.displayControls} role="group" aria-label="Android display controls">
          <div className={styles.displayContext}>
            <span>ANDROID DISPLAY</span>
            <strong>{controls.page}</strong>
          </div>
          <div className={styles.displayActions}>
            {controls.buttons.map(button => (
              <button
                type="button"
                key={button.id}
                aria-pressed={button.selected}
                onClick={() => { showCamera(displayView); controls.activate(button.id); }}
              >{button.title}</button>
            ))}
          </div>
        </div>
      )}
      <p className={styles.cabinHelp} id="cabin-instructions">
        {hasCockpit ? 'Tap the dashboard to use its apps. Focus or expand the touchscreen for a closer look.' : 'Tap the screen or use the controls below it. With the viewer focused, press 1–4 for actions or Esc for Home.'}
      </p>
      <span ref={feedback} role="status" className={styles.cabinFeedback} />
    </div>
  );
}
