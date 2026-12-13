'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useScroll } from 'motion/react';
import { createStinnzoWordmarkRig } from './stinnzo-wordmark-3d';
import styles from '../app/landing.module.css';

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

type Hero3DStageProps = {
  onPortalComplete: () => void;
};

export default function Hero3DStage({ onPortalComplete }: Hero3DStageProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const portalOverlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onPortalComplete);
  onCompleteRef.current = onPortalComplete;

  const [webglReady, setWebglReady] = useState(true);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  useEffect(() => {
    const unsubscribe = scrollYProgress.on('change', (latest) => {
      scrollProgressRef.current = latest;
      if (latest >= 0.97 && !completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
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

    const resize = () => {
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const targetTilt = { x: 0, y: 0 };
    const currentTilt = { x: 0, y: 0 };
    const dragOffset = { x: 0, y: 0 };
    let dragStart: { id: number; x: number; y: number; baseX: number; baseY: number } | null = null;
    let hoveredIndex = -1;
    let hasPointerInside = false;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      targetTilt.y = pointerNdc.x * 0.22;
      targetTilt.x = -pointerNdc.y * 0.12;
      hasPointerInside = true;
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
      const hits = raycaster.intersectObjects(
        rig.letters.map((l) => l.mesh),
        false
      );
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
      hasPointerInside = false;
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

    const startTime = performance.now();
    let rafId = 0;
    let smoothedScroll = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const elapsed = (now - startTime) * 0.001;

      const rawScroll = scrollProgressRef.current;
      smoothedScroll += (rawScroll - smoothedScroll) * 0.14;
      const s = clamp01(smoothedScroll);

      if (!dragStart) {
        dragOffset.x *= 0.94;
        dragOffset.y *= 0.94;
      }
      currentTilt.x += (targetTilt.x - currentTilt.x) * 0.08;
      currentTilt.y += (targetTilt.y - currentTilt.y) * 0.08;

      const baseCamZ = camera.aspect < 1 ? 11.2 / Math.max(camera.aspect, 0.48) : 10.2;
      const splitPhase = easeOutCubic(clamp01(s / 0.45));
      const warpPhase = Math.pow(clamp01((s - 0.32) / 0.68), 1.45);

      const portalX = rig.portalCenter.x;
      const portalY = rig.portalCenter.y;

      camera.position.x = THREE.MathUtils.lerp(0, portalX, warpPhase) + currentTilt.y * 0.65 * (1 - warpPhase);
      camera.position.y = THREE.MathUtils.lerp(0, portalY, warpPhase) - currentTilt.x * 0.4 * (1 - warpPhase);
      camera.position.z =
        THREE.MathUtils.lerp(baseCamZ, baseCamZ * 0.56, splitPhase) - warpPhase * (baseCamZ * 0.54);
      camera.lookAt(
        THREE.MathUtils.lerp(0, portalX, warpPhase * 0.95),
        THREE.MathUtils.lerp(0, portalY, warpPhase * 0.95),
        0
      );

      // Fade the dark backdrop inside/around the O portal so the 3D podium showcase emerges through it.
      const backdropOpacity = 1 - clamp01((s - 0.38) / 0.42);
      const overlayOpacity = 1 - clamp01((s - 0.72) / 0.25);
      if (backdropRef.current) {
        backdropRef.current.style.opacity = String(backdropOpacity);
      }
      if (portalOverlayRef.current) {
        portalOverlayRef.current.style.opacity = String(overlayOpacity);
      }

      sweepLight.position.x = Math.sin(elapsed * 0.7) * 5.2;
      sweepLight.position.y = Math.cos(elapsed * 0.5) * 1.4 + 0.4;

      if (hasPointerInside && !dragStart) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(
          rig.letters.map((l) => l.mesh),
          false
        );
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

      for (const letter of rig.letters) {
        const delay = letter.index * 0.045;
        const entryRaw = clamp01((elapsed - delay) / 1.05);
        const entryProgress = easeOutCubic(entryRaw);
        const remaining = 1 - entryProgress;

        letter.hoverBoost += ((hoveredIndex === letter.index ? 1 : 0) - letter.hoverBoost) * 0.16;
        letter.clickPulse *= 0.9;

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

        // Expand the lime O ring huge as the camera flies straight through its center.
        const portalRingExpand = letter.isAccent ? 1 + Math.pow(warpPhase, 1.3) * 8.5 : 1;
        const scaleBoost = (1 + letter.hoverBoost * 0.07 + letter.clickPulse * 0.1) * portalRingExpand;
        letter.mesh.scale.setScalar((0.72 + 0.28 * entryProgress) * scaleBoost);

        const mat = letter.mesh.material as THREE.MeshStandardMaterial;
        if (letter.isAccent) {
          mat.emissiveIntensity =
            0.88 + Math.sin(elapsed * 2.2) * 0.06 + letter.hoverBoost * 0.14;
        } else {
          mat.emissive.set(letter.hoverBoost > 0.05 || letter.clickPulse > 0.05 ? '#B7D800' : '#14141C');
          mat.emissiveIntensity = 0.32 + letter.hoverBoost * 0.55 + letter.clickPulse * 0.8;
        }
      }

      rig.rings.forEach((ring, i) => {
        const speed = (i + 1) * 0.32;
        ring.rotation.z = elapsed * speed * (i % 2 === 0 ? 1 : -1);
        ring.rotation.x += 0.0025 * (i + 1) + splitPhase * 0.004;
        const ringScale = 1 + splitPhase * (0.3 + i * 0.15) + Math.pow(warpPhase, 1.2) * (5.2 + i * 1.4);
        ring.scale.setScalar(ringScale);
      });

      rig.particles.rotation.y = elapsed * 0.025 + s * 0.35;
      rig.particles.position.z = warpPhase * 4.5;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      environment.dispose();
      rig.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, []);

  return (
    <div ref={trackRef} className={styles.heroPortalTrack} aria-label="Stinnzo World 3D portal">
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
      </div>
    </div>
  );
}
