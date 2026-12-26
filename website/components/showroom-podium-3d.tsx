'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { showroomX80Material } from '../lib/x80-display';
import { createShowroomFinishes } from './showroom-finishes';
import { createPodiumBackdrop } from './podium-backdrop';
import { buildStudioEnvironment } from './amphitheater-stage-3d';
import { createShowroomPodiumRig, PODIUM_SPECS } from './podium-models-3d';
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

// Preserve the original X8 texture and material maps. Limit the white softbox
// reflection using the texture's own RGB ratios and a single brightness scale.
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
        vec3 original = linearToOutputTexel(diffuseColor).rgb;
        // Keep the pad's original red visible as the matte finish scatters the softbox.
        float shade = mix(0.78, 1.0, min(1.0, gl_FragColor.r / max(original.r, 0.001)));
        gl_FragColor.rgb = original * (0.85 * shade);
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

  const reducedMotion = useRef(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedMotion.current = preference.matches;
      scheduleResumeRef.current?.();
    };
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
      // A failed WebGL context must not trap the visitor in the portal.
      preview.current = () => {};
      return () => { preview.current = null; };
    }

    // Overlap downloads with environment lighting and procedural texture setup.
    preloadShowroomGlbs();
    const compactView = window.matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse) and (hover: none)');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#111214');


    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);

    // Query the device before queuing the environment bake. A late WebGL
    // capability query can block the main thread until the GPU catches up.
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

    // Studio IBL with overhead softbox lightformers so dark metal & glass products shine clearly
    const environment = buildStudioEnvironment(renderer);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.15;

    // Balanced architectural showroom lighting rig + cool back-row key fill
    const ambient = new THREE.AmbientLight('#fff0df', 0.16);
    const frontSculpt = new THREE.DirectionalLight('#fff6e9', 0.72);
    frontSculpt.position.set(0, 3.6, 11.0);
    const backRowCoolKey = new THREE.DirectionalLight('#e9edf5', 0.36);
    backRowCoolKey.position.set(0, 4.2, 6.0);
    scene.add(ambient, frontSculpt, backRowCoolKey);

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
      intensity: number
    ) => {
      const spot = new THREE.SpotLight('#fff2df', intensity, 22, 0.5, 1, 1.2);
      spot.castShadow = true;
      spot.shadow.mapSize.set(1024, 1024);
      spot.shadow.bias = -0.0003;
      spot.shadow.normalBias = 0.015;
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
    addTierSpot(-3.6, 5.1, 3.8, -3.55, -1.0, 1.45, 76);
    addTierSpot(0, 5.2, 4.4, 0, -1.15, 2.35, 76);
    addTierSpot(3.6, 5.1, 3.8, 3.55, -1.0, 1.45, 76);

    // Midground product SpotLights (cleanly separate dark housings without specular blowout)
    addTierSpot(0, 5.2, -0.3, 0, -0.1, -2.9, 118);
    addTierSpot(-2.8, 5.0, -1.2, -2.65, 0.38, -3.55, 96);
    addTierSpot(2.8, 5.0, -1.2, 2.65, 0.38, -3.55, 96);

    // Background outer tier product SpotLights (Carbon Acoustics & Bi-LED Projector Pod)
    addTierSpot(-5.5, 5.1, -1.9, -5.35, 1.05, -4.25, 88);
    addTierSpot(5.5, 5.1, -1.9, 5.35, 1.05, -4.25, 98);

    // Soft rear slat cove uplights pulled away from individual slats so lower walls fade smoothly
    const wingLimeL = new THREE.PointLight('#e8f1ff', 2.4, 12, 2);
    wingLimeL.position.set(-7.6, -0.25, -4.8);
    const wingLimeR = new THREE.PointLight('#e8f1ff', 2.4, 12, 2);
    wingLimeR.position.set(7.6, -0.25, -4.8);
    scene.add(wingLimeL, wingLimeR);

    // Match the visible ceiling fixtures with warm, feathered architectural light pools.
    for (const x of [-3.9, 0, 3.9]) {
      const z = x === 0 ? -6.9 : -5.45;
      const light = new THREE.SpotLight('#fff9f3', 40, 12, 0.68, 1.0, 2);
      light.position.set(x, 4.38, z);
      light.target.position.set(x * 1.12, -0.1, -7.6);
      scene.add(light, light.target);
    }
    const rig = createShowroomPodiumRig(renderer);
    const finishes = createShowroomFinishes();
    rig.assemblies.forEach(item => finishes.highlightProduct(item.modelGroup));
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
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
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
    const clickTargets = rig.assemblies.flatMap(item => [item.podiumGroup, item.modelGroup, item.haloMesh]);
    const pick = (targets: THREE.Object3D[]) => {
      raycaster.setFromCamera(pointerNdc, camera);
      for (const hit of raycaster.intersectObjects(targets, true)) {
        const index = resolvePodiumIndex(hit.object);
        if (index >= 0 && rig.assemblies[index].root.visible) return index;
      }
      return -1;
    };
    let pointerDirty = false;

    const tmpTargetPos = new THREE.Vector3();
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
      if (!reducedMotion.current) targetParallax.copy(pointerNdc);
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

    let entryProgress = 0;
    let rafId = 0;
    let lastNow = performance.now();
    let lastSelection = -1;
    const neutralBounds = new THREE.Box3();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    const focusPosition = new THREE.Vector3();
    const destination = new THREE.Vector3();
    const heroTarget = new THREE.Vector3(0, 0.16, -1.6);
    const lookTarget = heroTarget.clone();
    let initialized = false;
    let wasCompact = compactView.matches;
    let gliding = false;

    // During a phone reveal only the selected deck is visible. Defer
    // the other models' setup (including GPU reflections) until handoff.
    const pendingModels = new Map<number, () => void>();
    const renderFrame = (now: number) => {
      const frameSeconds = Math.max((now - lastNow) * 0.001, 0.001);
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
      if (pointerDirty && activePropRef.current && !focus) {
        pointerDirty = false;
        const nextIdx = pick(hoverTargets);
        if (nextIdx !== hoveredIdxRef.current) {
          hoveredIdxRef.current = nextIdx;
          setHoveredProductId(nextIdx >= 0 ? PODIUM_SPECS[nextIdx].id : null);
        }
      }

      // Compact layouts have no entrance translation. Cache their stationary
      // decks immediately, including during the initial animation interval.
      let moving = !compact && entryProgress < 1;
      const posAlpha = 1 - Math.exp(-7.2 * frameSeconds);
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

        const single = compact && focus && idx === selection;
        const rest = single ? 0 : item.spec.homeYaw;
        item.modelGroup.rotation.y = rest;

        item.productShadow.rotation.z = item.modelGroup.rotation.y;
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
          .add(selected.spec.homePos);
        const halfWidth = Math.max(size.x * 0.68, selected.spec.podiumRadius * 1.08);
        const halfHeight = Math.max(size.y * 0.8, halfWidth * (compact ? 0.58 : 0.68));
        const distance = Math.max(halfHeight, halfWidth / camera.aspect)
          / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + size.z / 2;
        const angle = compact ? 0 : selected.spec.homeYaw;
        focusPosition.set(Math.sin(angle), 0.12, Math.cos(angle)).multiplyScalar(distance).add(center);
        framedIndex = selection;
      }
      if (focus) {
        destination.copy(focusPosition);
      } else {
        const pullback = camera.aspect < 1.55 ? 11.4 * Math.pow(1.55 / Math.max(camera.aspect, 0.42), 0.62) : 10.65;
        destination.set(0, camera.aspect < 0.72 ? 1.28 : 1.54, pullback * 1.03);
      }
      destination.x += currentParallax.x * (focus ? 0.16 : 0.31);
      destination.y += currentParallax.y * (focus ? 0.075 : 0.11);
      const aim = focus ? center : heroTarget;
      const blend = !initialized || reducedMotion.current ? 1 : 1 - Math.exp(-6.8 * dt);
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
      const isolated = compact && focus && !gliding;
      rig.assemblies.forEach((item, i) => { item.root.visible = !isolated || i === selection; });
      rig.brandLogo.visible = !isolated;
      if (previouslyGliding !== gliding) section.dataset.cameraMoving = String(gliding);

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

      backdrop.render(false, moving);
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
      // Cap camera transitions while keeping pointer feedback at display speed.
      if (!pointerDirty && !reducedMotion.current && entryProgress === 1 && now - lastNow < 1000 / 30 - 1) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (renderFrame(now)) rafId = requestAnimationFrame(tick);
    };

    // Queue uploads before the first shadow and bloom passes, rather than
    // interrupting the reveal to transfer the same textures mid-draw.
    const preparePortalTextures = (root: THREE.Object3D) => {
      if (activePropRef.current) return;
      const textures = new Set<THREE.Texture>();
      root.traverseVisible(node => {
        if (!(node instanceof THREE.Mesh)) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          for (const texture of [material.map, material.normalMap, material.roughnessMap,
            material.metalnessMap, material.aoMap, material.emissiveMap]) {
            if (texture && !texture.isRenderTargetTexture) textures.add(texture);
          }
        }
      });
      textures.forEach(texture => renderer.initTexture(texture));
    };
    if (!compactView.matches) preparePortalTextures(rig.root);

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
            if (child instanceof THREE.Mesh) {
              const original = Array.isArray(child.material) ? child.material : [child.material];
              const mats = original.map(mat => {
                if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
                const local = id === 'x80' ? showroomX80Material(mat) : mat.clone();
                correctedMaterials.push(local);
                local.emissive.setHex(0x000000);
                if (id !== 'x80') local.emissiveIntensity = 0;
                local.roughness = Math.max(local.roughness, 0.36);
                local.envMapIntensity = 0.9;
                if (id === 'x6') softenX6Shell(local);
                if (id === 'x8') dimX8Panel(local);
                return local;
              });
              child.material = Array.isArray(child.material) ? mats : mats[0];
            }
          });

          assembly.modelGroup.clear();
          assembly.modelGroup.position.set(0, 0, 0);
          assembly.modelGroup.add(model);
          assembly.fitShadow(bounds.getSize(size).multiply(assembly.modelGroup.scale));
          if (id === 'x80') assembly.modelGroup.add(finishes.glare, finishes.speakers);
          if (id === 'x6' || id === 'x8') {
            model.traverse(node => {
              if (node instanceof THREE.Mesh) finishes.finishCamera(node, id);
            });
          }
          finishes.highlightProduct(assembly.modelGroup);
          backdrop.register(podiumIndex);
          if (!compactView.matches) preparePortalTextures(assembly.modelGroup);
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
          if (!activePropRef.current && compactView.matches && podiumIndex !== mobileSelection.current.index) {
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
      document.removeEventListener('visibilitychange', scheduleLoop);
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
      <div ref={canvasHostRef} className={styles.podiumCanvasHost} onTouchStart={e => { swipeStart.current = {x:e.touches[0].clientX,y:e.touches[0].clientY}; }} onTouchEnd={e => { const start = swipeStart.current; swipeStart.current = null; if (!start) return; const dx=e.changedTouches[0].clientX-start.x, dy=e.changedTouches[0].clientY-start.y; if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5) moveProduct(dx<0?1:-1); }} />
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
