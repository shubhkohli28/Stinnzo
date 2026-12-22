import * as THREE from 'three';

export const AMPHITHEATER_CENTER_Z = 3.2;
export const AMPHITHEATER_FLOOR_Y = -2.1;

function createStudioEnvironmentScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0b0c0e');

  // Dark charcoal studio interior shell with warm-neutral overhead softbox lightformers
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(24, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#14161a', side: THREE.BackSide })
  );
  envScene.add(dome);

  // Overhead wide softbox lightformers for crisp specular edge highlights on dark products
  const mainSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(13.0, 6.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.55, 2.46), side: THREE.DoubleSide })
  );
  mainSoftbox.position.set(0, 9.0, 1.8);
  mainSoftbox.rotation.x = Math.PI / 2 + 0.22;
  envScene.add(mainSoftbox);

  const overheadRimSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 3.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.15, 2.02), side: THREE.DoubleSide })
  );
  overheadRimSoftbox.position.set(0, 7.6, -4.8);
  overheadRimSoftbox.lookAt(0, 0, -1.5);
  envScene.add(overheadRimSoftbox);

  const leftSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 3.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.05, 2.08, 2.15), side: THREE.DoubleSide })
  );
  leftSoftbox.position.set(-7.8, 5.8, 4.5);
  leftSoftbox.lookAt(0, 0, 0);
  envScene.add(leftSoftbox);

  const rightSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 3.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.08, 2.05, 2.0), side: THREE.DoubleSide })
  );
  rightSoftbox.position.set(7.8, 5.8, 4.5);
  rightSoftbox.lookAt(0, 0, 0);
  envScene.add(rightSoftbox);

  const frontFillPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 3.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.46, 1.5), side: THREE.DoubleSide })
  );
  frontFillPanel.position.set(0, 2.8, 11.2);
  frontFillPanel.lookAt(0, 0, 0);
  envScene.add(frontFillPanel);

  // Subtle lime bounce strips low on the outer rear perimeter (~50% softer to keep front decks neutral)
  const limeStripL = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 0.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.14, 0.22, 0.03), side: THREE.DoubleSide })
  );
  limeStripL.position.set(-9.8, -0.9, -3.5);
  limeStripL.lookAt(0, 0, -2);
  envScene.add(limeStripL);

  const limeStripR = limeStripL.clone();
  limeStripR.position.set(9.8, -0.9, -3.5);
  limeStripR.lookAt(0, 0, -2);
  envScene.add(limeStripR);

  return envScene;
}

export function buildStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = createStudioEnvironmentScene();
  const target = pmrem.fromScene(envScene, 0.038);

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  pmrem.dispose();
  return target;
}

