'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Maximize2, Pause, Play, X } from 'lucide-react';
import { configureX80Display, drawX80Display } from '../lib/x80-display';
import { createPodiumBackdrop } from './podium-backdrop';
import { buildStudioEnvironment } from './amphitheater-stage-3d';
import { createShowroomPodiumRig, PODIUM_SPECS } from './podium-models-3d';
import { loadCachedGlbClone, preloadShowroomGlbs } from '../lib/glb-cache';
import styles from '../app/landing.module.css';


// Apply localized atlas corrections to showroom-only material clones.
// Original GLBs and cached textures remain unchanged.
function correctedAtlas(source: THREE.Texture, id: string, surface = false, maskSource?: THREE.Texture): THREE.Texture | null {
  const image = source.image as CanvasImageSource & { width: number; height: number };
  if (!image || image.width !== 2048 || image.height !== 2048) return null;
  const canvas = document.createElement('canvas');
  canvas.width = image.width; canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0);
  const rect = id === 'x8' ? [10, 1419, 530, 279] : [443, 701, 116, 1126];
  const [x,y,w,h] = rect;
  const data = ctx.getImageData(x,y,w,h);
  let mask = data.data;
  if (surface && maskSource) {
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w; maskCanvas.height = h;
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) return null;
    maskCtx.drawImage(maskSource.image as CanvasImageSource,x,y,w,h,0,0,w,h);
    mask = maskCtx.getImageData(0,0,w,h).data;
  }
  for (let i=0;i<data.data.length;i+=4) {
    const r=data.data[i], g=data.data[i+1], b=data.data[i+2];
    if (id === 'x8') {
      if (surface) {
        if (mask[i] > mask[i+1]*1.35 && mask[i] > mask[i+2]*1.35) {
          data.data[i+1]=214; data.data[i+2]=10;
        }
      }
      else if (r > g*1.35 && r > b*1.35) {
        data.data[i]=143; data.data[i+1]=29; data.data[i+2]=29;
      }
    } else if (!surface && Math.max(r,g,b)<190) {
      for(let c=0;c<3;c++) data.data[i+c]*=0.86;
    }
  }
  ctx.putImageData(data,x,y);
  const texture = source.clone();
  texture.source = new THREE.Source(canvas);
  texture.needsUpdate=true;
  return texture;
}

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

// Each presentation is a gentle turn out and back. Alternate directions each pass.
const turns = [
  { group: 1, delay: 0, degrees: 19 }, { group: 0, delay: 0, degrees: -12 },
  { group: 2, delay: 0, degrees: -19 }, { group: 2, delay: 0.6, degrees: 23 },
  { group: 0, delay: 0.4, degrees: -22 }, { group: 1, delay: 0.8, degrees: 22 },
  { group: 2, delay: 1, degrees: -24 }, { group: 0, delay: 1, degrees: 24 },
];
const turnDuration = 5;
const slotDuration = 7;

function presentationYaw(seconds: number, index: number, single: boolean) {
  const turn = turns[index];
  const slot = Math.floor(seconds / slotDuration);
  if (!single && turn.group !== slot % 3) return 0;
  const phase = seconds % slotDuration - (single ? 0 : turn.delay);
  if (phase <= 0 || phase >= turnDuration) return 0;
  const direction = Math.floor(slot / (single ? 1 : 3)) % 2 ? -1 : 1;
  const ease = 0.5 - 0.5 * Math.cos(phase * 2 * Math.PI / turnDuration);
  return direction * THREE.MathUtils.degToRad(turn.degrees) * ease;
}

