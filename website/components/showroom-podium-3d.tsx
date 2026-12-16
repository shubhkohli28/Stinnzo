'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createShowroomPodiumRig } from './podium-models-3d';
import { loadCachedGlbClone } from '../lib/glb-cache';
import styles from '../app/landing.module.css';

export default function ShowroomPodium3D({ active = true }: { active?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const isInViewRef = useRef(true);
  const activePropRef = useRef(active);
  const scheduleResumeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activePropRef.current = active;
    if (active) {
      scheduleResumeRef.current?.();
    }
  }, [active]);

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#0A0A0F', 0.036);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, 0.04);
    pmrem.dispose();
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.18;

    const hemi = new THREE.HemisphereLight('#F5F5F0', '#121510', 0.95);
    const key = new THREE.DirectionalLight('#FFFFFF', 2.85);
    key.position.set(3, 6, 7);
    const rimLeft = new THREE.DirectionalLight('#B7D800', 2.6);
    rimLeft.position.set(-7, 2, -2);
    const rimRight = new THREE.DirectionalLight('#B7D800', 2.2);
    rimRight.position.set(7, 2, -2);
    const centerSpot = new THREE.PointLight('#FFFFFF', 3.4, 14, 1.5);
    centerSpot.position.set(0, 2.2, 5.4);
    scene.add(hemi, key, rimLeft, rimRight, centerSpot);

    const rig = createShowroomPodiumRig();
    scene.add(rig.root);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    let disposed = false;

    const resize = () => {
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      renderer.setSize(width, height, false);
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
    let hoveredIdx = -1;

    // Reusable scratch vector avoids per-frame heap allocations.
    const tmpTargetPos = new THREE.Vector3();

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
      hoveredIdx = -1;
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

      const isNarrow = camera.aspect < 1;
      const baseCamZ = isNarrow ? 12.2 / Math.max(camera.aspect, 0.56) : 9.4;

      camera.position.x = currentParallax.x * 0.9;
      camera.position.y = 0.65 + currentParallax.y * 0.6;
      camera.position.z = baseCamZ;
      camera.lookAt(0, 0.2, 0);

      if (pointerDirty) {
        pointerDirty = false;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(rig.hitTargets, false);
        hoveredIdx = hits.length > 0 ? (hits[0].object.userData.podiumIndex as number) : -1;
      }

      rig.brandLogo.position.y = 2.82 + Math.sin(elapsed * 1.1) * 0.06;
      rig.brandLogo.scale.setScalar(1);

      rig.mistSprites.forEach((sprite, idx) => {
        sprite.position.x += Math.sin(elapsed * 0.35 + idx) * 0.002 * (dt * 60);
        const mat = sprite.material as THREE.SpriteMaterial;
        mat.opacity = 0.68;
      });

      const posAlpha = 1 - Math.exp(-7.2 * dt);
      const yawAlpha = 1 - Math.exp(-9.0 * dt);
      const hoverAlpha = 1 - Math.exp(-9.2 * dt);

      rig.assemblies.forEach((item, idx) => {
        const isHovered = hoveredIdx === idx;
        item.hoverAmount += ((isHovered ? 1 : 0) - item.hoverAmount) * hoverAlpha;

        const delayFactor = idx * 0.06;
        const localReveal = Math.max(0, Math.min(1, (entryProgress - delayFactor) / (1 - delayFactor)));
        const easeReveal = 1 - Math.pow(1 - localReveal, 3);
        const riseOffset = (1 - easeReveal) * -3.5;

        tmpTargetPos.set(
          item.spec.homePos.x,
          item.spec.homePos.y +
            riseOffset +
            item.hoverAmount * 0.2 +
            Math.sin(elapsed * 1.2 + item.spinOffset) * 0.06,
          item.spec.homePos.z + item.hoverAmount * 0.25
        );

        item.root.position.lerp(tmpTargetPos, posAlpha);

        const targetScale = 1 + item.hoverAmount * 0.05;
        const nextScale = THREE.MathUtils.lerp(item.root.scale.x, targetScale, posAlpha);
        item.root.scale.setScalar(nextScale);

        item.modelGroup.rotation.y = THREE.MathUtils.lerp(item.modelGroup.rotation.y, item.spec.homeYaw, yawAlpha);
        item.turntable.rotation.x = THREE.MathUtils.lerp(item.turntable.rotation.x, 0, yawAlpha);
        item.turntable.rotation.y = Math.sin(elapsed * 0.55 + item.spinOffset) * 0.35 + elapsed * 0.22;

        const haloMat = item.haloMesh.material as THREE.MeshBasicMaterial;
        haloMat.opacity = 0.68 + item.hoverAmount * 0.32;
      });

      renderer.render(scene, camera);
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

    loadCachedGlbClone('/models/asm-pbr-metallic-roughness.glb', maxAnisotropy)
      .then((model) => {
        if (disposed) return;

        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        if (size.x <= 0 || size.y <= 0 || size.z <= 0) return;

        for (const assembly of rig.assemblies) {
          const instance = model.clone(true);
          const uniformScale = (assembly.spec.podiumRadius * 2) / size.x;
          instance.scale.setScalar(uniformScale);
          instance.updateMatrixWorld(true);
          const instanceBounds = new THREE.Box3().setFromObject(instance);
          const center = instanceBounds.getCenter(new THREE.Vector3());
          instance.position.set(-center.x, -instanceBounds.max.y, -center.z);
          assembly.podiumGroup.clear();
          assembly.podiumGroup.add(instance);
        }
        renderFrame(performance.now());
      })
      .catch((error: unknown) => {
        if (!disposed) {
          console.error('Could not load the ASM GLB; keeping the procedural podium bases.', error);
        }
      });

    const x80Assembly = rig.assemblies.find((item) => item.spec.id === 'x80');
    if (x80Assembly) {
      loadCachedGlbClone('/models/stinnzo-x80.glb', maxAnisotropy)
        .then((model) => {
          if (disposed) return;

          model.rotation.set(Math.PI / 2, 0, 0);
          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          if (size.x > 0) {
            model.scale.setScalar(2.65 / size.x);
            model.updateMatrixWorld(true);
            bounds.setFromObject(model);
            const center = bounds.getCenter(new THREE.Vector3());
            model.position.set(-center.x, 0.04 - bounds.min.y, -center.z);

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
      environment.dispose();
      rig.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="showroom-3d"
      className={styles.podiumSection}
      aria-label="Interactive 3D Stinnzo hardware podium showcase"
    >
      <div className={styles.podiumAtmosphere} aria-hidden="true" />
      <div ref={canvasHostRef} className={styles.podiumCanvasHost} />
    </section>
  );
}