function makeConcreteFloorTextures() {
  const size = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Dark slate / polished concrete base (#1c1e21) so reflections and steps read clearly
  actx.fillStyle = '#24282d';
  actx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#737373';
  rctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 82;
    const light = rand() > 0.45;

    const gradA = actx.createRadialGradient(x, y, 0, x, y, r);
    gradA.addColorStop(0, light ? 'rgba(45, 50, 57, 0.20)' : 'rgba(16, 19, 23, 0.18)');
    gradA.addColorStop(1, 'rgba(36, 40, 45, 0)');
    actx.fillStyle = gradA;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();

    const gradR = rctx.createRadialGradient(x, y, 0, x, y, r);
    const roughVal = light ? 155 : 78;
    gradR.addColorStop(0, `rgba(${roughVal}, ${roughVal}, ${roughVal}, 0.28)`);
    gradR.addColorStop(1, 'rgba(115, 115, 115, 0)');
    rctx.fillStyle = gradR;
    rctx.beginPath();
    rctx.arc(x, y, r, 0, Math.PI * 2);
    rctx.fill();

    const bumpVal = light ? 156 : 100;
    const gradB = bctx.createRadialGradient(x, y, 0, x, y, r);
    gradB.addColorStop(0, `rgba(${bumpVal}, ${bumpVal}, ${bumpVal}, 0.2)`);
    gradB.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bctx.fillStyle = gradB;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Architectural concentric & radial concrete slab scoring lines around the pit center
  const cx = size * 0.5;
  const cy = size * 0.5;
  actx.strokeStyle = 'rgba(66, 60, 54, 0.22)';
  actx.lineWidth = 1.6;
  rctx.strokeStyle = 'rgba(170, 170, 170, 0.42)';
  rctx.lineWidth = 2;
  bctx.strokeStyle = 'rgba(72, 72, 72, 0.55)';
  bctx.lineWidth = 2;

  for (const radius of [size * 0.085, size * 0.138, size * 0.21, size * 0.285]) {
    actx.beginPath();
    actx.arc(cx, cy, radius, 0, Math.PI * 2);
    actx.stroke();

    rctx.beginPath();
    rctx.arc(cx, cy, radius, 0, Math.PI * 2);
    rctx.stroke();

    bctx.beginPath();
    bctx.arc(cx, cy, radius, 0, Math.PI * 2);
    bctx.stroke();
  }

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x1 = cx + Math.cos(a) * (size * 0.085);
    const y1 = cy + Math.sin(a) * (size * 0.085);
    const x2 = cx + Math.cos(a) * (size * 0.42);
    const y2 = cy + Math.sin(a) * (size * 0.42);

    actx.beginPath();
    actx.moveTo(x1, y1);
    actx.lineTo(x2, y2);
    actx.stroke();

    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x2, y2);
    bctx.stroke();
  }

  // Fine mineral grain baked once into existing maps, not a per-frame effect.
  const pixels = actx.getImageData(0, 0, size, size);
  const roughPixels = rctx.getImageData(0, 0, size, size);
  const bumpPixels = bctx.getImageData(0, 0, size, size);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (rand() - 0.5) * 7;
    for (let c = 0; c < 3; c++) {
      pixels.data[i + c] += grain;
      roughPixels.data[i + c] += grain * 0.75;
      bumpPixels.data[i + c] += grain * 0.55;
    }
  }
  actx.putImageData(pixels, 0, 0);
  rctx.putImageData(roughPixels, 0, 0);
  bctx.putImageData(bumpPixels, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { albedoMap, roughnessMap, bumpMap };
}

function makeWingSlatBacklightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Even, gentle upward lime-green grazing wash along the lower slat cove (~35% softer)
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.58, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.85, 'rgba(255, 198, 140, 0.07)');
  grad.addColorStop(1.0, 'rgba(255, 198, 140, 0.19)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0.0, 'rgba(4, 5, 8, 0.86)');
  grad.addColorStop(0.45, 'rgba(4, 5, 8, 0.55)');
  grad.addColorStop(0.78, 'rgba(4, 5, 8, 0.12)');
  grad.addColorStop(1.0, 'rgba(4, 5, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type AmphitheaterArchitectureRig = {
  group: THREE.Group;
  dispose: () => void;
};

export function createAmphitheaterArchitecture(): AmphitheaterArchitectureRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // 1. Dark slate / polished concrete floor with procedural roughness & bump variability
  const { albedoMap, roughnessMap, bumpMap } = makeConcreteFloorTextures();
  trackTex(albedoMap);
  trackTex(roughnessMap);
  trackTex(bumpMap);

  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: albedoMap,
      roughnessMap,
      bumpMap,
      bumpScale: 0.012,
      color: '#ffffff',
      roughness: 0.49,
      metalness: 0.16,
      envMapIntensity: 1.15,
    })
  );
  const floorGeo = trackGeo(new THREE.CircleGeometry(15.2, 84));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, AMPHITHEATER_FLOOR_Y, AMPHITHEATER_CENTER_Z);
  group.add(floor);

  // Architectural dark charcoal & gunmetal materials
  const matteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111214',
      roughness: 0.84,
      metalness: 0.12,
      envMapIntensity: 0.35,
      side: THREE.BackSide,
    })
  );

  const centerPanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#292622',
      roughness: 0.72,
      metalness: 0.18,
      envMapIntensity: 0.45,
      side: THREE.BackSide,
    })
  );

  const stepRiserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#25282e',
      roughness: 0.46,
      metalness: 0.52,
      envMapIntensity: 0.95,
      side: THREE.DoubleSide,
    })
  );

  const stepTreadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#202328',
      roughness: 0.42,
      metalness: 0.32,
      envMapIntensity: 0.9,
      side: THREE.DoubleSide,
    })
  );

  const stairLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f5ebd6',
      emissive: new THREE.Color('#f5ebd6'),
      emissiveIntensity: 0.76,
      roughness: 0.28,
      metalness: 0,
      toneMapped: false,
    })
  );

  // 2. Three sweeping curved amphitheater step tiers
  const arcHalfAngle = 0.64 * Math.PI;
  const arcLength = arcHalfAngle * 2;
  const cylThetaStart = Math.PI - arcHalfAngle;
  // RingGeometry sweeps counter-clockwise from +X; align arc center along -Z (floor.rotation.x = -PI/2 maps +Y to -Z)
  const ringThetaStart = Math.PI / 2 - arcHalfAngle;

  const steps: { innerR: number; outerR: number; topY: number; height: number }[] = [
    { innerR: 5.55, outerR: 6.7, topY: AMPHITHEATER_FLOOR_Y + 0.34, height: 0.34 },
    { innerR: 6.7, outerR: 8.2, topY: AMPHITHEATER_FLOOR_Y + 0.68, height: 0.34 },
    { innerR: 8.2, outerR: 11.25, topY: AMPHITHEATER_FLOOR_Y + 1.02, height: 0.34 },
  ];

  steps.forEach((step) => {
    // Riser cylinder facing inward toward the pit
    const riser = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(step.innerR, step.innerR, step.height, 84, 1, true, cylThetaStart, arcLength)),
      stepRiserMat
    );
    riser.position.set(0, step.topY - step.height / 2, AMPHITHEATER_CENTER_Z);
    group.add(riser);

    // Step tread surface
    const tread = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(step.innerR - 0.04, step.outerR, 84, 1, ringThetaStart, arcLength)),
      stepTreadMat
    );
    tread.rotation.x = -Math.PI / 2;
    tread.position.set(0, step.topY, AMPHITHEATER_CENTER_Z);
    group.add(tread);

    // Overhanging bullnose edge lip
    const bullnose = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(step.innerR - 0.015, 0.032, 10, 96, arcLength)),
      stepRiserMat
    );
    bullnose.rotation.x = Math.PI / 2;
    bullnose.rotation.z = Math.PI / 2 - arcHalfAngle;
    bullnose.position.set(0, step.topY - 0.012, AMPHITHEATER_CENTER_Z);
    group.add(bullnose);

    // Recessed sleek LED strip tucked directly under each bullnose overhang
    const ledStrip = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(step.innerR - 0.025, 0.011, 10, 96, arcLength)),
      stairLedMat
    );
    ledStrip.rotation.x = Math.PI / 2;
    ledStrip.rotation.z = Math.PI / 2 - arcHalfAngle;
    ledStrip.position.set(0, step.topY - 0.045, AMPHITHEATER_CENTER_Z);
    group.add(ledStrip);
  });

  // 3. Curved matte-charcoal outer rear wall enclosing the amphitheater (set deep so logo sits far clear)
  const wallR = 11.4;
  const wallH = 7.8;
  const wallArc = 1.42 * Math.PI;
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(wallR, wallR, wallH, 84, 1, true, Math.PI - wallArc / 2, wallArc)),
    matteWallMat
  );
  backWall.position.set(0, AMPHITHEATER_FLOOR_Y + wallH / 2 + 0.9, AMPHITHEATER_CENTER_Z);
  group.add(backWall);

  // Smooth dark architectural center panel framing the STINNZO wall logo (center z = -7.65)
  const centerBayArc = 0.27 * Math.PI;
  const centerBay = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(10.85, 10.85, 6.2, 48, 1, true, Math.PI - centerBayArc / 2, centerBayArc)),
    centerPanelMat
  );
  centerBay.position.set(0, AMPHITHEATER_FLOOR_Y + 3.9, AMPHITHEATER_CENTER_Z);
  group.add(centerBay);

  // Subtle upward lime-green grazing wash behind the left & right slatted acoustic wings
  const wingGlowTex = trackTex(makeWingSlatBacklightTexture());
  const wingWashMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: wingGlowTex,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    })
  );

  const wingSpan = 0.36 * Math.PI;
  const wingOffset = 0.145 * Math.PI;
  for (const dir of [-1, 1]) {
    const startTheta = dir < 0 ? Math.PI - wingOffset - wingSpan : Math.PI + wingOffset;
    const wash = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11.15, 11.15, 5.4, 36, 1, true, startTheta, wingSpan)),
      wingWashMat
    );
    wash.position.set(0, AMPHITHEATER_FLOOR_Y + 3.55, AMPHITHEATER_CENTER_Z);
    group.add(wash);
  }

  // 4. Vertical 3D ribbed dark charcoal acoustic fins along both curved wings (1 InstancedMesh draw call)
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.14, 5.8, 0.62));
  const slatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#302c28',
      roughness: 0.65,
      metalness: 0.25,
      envMapIntensity: 0.85,
    })
  );

  const angles: number[] = [];
  const slatsPerWing = 28;
  const angleMin = 0.145 * Math.PI;
  const angleMax = 0.56 * Math.PI;
  for (let i = 0; i < slatsPerWing; i++) {
    const a = angleMin + (i / (slatsPerWing - 1)) * (angleMax - angleMin);
    angles.push(-a, a);
  }

  const slatMesh = new THREE.InstancedMesh(slatGeo, slatMat, angles.length);
  const dummy = new THREE.Object3D();
  const slatR = 10.65;
  angles.forEach((a, idx) => {
    const sx = Math.sin(a) * slatR;
    const sz = AMPHITHEATER_CENTER_Z - Math.cos(a) * slatR;
    dummy.position.set(sx, AMPHITHEATER_FLOOR_Y + 3.65, sz);
    dummy.rotation.set(0, -a + Math.sign(a) * 0.22, 0);
    dummy.updateMatrix();
    slatMesh.setMatrixAt(idx, dummy.matrix);
  });
  slatMesh.instanceMatrix.needsUpdate = true;
  group.add(slatMesh);

  // 5. Sweeping curved ceiling soffit cove & circular overhead LED ring
  const soffitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#131518',
      roughness: 0.62,
      metalness: 0.35,
      envMapIntensity: 0.5,
      side: THREE.DoubleSide,
    })
  );
  const ceilingCenterZ = -1.85;
  const ceilingY = 4.52;

  const outerSoffit = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(6.1, 12.6, 84)),
    soffitMat
  );
  outerSoffit.rotation.x = Math.PI / 2;
  outerSoffit.position.set(0, ceilingY, ceilingCenterZ);
  group.add(outerSoffit);

  const innerCoveDrop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.1, 6.1, 0.42, 84, 1, true)),
    soffitMat
  );
  innerCoveDrop.position.set(0, ceilingY + 0.19, ceilingCenterZ);
  group.add(innerCoveDrop);

  const overheadLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f5ebd6',
      emissive: new THREE.Color('#f5ebd6'),
      emissiveIntensity: 0.84,
      roughness: 0.24,
      metalness: 0,
      toneMapped: false,
    })
  );

  const overheadRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(6.18, 0.055, 14, 120)),
    overheadLedMat
  );
  overheadRing.rotation.x = Math.PI / 2;
  overheadRing.position.set(0, ceilingY - 0.02, ceilingCenterZ);
  group.add(overheadRing);

  // Recessed ceiling spotlight housings along the upper cove arc
  const puckMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#fff5e0'),
      emissiveIntensity: 2.2,
      toneMapped: false,
    })
  );
  const bezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#202226',
      metalness: 0.75,
      roughness: 0.3,
    })
  );
  for (const px of [-3.9, 0, 3.9]) {
    const pz = px === 0 ? -6.9 : -5.45;
    const housing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.15, 0.12, 24)), bezelMat);
    housing.position.set(px, ceilingY - 0.05, pz);
    const bulbDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.11, 20)), puckMat);
    bulbDisc.rotation.x = Math.PI / 2;
    bulbDisc.position.set(px, ceilingY - 0.112, pz);
    group.add(housing, bulbDisc);
  }

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return { group, dispose };
}
