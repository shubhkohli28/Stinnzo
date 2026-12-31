import { brushedWall } from './brushed-wall';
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

  // Smooth architectural grazing wash rising from the lower cove behind the brushed fins
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(220, 224, 232, 0.05)');
  grad.addColorStop(0.22, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.62, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.86, 'rgba(235, 236, 230, 0.09)');
  grad.addColorStop(1.0, 'rgba(242, 240, 232, 0.24)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLogoBackdropHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 128, 12, 256, 128, 240);
  grad.addColorStop(0.0, 'rgba(225, 230, 228, 0.16)');
  grad.addColorStop(0.38, 'rgba(200, 212, 195, 0.08)');
  grad.addColorStop(0.75, 'rgba(180, 190, 185, 0.02)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHonedConcreteTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = normalCanvas.width = size;
  colorCanvas.height = roughCanvas.height = normalCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const nCtx = normalCanvas.getContext('2d')!;

  // Large soft matte concrete roughness blotches (0.45–0.65 -> 115–166), repeat (4, 4)
  cCtx.fillStyle = 'rgb(218,218,220)';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(140,140,140)';
  rCtx.fillRect(0, 0, size, size);

  let seed = 48271;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 48 + rand() * 140;
    const light = rand() > 0.5;
    const shade = light ? 230 : 196;
    const cGrad = cCtx.createRadialGradient(x, y, 0, x, y, rad);
    cGrad.addColorStop(0, `rgba(${shade},${shade},${shade},0.12)`);
    cGrad.addColorStop(1, 'rgba(218,218,220,0)');
    cCtx.fillStyle = cGrad;
    cCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const rShade = light ? 115 : 166;
    const rGrad = rCtx.createRadialGradient(x, y, 0, x, y, rad);
    rGrad.addColorStop(0, `rgba(${rShade},${rShade},${rShade},0.28)`);
    rGrad.addColorStop(1, 'rgba(140,140,140,0)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Subtle dark stone tile seams (#0a0a0a, thin 1px)
  cCtx.strokeStyle = 'rgba(10,10,10,0.45)';
  cCtx.lineWidth = 1;
  rCtx.strokeStyle = 'rgb(166,166,166)';
  rCtx.lineWidth = 1;
  for (const offset of [0, size / 2]) {
    cCtx.beginPath();
    cCtx.moveTo(offset, 0);
    cCtx.lineTo(offset, size);
    cCtx.moveTo(0, offset);
    cCtx.lineTo(size, offset);
    cCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(offset, 0);
    rCtx.lineTo(offset, size);
    rCtx.moveTo(0, offset);
    rCtx.lineTo(size, offset);
    rCtx.stroke();
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.anisotropy = 4;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    colorMap: wrap(colorCanvas, true),
    roughnessMap: wrap(roughCanvas, false),
  };
}

// Fine matte microcement panel texture for center STINNZO back wall (no brushed lines)
function makeMicrocementWallTextures() {
  const size = 256;
  const roughCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  roughCanvas.width = normalCanvas.width = size;
  roughCanvas.height = normalCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const nCtx = normalCanvas.getContext('2d')!;

  let seed = 31337;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  // Roughness variation strictly between 0.55 (140) and 0.75 (191)
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const n = rand();
    heights[i] = n;
    const v = Math.round(140 + n * 51);
    rImg.data[i * 4] = v;
    rImg.data[i * 4 + 1] = v;
    rImg.data[i * 4 + 2] = v;
    rImg.data[i * 4 + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);

  const nImg = nCtx.createImageData(size, size);
  const strength = 0.8;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x + size - 1) % size;
      const xp = (x + 1) % size;
      const ym = (y + size - 1) % size;
      const yp = (y + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, nz);
      const i = (y * size + x) * 4;
      nImg.data[i] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[i + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[i + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nImg.data[i + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const wrap = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    tex.anisotropy = 4;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  };

  return {
    roughnessMap: wrap(roughCanvas),
    normalMap: wrap(normalCanvas),
  };
}

// Photo-authentic directional brushed anodized titanium/gunmetal panel texture (zero painted grid lines)
function makeBrushedMetalPanelTextures() {
  const width = 512;
  const height = 512;
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = normalCanvas.width = width;
  colorCanvas.height = roughCanvas.height = normalCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const nCtx = normalCanvas.getContext('2d')!;

  let seed = 8191;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  // Silky vertical hairline brushed strokes + subtle broad satin sheen gradient
  const baseGrad = cCtx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0.0, 'rgb(52,55,60)');
  baseGrad.addColorStop(0.5, 'rgb(64,67,73)');
  baseGrad.addColorStop(1.0, 'rgb(48,51,56)');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, width, height);

  rCtx.fillStyle = 'rgb(96,96,96)';
  rCtx.fillRect(0, 0, width, height);

  // Broad soft metallic mill-sheen variation
  for (let i = 0; i < 64; i++) {
    const x = rand() * width;
    const w = 18 + rand() * 54;
    const bright = rand() > 0.5;
    const alpha = 0.03 + rand() * 0.04;
    cCtx.fillStyle = bright ? `rgba(118,124,134,${alpha})` : `rgba(22,24,27,${alpha})`;
    cCtx.fillRect(x, 0, w, height);
    rCtx.fillStyle = bright ? `rgba(74,74,74,${alpha * 2})` : `rgba(138,138,138,${alpha * 2})`;
    rCtx.fillRect(x, 0, w, height);
  }

  // Fine continuous directional brushed aluminum grain (no snow speckles)
  for (let x = 0; x < width; x++) {
    const s = (rand() - 0.5) * 18;
    const r = Math.max(20, Math.min(130, 60 + s));
    const alpha = 0.14 + rand() * 0.14;
    cCtx.fillStyle = `rgba(${r},${r + 2},${r + 5},${alpha})`;
    cCtx.fillRect(x, 0, 1, height);

    const rg = Math.max(62, Math.min(146, 98 - s * 1.4));
    rCtx.fillStyle = `rgba(${rg},${rg},${rg},0.22)`;
    rCtx.fillRect(x, 0, 1, height);
  }

  // Subtle horizontal brushed micro-breaks for realistic rolled-metal finish
  for (let i = 0; i < 900; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 18 + rand() * 90;
    const v = 42 + Math.floor(rand() * 44);
    cCtx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.09)`;
    cCtx.fillRect(x, y, 1, len);
  }

  const src = cCtx.getImageData(0, 0, width, height).data;
  const nImg = nCtx.createImageData(width, height);
  const strength = 1.1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const xm = (x + width - 1) % width;
      const xp = (x + 1) % width;
      const dx = (src[(y * width + xp) * 4] - src[(y * width + xm) * 4]) / 255 * strength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(dx, nz);
      const i = (y * width + x) * 4;
      nImg.data[i] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[i + 1] = 128;
      nImg.data[i + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nImg.data[i + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    tex.anisotropy = 4;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    colorMap: wrap(colorCanvas, true),
    roughnessMap: wrap(roughCanvas, false),
    normalMap: wrap(normalCanvas, false),
  };
}

export function applyPlanarFloorUvs(geometry: THREE.BufferGeometry, tileSize = 6.5) {
  const pos = geometry.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / tileSize;
    uv[i * 2 + 1] = pos.getY(i) / tileSize;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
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

  // Locked ultra-matte dark floor so no light can create a blown white patch or mirror sheen
  const floorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0d0e0f',
      metalness: 0,
      roughness: 0.8,
      envMapIntensity: 0.15,
      clearcoat: 0,
      specularIntensity: 0.2,
    })
  );
  const floorGeo = trackGeo(new THREE.CircleGeometry(15.2, 84));
  applyPlanarFloorUvs(floorGeo);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, AMPHITHEATER_FLOOR_Y, AMPHITHEATER_CENTER_Z);
  floor.receiveShadow = true;
  group.add(floor);

  // Architectural dark charcoal & gunmetal materials
  const matteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: steelWings ? '#0a0a0a' : '#131313',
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
        const wear = cloud(x,y) * 28 + oxide(x,y) * 20 + grain * 30 + fleck * 22;
        const shade = edge < 2 ? 42 : edge < 5 ? 228 : 168 + wear + 14 * Math.cos(Math.floor((x+128)/256)*4);
        pigment[i] = pigment[i+1] = pigment[i+2] = byte(shade);
        surface[i] = byte(edge < 2 ? 8 : 148 + grain * 42 + fleck * 34);
        surface[i+1] = byte(172 - wear * 1.9);
        surface[i+3] = pigment[i+3] = 255;
      }
    }
    const map = (pixels: Uint8Array) => {
      const texture = trackTex(new THREE.DataTexture(pixels, w, h));
      texture.anisotropy = 8;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      return texture;
    };
    centerPanelMat.color.set('#52565d');
    centerPanelMat.map = map(pigment);
    centerPanelMat.roughnessMap = centerPanelMat.bumpMap = map(surface);
    centerPanelMat.roughness = 0.92;
    centerPanelMat.metalness = 0.68;
    centerPanelMat.envMapIntensity = 0.95;
    centerPanelMat.bumpScale = 0.032;
  }

  // Curved outer wall shell enclosing the amphitheater (behind fins & panels)
  const wallR = 11.4;
  const wallH = 7.8;
  const wallArc = 1.42 * Math.PI;
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(wallR, wallR, wallH, 84, 1, true, Math.PI - wallArc / 2, wallArc)),
    matteWallMat
  );
  backWall.position.set(0, AMPHITHEATER_FLOOR_Y + wallH / 2, AMPHITHEATER_CENTER_Z);
  group.add(backWall);

  // Matte dark microcement center panel behind the STINNZO logo
  const wallTex = makeMicrocementWallTextures();
  trackTex(wallTex.roughnessMap);
  trackTex(wallTex.normalMap);
  const centerBayArc = 0.27 * Math.PI;
  const centerBay = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(10.85, 10.85, 6.8, 64, 1, true, Math.PI - centerBayArc / 2, centerBayArc)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#1c1e20',
        metalness: 0.1,
        roughness: 0.65,
        roughnessMap: wallTex.roughnessMap,
        normalMap: wallTex.normalMap,
        normalScale: new THREE.Vector2(0.15, 0.15),
        envMapIntensity: 0.5,
        side: THREE.BackSide,
      })
    )
  );
  centerBay.position.set(0, AMPHITHEATER_FLOOR_Y + 3.4, AMPHITHEATER_CENTER_Z);
  group.add(centerBay);

  // Two subtle dark vertical seam grooves where center panel meets the slat walls (#0a0a0a, width 0.02)
  const seamGrooveMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#0a0a0a',
    })
  );
  for (const dir of [-1, 1]) {
    const a = dir * (centerBayArc / 2);
    const px = Math.sin(a) * 10.78;
    const pz = AMPHITHEATER_CENTER_Z - Math.cos(a) * 10.78;
    const groove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 6.78, 0.08)), seamGrooveMat);
    groove.position.set(px, AMPHITHEATER_FLOOR_Y + 3.39, pz);
    groove.rotation.y = -a;
    group.add(groove);
  }

  // Subtle upward warm grazing wash behind the left & right slatted acoustic wings
  const wingGlowTex = trackTex(makeWingSlatBacklightTexture());
  const wingWashMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: wingGlowTex,
      transparent: true,
      opacity: 0.92,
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

  // Rigid, uniform straight metal plates (depth 0.14, bevel radius 0.01, smoothness 2).
  const slatHeight = 6.5;
  const slatGeo = trackGeo(steelWings
    ? new RoundedBoxGeometry(0.345, slatHeight, 0.14, 2, 0.01)
    : new THREE.BoxGeometry(0.16, slatHeight, 0.62));
  if (steelWings) {
    // The recessed returns receive less bounce light than the brushed faces.
    const positions = slatGeo.getAttribute('position');
    const normals = slatGeo.getAttribute('normal');
    const colors = new THREE.BufferAttribute(new Float32Array(positions.count * 3), 3);
    for (let i = 0; i < positions.count; i++) {
      const face = Math.max(0, normals.getZ(i));
      // Calibrate recess gradient to the actual 0.14 plate depth (-0.07 to +0.07)
      const recess = THREE.MathUtils.smoothstep(positions.getZ(i), -0.07, 0.07);
      const shade = 0.14 + 0.30 * recess + 0.56 * face;
      colors.setXYZ(i, shade, shade, shade);
    }
    slatGeo.setAttribute('color', colors);
  }
  const slatMat = trackMat(steelWings ? brushedWall(trackTex) : new THREE.MeshStandardMaterial({
    color: '#222222', roughness: 0.65, metalness: 0.25, envMapIntensity: 0.85,
  }));

  const angles: number[] = [];
  const slatsPerWing = 28;
  const angleMin = 0.145 * Math.PI;
  const angleMax = 0.56 * Math.PI;
  for (let i = 0; i < slatsPerWing; i++) {
    const a = angleMin + (i / (slatsPerWing - 1)) * (angleMax - angleMin);
    angles.push(-a, a);
  }

  const slatMesh = new THREE.InstancedMesh(slatGeo, slatMat, angles.length);
  const plateVars = new Float32Array(angles.length * 2);
  let pSeed = 9187;
  const pRand = () => (pSeed = (Math.imul(pSeed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const dummy = new THREE.Object3D();
  const slatR = 10.65;
  angles.forEach((a, idx) => {
    const sx = Math.sin(a) * slatR;
    const sz = AMPHITHEATER_CENTER_Z - Math.cos(a) * slatR;
    dummy.position.set(sx, AMPHITHEATER_FLOOR_Y + 3.28, sz);
    const tilt = steelWings ? 0.18 : 0.22;
    dummy.rotation.set(0, -a + Math.sign(a) * tilt, 0);
    dummy.updateMatrix();
    if (steelWings) {
      slatMesh.setColorAt(idx, new THREE.Color(1, 1, 1));
      // x: randomized texture offset.x; y: normalized roughness variation (0.38–0.48)
      plateVars[idx * 2] = pRand() * 2.0;
      plateVars[idx * 2 + 1] = pRand();
    }
    slatMesh.setMatrixAt(idx, dummy.matrix);
  });
  if (steelWings) {
    slatGeo.setAttribute('aPlateVar', new THREE.InstancedBufferAttribute(plateVars, 2));
  }
  slatMesh.instanceMatrix.needsUpdate = true;
  group.add(slatMesh);

  // Follow the slats' curvature. Finish the fins at floor level.
  const trimMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#08090a', metalness: 0.68, roughness: 0.44,
  }));
  const trimHeight = 0.105;
  const slatTop = AMPHITHEATER_FLOOR_Y + 3.28 + slatHeight / 2;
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

  // 5. Sweeping curved ceiling soffit cove & recessed circular overhead LED ring
  const soffitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0a0a0b',
      roughness: 0.6,
      metalness: 0.15,
      envMapIntensity: 0.2,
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

  // Subtle warm grazing glow inside the circular ceiling pocket so the LED ring feels recessed
  const coveBounce = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.07, 6.07, 0.36, 84, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: wingGlowTex,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  coveBounce.position.set(0, ceilingY + 0.16, ceilingCenterZ);
  group.add(coveBounce);

  const overheadLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 2.2,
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
  // Dark recessed ceiling ring housing sitting just above & around the light ring
  const housingRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(6.24, 0.13, 14, 120)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0a0a0b',
        roughness: 0.6,
        metalness: 0.2,
        envMapIntensity: 0.2,
      })
    )
  );
  housingRing.rotation.x = Math.PI / 2;
  housingRing.position.set(0, ceilingY + 0.04, ceilingCenterZ);
  group.add(housingRing);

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
