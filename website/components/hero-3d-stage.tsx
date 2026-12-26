'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createStinnzoWordmarkRig } from './stinnzo-wordmark-3d';
import styles from '../app/landing.module.css';

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

type Hero3DStageProps = {
  preview: React.RefObject<((start: number, now: number) => void) | null>;
  onIntent: () => void;
  onDiveStart?: () => void;
  onPortalComplete: () => void;
};

export default function Hero3DStage({ preview, onIntent, onDiveStart, onPortalComplete }: Hero3DStageProps) {
  const portalOverlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);
  const enterRef = useRef<(() => void) | null>(null);
  const onDiveStartRef = useRef(onDiveStart);
  onDiveStartRef.current = onDiveStart;
  const onCompleteRef = useRef(onPortalComplete);
  onCompleteRef.current = onPortalComplete;

  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, 0.04);
    pmrem.dispose();
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.15;

    const ambient = new THREE.HemisphereLight('#F5F5F0', '#12121A', 0.85);
    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.8);
    keyLight.position.set(4, 5, 7);
    const rimLight = new THREE.DirectionalLight('#B7D800', 2.4);
    rimLight.position.set(-5, -2, -4);
    const sweepLight = new THREE.PointLight('#B7D800', 4.5, 16, 1.8);
    sweepLight.position.set(0, 1.2, 3.5);
    scene.add(ambient, keyLight, rimLight, sweepLight);

    const rig = createStinnzoWordmarkRig();
    rig.root.position.y = 0;
    scene.add(rig.root);

    let lastWidth = 0, lastHeight = 0;
    const resize = () => {
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      if (width === lastWidth && height === lastHeight) return;
      lastWidth = width;
      lastHeight = height;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.fov = camera.aspect < 0.72 ? 45 : 38;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    // One small scroll gesture triggers a slow, luxury-smooth dive through the O portal.
    let diveStartTime: number | null = null;
    const DIVE_DURATION = 2.35;
    let touchStartY: number | null = null;

    let cancelIdle: (() => void) | undefined;
    let entranceFinished = false;
    let previewDrawn = false;
    const triggerDive = () => {
      if (diveStartTime !== null || completedRef.current) return;
      cancelIdle?.();
      onIntent();
      diveStartTime = performance.now();
      onDiveStartRef.current?.();
    };

    enterRef.current = triggerDive;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 4) {
        e.preventDefault();
        triggerDive();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) touchStartY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY !== null && e.touches[0]) {
        const swipeUp = touchStartY - e.touches[0].clientY;
        if (swipeUp > 14) {
          e.preventDefault();
          triggerDive();
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        triggerDive();
      }
    };

    const onScroll = () => {
      if (window.scrollY > 8) triggerDive();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const targetTilt = { x: 0, y: 0 };
    const currentTilt = { x: 0, y: 0 };
    const dragOffset = { x: 0, y: 0 };
    let dragStart: { id: number; x: number; y: number; baseX: number; baseY: number } | null = null;
    let hoveredIndex = -1;
    let pointerDirty = false;
    const letterMeshes = rig.letters.map((l) => l.mesh);

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      targetTilt.y = pointerNdc.x * 0.22;
      targetTilt.x = -pointerNdc.y * 0.12;
      pointerDirty = true;
    };

    const triggerPulseAt = (index: number) => {
      rig.letters.forEach((letter, idx) => {
        const dist = Math.abs(idx - index);
        if (dist <= 4) {
          letter.clickPulse = Math.max(letter.clickPulse, 1 - dist * 0.22);
        }
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      dragStart = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        baseX: dragOffset.x,
        baseY: dragOffset.y,
      };
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(letterMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.letterIndex as number;
        triggerPulseAt(idx);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      if (dragStart && dragStart.id === e.pointerId) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        dragOffset.y = THREE.MathUtils.clamp(dragStart.baseY + dx * 0.0045, -0.68, 0.68);
        dragOffset.x = THREE.MathUtils.clamp(dragStart.baseX + dy * 0.0032, -0.35, 0.35);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragStart?.id === e.pointerId) {
        dragStart = null;
      }
    };

    const onPointerLeave = () => {
      pointerDirty = false;
      pointerNdc.set(99, 99);
      targetTilt.x = 0;
      targetTilt.y = 0;
      hoveredIndex = -1;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);

    const highlight = new THREE.Color('#B7D800');
    const idle = new THREE.Color('#14141C');
    const startTime = performance.now();
    let lastNow = startTime;
    let rafId = 0;

    const animate = (now: number) => {
      const previousFrame = lastNow;
      const dt = Math.min(Math.max((now - previousFrame) * 0.001, 0.001), 0.05);
      lastNow = now;
      const elapsed = (now - startTime) * 0.001;
      // The RAF timestamp can predate synchronous scene setup. If a driver
      // blocked past the deadline, don't submit a stale intro frame.
      const expired = diveStartTime !== null && preview.current && performance.now() - diveStartTime >= DIVE_DURATION * 1000;
      const rawDive = expired ? 1 : diveStartTime !== null ? clamp01((now - diveStartTime) * 0.001 / DIVE_DURATION) : 0;
      const s = easeInOutCubic(rawDive);
      let diveFinished = rawDive >= 1;

      // The backdrop first becomes transparent at s=0.28. Give that frame
      // exclusively to the podium, then continue the original dive timeline.
      if (!previewDrawn && s >= 0.28 && diveStartTime !== null) {
        if (!preview.current) {
          // On a cold connection keep the last opaque frame until the room mounts.
          diveStartTime += now - previousFrame;
          rafId = requestAnimationFrame(animate);
          return;
        }
        previewDrawn = true;
        preview.current(diveStartTime, expired ? performance.now() : now);
        // A slow first draw can take us past the original dive deadline.
        // Avoid waiting for a redundant frame when the handoff is already due.
        diveFinished = performance.now() - diveStartTime >= DIVE_DURATION * 1000;
        if (!diveFinished) {
          rafId = requestAnimationFrame(animate);
          return;
        }
      }

      if (diveFinished && !completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
        return;
      }

      rafId = requestAnimationFrame(animate);

      if (!dragStart) {
        const dragDecay = Math.pow(0.94, dt * 60);
        dragOffset.x *= dragDecay;
        dragOffset.y *= dragDecay;
      }
      const tiltAlpha = 1 - Math.exp(-5.5 * dt);
      currentTilt.x += (targetTilt.x - currentTilt.x) * tiltAlpha;
      currentTilt.y += (targetTilt.y - currentTilt.y) * tiltAlpha;

      // Keep the full lettering in frame across the portrait-to-landscape breakpoint.
      const baseCamZ = Math.max(10.2, 17.4 / Math.max(camera.aspect, 0.28));
      const splitPhase = easeInOutSine(clamp01(s / 0.48));
      const warpPhase = easeInOutSine(clamp01((s - 0.22) / 0.78));

      const portalX = rig.portalCenter.x;
      const portalY = rig.portalCenter.y;

      camera.position.x = THREE.MathUtils.lerp(0, portalX, warpPhase) + currentTilt.y * 0.65 * (1 - warpPhase);
      camera.position.y = THREE.MathUtils.lerp(0, portalY, warpPhase) - currentTilt.x * 0.4 * (1 - warpPhase);
      camera.position.z =
        THREE.MathUtils.lerp(baseCamZ, baseCamZ * 0.62, splitPhase) - warpPhase * (baseCamZ * 0.6);
      camera.lookAt(
        THREE.MathUtils.lerp(0, portalX, warpPhase * 0.95),
        THREE.MathUtils.lerp(0, portalY, warpPhase * 0.95),
        0
      );

      // Smoothly dissolve the dark backdrop into the 3D podium showcase inside the O portal.
      const backdropOpacity = 1 - easeInOutSine(clamp01((s - 0.28) / 0.46));
      const overlayOpacity = 1 - easeInOutSine(clamp01((s - 0.66) / 0.34));
      if (diveStartTime !== null && backdropRef.current) {
        backdropRef.current.style.opacity = String(backdropOpacity);
      }
      if (diveStartTime !== null && portalOverlayRef.current) {
        portalOverlayRef.current.style.opacity = String(overlayOpacity);
      }

      sweepLight.position.x = Math.sin(elapsed * 0.7) * 5.2;
      sweepLight.position.y = Math.cos(elapsed * 0.5) * 1.4 + 0.4;

      if (pointerDirty && !dragStart && diveStartTime === null) {
        pointerDirty = false;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(letterMeshes, false);
        hoveredIndex = hits.length > 0 ? (hits[0].object.userData.letterIndex as number) : -1;
      }

      const idleRoll = Math.sin(elapsed * 0.6) * 0.02;
      rig.root.rotation.x = currentTilt.x * (1 - warpPhase) + dragOffset.x - splitPhase * 0.06 * (1 - warpPhase);
      rig.root.rotation.y =
        currentTilt.y * (1 - warpPhase) +
        dragOffset.y +
        Math.sin(elapsed * 0.45) * 0.05 * (1 - warpPhase) +
        splitPhase * 0.1 * (1 - warpPhase);
      rig.root.rotation.z = idleRoll * (1 - warpPhase);

      rig.stinnzoGroup.position.z = splitPhase * 0.65;
      rig.worldGroup.position.z = -splitPhase * 1.35 - warpPhase * 2.2;
      rig.worldGroup.position.x = warpPhase * 2.1;

      const hoverAlpha = 1 - Math.pow(0.84, dt * 60);
      const pulseDecay = Math.pow(0.9, dt * 60);
      let allEntered = true;
      for (const letter of rig.letters) {
        const delay = letter.index * 0.045;
        const entryRaw = clamp01((elapsed - delay) / 1.05);
        if (entryRaw < 1) allEntered = false;
        const entryProgress = easeOutCubic(entryRaw);
        const remaining = 1 - entryProgress;

        letter.hoverBoost += ((hoveredIndex === letter.index ? 1 : 0) - letter.hoverBoost) * hoverAlpha;
        letter.clickPulse *= pulseDecay;

        const floatY = Math.sin(elapsed * 1.55 + letter.index * 0.52) * 0.055 * (1 - warpPhase);
        const floatRot = Math.cos(elapsed * 1.15 + letter.index * 0.4) * 0.025 * (1 - warpPhase);

        const radialDir = letter.basePosition.x - rig.portalCenter.x;
        const warpFanX = letter.isAccent ? 0 : radialDir * warpPhase * 1.35;
        const warpFanZ = letter.isAccent ? warpPhase * 0.45 : (letter.index % 2 === 0 ? 1 : -1) * warpPhase * 2.4;

        letter.mesh.position.set(
          letter.basePosition.x + letter.entryOffset.x * remaining + warpFanX,
          letter.basePosition.y + letter.entryOffset.y * remaining + floatY + letter.hoverBoost * 0.09,
          letter.basePosition.z +
            letter.entryOffset.z * remaining +
            letter.hoverBoost * 0.42 +
            letter.clickPulse * 0.72 +
            warpFanZ
        );

        letter.mesh.rotation.set(
          letter.entryRotation.x * remaining + letter.clickPulse * 0.35,
          letter.entryRotation.y * remaining + floatRot + letter.hoverBoost * 0.18 + letter.clickPulse * 0.65,
          letter.entryRotation.z * remaining
        );

        const portalRingExpand = letter.isAccent ? 1 + Math.pow(warpPhase, 1.25) * 9.5 : 1;
        const scaleBoost = (1 + letter.hoverBoost * 0.07 + letter.clickPulse * 0.1) * portalRingExpand;
        letter.mesh.scale.setScalar((0.72 + 0.28 * entryProgress) * scaleBoost);

        const mat = letter.mesh.material as THREE.MeshStandardMaterial;
        if (letter.isAccent) {
          mat.emissiveIntensity = 0.88 + Math.sin(elapsed * 2.2) * 0.06 + letter.hoverBoost * 0.14;
        } else {
          mat.emissive.copy(letter.hoverBoost > 0.05 || letter.clickPulse > 0.05 ? highlight : idle);
          mat.emissiveIntensity = 0.32 + letter.hoverBoost * 0.55 + letter.clickPulse * 0.8;
        }
      }

      rig.particles.rotation.y = elapsed * 0.025 + s * 0.35;
      rig.particles.position.z = warpPhase * 4.5;

      renderer.render(scene, camera);
      if (allEntered && !entranceFinished && diveStartTime === null) {
        entranceFinished = true;
        if (typeof window.requestIdleCallback === 'function') {
          const id = window.requestIdleCallback(onIntent);
          cancelIdle = () => window.cancelIdleCallback(id);
        } else {
          const id = window.setTimeout(onIntent, 0);
          cancelIdle = () => window.clearTimeout(id);
        }
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelIdle?.();
      enterRef.current = null;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      environment.dispose();
      rig.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, [onIntent, preview]);

  return (
    <div className={styles.heroPortalTrack} aria-label="Stinnzo World 3D portal">
      <div ref={portalOverlayRef} className={styles.heroPortalFixed}>
        <div ref={backdropRef} className={styles.heroBackdrop} aria-hidden="true" />
        <div ref={canvasHostRef} className={styles.heroCanvasHost}>
          {!webglReady && (
            <div className={styles.heroFallback} role="img" aria-label="STINNZO WORLD">
              <span>STINNZ<em>O</em></span>
              <strong>WORLD</strong>
            </div>
          )}
        </div>
        <div className={styles.mobilePortalAction}>
          <p>INTERACTIVE AUTOMOTIVE SHOWROOM</p>
          <button type="button" onPointerEnter={onIntent} onPointerDown={onIntent}
            onClick={() => { if (enterRef.current) enterRef.current(); else onCompleteRef.current(); }}>
            Enter showroom ↓
          </button>
        </div>
      </div>
    </div>
  );
}
