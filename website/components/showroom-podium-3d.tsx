'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildStudioEnvironment } from './amphitheater-stage-3d';
import { createShowroomPodiumRig, PODIUM_SPECS } from './podium-models-3d';
import { loadCachedGlbClone } from '../lib/glb-cache';
import styles from '../app/landing.module.css';

function resolvePodiumIndex(obj: THREE.Object3D | null): number {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.ignoreHover) return -1;
    if (typeof curr.userData?.podiumIndex === 'number') {
      return curr.userData.podiumIndex;
    }
    curr = curr.parent;
  }
  return -1;
}

export default function ShowroomPodium3D({ active = true }: { active?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const hoverPillRef = useRef<HTMLDivElement>(null);
  const isInViewRef = useRef(true);
  const activePropRef = useRef(active);
  const hoveredIdxRef = useRef(-1);
  const scheduleResumeRef = useRef<(() => void) | null>(null);

  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);

  useEffect(() => {
    activePropRef.current = active;
    if (active) {
      scheduleResumeRef.current?.();
    } else {
      document.body.style.cursor = 'auto';
      hoveredIdxRef.current = -1;
      setHoveredProductId(null);
    }
  }, [active]);

  useEffect(() => {
    document.body.style.cursor = hoveredProductId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredProductId]);

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#111214');
    scene.fog = new THREE.Fog('#111214', 18, 34);

    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);

    // Studio IBL with overhead softbox lightformers so dark metal & glass products shine clearly
    const environment = buildStudioEnvironment(renderer);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.78;

    // Balanced architectural showroom lighting rig
    const ambient = new THREE.AmbientLight('#e2e8f0', 0.2);
    const hemi = new THREE.HemisphereLight('#475569', '#111318', 0.34);
    const frontSculpt = new THREE.DirectionalLight('#f8fafc', 0.62);
    frontSculpt.position.set(0, 3.6, 11.0);
    scene.add(ambient, hemi, frontSculpt);

    // Wide soft warm-white overhead wash across concrete floor & curved amphitheater step risers
    const stageWash = new THREE.SpotLight('#fff5e4', 52, 26, 0.92, 1.0, 1.12);
    stageWash.position.set(0, 6.8, 6.6);
    stageWash.target.position.set(0, -1.5, -1.6);
    scene.add(stageWash, stageWash.target);

    const addTierSpot = (
      x: number,
      y: number,
      z: number,
      tx: number,
      ty: number,
      tz: number,
      intensity: number,
      angle = 0.32
    ) => {
      const spot = new THREE.SpotLight('#f8fafc', intensity, 22, angle, 0.85, 1.2);
      spot.position.set(x, y, z);
      spot.target.position.set(tx, ty, tz);
      scene.add(spot, spot.target);
    };

    // Dedicated narrow-cone overhead SpotLights aimed directly onto each product
    addTierSpot(-3.6, 5.1, 3.8, -3.55, -1.0, 1.45, 108, 0.3);
    addTierSpot(0, 5.2, 4.4, 0, -1.15, 2.35, 118, 0.28);
    addTierSpot(3.6, 5.1, 3.8, 3.55, -1.0, 1.45, 132, 0.3);

    // Midground product SpotLights (make center Stealth Wedge Cam & flanking units stand out cleanly)
    addTierSpot(0, 5.2, -0.3, 0, -0.1, -2.9, 145, 0.32);
    addTierSpot(-2.8, 5.0, -1.2, -2.65, 0.38, -3.55, 110, 0.3);
    addTierSpot(2.8, 5.0, -1.2, 2.65, 0.38, -3.55, 110, 0.3);

    // Background outer tier product SpotLights (Carbon Acoustics & Bi-LED Projector Pod)
    addTierSpot(-5.5, 5.1, -1.9, -5.35, 1.05, -4.25, 128, 0.3);
    addTierSpot(5.5, 5.1, -1.9, 5.35, 1.05, -4.25, 128, 0.3);

    // Elevated soft lime uplights pulled high & deep behind the curved slat wings (zero floor orb reflections)
    const wingLimeL = new THREE.PointLight('#9be02e', 1.25, 11, 2);
    wingLimeL.position.set(-7.9, 0.65, -4.35);
    const wingLimeR = new THREE.PointLight('#9be02e', 1.25, 11, 2);
    wingLimeR.position.set(7.9, 0.65, -4.35);
    scene.add(wingLimeL, wingLimeR);

    const rig = createShowroomPodiumRig();
    scene.add(rig.root);

    // Lightweight EffectComposer + razor-subtle selective bloom + ACES OutputPass
    const initW = host.clientWidth || window.innerWidth;
    const initH = host.clientHeight || window.innerHeight;
    const msaaTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(initW * pixelRatio)),
      Math.max(1, Math.floor(initH * pixelRatio)),
      {
        type: THREE.HalfFloatType,
        samples: renderer.capabilities.isWebGL2 ? 4 : 0,
      }
    );
    const composer = new EffectComposer(renderer, msaaTarget);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.09, 0.22, 1.22);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    let disposed = false;
    let viewportW = initW;
    let viewportH = initH;

    const resize = () => {
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      viewportW = width;
      viewportH = height;
      renderer.setSize(width, height, false);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      bloomPass.resolution.set(width, height);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const targetParallax = { x: 0, y: 0 };
    const currentParallax = { x: 0, y: 0 };
    let pointerDirty = false;

    const tmpTargetPos = new THREE.Vector3();
    const tmpLabelPos = new THREE.Vector3();

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetParallax.x = pointerNdc.x * 0.45;
      targetParallax.y = pointerNdc.y * 0.22;
      pointerDirty = true;
    };

    const onPointerLeave = () => {
      pointerDirty = false;
      pointerNdc.set(99, 99);
      targetParallax.x = 0;
      targetParallax.y = 0;
      if (hoveredIdxRef.current !== -1) {
        hoveredIdxRef.current = -1;
        setHoveredProductId(null);
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerleave', onPointerLeave);

    let entryProgress = 0;
    let rafId = 0;
    const startTime = performance.now();
    let lastNow = startTime;

    const renderFrame = (now: number) => {
      const dt = Math.min(Math.max((now - lastNow) * 0.001, 0.001), 0.05);
      lastNow = now;
      const elapsed = (now - startTime) * 0.001;

      if (entryProgress < 1) {
        entryProgress = Math.min(1, entryProgress + dt * 1.65);
      }

      const parallaxAlpha = 1 - Math.exp(-5.2 * dt);
      currentParallax.x += (targetParallax.x - currentParallax.x) * parallaxAlpha;
      currentParallax.y += (targetParallax.y - currentParallax.y) * parallaxAlpha;

      // Wide elevated hero framing of the full amphitheater arc + centered STINNZO wall logo
      const responsivePullback =
        camera.aspect < 1.55 ? 10.65 * Math.pow(1.55 / Math.max(camera.aspect, 0.62), 0.56) : 10.65;

      camera.position.x = currentParallax.x * 0.68;
      camera.position.y = 1.54 + currentParallax.y * 0.34;
      camera.position.z = responsivePullback;
      camera.lookAt(0, 0.16, -1.6);
      camera.updateMatrixWorld();

      if (pointerDirty && activePropRef.current) {
        pointerDirty = false;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(rig.hitTargets, true);
        // Pick strictly the closest non-ignored hit (prevents triggering background products)
        let nextIdx = -1;
        for (const hit of hits) {
          const resolved = resolvePodiumIndex(hit.object);
          if (resolved >= 0) {
            nextIdx = resolved;
            break;
          }
        }
        if (nextIdx !== hoveredIdxRef.current) {
          hoveredIdxRef.current = nextIdx;
          setHoveredProductId(nextIdx >= 0 ? PODIUM_SPECS[nextIdx].id : null);
        }
      }

      const posAlpha = 1 - Math.exp(-7.2 * dt);
      const yawAlpha = 1 - Math.exp(-9.0 * dt);
      const hoverAlpha = 1 - Math.exp(-9.2 * dt);

      rig.assemblies.forEach((item, idx) => {
        const isHovered = hoveredIdxRef.current === idx;
        item.hoverAmount += ((isHovered ? 1 : 0) - item.hoverAmount) * hoverAlpha;

        const delayFactor = idx * 0.06;
        const localReveal = Math.max(0, Math.min(1, (entryProgress - delayFactor) / (1 - delayFactor)));
        const easeReveal = 1 - Math.pow(1 - localReveal, 3);
        const riseOffset = (1 - easeReveal) * -2.6;

        tmpTargetPos.set(
          item.spec.homePos.x,
          item.spec.homePos.y + riseOffset + item.hoverAmount * 0.09,
          item.spec.homePos.z
        );

        item.root.position.lerp(tmpTargetPos, posAlpha);

        const targetScale = 1 + item.hoverAmount * 0.04;
        const nextScale = THREE.MathUtils.lerp(item.root.scale.x, targetScale, posAlpha);
        item.root.scale.setScalar(nextScale);

        item.modelGroup.rotation.y = THREE.MathUtils.lerp(item.modelGroup.rotation.y, item.spec.homeYaw, yawAlpha);
        item.turntable.rotation.x = THREE.MathUtils.lerp(item.turntable.rotation.x, 0, yawAlpha);
        item.turntable.rotation.y = Math.sin(elapsed * 0.55 + item.spinOffset) * 0.35 + elapsed * 0.22;

        const haloMat = item.haloMesh.material as THREE.MeshStandardMaterial;
        const baseGlow = item.spec.tier === 'fg' ? 0.64 : 0.88;
        haloMat.emissiveIntensity = baseGlow + item.hoverAmount * 0.24;
      });

      // Position single hover pill directly above whichever product is hovered
      const pillWrap = hoverPillRef.current;
      const activeIdx = hoveredIdxRef.current;
      if (pillWrap && activeIdx >= 0 && activePropRef.current) {
        const item = rig.assemblies[activeIdx];
        tmpLabelPos.copy(item.root.position).add(item.spec.labelOffset);
        tmpLabelPos.project(camera);
        const marginX = Math.min(92, viewportW * 0.18);
        const sx = THREE.MathUtils.clamp((tmpLabelPos.x * 0.5 + 0.5) * viewportW, marginX, viewportW - marginX);
        const sy = THREE.MathUtils.clamp((-tmpLabelPos.y * 0.5 + 0.5) * viewportH, 34, viewportH - 34);
        pillWrap.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }

      composer.render();
    };

    const scheduleLoop = () => {
      if (disposed || rafId !== 0) return;
      if (!isInViewRef.current || !activePropRef.current) return;
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || !isInViewRef.current || !activePropRef.current) return;
      renderFrame(now);
      rafId = requestAnimationFrame(tick);
    };

    scheduleResumeRef.current = scheduleLoop;

    // Load stinnzo-x80.glb onto the front-left foreground pedestal grounded flush at y = 0.025
    const x80Assembly = rig.assemblies.find((item) => item.spec.id === 'x80');
    const x80Index = rig.assemblies.findIndex((item) => item.spec.id === 'x80');
    if (x80Assembly) {
      loadCachedGlbClone('/models/stinnzo-x80.glb', maxAnisotropy)
        .then((model) => {
          if (disposed) return;

          model.rotation.set(Math.PI / 2, 0, 0);
          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          if (size.x > 0) {
            model.scale.setScalar(2.48 / size.x);
            model.updateMatrixWorld(true);
            bounds.setFromObject(model);
            const center = bounds.getCenter(new THREE.Vector3());
            model.position.set(-center.x, 0.025 - bounds.min.y, -center.z);
            model.traverse((child) => {
              child.userData.podiumIndex = x80Index;
            });

            x80Assembly.modelGroup.clear();
            x80Assembly.modelGroup.position.set(0, 0, 0);
            x80Assembly.modelGroup.add(model);
            renderFrame(performance.now());
          }
        })
        .catch((error: unknown) => {
          if (!disposed) {
            console.error('Could not load stinnzo-x80.glb.', error);
          }
        });
    }

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || entry.boundingClientRect.height === 0) return;
        isInViewRef.current = entry.isIntersecting;
        if (entry.isIntersecting) scheduleLoop();
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(section);

    renderFrame(performance.now());
    scheduleLoop();

    return () => {
      disposed = true;
      scheduleResumeRef.current = null;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      bloomPass.dispose();
      composer.dispose();
      msaaTarget.dispose();
      environment.dispose();
      rig.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, []);

  const hoveredSpec = hoveredProductId ? PODIUM_SPECS.find((item) => item.id === hoveredProductId) ?? null : null;

  return (
    <section
      ref={sectionRef}
      id="showroom-3d"
      className={styles.podiumSection}
      aria-label="Interactive 3D Stinnzo hardware podium showcase"
    >
      <div ref={canvasHostRef} className={styles.podiumCanvasHost} />

      <div className={styles.podiumLabelsLayer} aria-live="polite">
        <div
          ref={hoverPillRef}
          className={
            hoveredSpec && active
              ? `${styles.podiumHoverAnchor} ${styles.podiumHoverAnchorVisible}`
              : styles.podiumHoverAnchor
          }
        >
          {hoveredSpec && (
            <div className={styles.podiumHoverPill}>
              <span className={styles.podiumHoverDot} aria-hidden="true" />
              <span>{hoveredSpec.shortLabel}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
