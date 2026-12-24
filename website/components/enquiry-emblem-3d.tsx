'use client';

import { memo, useEffect, useRef } from 'react';
import type { EmblemState, createEmblem } from './enquiry-emblem-scene';

function EnquiryEmblem3D({ activeIndex }: { activeIndex: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const changeAngle = useRef<(angle: number) => void>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let inView = false;
    let worker: Worker | undefined;
    let local: ReturnType<typeof createEmblem> | undefined;
    const state: EmblemState = {
      width: host.clientWidth || 220, height: host.clientHeight || 220,
      ratio: Math.min(window.devicePixelRatio || 1, 1.75),
      visible: false, angle: 0, x: 0, y: 0,
    };
    const send = () => {
      worker?.postMessage({ state });
      local?.update(state);
    };
    changeAngle.current = angle => { state.angle = angle; send(); };

    const makeCanvas = () => {
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'width:100%;height:100%;display:block;cursor:pointer;user-select:none';
      host.replaceChildren(canvas);
      return canvas;
    };

    let started = false;
    let fallbackStarted = false;
    async function fallback() {
      if (disposed || fallbackStarted) return;
      fallbackStarted = true;
      worker?.terminate();
      worker = undefined;
      // A transferred canvas cannot be reused on the main thread.
      try {
        const { createEmblem } = await import('./enquiry-emblem-scene');
        if (!disposed) local = createEmblem(makeCanvas(), state);
      } catch {
        if (!disposed) host.replaceChildren();
      }
    }

    const sync = () => {
      state.visible = inView && !document.hidden;
      if (started) return send();
      if (!state.visible) return;
      started = true;
      if (!window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen) {
        void fallback();
        return;
      }
      try {
        worker = new Worker(new URL('./enquiry-emblem.worker.ts', import.meta.url), { type: 'module' });
        worker.onerror = event => { event.preventDefault(); void fallback(); };
        const canvas = makeCanvas().transferControlToOffscreen();
        worker.postMessage({ canvas, state }, [canvas]);
      } catch {
        void fallback();
      }
    };
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    visibility.observe(host);
    const resize = new ResizeObserver(() => {
      state.width = host.clientWidth || 220;
      state.height = host.clientHeight || 220;
      send();
    });
    resize.observe(host);
    const move = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      state.x = (event.clientX - rect.left) / rect.width * 2 - 1;
      state.y = 1 - (event.clientY - rect.top) / rect.height * 2;
      send();
    };
    const leave = () => { state.x = state.y = 0; send(); };
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', sync);
    return () => {
      disposed = true;
      changeAngle.current = null;
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', sync);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      worker?.terminate();
      local?.dispose();
      host.replaceChildren();
    };
  }, []);

  useEffect(() => {
    changeAngle.current?.(activeIndex === 0 ? 0 : activeIndex === 1 ? 24 : -24);
  }, [activeIndex]);

  return (
    <div
      ref={hostRef}
      className="relative w-full h-full cursor-pointer select-none transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ perspective: 900, transformStyle: 'preserve-3d' }}
      aria-hidden="true"
    />
  );
}

export default memo(EnquiryEmblem3D);
