'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildProduct } from '../app/products/product-model';
import { loadCachedGlbClone } from '../lib/glb-cache';
import styles from '../app/landing.module.css';

export type SpotlightProductId = 'x80' | 'diamond' | 'ts7';

export default function ProductsHero3D({ activeId }: { activeId: SpotlightProductId }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const controller = new AbortController();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = activeId === 'ts7' ? 1.12 : 1.24;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.25, 7.2);

    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, 0.04);
    pmrem.dispose();
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.2;

    const key = new THREE.DirectionalLight('#FFEED8', 2.6);
    key.position.set(-3, 3.5, 4.5);
    const rim = new THREE.DirectionalLight('#B7D800', 2.2);
    rim.position.set(4, 1, -3);
    scene.add(key, rim, new THREE.HemisphereLight('#FBFBF8', '#15161D', 0.9));

    const resize = () => {
      const w = host.clientWidth || 420;
      const h = host.clientHeight || 360;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      camera.position.z = camera.aspect < 1.1 ? 8.6 : 7.0;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    let model: THREE.Group | null = null;
    let ownsModelResources = false;
    let entryProgress = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let dragVel = 0;
    let dragStart: { id: number; x: number; y: number } | null = null;

    const onPointerDown = (e: PointerEvent) => {
      dragStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragStart || dragStart.id !== e.pointerId) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      dragVel = dx * 0.011;
      dragYaw += dragVel;
      dragPitch = THREE.MathUtils.clamp(dragPitch + dy * 0.006, -0.45, 0.45);
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragStart?.id === e.pointerId) dragStart = null;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    const start = performance.now();
    let lastNow = start;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(Math.max((now - lastNow) * 0.001, 0.001), 0.05);
      lastNow = now;
      const t = (now - start) * 0.001;

      if (!dragStart) {
        dragYaw += dragVel;
        dragVel *= Math.pow(0.92, dt * 60);
        dragPitch *= Math.pow(0.96, dt * 60);
      }

      if (model) {
        entryProgress = Math.min(1, entryProgress + dt * 2.4);
        const ease = 1 - Math.pow(1 - entryProgress, 3);
        model.scale.setScalar(0.84 + 0.16 * ease);
        model.position.y = Math.sin(t * 1.4) * 0.06 + (1 - ease) * -0.4;
        model.rotation.y = Math.sin(t * 0.55) * 0.36 + dragYaw + (1 - ease) * -0.6;
        model.rotation.x = 0.08 + dragPitch;
      }

      renderer.render(scene, camera);
    };

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    if (activeId === 'x80') {
      loadCachedGlbClone('/models/stinnzo-x80.glb', maxAnisotropy)
        .then((glb) => {
          if (controller.signal.aborted) return;
          glb.rotation.set(Math.PI / 2, 0, 0);
          glb.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(glb);
          const size = bounds.getSize(new THREE.Vector3());
          if (size.x > 0) {
            glb.scale.setScalar(3.35 / size.x);
            glb.updateMatrixWorld(true);
            bounds.setFromObject(glb);
            const center = bounds.getCenter(new THREE.Vector3());
            glb.position.set(-center.x, -center.y, -center.z);
          }
          const holder = new THREE.Group();
          holder.add(glb);
          model = holder;
          ownsModelResources = false;
          scene.add(model);
        })
        .catch(() => {
          // Leave stage clear if GLB fails to load.
        });
    } else {
      buildProduct(activeId, renderer)
        .then((built) => {
          if (controller.signal.aborted) return;
          model = built;
          ownsModelResources = true;
          scene.add(model);
        })
        .catch(() => {
          // Leave stage clear if texture fails.
        });
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      controller.abort();
      cancelAnimationFrame(rafId);
      observer.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (model && ownsModelResources) {
        const resources = new Set<{ dispose: () => void }>();
        model.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          resources.add(mesh.geometry);
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            resources.add(mat);
            const std = mat as THREE.MeshStandardMaterial;
            if (std.map) resources.add(std.map);
          }
        });
        for (const res of resources) res.dispose();
      }
      environment.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, [activeId]);

  return <div ref={hostRef} className={styles.productsHeroCanvas} aria-label="Interactive 3D product stage" />;
}
