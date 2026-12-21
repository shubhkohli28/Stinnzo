'use client';

import { memo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import styles from '../app/landing.module.css';

type EnquiryEmblem3DProps = {
  activeIndex: number;
};

function EnquiryEmblem3D({ activeIndex }: EnquiryEmblem3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const targetIndexRef = useRef(activeIndex);
  targetIndexRef.current = activeIndex;
  const restAngleRef = useRef(0);
  restAngleRef.current = activeIndex === 0 ? 0 : activeIndex === 1 ? 24 : -24;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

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
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.cursor = 'pointer';
    renderer.domElement.style.userSelect = 'none';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 30);
    camera.position.set(0, 0, 3.3);

    // Environment lighting
    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, 0.04);
    pmrem.dispose();
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.6;

    // Crisp key light + subtle lime rim light
    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.6);
    keyLight.position.set(3, 4, 5);
    const rimLight = new THREE.DirectionalLight('#B7D800', 0.5);
    rimLight.position.set(-4, 2, -4);
    scene.add(new THREE.AmbientLight('#0A0A0F', 0.25), keyLight, rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // 1. Thick glossy dark-chrome/gunmetal outer torus ring
    const outerGeo = new THREE.TorusGeometry(1.0, 0.13, 48, 128);
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: '#181c22',
      metalness: 0.95,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    });
    const outerRing = new THREE.Mesh(outerGeo, outerMat);
    group.add(outerRing);

    // 2. One crisp vertical lime index notch at 12 o'clock
    const notchGeo = new THREE.BoxGeometry(0.1, 0.34, 0.28);
    const notchMat = new THREE.MeshStandardMaterial({
      color: '#B7D800',
      emissive: '#000000',
      emissiveIntensity: 0,
      roughness: 0.35,
      metalness: 0.05,
      toneMapped: false,
    });
    const notchMesh = new THREE.Mesh(notchGeo, notchMat);
    notchMesh.position.set(0, 1.0, 0.04);
    group.add(notchMesh);

    // 3. Flat solid lime inner concentric ring
    const innerGeo = new THREE.TorusGeometry(0.66, 0.06, 32, 96);
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#B7D800',
      emissive: '#000000',
      emissiveIntensity: 0,
      roughness: 0.35,
      metalness: 0.05,
      toneMapped: false,
    });
    const innerRing = new THREE.Mesh(innerGeo, innerMat);
    group.add(innerRing);

    // 4. Center cap: dark obsidian cylinder facing +Z + silver bevel rim strictly behind/around
    // Dark matte obsidian center button facing +Z
    const capGeo = new THREE.CylinderGeometry(0.34, 0.36, 0.14, 64);
    const capMat = new THREE.MeshStandardMaterial({
      color: '#141619',
      metalness: 0.2,
      roughness: 0.55,
    });
    const capMesh = new THREE.Mesh(capGeo, capMat);
    capMesh.rotation.set(Math.PI / 2, 0, 0);
    capMesh.position.set(0, 0, 0.04);
    group.add(capMesh);

    // Outer silver bevel rim strictly on the perimeter (z behind front face)
    const rimGeo = new THREE.TorusGeometry(0.365, 0.018, 16, 64);
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#cfd4da',
      metalness: 0.9,
      roughness: 0.2,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.set(0, 0, -0.02);
    group.add(rimMesh);

    // Interaction state
    const pointer = { x: 0, y: 0 };
    const curRot = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const resize = () => {
      const w = host.clientWidth || 220;
      const h = host.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const start = performance.now();
    let rafId = 0;
    let inView = true;
    let pausedAt: number | null = null;
    let pausedDuration = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const t = (now - start - pausedDuration) * 0.001;

      // Continuous gentle ambient 3D float/wobble (always alive)
      const floatX = Math.sin(t * 0.7) * 0.22;   // ~±12°
      const floatY = Math.cos(t * 0.55) * 0.28;  // ~±16°

      // Hover magnetic tilt layered on top of idle float
      const tabY = (restAngleRef.current * Math.PI) / 180;
      const targetY = floatY + pointer.x * 0.31 + tabY;
      const targetX = floatX + pointer.y * 0.24;

      curRot.x += (targetX - curRot.x) * 0.15;
      curRot.y += (targetY - curRot.y) * 0.15;

      group.rotation.set(curRot.x, curRot.y, 0);

      renderer.render(scene, camera);
    };

    // Pause only while the emblem is not visible; preserve animation phase.
    const syncAnimation = () => {
      if (!inView || document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
        if (pausedAt === null) pausedAt = performance.now();
      } else if (!rafId) {
        if (pausedAt !== null) pausedDuration += performance.now() - pausedAt;
        pausedAt = null;
        rafId = requestAnimationFrame(animate);
      }
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncAnimation();
    });
    visibilityObserver.observe(host);
    document.addEventListener('visibilitychange', syncAnimation);
    syncAnimation();

    const dom = renderer.domElement;

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', syncAnimation);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      outerGeo.dispose();
      outerMat.dispose();
      notchGeo.dispose();
      notchMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      capGeo.dispose();
      capMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      environment.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={`${styles.enquiryEmblemHost} relative w-44 h-44 lg:w-52 lg:h-52 cursor-pointer select-none transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]`}
      style={{ perspective: 900, transformStyle: 'preserve-3d' }}
      aria-hidden="true"
    />
  );
}

export default memo(EnquiryEmblem3D);
