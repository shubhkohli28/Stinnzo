import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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

function makeWingSlatBacklightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Even, gentle upward warm grazing wash along the lower slat cove (~35% softer)
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.58, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.85, 'rgba(237, 235, 230, 0.07)');
  grad.addColorStop(1.0, 'rgba(237, 235, 230, 0.19)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeContactShadowTexture(baseRing = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'black');
  if (baseRing) {
    grad.addColorStop(1.06 / 1.3, 'black');
    grad.addColorStop(1.18 / 1.3, 'rgba(0, 0, 0, 0.5)');
  } else {
    grad.addColorStop(0.64, 'black');
    grad.addColorStop(0.8, 'rgba(0, 0, 0, 0.78)');
    grad.addColorStop(0.94, 'rgba(0, 0, 0, 0.12)');
  }
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type AmphitheaterArchitectureRig = {
  floor: THREE.Mesh<THREE.CircleGeometry, THREE.MeshPhysicalMaterial>;
  group: THREE.Group;
  dispose: () => void;
};

export function createAmphitheaterArchitecture(steelWings = false): AmphitheaterArchitectureRig {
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

  // Smooth black floor. Only studio lighting and the environment drive the sheen.
  const floorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#090909',
      roughness: 0.56,
      metalness: 0.08, specularIntensity: 0.09,
      clearcoat: 0,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.45,
    })
  );
  const floorGeo = trackGeo(new THREE.CircleGeometry(15.2, 84));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, AMPHITHEATER_FLOOR_Y, AMPHITHEATER_CENTER_Z);
  floor.receiveShadow = true;
  group.add(floor);

  // Architectural dark charcoal & gunmetal materials
  const matteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#131313',
      roughness: 0.84,
      metalness: 0.12,
      envMapIntensity: 0.35,
      side: THREE.BackSide,
    })
  );

  const centerPanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#161616',
      roughness: 0.72,
      metalness: 0.18,
      envMapIntensity: 0.45,
      side: THREE.BackSide,
    })
  );

  if (steelWings) {
    // Broad mill-scale mottling, directional abrasion and recessed joints
    // share the same UV coordinates across the curved rear bay.
    const w = 1024, h = 768;
    const pigment = new Uint8Array(w * h * 4);
    const surface = new Uint8Array(w * h * 4);
    let state = 2731;
    const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5;
    const field = (sx: number, sy: number) => {
      const columns = Math.ceil(w / sx) + 1;
      const values = Float32Array.from({ length: columns * (Math.ceil(h / sy) + 1) }, rand);
      return (x: number, y: number) => {
        const i = Math.floor(x / sx) + columns * Math.floor(y / sy);
        const u = (x % sx) / sx, v = (y % sy) / sy;
        return (values[i] * (1-u) + values[i+1] * u) * (1-v) +
          (values[i+columns] * (1-u) + values[i+columns+1] * u) * v;
      };
    };
    const cloud = field(81, 97), oxide = field(13, 18), brush = field(2, 75);
    const byte = (n: number) => Math.min(255, Math.max(0, n));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * w + x);
        const u = (x + 128) % 256, v = (y + 192) % 384;
        const edge = Math.min(u, 255-u, v, 383-v);
        const grain = brush(x,y), fleck = rand();
        const wear = cloud(x,y) * 32 + oxide(x,y) * 23 + grain * 24 + fleck * 28;
        const shade = edge < 2 ? 68 : edge < 4 ? 235 : 177 + wear + 7 * Math.cos(Math.floor((x+128)/256)*4);
        pigment[i] = pigment[i+1] = pigment[i+2] = byte(shade);
        surface[i] = byte(edge < 2 ? 15 : 148 + grain * 26 + fleck * 22);
        surface[i+1] = byte(162 - wear * 1.4);
        surface[i+3] = pigment[i+3] = 255;
      }
    }
    const map = (pixels: Uint8Array) => {
      const texture = trackTex(new THREE.DataTexture(pixels, w, h));
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      return texture;
    };
    centerPanelMat.color.set('#222325');
    centerPanelMat.map = map(pigment);
    centerPanelMat.roughnessMap = centerPanelMat.bumpMap = map(surface);
    centerPanelMat.roughness = 1;
    centerPanelMat.metalness = 0.49;
    centerPanelMat.bumpScale = 0.022;
  }

  // 3. Curved matte-charcoal outer rear wall enclosing the amphitheater (set deep so logo sits far clear)
  const wallR = 11.4;
  const wallH = 7.8;
  const wallArc = 1.42 * Math.PI;
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(wallR, wallR, wallH, 84, 1, true, Math.PI - wallArc / 2, wallArc)),
    matteWallMat
  );
  backWall.position.set(0, AMPHITHEATER_FLOOR_Y + wallH / 2, AMPHITHEATER_CENTER_Z);
  group.add(backWall);

  // Smooth dark architectural center panel framing the STINNZO wall logo (center z = -7.65)
  const centerBayArc = 0.27 * Math.PI;
  const centerBay = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(10.85, 10.85, 6.8, 48, 1, true, Math.PI - centerBayArc / 2, centerBayArc)),
    centerPanelMat
  );
  centerBay.position.set(0, AMPHITHEATER_FLOOR_Y + 3.4, AMPHITHEATER_CENTER_Z);
  group.add(centerBay);

  // Subtle upward warm grazing wash behind the left & right slatted acoustic wings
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
  const slatGeo = trackGeo(steelWings
    ? new RoundedBoxGeometry(0.32, 6.5, 0.62, 2, 0.022)
    : new THREE.BoxGeometry(0.16, 6.5, 0.62));
  const slatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#222222',
      roughness: 0.65,
      metalness: 0.25,
      envMapIntensity: 0.85,
    })
  );

  if (steelWings) {
    // Long vertical brush marks with fine pits. Pack roughness in green
    // and bump height in red so both maps share a single GPU texture.
    const width = 64, height = 512;
    const streaks = new Uint8Array(width * height * 4);
    const data = new Uint8Array(width * height * 4);
    let seed = 418;
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    for (let x = 0; x < width; x++) {
      const grain = random() - 0.5;
      for (let y = 0; y < height; y++) {
        const i = (y * width + x) * 4;
        const pit = random() - 0.5;
        const shade = 185 + 88 * grain + 36 * pit;
        streaks[i] = streaks[i+1] = streaks[i+2] = shade;
        streaks[i+3] = 255;
        data[i] = 128 + grain * 32 + pit * 18;
        data[i + 1] = 151 + grain * 48 + pit * 26;
        data[i + 3] = 255;
      }
    }
    const finish = trackTex(new THREE.DataTexture(data, width, height));
    finish.generateMipmaps = true;
    finish.minFilter = THREE.LinearMipmapLinearFilter;
    finish.magFilter = THREE.LinearFilter;
    finish.needsUpdate = true;
    const brushed = trackTex(new THREE.DataTexture(streaks, width, height));
    brushed.generateMipmaps = true;
    brushed.minFilter = THREE.LinearMipmapLinearFilter;
    brushed.magFilter = THREE.LinearFilter;
    brushed.needsUpdate = true;
    slatMat.map = brushed;
    slatMat.color.set('#484b4e');
    slatMat.metalness = 0.72;
    slatMat.roughness = 1;
    slatMat.roughnessMap = finish;
    slatMat.bumpMap = finish;
    slatMat.bumpScale = 0.012;
  }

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
    dummy.position.set(sx, AMPHITHEATER_FLOOR_Y + 3.28, sz);
    dummy.rotation.set(0, -a + Math.sign(a) * 0.22, 0);
    dummy.updateMatrix();
    if (steelWings) {
      const shade = 0.91 + 0.09 * Math.sin(idx * 7.31);
      slatMesh.setColorAt(idx, new THREE.Color(shade, shade, shade));
    }
    slatMesh.setMatrixAt(idx, dummy.matrix);
  });
  slatMesh.instanceMatrix.needsUpdate = true;
  group.add(slatMesh);

  // Follow the slats' curvature. Finish the fins at floor level.
  const trimMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#08090a', metalness: 0.68, roughness: 0.44,
  }));
  const trimHeight = 0.105;
  const slatTop = AMPHITHEATER_FLOOR_Y + 3.28 + slatGeo.parameters.height / 2;
  const slatFoot = AMPHITHEATER_FLOOR_Y;
  const margin = 0.014;
  for (const start of [-Math.PI / 2 - angleMax, -Math.PI / 2 + angleMin]) {
    const end = start + angleMax - angleMin;
    const profile = new THREE.Shape();
    profile.absarc(0, 0, slatR + 0.33, start - margin, end + margin, false);
    profile.absarc(0, 0, slatR - 0.34, end + margin, start - margin, true);
    profile.closePath();
    const trimGeo = trackGeo(new THREE.ExtrudeGeometry(profile, {
      depth: trimHeight, bevelEnabled: false, curveSegments: 32,
    }));
    trimGeo.rotateX(Math.PI / 2);
    for (const y of [slatTop + 0.012, slatFoot + trimHeight]) {
      const bar = new THREE.Mesh(trimGeo, trimMat);
      bar.position.set(0, y, AMPHITHEATER_CENTER_Z);
      group.add(bar);
    }
  }

  // 5. Sweeping curved ceiling soffit cove & circular overhead LED ring
  const soffitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#10100f',
      roughness: 0.62,
      metalness: 0.35,
      envMapIntensity: 0.5,
      side: THREE.DoubleSide,
    })
  );
  const ceilingCenterZ = -1.85;
  const ceilingY = 4.52;
  const canopy = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(6.12, 96)), soffitMat);
  canopy.rotation.x = Math.PI / 2;
  canopy.position.set(0, ceilingY + 0.39, ceilingCenterZ);
  group.add(canopy);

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
      color: '#fafaf8',
      emissive: new THREE.Color('#fafaf8'),
      emissiveIntensity: 1.4,
      roughness: 0.24,
      metalness: 0,
      toneMapped: false,
    })
  );

  overheadLedMat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight = totalEmissiveRadiance;
      #include <opaque_fragment>
    `);
  };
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
    slatMesh.dispose();
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return { group, floor, dispose };
}
