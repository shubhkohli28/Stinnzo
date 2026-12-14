'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import styles from '../app/landing.module.css';

type EnquiryEmblem3DProps = {
  activeIndex: number;
};

export default function EnquiryEmblem3D({ activeIndex }: EnquiryEmblem3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const targetIndexRef = useRef(activeIndex);
  targetIndexRef.current = activeIndex;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(0, 0, 5.2);

    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, 0.04);
    pmrem.dispose();
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.9;

    const key = new THREE.DirectionalLight('#FFFFFF', 2.4);
    key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight('#B7D800', 1.6);
    rim.position.set(-4, -2, -2);
    scene.add(new THREE.HemisphereLight('#F5F5F0', '#0A0A0F', 0.6), key, rim);

    const group = new THREE.Group();
    scene.add(group);

    // Outer machined titanium chassis ring
    const outerGeo = new THREE.TorusGeometry(1.18, 0.11, 28, 96);
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: '#2B2E38',
      metalness: 0.9,
      roughness: 0.24,
      clearcoat: 0.6,
    });
    const outerRing = new THREE.Mesh(outerGeo, outerMat);

    // Inner Stinnzo lime precision bezel
    const limeGeo = new THREE.TorusGeometry(0.86, 0.055, 22, 84);
    const limeMat = new THREE.MeshStandardMaterial({
      color: '#223000',
      emissive: '#8FB800',
      emissiveIntensity: 0.92,
      roughness: 0.85,
      metalness: 0,
      envMapIntensity: 0,
      toneMapped: false,
    });
    const limeRing = new THREE.Mesh(limeGeo, limeMat);

    // Brushed center dial disc with subtle chamfered axis
    const coreGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.18, 48);
    coreGeo.rotateX(Math.PI / 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: '#161820',
      metalness: 0.88,
      roughness: 0.28,
      clearcoat: 0.8,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);

    // Subtle pointer marker notch on the outer dial
    const notchGeo = new THREE.BoxGeometry(0.08, 0.26, 0.22);
    const notchMesh = new THREE.Mesh(notchGeo, limeMat);
    notchMesh.position.set(0, 1.18, 0);

    group.add(outerRing, limeRing, coreMesh, notchMesh);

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

    const pointer = { x: 0, y: 0 };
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

    const dom = renderer.domElement;
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    const start = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const t = (now - start) * 0.001;
      const targetAngle = targetIndexRef.current * (Math.PI * 0.42);

      group.rotation.y = THREE.MathUtils.lerp(
        group.rotation.y,
        pointer.x * 0.45 + Math.sin(t * 0.55) * 0.22 + targetAngle,
        0.07
      );
      group.rotation.x = THREE.MathUtils.lerp(
        group.rotation.x,
        -pointer.y * 0.35 + Math.cos(t * 0.45) * 0.14,
        0.07
      );
      limeRing.rotation.x = Math.sin(t * 0.7) * 0.25;
      outerRing.rotation.z = t * 0.18;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      outerGeo.dispose();
      limeGeo.dispose();
      coreGeo.dispose();
      notchGeo.dispose();
      outerMat.dispose();
      limeMat.dispose();
      coreMat.dispose();
      environment.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, []);

  return <div ref={hostRef} className={styles.enquiryEmblemHost} aria-hidden="true" />;
}
