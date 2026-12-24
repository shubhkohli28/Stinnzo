import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type EmblemState = {
  width: number;
  height: number;
  ratio: number;
  visible: boolean;
  angle: number;
  x: number;
  y: number;
};

// Both rendering paths use identical geometry, lighting, pixel density and motion.
export function createEmblem(canvas: HTMLCanvasElement | OffscreenCanvas, initial: EmblemState) {
    const renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(initial.ratio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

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

    const curRot = { x: 0, y: 0 };
    let state = initial;
    let rafId = 0;
    let start = performance.now();
    let pausedAt: number | null = null;
    let width = 0;
    let height = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const t = (now - start) * 0.001;
      // Continuous gentle ambient 3D float/wobble (always alive)
      const floatX = Math.sin(t * 0.7) * 0.22;   // ~±12°
      const floatY = Math.cos(t * 0.55) * 0.28;  // ~±16°

      // Hover magnetic tilt layered on top of idle float
      const tabY = (state.angle * Math.PI) / 180;
      const targetY = floatY + state.x * 0.31 + tabY;
      const targetX = floatX + state.y * 0.24;

      curRot.x += (targetX - curRot.x) * 0.15;
      curRot.y += (targetY - curRot.y) * 0.15;

      group.rotation.set(curRot.x, curRot.y, 0);

      renderer.render(scene, camera);
    };

    function update(next: EmblemState) {
      state = next;
      if (width !== state.width || height !== state.height) {
        width = state.width;
        height = state.height;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
      if (!state.visible) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        pausedAt ??= performance.now();
      } else if (!rafId) {
        if (pausedAt !== null) start += performance.now() - pausedAt;
        pausedAt = null;
        rafId = requestAnimationFrame(animate);
      }
    }
    update(initial);
    function dispose() {
      cancelAnimationFrame(rafId);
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
    }
    return { update, dispose };
}
