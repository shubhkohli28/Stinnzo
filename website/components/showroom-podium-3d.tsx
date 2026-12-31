'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createShowroomFinishes } from './showroom-finishes';
import { createPodiumBackdrop } from './podium-backdrop';
import { buildStudioEnvironment } from './amphitheater-stage-3d';
import { createShowroomPodiumRig, PODIUM_SPECS, TURNTABLE_RADIUS } from './podium-models-3d';
import { loadCachedGlbClone, preloadShowroomGlbs } from '../lib/glb-cache';
import styles from '../app/landing.module.css';


function softenX6Shell(material: THREE.MeshStandardMaterial) {
  if (!material.map) return;
  material.onBeforeCompile = shader => {
    shader.uniforms.shellTint = { value: new THREE.Color('#e8e8e8') };
    shader.fragmentShader = 'uniform vec3 shellTint;\n' +
      shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        bool displayArea = vMapUv.x < 0.62 && vMapUv.y > 0.38 && vMapUv.y < 0.56;
        if (!displayArea && vMapUv.y < 0.92) {
          float shell = smoothstep(0.35, 0.55, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)));
          diffuseColor.rgb *= mix(vec3(1.0), shellTint, shell);
          roughnessFactor = mix(roughnessFactor, 0.45, shell);
        }
      `);
  };
}

// Preserve the original X8 texture and force bright red mounting pad to deep desaturated red #7d1015.
function dimX8Panel(material: THREE.MeshStandardMaterial) {
  const image = material.map?.image as { width: number; height: number } | undefined;
  if (image?.width !== 2048 || image.height !== 2048) return;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', `
      #include <colorspace_fragment>
      vec2 atlasPx = vMapUv * 2048.0;
      if (atlasPx.x >= 10.0 && atlasPx.x < 540.0 &&
          atlasPx.y >= 1419.0 && atlasPx.y < 1698.0 &&
          diffuseColor.r > 1.9 * max(diffuseColor.g, diffuseColor.b)) {
        vec3 deepRed = vec3(0.490, 0.063, 0.082);
        float shade = mix(0.74, 1.0, clamp(gl_FragColor.r * 1.15, 0.0, 1.0));
        gl_FragColor.rgb = deepRed * shade;
      }
    `);
  };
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

export default function ShowroomPodium3D({ active = true, preview }: {
  active?: boolean;
  preview: React.RefObject<((start: number, now: number) => void) | null>;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const hoverPillRef = useRef<HTMLDivElement>(null);
  const isInViewRef = useRef(true);
  const activePropRef = useRef(active);
  const hoveredIdxRef = useRef(-1);
  const scheduleResumeRef = useRef<(() => void) | null>(null);

  const [noGraphics, setNoGraphics] = useState(false);
  const reducedMotion = useRef(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      // Allow explicit opt-out only via ?motion=off so the showroom orbit runs smoothly by default.
      reducedMotion.current = new URLSearchParams(location.search).get('motion') === 'off';
      scheduleResumeRef.current?.();
    };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  const [mobileIndex, setMobileIndex] = useState(0);
  const [overview, setOverview] = useState(true);
  const mobileSelection = useRef({ index: 0, overview: true });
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
      // A failed WebGL context must not trap the visitor in the portal.
      setNoGraphics(true);
      preview.current = () => {};
      return () => { preview.current = null; };
    }

    setNoGraphics(false);
    // Overlap downloads with environment lighting and procedural texture setup.
    preloadShowroomGlbs();
    const compactView = window.matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse) and (hover: none)');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#101010');


    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);

    // Query the device before queuing the environment bake. A late WebGL
    // capability query can block the main thread until the GPU catches up.
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    // Studio IBL with overhead softbox lightformers so dark metal & glass products shine clearly
    const environment = buildStudioEnvironment(renderer);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.62;

    // Streamlined 4-light rig for smooth 60fps orbit across ~930K GLB triangles
    // (replaces 11 live per-pixel lights on layer 1 while preserving clean separation & sheen)
    const hemi = new THREE.HemisphereLight('#f2f5fa', '#121418', 0.42);
    const frontSculpt = new THREE.DirectionalLight('#ffffff', 1.05);
    frontSculpt.position.set(0, 4.0, 9.5);
    scene.add(hemi, frontSculpt);

    // Primary broad overhead softbox covering the full turntable arc
    const key = new THREE.SpotLight('#ffffff', 180, 24, 0.98, 0.6, 1.45);
    key.position.set(0, 6.2, 2.5);
    key.target.position.set(0, -1.3, 0);
    key.castShadow = false;
    scene.add(key, key.target);

    // Focused overhead hero spotlight aimed squarely at the front-most turntable slot
    const heroFrontSpot = new THREE.SpotLight('#ffffff', 95, 18, 0.44, 0.85, 1.45);
    heroFrontSpot.position.set(0, 5.2, 5.4);
    heroFrontSpot.target.position.set(0, -1.0, TURNTABLE_RADIUS);
    heroFrontSpot.castShadow = false;
    scene.add(heroFrontSpot, heroFrontSpot.target);

    // Soft white spotlight from ceiling ring aimed at STINNZO logo center (bright behind logo, dark at corners)
    const logoSpot = new THREE.SpotLight('#ffffff', 18, 12, 0.6, 1, 1.5);
    logoSpot.position.set(0, 4.35, -3.6);
    logoSpot.target.position.set(0, 2.54, -7.45);
    logoSpot.userData.staticRoomOnly = true;
    logoSpot.target.userData.staticRoomOnly = true;
    scene.add(logoSpot, logoSpot.target);

    // Subtle white point light in front of logo to spill softly onto the matte center wall
    const logoSpill = new THREE.PointLight('#ffffff', 2, 4, 2);
    logoSpill.position.set(0, 2.54, -6.55);
    logoSpill.userData.staticRoomOnly = true;
    scene.add(logoSpill);

    // Mirrored high rear slat cove lights (layer 0 only — zero floor hotspot, zero cost on turning GLBs)
    for (const side of [-1, 1]) {
      const wingLight = new THREE.PointLight('#ffffff', 12.0, 16, 1.6);
      wingLight.position.set(side * 7.2, 2.2, -3.8);
      wingLight.userData.staticRoomOnly = true;
      scene.add(wingLight);
    }

    // Match the visible ceiling fixtures with pure white architectural wall pools (cached room only)
    for (const x of [-3.9, 0, 3.9]) {
      const z = x === 0 ? -6.9 : -5.45;
      const light = new THREE.SpotLight('#ffffff', 40, 12, 0.68, 1.0, 2);
      light.position.set(x, 4.38, z);
      light.target.position.set(x * 1.12, -0.1, -7.6);
      light.userData.staticRoomOnly = true;
      light.target.userData.staticRoomOnly = true;
      scene.add(light, light.target);
    }
    const rig = createShowroomPodiumRig(renderer);
    const finishes = createShowroomFinishes();
    scene.add(rig.root);
    const backdrop = createPodiumBackdrop(renderer, scene, camera, rig);

    let disposed = false;
    const correctedMaterials: THREE.Material[] = [];
    let viewportW = host.clientWidth || window.innerWidth;
    let viewportH = host.clientHeight || window.innerHeight;

    let framedIndex = -1;
    let pixelRatio = 0;
    const resize = () => {
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, width >= 1400 ? 1.25 : 1.5);
      if (width === viewportW && height === viewportH && pixelRatio === ratio) return;
      pixelRatio = ratio;
      framedIndex = -1;
      backdrop.invalidate();
      viewportW = width;
      viewportH = height;
      renderer.setPixelRatio(pixelRatio);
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
    const targetParallax = new THREE.Vector2();
    const currentParallax = new THREE.Vector2();
    let desktopSelection = -1;
    const down = new THREE.Vector2();
    const hoverTargets = rig.assemblies.flatMap(item => [item.podiumGroup, item.hitTarget]);
    const clickTargets = rig.assemblies.flatMap(item => [item.modelGroup, item.hitTarget]);
    const pick = (targets: THREE.Object3D[]) => {
      raycaster.setFromCamera(pointerNdc, camera);
      for (const hit of raycaster.intersectObjects(targets, true)) {
        const index = resolvePodiumIndex(hit.object);
        if (index >= 0 && rig.assemblies[index].root.visible) return index;
      }
      return -1;
    };
    let pointerDirty = false;

    const orbit = new THREE.Matrix4();
    const tmpLabelPos = new THREE.Vector3();

    const readPointer = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      pointerNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2);
      return true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (compactView.matches || e.pointerType === 'touch' || !readPointer(e)) return;
      if (!reducedMotion.current && desktopSelection >= 0) targetParallax.copy(pointerNdc);
      pointerDirty = desktopSelection < 0;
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

    const select = (index: number) => {
      onPointerLeave();
      if (compactView.matches) {
        if (index >= 0) setMobileIndex(index);
        setOverview(index < 0);
      } else {
        desktopSelection = index;
      }
      scheduleLoop();
    };
    const onDown = (event: PointerEvent) => down.set(event.clientX, event.clientY);
    const onClick = (event: MouseEvent) => {
      if (!activePropRef.current || event.button !== 0 ||
          Math.hypot(event.clientX - down.x, event.clientY - down.y) > 8 || !readPointer(event)) return;
      // Only do the precise GLB triangle test on a click. Hover uses cheap proxies.
      const index = pick(clickTargets);
      if (index >= 0 || lastSelection >= 0) select(index);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activePropRef.current && isInViewRef.current &&
          (desktopSelection >= 0 || lastSelection >= 0)) select(-1);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
    const restore = () => {
      rig.assemblies.forEach(item => item.refreshReflection?.());
      backdrop.invalidate();
      scheduleLoop();
    };
    dom.addEventListener('webglcontextrestored', restore);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerleave', onPointerLeave);

    let entryProgress = reducedMotion.current ? 1 : 0;
    let rafId = 0;
    let lastNow = performance.now();
    let lastPoseReport = -Infinity;
    let lastSelection = -1;
    const neutralBounds = new THREE.Box3();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    const focusPosition = new THREE.Vector3();
    const destination = new THREE.Vector3();
    const heroTarget = new THREE.Vector3(0, -0.24, -1.6);
    const lookTarget = heroTarget.clone();
    let initialized = false;
    let wasCompact = compactView.matches;
    let gliding = false;
    let lastHoverPick = -Infinity;

    // During a phone reveal only the selected deck is visible. Defer
    // the other models' setup (including GPU reflections) until handoff.
    const pendingModels = new Map<number, () => void>();
    const renderFrame = (now: number) => {
      const frameSeconds = Math.max((now - lastNow) * 0.001, 0);
      const dt = Math.min(frameSeconds, 0.05);
      lastNow = now;
      const compact = compactView.matches;

      if (entryProgress < 1) {
        entryProgress = Math.min(1, entryProgress + frameSeconds * 1.65);
      }

      if (compact !== wasCompact) {
        framedIndex = -1;
        desktopSelection = -1;
        wasCompact = compact;
        onPointerLeave();
      }
      if (reducedMotion.current || compact) targetParallax.set(0, 0);
      currentParallax.lerp(targetParallax, 1 - Math.exp(-4.2 * dt));
      const parallaxMoving = currentParallax.distanceToSquared(targetParallax) > 1e-6;
      if (!parallaxMoving) currentParallax.copy(targetParallax);

      const selection = compact ? (mobileSelection.current.overview ? -1 : mobileSelection.current.index) : desktopSelection;
      for (const [index, attach] of pendingModels) {
        if (!activePropRef.current && compact && selection >= 0 && index !== selection) continue;
        pendingModels.delete(index);
        attach();
      }
      const selected = rig.assemblies[selection];
      const focus = selection >= 0;
      if (selection !== lastSelection) {
        lastSelection = selection;
        section.dataset.focusedProduct = selected?.spec.id ?? '';
        backdrop.invalidate();
        framedIndex = -1;
      }
      // A parked pointer and pending GLBs must never stall the orbit.
      // Compact layouts have no rise animation, so they can turn immediately.
      const turning = activePropRef.current && !focus && (compact || entryProgress === 1) &&
        !reducedMotion.current;
      if (turning) {
        const revolution = 2 * Math.PI;
        const orbitStep = Math.min(frameSeconds, 0.1);
        rig.deck.rotation.y = (rig.deck.rotation.y + orbitStep * revolution / 18) % revolution;
      }
      let moving = turning || (!compact && entryProgress < 1);
      const posAlpha = 1 - Math.exp(-7.2 * frameSeconds);
      const hoverAlpha = 1 - Math.exp(-9.2 * dt);

      // Apply one rigid rotation to all four mounts, always from their home positions.
      orbit.makeRotationY(rig.deck.rotation.y);
      rig.assemblies.forEach((item, idx) => {
        const isHovered = !turning && !compact && hoveredIdxRef.current === idx;
        item.hoverAmount = compact ? 0 : THREE.MathUtils.lerp(item.hoverAmount, Number(isHovered), hoverAlpha);

        const delayFactor = idx * 0.06;
        const localReveal = Math.max(0, Math.min(1, (entryProgress - delayFactor) / (1 - delayFactor)));
        const easeReveal = 1 - Math.pow(1 - localReveal, 3);
        const riseOffset = (1 - easeReveal) * -2.6;

        item.root.position.copy(item.spec.homePos).applyMatrix4(orbit);
        // Keep every product flush on the obsidian turntable surface (no floating lift).
        const frontFactor = THREE.MathUtils.clamp((item.root.position.z / TURNTABLE_RADIUS - 0.35) / 0.65, 0, 1);
        item.root.position.y += compact ? 0 : riseOffset;

        const targetScale = 1 + frontFactor * 0.04 + item.hoverAmount * 0.03;
        const nextScale = THREE.MathUtils.lerp(item.root.scale.x, targetScale, posAlpha);
        item.root.scale.setScalar(compact ? 1 : nextScale);

        if (Math.abs(item.hoverAmount - Number(isHovered)) > 0.0001 ||
            Math.abs(nextScale - targetScale) > 0.0001) moving = true;

        // Counter-turn the hardware on its mount to keep screens readable.
        item.modelGroup.rotation.y = compact && focus ? 0 :
          Math.atan2(-item.root.position.x, 12.58 - item.root.position.z);
        item.productShadow.rotation.z = item.modelGroup.rotation.y;
        item.castShadowPlane.rotation.z = item.modelGroup.rotation.y;
        item.reflectionPlane.rotation.z = item.modelGroup.rotation.y;
        // Offset soft cast shadow outward (0.22 units) away from ceiling center light as carousel turns.
        const dist = Math.hypot(item.root.position.x, item.root.position.z) || 1;
        item.castShadowPlane.position.x = (item.root.position.x / dist) * 0.22;
        item.castShadowPlane.position.z = (item.root.position.z / dist) * 0.22;
      });

      // Measure at neutral yaw in product space. Hover scale and the turntable
      // must not change the destination while the camera is in flight.
      if (selected && framedIndex !== selection) {
        const yaw = selected.modelGroup.rotation.y;
        selected.modelGroup.rotation.y = 0;
        selected.root.updateWorldMatrix(true, true);
        neutralBounds.setFromObject(selected.modelGroup);
        selected.modelGroup.rotation.y = yaw;
        selected.modelGroup.updateMatrixWorld(true);
        neutralBounds.getSize(size).divideScalar(selected.root.scale.x);
        // Aim at the actual geometry, including off-center pivots on rear products.
        neutralBounds.getCenter(center).sub(selected.root.position)
          .divideScalar(selected.root.scale.x).applyAxisAngle(selected.root.up, yaw)
          .add(selected.root.position);
        const halfWidth = Math.max(size.x * 0.68, selected.spec.podiumRadius * 1.08);
        const halfHeight = Math.max(size.y * 0.8, halfWidth * (compact ? 0.58 : 0.68));
        const distance = Math.max(halfHeight, halfWidth / camera.aspect)
          / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + size.z / 2;
        const angle = yaw;
        focusPosition.set(Math.sin(angle), 0.12, Math.cos(angle)).multiplyScalar(distance).add(center);
        framedIndex = selection;
      }
      if (focus) {
        destination.copy(focusPosition);
      } else {
        const pullback = Math.max(12.58, Math.hypot(5.55, 16 / camera.aspect));
        destination.set(0, 1.79 + (pullback - 12.58) * 0.19, pullback);
      }
      destination.x += currentParallax.x * (focus ? 0.16 : 0.31);
      destination.y += currentParallax.y * (focus ? 0.075 : 0.11);
      const aim = focus ? center : heroTarget;
      const blend = !initialized || reducedMotion.current ? 1 : 1 - Math.exp(-6.8 * frameSeconds);
      initialized = true;
      camera.position.lerp(destination, blend);
      lookTarget.lerp(aim, blend);
      const previouslyGliding = gliding;
      gliding = parallaxMoving || camera.position.distanceToSquared(destination) > 1e-6 ||
        lookTarget.distanceToSquared(aim) > 1e-6;
      if (!gliding) {
        camera.position.copy(destination);
        lookTarget.copy(aim);
      }
      camera.lookAt(lookTarget);
      camera.updateMatrixWorld();
      // Keep the room visible through the flight, including mobile overview.
      const isolated = focus && !gliding;
      rig.assemblies.forEach((item, i) => { item.root.visible = !isolated || i === selection; });
      rig.brandLogo.visible = !isolated || !compact;
      if (previouslyGliding !== gliding) {
        section.dataset.cameraMoving = String(gliding);
        backdrop.invalidate();
      }

      // Throttle hover raycasts during continuous orbit so turning never stalls on CPU matrix walks.
      if (!compact && !focus && activePropRef.current && pointerNdc.x !== 99 &&
          (pointerDirty || ((turning || gliding) && now - lastHoverPick >= 120))) {
        lastHoverPick = now;
        for (const target of hoverTargets) target.updateWorldMatrix(true, true);
        const nextIdx = pick(hoverTargets);
        if (nextIdx !== hoveredIdxRef.current) {
          hoveredIdxRef.current = nextIdx;
          setHoveredProductId(nextIdx >= 0 ? PODIUM_SPECS[nextIdx].id : null);
          moving = true;
        }
      }
      pointerDirty = false;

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

      backdrop.render(!gliding && !focus && entryProgress === 1, moving, gliding);
      // Sample the mount for browser checks without mutating the DOM every frame.
      if (now - lastPoseReport >= 250) {
        lastPoseReport = now;
        const mount = rig.assemblies[1].root.position;
        section.dataset.mountTime = String(now);
        section.dataset.mountPosition = mount.x.toFixed(2) + ',' + mount.z.toFixed(2);
      }
      return moving || gliding;
    };

    function scheduleLoop() {
      if (disposed || rafId !== 0 || document.hidden) return;
      if (!isInViewRef.current || !activePropRef.current) return;
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || !isInViewRef.current || !activePropRef.current) return;
      if (renderFrame(now)) rafId = requestAnimationFrame(tick);
    };

    // The desktop rise normally finishes behind the opaque intro before
    // the reveal. Sample that pose once, without starting the podium loop.
    // Direct /?home=1 visits still run the original entrance from frame zero.
    preview.current = (start, now) => {
      if (disposed || activePropRef.current) return;
      lastNow = start;
      renderFrame(now);
    };
    scheduleResumeRef.current = scheduleLoop;
    compactView.addEventListener('change', scheduleLoop);
    const onVisibilityChange = () => {
      // A suspended tab may still have an outstanding animation callback.
      lastNow = performance.now();
      scheduleLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Keep the display legible while leaving clearance for both X80 dials.
    const foregroundGlbs: { id: string; url: string; widthRatio: number }[] = [
      { id: 'x6', url: '/models/stinnzo-x6.glb', widthRatio: 1.24 },
      { id: 'x80', url: '/models/stinnzo-x80.glb', widthRatio: 1.58 },
      { id: 'asm', url: '/models/asm-pbr-metallic-roughness.glb', widthRatio: 1.65 },
      { id: 'x8', url: '/models/stinnzo-x8.glb', widthRatio: 1.22 },
    ];
    const loadedForeground = new Set<string>();
    foregroundGlbs.forEach(({ id, url, widthRatio }) => {
      const assembly = rig.assemblies.find((item) => item.spec.id === id);
      const podiumIndex = rig.assemblies.findIndex((item) => item.spec.id === id);
      if (!assembly) return;

      const reportFailure = (error: unknown) => {
        if (!disposed) console.error(`Could not load ${url} for the showroom podium.`, error);
      };
      const attach = (model: THREE.Group) => {
        try {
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
            if (!(child instanceof THREE.Mesh)) return;
            const original = Array.isArray(child.material) ? child.material : [child.material];
            const isRear = id === 'asm' || id === 'x8';
            const depthScale = isRear ? 0.9 : 1.0;
            const mats = original.map(mat => {
              if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
              const local = mat.clone();
              correctedMaterials.push(local);
              // Force any pure-red GLB material to deep desaturated red #7d1015
              if (local.color.r > 0.45 && local.color.g < 0.25 && local.color.b < 0.25) {
                local.color.set('#7d1015');
                local.roughness = 0.45;
              }
              // Lift pure black bezel/bodies to #161719 / #1e1f21 so edges catch crisp highlights
              if (local.color.r < 0.04 && local.color.g < 0.04 && local.color.b < 0.04) {
                local.color.set(id === 'x80' || id === 'asm' ? '#161719' : '#1e1f21');
              }
              if (id === 'x6' || id === 'x8') {
                local.emissive.setHex(0x000000);
                local.emissiveIntensity = 0;
                local.roughness = Math.max(local.roughness, 0.45);
                local.metalness = Math.max(local.metalness, 0.1);
                local.envMapIntensity = 0.72 * depthScale;
                if (id === 'x6') softenX6Shell(local);
                if (id === 'x8') dimX8Panel(local);
              } else {
                const isScreen = local.emissiveIntensity > 0 || /screen|display|glass|ui/i.test(local.name || child.name);
                if (local.emissiveIntensity > 0) {
                  local.emissiveIntensity *= 0.765 * depthScale;
                }
                if (isScreen) {
                  local.roughness = 0.15;
                  local.envMapIntensity = 1.4 * depthScale;
                } else if (local.metalness > 0.6) {
                  local.metalness = 0.9;
                  local.roughness = 0.32;
                  local.envMapIntensity = 1.0 * depthScale;
                } else {
                  local.roughness = 0.35;
                  local.metalness = Math.max(0.1, local.metalness);
                  local.envMapIntensity = 0.7 * depthScale;
                }
              }
              return local;
            });
            child.material = Array.isArray(child.material) ? mats : mats[0];
          });

          assembly.modelGroup.clear();
          assembly.modelGroup.position.set(0, 0, 0);
          assembly.modelGroup.add(model);
          assembly.fitShadow(bounds.getSize(size).multiply(assembly.modelGroup.scale));
          if (id === 'x6' || id === 'x8') {
            model.traverse(node => {
              if (node instanceof THREE.Mesh) finishes.finishCamera(node, id);
            });
            finishes.highlightProduct(assembly.modelGroup);
          }
          backdrop.register(podiumIndex);
          if (framedIndex === podiumIndex) framedIndex = -1;
          loadedForeground.add(id);
          if (loadedForeground.size === foregroundGlbs.length) section.dataset.modelsReady = 'true';
        } catch (error) {
          reportFailure(error);
        }
      };
      loadCachedGlbClone(url, maxAnisotropy)
        .then(model => {
          if (disposed) return;
          if (!activePropRef.current && compactView.matches && !mobileSelection.current.overview && podiumIndex !== mobileSelection.current.index) {
            pendingModels.set(podiumIndex, () => attach(model));
          } else {
            attach(model);
            scheduleLoop();
          }
        })
        .catch(reportFailure);
    });

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || entry.boundingClientRect.height === 0) return;
        if (entry.isIntersecting && !isInViewRef.current) lastNow = performance.now();
        isInViewRef.current = entry.isIntersecting;
        if (entry.isIntersecting) scheduleLoop();
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(section);

    scheduleLoop();

    return () => {
      disposed = true;
      compactView.removeEventListener('change', scheduleLoop);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      preview.current = null;
      scheduleResumeRef.current = null;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
      dom.removeEventListener('webglcontextrestored', restore);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      correctedMaterials.forEach(m => m.dispose());
      finishes.dispose();
      environment.dispose();
      backdrop.dispose();
      key.shadow.dispose();
      rig.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, [preview]);

  const hoveredSpec = hoveredProductId ? PODIUM_SPECS.find((item) => item.id === hoveredProductId) ?? null : null;

  return (
    <section
      ref={sectionRef}
      id="showroom-3d"
      className={styles.podiumSection}
      aria-label="Interactive 3D Stinnzo hardware podium showcase"
    >
      <div className={styles.mobileShowroomHeading}><span>INTERACTIVE SHOWROOM</span><button type="button" onClick={() => setOverview(v => !v)}>{overview ? 'Product view' : 'Full showroom'}</button></div>
      <div ref={canvasHostRef} className={styles.podiumCanvasHost} onTouchStart={e => { swipeStart.current = {x:e.touches[0].clientX,y:e.touches[0].clientY}; }} onTouchEnd={e => { const start = swipeStart.current; swipeStart.current = null; if (!start) return; const dx=e.changedTouches[0].clientX-start.x, dy=e.changedTouches[0].clientY-start.y; if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5) moveProduct(dx<0?1:-1); }}>
        {noGraphics && (
          <p role="status" style={{position:'absolute',top:'42%',width:'100%',textAlign:'center',color:'white'}}>
            The 3D showroom requires WebGL 2. Open this page with graphics acceleration enabled.
            <br /><a href="/products">Browse products ↗</a>
          </p>
        )}
      </div>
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
