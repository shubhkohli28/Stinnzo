'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildProduct } from '../app/products/product-model';
import { loadCachedGlbClone } from '../lib/glb-cache';
import styles from './products-archive.module.css';

export type SpotlightProductId = 'x80' | 'diamond' | 'ts7';

function makeRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.background = 'transparent';
    renderer.domElement.style.touchAction = 'pan-y';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.72, 7.0);
    const lookTarget = new THREE.Vector3(0, 0.02, 0);
    camera.lookAt(lookTarget);

    let rafId = 0;
    let inView = true;
    function requestRender() {
      if (inView && !rafId && !controller.signal.aborted) rafId = requestAnimationFrame(animate);
    }
    const resize = () => {
      const w = host.clientWidth || 420;
      const h = host.clientHeight || 360;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      const targetDist = camera.aspect < 1.1 ? 8.4 : 7.0;
      camera.position.set(0, 0.72, targetDist);
      camera.lookAt(lookTarget);
      camera.updateProjectionMatrix();
      requestRender();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    // Subtle dark-studio IBL for crisp metallic & glass reflections
    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, 0.04);
    pmrem.dispose();
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.56;

    // Clean showroom spotlighting without scene background or blowout
    const ambient = new THREE.AmbientLight('#e2e8f0', 0.42);
    const hemi = new THREE.HemisphereLight('#cbd5e1', '#111318', 0.45);
    const key = new THREE.SpotLight('#f8fafc', 26, 20, 0.52, 0.88, 1.2);
    key.position.set(-2.4, 5.2, 4.8);
    key.target.position.set(0, 0, 0);
    const coolRim = new THREE.DirectionalLight('#dbeafe', 0.85);
    coolRim.position.set(3.2, 2.2, -3.5);
    scene.add(ambient, hemi, key, key.target, coolRim);

    // Single circular pedestal + soft contact shadow + brushed silver rim ring
    const PEDESTAL_TOP_Y = -0.88;
    const pedestalGroup = new THREE.Group();

    const pedestalGeo = new THREE.CylinderGeometry(1.88, 1.94, 0.16, 64);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#171a1f',
      metalness: 0.74,
      roughness: 0.36,
    });
    const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestalMesh.position.y = PEDESTAL_TOP_Y - 0.08;

    const shadowTex = makeRadialShadowTexture();
    const contactShadowGeo = new THREE.CircleGeometry(1.42, 48);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadowMesh.rotation.x = -Math.PI / 2;
    contactShadowMesh.position.y = PEDESTAL_TOP_Y + 0.002;

    const ledRingGeo = new THREE.RingGeometry(1.76, 1.82, 64);
    const ledRingMat = new THREE.MeshStandardMaterial({
      color: '#b8bec6',
      emissive: '#b8bec6',
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.55,
      toneMapped: true,
      side: THREE.DoubleSide,
    });
    const ledRingMesh = new THREE.Mesh(ledRingGeo, ledRingMat);
    ledRingMesh.rotation.x = -Math.PI / 2;
    ledRingMesh.position.y = PEDESTAL_TOP_Y + 0.003;

    pedestalGroup.add(pedestalMesh, contactShadowMesh, ledRingMesh);
    scene.add(pedestalGroup);

    const turntable = new THREE.Group();
    scene.add(turntable);

    let activeModel: THREE.Group | null = null;
    let ownsActiveResources = false;
    let entryProgress = 0;

    // Only the product rotates when dragged; camera and pedestal plate stay fixed.
    let targetYaw = 0;
    let currentYaw = 0;
    let dragging = false;
    let lastPointerX = 0;
    const dom = renderer.domElement;
    dom.style.cursor = 'grab';

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      lastPointerX = e.clientX;
      dom.style.cursor = 'grabbing';
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't supported.
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      targetYaw += dx * 0.011;
      requestRender();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      dom.style.cursor = 'grab';
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors.
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    let lastNow = performance.now();
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        lastNow = performance.now();
        requestRender();
      }
    });
    visibility.observe(host);
    dom.addEventListener('webglcontextrestored', requestRender);

    function animate(now: number) {
      rafId = 0;
      if (!inView) return;
      const dt = Math.min(Math.max((now - lastNow) * 0.001, 0.001), 0.05);
      lastNow = now;

      let needsNext = false;
      if (activeModel) {
        if (entryProgress < 1) {
          entryProgress = Math.min(1, entryProgress + dt * 2.4);
          needsNext = true;
        }
        const ease = 1 - Math.pow(1 - entryProgress, 3);
        turntable.scale.setScalar(0.88 + 0.12 * ease);
        turntable.position.y = (1 - ease) * -0.18;
      }

      const yawAlpha = 1 - Math.exp(-12 * dt);
      currentYaw = THREE.MathUtils.lerp(currentYaw, targetYaw, yawAlpha);
      if (Math.abs(targetYaw - currentYaw) > 0.0004) {
        needsNext = true;
      } else {
        currentYaw = targetYaw;
      }
      turntable.rotation.y = currentYaw;

      renderer.render(scene, camera);
      if (entryProgress === 1 && !dom.dataset.model) {
        dom.dataset.model = activeId;
      }
      if (needsNext) requestRender();
    }

    const loadActiveModel = async () => {
      let model: THREE.Group;
      let ownsResources = false;

      if (activeId === 'x80') {
        const glb = await loadCachedGlbClone('/models/stinnzo-x80.glb', 4);
        const holder = new THREE.Group();
        holder.add(glb);
        model = holder;
        ownsResources = false;
      } else {
        model = await buildProduct(activeId, renderer);
        ownsResources = true;
      }

      if (controller.signal.aborted) return;

      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const maxSpan = Math.max(size.x, size.y * 1.18, 0.001);
      const uniformScale = 3.05 / maxSpan;
      model.scale.multiplyScalar(uniformScale);
      model.updateMatrixWorld(true);

      const fitted = new THREE.Box3().setFromObject(model);
      const center = fitted.getCenter(new THREE.Vector3());
      model.position.set(-center.x, PEDESTAL_TOP_Y + 0.01 - fitted.min.y, -center.z);

      activeModel = model;
      ownsActiveResources = ownsResources;
      turntable.add(model);
      requestRender();
    };

    loadActiveModel().catch(() => {
      // Leave pedestal clear if model fails to load.
    });

    return () => {
      controller.abort();
      cancelAnimationFrame(rafId);
      observer.disconnect();
      visibility.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('webglcontextrestored', requestRender);

      if (activeModel && ownsActiveResources) {
        const resources = new Set<{ dispose: () => void }>();
        activeModel.traverse((obj) => {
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

      pedestalGeo.dispose();
      pedestalMat.dispose();
      shadowTex.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      ledRingGeo.dispose();
      ledRingMat.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [activeId]);

  return <div ref={hostRef} className={styles.productsHeroCanvas} aria-label="Interactive 3D product stage" />;
}