export default function ShowroomPodium3D({ active = true }: { active?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const hoverPillRef = useRef<HTMLDivElement>(null);
  const isInViewRef = useRef(true);
  const activePropRef = useRef(active);
  const hoveredIdxRef = useRef(-1);
  const scheduleResumeRef = useRef<(() => void) | null>(null);

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const screenRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [screenReady, setScreenReady] = useState(false);

  const setMotionPaused = (value: boolean) => {
    pausedRef.current = value;
    setPaused(value);
    scheduleResumeRef.current?.();
  };

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setMotionPaused(preference.matches);
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  const [mobileIndex, setMobileIndex] = useState(0);
  const [overview, setOverview] = useState(false);
  const mobileSelection = useRef({ index: 0, overview: false });
  mobileSelection.current = { index: mobileIndex, overview };
  useEffect(() => { scheduleResumeRef.current?.(); }, [mobileIndex, overview]);
  const swipeStart = useRef<{x:number;y:number}|null>(null);
  const moveProduct = (delta:number) => { setOverview(false); setMobileIndex(i => (i + delta + PODIUM_SPECS.length) % PODIUM_SPECS.length); };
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

    // Overlap downloads with environment lighting and procedural texture setup.
    preloadShowroomGlbs();
    const compactView = window.matchMedia('(max-width: 768px), (max-width: 980px) and (max-height: 540px) and (pointer: coarse)');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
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
    scene.environmentIntensity = 0.95;

    // Balanced architectural showroom lighting rig + cool back-row key fill
    const ambient = new THREE.AmbientLight('#fff0df', 0.16);
    const hemi = new THREE.HemisphereLight('#e6d8c8', '#24201c', 0.32);
    const frontSculpt = new THREE.DirectionalLight('#fff6e9', 0.72);
    frontSculpt.position.set(0, 3.6, 11.0);
    const backRowCoolKey = new THREE.DirectionalLight('#e9edf5', 0.36);
    backRowCoolKey.position.set(0, 4.2, 6.0);
    scene.add(ambient, hemi, frontSculpt, backRowCoolKey);

    // Wide soft warm-white overhead wash across concrete floor & curved amphitheater step risers
    const stageWash = new THREE.SpotLight('#ffe4c5', 69, 26, 0.92, 1.0, 1.35);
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
      const spot = new THREE.SpotLight('#fff2df', intensity, 22, angle, 0.92, 1.2);
      spot.position.set(x, y, z);
      spot.target.position.set(tx, ty, tz);
      scene.add(spot, spot.target);
    };

    // Narrow cool-white edge lights separate the rear products from the dark slatted wall.
    const addRearRim = (x: number, targetX: number) => {
      const rim = new THREE.SpotLight('#e8f1ff', 13, 10, 0.24, 0.92, 1.6);
      rim.position.set(x, 3.15, 0.8);
      rim.target.position.set(targetX, 0.95, -4.1);
      scene.add(rim, rim.target);
    };
    addRearRim(-5.9, -5.35);
    addRearRim(5.9, 5.35);

    // Uniform overhead SpotLights across the 3 foreground pedestals (no brightness mismatch)
    addTierSpot(-3.6, 5.1, 3.8, -3.55, -1.0, 1.45, 76, 0.3);
    addTierSpot(0, 5.2, 4.4, 0, -1.15, 2.35, 76, 0.28);
    addTierSpot(3.6, 5.1, 3.8, 3.55, -1.0, 1.45, 76, 0.3);

    // Midground product SpotLights (cleanly separate dark housings without specular blowout)
    addTierSpot(0, 5.2, -0.3, 0, -0.1, -2.9, 118, 0.32);
    addTierSpot(-2.8, 5.0, -1.2, -2.65, 0.38, -3.55, 96, 0.3);
    addTierSpot(2.8, 5.0, -1.2, 2.65, 0.38, -3.55, 96, 0.3);

    // Background outer tier product SpotLights (Carbon Acoustics & Bi-LED Projector Pod)
    addTierSpot(-5.5, 5.1, -1.9, -5.35, 1.05, -4.25, 88, 0.3);
    addTierSpot(5.5, 5.1, -1.9, 5.35, 1.05, -4.25, 98, 0.3);

    // Soft rear slat cove uplights pulled away from individual slats so lower walls fade smoothly
    const wingLimeL = new THREE.PointLight('#ffd0a0', 2.4, 12, 2);
    wingLimeL.position.set(-7.6, -0.25, -4.8);
    const wingLimeR = new THREE.PointLight('#ffd0a0', 2.4, 12, 2);
    wingLimeR.position.set(7.6, -0.25, -4.8);
    scene.add(wingLimeL, wingLimeR);

    // Match the visible ceiling fixtures with warm, feathered architectural light pools.
    for (const x of [-3.9, 0, 3.9]) {
      const z = x === 0 ? -6.9 : -5.45;
      const light = new THREE.SpotLight('#ffe7cf', 40, 12, 0.68, 1.0, 2);
      light.position.set(x, 4.38, z);
      light.target.position.set(x * 1.12, -0.1, -7.6);
      scene.add(light, light.target);
    }
    const rig = createShowroomPodiumRig();
    scene.add(rig.root);
    const backdrop = createPodiumBackdrop(renderer, scene, camera, rig.assemblies, turns.map(t => t.group));

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    let disposed = false;
    const correctedTextures: THREE.Texture[] = [];
    const correctedMaterials: THREE.Material[] = [];
    let viewportW = host.clientWidth || window.innerWidth;
    let viewportH = host.clientHeight || window.innerHeight;

    let framedIndex = -1;
    const resize = () => {
      framedIndex = -1;
      backdrop.invalidate();
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      viewportW = width;
      viewportH = height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compactView.matches ? 2 : 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.fov = camera.aspect < 0.72 ? 50 : 44;
      camera.updateProjectionMatrix();
      scheduleResumeRef.current?.();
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
      if (compactView.matches) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetParallax.x = pointerNdc.x * 0.45;
      targetParallax.y = pointerNdc.y * 0.22;
      pointerDirty = true;
      scheduleLoop();
    };

    const onPointerLeave = () => {
      pointerDirty = false;
      pointerNdc.set(99, 99);
      targetParallax.x = 0;
      targetParallax.y = 0;
      if (!compactView.matches) scheduleLoop();
      if (hoveredIdxRef.current !== -1) {
        hoveredIdxRef.current = -1;
        setHoveredProductId(null);
      }
    };

    const dom = renderer.domElement;
    const restore = () => { backdrop.invalidate(); scheduleLoop(); };
    dom.addEventListener('webglcontextrestored', restore);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerleave', onPointerLeave);

    let entryProgress = 0;
    let rafId = 0;
    let lastNow = performance.now();
    let phaseTime = 0;
    let lastSelection = -1;
    let wakeTimer = 0;
    const neutralBounds = new THREE.Box3();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    const focusPosition = new THREE.Vector3();

    const renderFrame = (now: number) => {
      const dt = Math.min(Math.max((now - lastNow) * 0.001, 0.001), 0.05);
      lastNow = now;
      const compact = compactView.matches;

      if (entryProgress < 1) {
        entryProgress = Math.min(1, entryProgress + dt * 1.65);
      }

      const parallaxAlpha = 1 - Math.exp(-5.2 * dt);
      currentParallax.x += (targetParallax.x - currentParallax.x) * parallaxAlpha;
      currentParallax.y += (targetParallax.y - currentParallax.y) * parallaxAlpha;

      // Wide elevated hero framing of the full amphitheater arc + centered STINNZO wall logo
      const responsivePullback =
        camera.aspect < 1.55 ? 11.4 * Math.pow(1.55 / Math.max(camera.aspect, 0.42), 0.62) : 10.65;

      camera.position.x = currentParallax.x * 0.68;
      camera.position.y = (camera.aspect < 0.72 ? 1.28 : 1.54) + currentParallax.y * 0.24;
      camera.position.z = responsivePullback;
      camera.lookAt(0, 0.16, -1.6);
      const focus = compact && !mobileSelection.current.overview;
      const selected = rig.assemblies[mobileSelection.current.index];
      const selection = focus ? mobileSelection.current.index : -1;
      if (selection !== lastSelection) {
        lastSelection = selection;
        backdrop.invalidate();
        phaseTime = 0;
        framedIndex = -1;
      }
      const autoplay = !pausedRef.current && !dialogRef.current?.open && section.dataset.modelsReady === 'true';
      if (autoplay) phaseTime += dt;
      rig.assemblies.forEach((item, i) => { item.root.visible = !focus || i === mobileSelection.current.index; });
      if (compact && hoveredIdxRef.current >= 0) onPointerLeave();
      rig.brandLogo.visible = !focus;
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

      // Stop at subpixel differences. Pointer, resize and asset events wake the scene.
      let moving = entryProgress < 1 ||
        Math.abs(targetParallax.x - currentParallax.x) > 0.0001 ||
        Math.abs(targetParallax.y - currentParallax.y) > 0.0001;
      const posAlpha = 1 - Math.exp(-7.2 * dt);
      const hoverAlpha = 1 - Math.exp(-9.2 * dt);

      rig.assemblies.forEach((item, idx) => {
        const isHovered = !compact && hoveredIdxRef.current === idx;
        item.hoverAmount = compact ? 0 : THREE.MathUtils.lerp(item.hoverAmount, Number(isHovered), hoverAlpha);

        const delayFactor = idx * 0.06;
        const localReveal = Math.max(0, Math.min(1, (entryProgress - delayFactor) / (1 - delayFactor)));
        const easeReveal = 1 - Math.pow(1 - localReveal, 3);
        const riseOffset = (1 - easeReveal) * -2.6;

        tmpTargetPos.set(
          item.spec.homePos.x,
          item.spec.homePos.y + (compact ? 0 : riseOffset) + item.hoverAmount * 0.09,
          item.spec.homePos.z
        );

        if (compact) item.root.position.copy(tmpTargetPos); else item.root.position.lerp(tmpTargetPos, posAlpha);

        const targetScale = 1 + item.hoverAmount * 0.04;
        const nextScale = THREE.MathUtils.lerp(item.root.scale.x, targetScale, posAlpha);
        item.root.scale.setScalar(compact ? 1 : nextScale);

        if (Math.abs(item.hoverAmount - Number(isHovered)) > 0.0001 ||
            item.root.position.distanceToSquared(tmpTargetPos) > 1e-8 ||
            Math.abs(nextScale - targetScale) > 0.0001) moving = true;

        if (focus && idx !== selection) return;
        const rest = focus ? 0 : item.spec.homeYaw;
        const yaw = presentationYaw(phaseTime, idx, focus);
        item.modelGroup.rotation.y = rest + yaw * (1 - item.hoverAmount);

        const haloMat = item.haloMesh.material as THREE.MeshStandardMaterial;
        const baseGlow = item.spec.tier === 'fg' ? 0.22 : 0.72;
        haloMat.emissiveIntensity = baseGlow + item.hoverAmount * (item.spec.tier === 'fg' ? 0.08 : 0.2);
      });

      // Tall columns and floor shadows should never shift the product off centre.
      if (focus && selected) {
        // Measure once at neutral yaw. A turning product must not pump the zoom.
        if (framedIndex !== selection) {
          const yaw = selected.modelGroup.rotation.y;
          selected.modelGroup.rotation.y = 0;
          selected.root.updateWorldMatrix(true, true);
          neutralBounds.setFromObject(selected.modelGroup);
          selected.modelGroup.rotation.y = yaw;
          if (neutralBounds.isEmpty()) selected.modelGroup.getWorldPosition(center);
          else neutralBounds.getCenter(center);
          neutralBounds.getSize(size);
          const halfWidth = Math.max(size.x * 0.68, selected.spec.podiumRadius * 1.08);
          const halfHeight = Math.max(size.y * 0.8, halfWidth * 0.58);
          const distance = Math.max(halfHeight, halfWidth / camera.aspect)
            / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + size.z / 2;
          focusPosition.set(center.x, center.y + distance * 0.12, center.z + distance);
          framedIndex = selection;
        }
        camera.position.copy(focusPosition);
        camera.lookAt(center);
        camera.updateMatrixWorld();
      }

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

      const group = focus ? turns[selection].group : Math.floor(phaseTime / slotDuration) % 3;
      backdrop.render(!moving && autoplay ? group : -1);
      const phase = phaseTime % slotDuration;
      // No redraws while every product is resting. Input cancels the timer.
      if (autoplay && !moving && phase >= turnDuration + (focus ? 0 : 1)) {
        const remaining = slotDuration - phase;
        wakeTimer = window.setTimeout(() => {
          wakeTimer = 0;
          phaseTime += remaining;
          scheduleLoop();
        }, remaining * 1000);
        return false;
      }
      return moving || autoplay;
    };

    function scheduleLoop() {
      window.clearTimeout(wakeTimer);
      wakeTimer = 0;
      if (disposed || rafId !== 0 || document.hidden || dialogRef.current?.open) return;
      if (!isInViewRef.current || !activePropRef.current) return;
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || dialogRef.current?.open || !isInViewRef.current || !activePropRef.current) return;
      // Limit automatic motion to 30 fps. Keep pointer feedback at display speed.
      if (!pointerDirty && !pausedRef.current && entryProgress === 1 && now - lastNow < 1000 / 30 - 1) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (renderFrame(now)) rafId = requestAnimationFrame(tick);
    };

    scheduleResumeRef.current = scheduleLoop;
    document.addEventListener('visibilitychange', scheduleLoop);

    // Keep the display legible while leaving clearance for both X80 dials.
    const foregroundGlbs: { id: string; url: string; widthRatio: number }[] = [
      { id: 'x6', url: '/models/stinnzo-x6.glb', widthRatio: 1.24 },
      { id: 'x80', url: '/models/stinnzo-x80.glb', widthRatio: 1.58 },
      { id: 'x8', url: '/models/stinnzo-x8.glb', widthRatio: 1.22 },
    ];
    const loadedForeground = new Set<string>();
    foregroundGlbs.forEach(({ id, url, widthRatio }) => {
      const assembly = rig.assemblies.find((item) => item.spec.id === id);
      const podiumIndex = rig.assemblies.findIndex((item) => item.spec.id === id);
      if (!assembly) return;

      loadCachedGlbClone(url, maxAnisotropy)
        .then((model) => {
          if (disposed) return;

          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          const horizontalSize = Math.max(size.x, size.z);
          if (!Number.isFinite(horizontalSize) || horizontalSize <= 0) {
            throw new Error(`The uploaded model at ${url} has no measurable horizontal footprint.`);
          }

          const targetDiameter = assembly.spec.podiumRadius * widthRatio;
          model.scale.setScalar(targetDiameter / (horizontalSize * assembly.modelGroup.scale.x));
          model.updateMatrixWorld(true);
          bounds.setFromObject(model);
          const center = bounds.getCenter(new THREE.Vector3());
          model.position.set(
            -center.x,
            0.025 / assembly.modelGroup.scale.y - bounds.min.y,
            -center.z
          );
          model.traverse((child) => {
            child.userData.podiumIndex = podiumIndex;
            if (child instanceof THREE.Mesh) {
              const original = Array.isArray(child.material) ? child.material : [child.material];
              const mats = original.map(mat => {
                if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
                const local = mat.clone();
                correctedMaterials.push(local);
                local.emissive.setHex(0x000000);
                local.emissiveIntensity = 0;
                local.roughness = Math.max(local.roughness, 0.36);
                local.envMapIntensity = 0.9;
                if (id === 'x80') {
                  const display = configureX80Display(local);
                  if (display && screenRef.current) {
                    drawX80Display(screenRef.current, display);
                    setScreenReady(true);
                  }
                }
                if (id === 'x8' && local.map) {
                  const corrected = correctedAtlas(local.map,id);
                  if (corrected) { local.map=corrected; correctedTextures.push(corrected); }
                }
                // The red atlas island has full metallic response in the original packed map.
                // Correct only red pixels in that island; retain the occlusion channel.
                if (id === 'x8' && mat.map && local.metalnessMap && local.roughnessMap === local.metalnessMap) {
                  const packed = correctedAtlas(local.metalnessMap,id,true,mat.map);
                  if (packed) {
                    local.metalnessMap = packed;
                    local.roughnessMap = packed;
                    correctedTextures.push(packed);
                  }
                }
                return local;
              });
              child.material = Array.isArray(child.material) ? mats : mats[0];
            }
          });

          assembly.modelGroup.clear();
          assembly.modelGroup.position.set(0, 0, 0);
          assembly.modelGroup.add(model);
          backdrop.register(podiumIndex);
          framedIndex = -1;
          loadedForeground.add(id);
          if (loadedForeground.size === foregroundGlbs.length) section.dataset.modelsReady = 'true';
          scheduleLoop();
        })
        .catch((error: unknown) => {
          if (!disposed) {
            console.error(`Could not load ${url} for the showroom podium.`, error);
          }
        });
    });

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

    scheduleLoop();

    return () => {
      disposed = true;
      window.clearTimeout(wakeTimer);
      document.removeEventListener('visibilitychange', scheduleLoop);
      scheduleResumeRef.current = null;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      dom.removeEventListener('webglcontextrestored', restore);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      correctedTextures.forEach(t => t.dispose());
      correctedMaterials.forEach(m => m.dispose());
      environment.dispose();
      backdrop.dispose();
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
      <div className={styles.mobileShowroomHeading}><span>INTERACTIVE SHOWROOM</span><button type="button" onClick={() => setOverview(v => !v)}>{overview ? 'Product view' : 'Full showroom'}</button></div>
      <div ref={canvasHostRef} className={styles.podiumCanvasHost} onTouchStart={e => { swipeStart.current = {x:e.touches[0].clientX,y:e.touches[0].clientY}; }} onTouchEnd={e => { const start = swipeStart.current; swipeStart.current = null; if (!start) return; const dx=e.changedTouches[0].clientX-start.x, dy=e.changedTouches[0].clientY-start.y; if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5) moveProduct(dx<0?1:-1); }} />
      <div className={styles.podiumActions}>
        {screenReady && (
          <button
            className={overview || PODIUM_SPECS[mobileIndex].id === 'x80' ? undefined : styles.desktopDisplay}
            type="button" aria-haspopup="dialog" aria-label="Enlarge X80 display"
            onClick={() => dialogRef.current?.showModal()}
          >
            <Maximize2 size={15} aria-hidden="true" /> X80 display
          </button>
        )}
        <button type="button" aria-label={paused ? 'Play product rotation' : 'Pause product rotation'}
          onClick={() => setMotionPaused(!paused)}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <dialog className={styles.displayDialog} ref={dialogRef} aria-label="Diamond X80 display"
        onClose={() => scheduleResumeRef.current?.()}
        onClick={event => { if (event.target === event.currentTarget) dialogRef.current?.close(); }}>
        <header>DIAMOND X80 <button type="button" aria-label="Close display" onClick={() => dialogRef.current?.close()}><X size={20} /></button></header>
        <canvas ref={screenRef} width="1410" height="616" aria-label="Full-resolution X80 dashboard" />
      </dialog>
      <div className={styles.mobileShowroomControls}>
        <div aria-live="polite"><small>{overview ? 'THE COLLECTION' : PODIUM_SPECS[mobileIndex].category}</small><h2>{overview ? 'Explore STINNZO' : PODIUM_SPECS[mobileIndex].shortLabel}</h2></div>
        <div className={styles.mobileShowroomArrows}><button type="button" aria-label="Previous product" onClick={()=>moveProduct(-1)}>←</button><span>{mobileIndex+1} / {PODIUM_SPECS.length}</span><button type="button" aria-label="Next product" onClick={()=>moveProduct(1)}>→</button></div>
        {!overview && PODIUM_SPECS[mobileIndex].id === 'x80' ? (
          <a href="/products/x80">Explore X80 ↗</a>
        ) : (
          <a href="/products">Explore products ↗</a>
        )}
      </div>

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
