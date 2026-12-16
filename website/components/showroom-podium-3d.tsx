'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AnimatePresence, motion } from 'motion/react';
import { createShowroomPodiumRig, PODIUM_SPECS, type PodiumModelSpec } from './podium-models-3d';
import styles from '../app/landing.module.css';

function disposeLoadedModel(model: THREE.Object3D) {
  const resources = new Set<{ dispose: () => void }>();
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    resources.add(object.geometry);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) resources.add(value);
      }
    }
  });
  for (const resource of resources) resource.dispose();
}

function tunePbrTextures(model: THREE.Object3D, maxAnisotropy: number) {
  model.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      mat.envMapIntensity = 1.25;
      for (const tex of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
        if (tex) tex.anisotropy = maxAnisotropy;
      }
      mat.needsUpdate = true;
    }
  });
}

export default function ShowroomPodium3D() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<string | null>(null);
  const selectedSinceRef = useRef<number>(0);
  const isInViewRef = useRef(true);
  const hasEnteredViewRef = useRef(true);
  const [selectedModel, setSelectedModel] = useState<PodiumModelSpec | null>(null);
  const [hoveredModel, setHoveredModel] = useState<PodiumModelSpec | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedModel?.id ?? null;
    selectedSinceRef.current = performance.now();
  }, [selectedModel]);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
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

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    let disposed = false;
    let loadedPodiumModel: THREE.Group | null = null;
    let loadedAndroidModel: THREE.Group | null = null;

    // Load ASM PBR podiums uniformly so the top bevel & PBR maps stay crisp and sit flush at y=0.
    new GLTFLoader()
      .loadAsync('/models/asm-pbr-metallic-roughness.glb')
      .then(({ scene: model }) => {
        if (disposed) {
          disposeLoadedModel(model);
          return;
        }

        tunePbrTextures(model, maxAnisotropy);
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        if (size.x <= 0 || size.y <= 0 || size.z <= 0) {
          disposeLoadedModel(model);
          throw new Error('The ASM GLB has invalid model bounds.');
        }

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
        loadedPodiumModel = model;
      })
      .catch((error: unknown) => {
        if (!disposed) {
          console.error('Could not load the ASM GLB; keeping the procedural podium bases.', error);
        }
      });

    // Load pure stinnzo-x80.glb from file with zero extra overlay meshes.
    const x80Assembly = rig.assemblies.find((item) => item.spec.id === 'x80');
    if (x80Assembly) {
      new GLTFLoader()
        .loadAsync('/models/stinnzo-x80.glb')
        .then(({ scene: model }) => {
          if (disposed) {
            disposeLoadedModel(model);
            return;
          }

          tunePbrTextures(model, maxAnisotropy);
          model.rotation.set(Math.PI / 2, 0, 0);
          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          if (size.x <= 0 || size.y <= 0 || size.z <= 0) {
            disposeLoadedModel(model);
            throw new Error('The Android GLB has invalid model bounds.');
          }

          model.scale.setScalar(2.65 / size.x);
          model.updateMatrixWorld(true);
          bounds.setFromObject(model);
          const center = bounds.getCenter(new THREE.Vector3());
          model.position.set(-center.x, 0.04 - bounds.min.y, -center.z);

          x80Assembly.modelGroup.clear();
          x80Assembly.modelGroup.position.set(0, 0, 0);
          x80Assembly.modelGroup.add(model);
          loadedAndroidModel = model;
        })
        .catch((error: unknown) => {
          if (!disposed) {
            console.error('Could not load the podium Android GLB; keeping the procedural X80 model.', error);
          }
        });
    }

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
    let dragSpin = 0;
    let dragPitch = 0;
    let dragVelocity = 0;
    let pointerDown: { id: number; x: number; y: number; moved: boolean } | null = null;
    let hasPointer = false;
    let hoveredIdx = -1;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      targetParallax.x = pointerNdc.x * 0.45;
      targetParallax.y = pointerNdc.y * 0.22;
      hasPointer = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      pointerDown = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      if (pointerDown && pointerDown.id === e.pointerId) {
        const dx = e.clientX - pointerDown.x;
        const dy = e.clientY - pointerDown.y;
        if (Math.hypot(dx, dy) > 6) pointerDown.moved = true;
        if (selectedIdRef.current) {
          dragVelocity = dx * 0.012;
          dragSpin += dragVelocity;
          dragPitch = THREE.MathUtils.clamp(dragPitch + dy * 0.005, -0.35, 0.35);
          pointerDown.x = e.clientX;
          pointerDown.y = e.clientY;
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDown || pointerDown.id !== e.pointerId) return;
      const wasClick = !pointerDown.moved;
      pointerDown = null;
      if (!wasClick) return;

      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(rig.hitTargets, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.podiumIndex as number;
        const spec = PODIUM_SPECS[idx];
        dragSpin = 0;
        dragPitch = 0;
        dragVelocity = 0;
        setSelectedModel((prev) => (prev?.id === spec.id ? null : spec));
      } else if (selectedIdRef.current) {
        setSelectedModel(null);
      }
    };

    const onPointerLeave = () => {
      hasPointer = false;
      pointerNdc.set(99, 99);
      targetParallax.x = 0;
      targetParallax.y = 0;
      hoveredIdx = -1;
      setHoveredModel(null);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);

    let entryProgress = 0;
    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isInViewRef.current) return;
      const elapsed = (now - startTime) * 0.001;

      if (hasEnteredViewRef.current && entryProgress < 1) {
        entryProgress = Math.min(1, entryProgress + 0.028);
      }

      currentParallax.x += (targetParallax.x - currentParallax.x) * 0.07;
      currentParallax.y += (targetParallax.y - currentParallax.y) * 0.07;

      if (!pointerDown) {
        dragSpin += dragVelocity;
        dragVelocity *= 0.92;
        dragPitch *= 0.96;
      }

      const activeId = selectedIdRef.current;
      const isNarrow = camera.aspect < 1;
      const baseCamZ = isNarrow ? 12.2 / Math.max(camera.aspect, 0.56) : 9.4;

      camera.position.x = currentParallax.x * (activeId ? 0.35 : 0.9);
      camera.position.y = 0.65 + currentParallax.y * (activeId ? 0.25 : 0.6);
      camera.position.z = baseCamZ;
      camera.lookAt(0, 0.2, 0);

      if (hasPointer && !pointerDown) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(rig.hitTargets, false);
        const nextIdx = hits.length > 0 ? (hits[0].object.userData.podiumIndex as number) : -1;
        if (nextIdx !== hoveredIdx) {
          hoveredIdx = nextIdx;
          setHoveredModel(hoveredIdx >= 0 ? PODIUM_SPECS[hoveredIdx] : null);
        }
      }

      rig.brandLogo.position.y = 2.82 + Math.sin(elapsed * 1.1) * 0.06 - (activeId ? 0.25 : 0);
      rig.brandLogo.scale.setScalar(activeId ? 0.85 : 1);

      rig.mistSprites.forEach((sprite, idx) => {
        sprite.position.x += Math.sin(elapsed * 0.35 + idx) * 0.002;
        const mat = sprite.material as THREE.SpriteMaterial;
        mat.opacity = activeId ? 0.36 : 0.68;
      });

      rig.assemblies.forEach((item, idx) => {
        const isSelected = activeId === item.spec.id;
        const isDimmed = Boolean(activeId && !isSelected);
        const isHovered = hoveredIdx === idx;

        item.hoverAmount += ((isHovered ? 1 : 0) - item.hoverAmount) * 0.14;

        const delayFactor = idx * 0.06;
        const localReveal = Math.max(0, Math.min(1, (entryProgress - delayFactor) / (1 - delayFactor)));
        const easeReveal = 1 - Math.pow(1 - localReveal, 3);
        const riseOffset = (1 - easeReveal) * -3.5;

        const targetPos = isSelected
          ? new THREE.Vector3(0, 0.08, isNarrow ? 3.2 : 4.25)
          : new THREE.Vector3(
              item.spec.homePos.x * (isDimmed ? 1.18 : 1),
              item.spec.homePos.y +
                riseOffset +
                (isDimmed ? -0.65 : 0) +
                item.hoverAmount * 0.24 +
                Math.sin(elapsed * 1.2 + item.spinOffset) * 0.06,
              item.spec.homePos.z + (isDimmed ? -2.2 : 0) + item.hoverAmount * 0.35
            );

        item.root.position.lerp(targetPos, 0.11);

        const targetScale = isSelected ? (isNarrow ? 1.05 : 1.32) : isDimmed ? 0.72 : 1 + item.hoverAmount * 0.07;
        const nextScale = THREE.MathUtils.lerp(item.root.scale.x, targetScale, 0.11);
        item.root.scale.setScalar(nextScale);

        const targetModelYaw = isSelected ? 0 : item.spec.homeYaw;
        item.modelGroup.rotation.y = THREE.MathUtils.lerp(item.modelGroup.rotation.y, targetModelYaw, 0.14);

        if (isSelected) {
          item.turntable.rotation.x = THREE.MathUtils.lerp(item.turntable.rotation.x, dragPitch, 0.14);
          const selectedElapsed = Math.max(0, (now - selectedSinceRef.current) * 0.001);
          if (selectedElapsed < 0.45 && Math.abs(dragSpin) < 0.01) {
            const wrappedYaw =
              ((item.turntable.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
            item.turntable.rotation.y = THREE.MathUtils.lerp(wrappedYaw, 0, 0.18);
          } else {
            const spinElapsed = Math.max(0, selectedElapsed - 0.45);
            item.turntable.rotation.y = spinElapsed * 0.38 + dragSpin;
          }
        } else {
          item.turntable.rotation.x = THREE.MathUtils.lerp(item.turntable.rotation.x, 0, 0.12);
          item.turntable.rotation.y = Math.sin(elapsed * 0.55 + item.spinOffset) * 0.35 + elapsed * 0.22;
        }

        const haloMat = item.haloMesh.material as THREE.MeshBasicMaterial;
        haloMat.opacity = isSelected ? 1 : isDimmed ? 0.2 : 0.68 + item.hoverAmount * 0.32;
      });

      renderer.render(scene, camera);
    };

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.boundingClientRect.height === 0) return;
        isInViewRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          hasEnteredViewRef.current = true;
        }
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(section);

    isInViewRef.current = true;
    hasEnteredViewRef.current = true;
    animate(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      if (loadedPodiumModel) disposeLoadedModel(loadedPodiumModel);
      if (loadedAndroidModel) disposeLoadedModel(loadedAndroidModel);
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

      <div
        ref={canvasHostRef}
        className={styles.podiumCanvasHost}
        style={{ cursor: hoveredModel ? 'pointer' : selectedModel ? 'grab' : 'default' }}
      />

      {!selectedModel && (
        <div className={styles.podiumDock}>
          <span className={styles.podiumDockLabel}>
            {hoveredModel ? `${hoveredModel.name.toUpperCase()} — CLICK TO INSPECT` : 'SELECT ANY 3D MODEL TO CENTER'}
          </span>
          <div className={styles.podiumPills}>
            {PODIUM_SPECS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={
                  hoveredModel?.id === item.id ? `${styles.podiumPill} ${styles.podiumPillActive}` : styles.podiumPill
                }
                onClick={() => setSelectedModel(item)}
              >
                {item.name.replace('Stinnzo ', '')}
              </button>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {selectedModel && (
          <motion.button
            key="podium-go-back"
            type="button"
            className={styles.podiumGoBackBtn}
            onClick={() => setSelectedModel(null)}
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            whileHover={{ x: -3 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className={styles.podiumGoBackArrow} aria-hidden="true">←</span>
            <span>Go back</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedModel && (
          <motion.div
            key={selectedModel.id}
            className={styles.selectedCardWrap}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.selectedCard}>
              <span className={styles.selectedCategory}>{selectedModel.category}</span>
              <h3 className={styles.selectedName}>{selectedModel.name}</h3>
              <p className={styles.selectedTagline}>{selectedModel.tagline}</p>
              <div className={styles.selectedActions}>
                <Link href={selectedModel.href} className={styles.viewMoreBtn}>
                  View More <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
