import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import {
  AMPHITHEATER_CENTER_Z,
  AMPHITHEATER_FLOOR_Y,
  applyPlanarFloorUvs,
  createAmphitheaterArchitecture,
} from './amphitheater-stage-3d';

export type PodiumModelSpec = {
  id: string;
  name: string;
  shortLabel: string;
  category: string;
  tagline: string;
  href: string;
  homePos: THREE.Vector3;
  labelOffset: THREE.Vector3;
  homeScale: number;
  homeYaw: number;
  podiumRadius: number;

};

export type PodiumAssembly = {
  spec: PodiumModelSpec;
  root: THREE.Group;
  turntable: THREE.Group;
  podiumGroup: THREE.Group;

  hitTarget: THREE.Mesh;
  modelGroup: THREE.Group;
  productShadow: THREE.Mesh;
  castShadowPlane: THREE.Mesh;
  reflectionPlane: THREE.Mesh;
  fitShadow: (size: THREE.Vector3) => void;
  refreshReflection?: () => void;
  hoverAmount: number;
};

export type PodiumStageRig = {
  root: THREE.Group;
  assemblies: PodiumAssembly[];
  deck: THREE.Group;
  brandLogo: THREE.Group;
  mistSprites: THREE.Sprite[];
  hitTargets: THREE.Mesh[];
  dispose: () => void;
};

const STINNZO_LOGO_PATHS: { d: string; x: number; accent?: boolean }[] = [
  {
    x: 68.26,
    d: 'M 11.6875 0 L 28.46875 0 C 49.453125 0 62.796875 -25.203125 50.8125 -43.375 L 24.421875 -82.6875 C 22.78125 -85.828125 22.1875 -89.59375 22.9375 -93.484375 C 24.578125 -100.984375 31.46875 -104.75 38.671875 -104.890625 L 51.25 -105.046875 L 51.25 -120.046875 L 36.5625 -120.046875 C 23.234375 -120.046875 11.390625 -110.75 8.390625 -97.390625 C 6 -87.34375 9 -78.484375 15.59375 -69.921875 L 36.875 -39.015625 C 42.109375 -28.96875 38.515625 -15 27.734375 -15 L 11.6875 -15 Z',
  },
  {
    x: 118.32,
    d: 'M 7.5 -105.046875 L 29.96875 -105.046875 L 29.96875 0 L 44.96875 0 L 44.96875 -105.046875 L 67.4375 -105.046875 L 67.4375 -120.046875 L 7.5 -120.046875 Z',
  },
  {
    x: 184.12,
    d: 'M 7.5 0 L 22.484375 0 L 22.484375 -120.046875 L 7.5 -120.046875 Z',
  },
  {
    x: 208.7,
    d: 'M 52.453125 0 L 67.4375 0 L 67.4375 -120.046875 L 52.453125 -120.046875 L 52.453125 -81.484375 L 7.5 -120.046875 L 7.5 0 L 22.484375 0 L 22.484375 -87.484375 L 52.453125 -61.828125 Z',
  },
  {
    x: 278.24,
    d: 'M 52.453125 0 L 67.4375 0 L 67.4375 -120.046875 L 52.453125 -120.046875 L 52.453125 -81.484375 L 7.5 -120.046875 L 7.5 0 L 22.484375 0 L 22.484375 -87.484375 L 52.453125 -61.828125 Z',
  },
  {
    x: 344.04,
    d: 'M 40.3125 -105.046875 L 7.5 0 L 60.84375 0 L 60.84375 -15 L 27.875 -15 L 60.703125 -120.046875 L 7.5 -120.046875 L 7.5 -105.046875 Z',
  },
  {
    x: 392.01,
    accent: true,
    d: 'M 7.5 -60.03125 C 7.5 -26.859375 34.328125 0 67.4375 0 C 100.5625 0 127.390625 -26.859375 127.390625 -60.03125 C 127.390625 -93.1875 100.5625 -120.046875 67.4375 -120.046875 C 34.328125 -120.046875 7.5 -93.1875 7.5 -60.03125 Z M 22.484375 -60.03125 C 22.484375 -84.9375 42.5625 -105.046875 67.4375 -105.046875 C 92.328125 -105.046875 112.40625 -84.9375 112.40625 -60.03125 C 112.40625 -35.109375 92.328125 -15 67.4375 -15 C 42.5625 -15 22.484375 -35.109375 22.484375 -60.03125 Z',
  },
];

const deckY = AMPHITHEATER_FLOOR_Y + 0.72;
export const TURNTABLE_RADIUS = 4.18;
function slot(degrees: number) {
  const angle = THREE.MathUtils.degToRad(degrees);
  return new THREE.Vector3(TURNTABLE_RADIUS * Math.sin(angle), deckY, TURNTABLE_RADIUS * Math.cos(angle));
}

export const PODIUM_SPECS: PodiumModelSpec[] = [
  {
    id: 'x6',
    name: 'Stinnzo X6 Dashcam',
    shortLabel: 'Stinnzo X6',
    category: '4K DASHCAM',
    tagline: 'Compact front-facing 4K dashcam with precision optical lens & vent cooling.',
    href: '/products',
    homePos: slot(-90),
    labelOffset: new THREE.Vector3(0, 1.5, 0),
    homeScale: 1.0,
    homeYaw: 0.26,
    podiumRadius: 1.48,
  },
  {
    id: 'x80',
    name: 'Stinnzo Diamond X80',
    shortLabel: 'Diamond X80',
    category: 'FLAGSHIP ANDROID DISPLAY',
    tagline: 'Dual-rotary diamond control deck with wide-angle smart cockpit interface.',
    href: '/products',
    homePos: slot(0),
    labelOffset: new THREE.Vector3(0, 1.15, 0),
    homeScale: 1.0,
    homeYaw: 0,
    podiumRadius: 1.32,
  },
  {
    id: 'x8',
    name: 'Stinnzo X8 Dashcam',
    shortLabel: 'Stinnzo X8',
    category: 'TRI-CHANNEL DASHCAM',
    tagline: 'Multi-angle cabin & highway recorder with twin articulated side pods.',
    href: '/products',
    homePos: slot(90),
    labelOffset: new THREE.Vector3(0, 1.54, 0),
    homeScale: 1.0,
    homeYaw: -0.26,
    podiumRadius: 1.48,
  },
  {
    id: 'asm',
    name: 'Stinnzo Crystal',
    shortLabel: 'Crystal',
    category: 'STINNZO DISPLAY',
    tagline: 'Crystal cockpit display with dual rotary controls.',
    href: '/products',
    homePos: slot(180),
    labelOffset: new THREE.Vector3(0, 1.4, 0),
    homeScale: 1,
    homeYaw: 0,
    podiumRadius: 1.4,
  },
];

// A small, blurred view from below projects the base of the actual hardware
// onto its deck. Only run on model load and WebGL context restoration.
function bakeDeckReflection(renderer: THREE.WebGLRenderer, model: THREE.Group, radius: number, target: THREE.WebGLRenderTarget) {
  const capture = new THREE.Scene();
  capture.background = new THREE.Color(0);
  const copy = model.clone();
  const finishes: THREE.MeshBasicMaterial[] = [];
  const unlit = (material: THREE.MeshStandardMaterial) => {
    const finish = new THREE.MeshBasicMaterial({ map: material.map, color: material.color });
    finishes.push(finish);
    return finish;
  };
  copy.traverse(node => {
    if (node instanceof THREE.Mesh) {
      node.material = Array.isArray(node.material) ? node.material.map(unlit) : unlit(node.material);
    }
  });
  capture.add(copy);
  const halfHeight = radius * 0.45;
  const camera = new THREE.OrthographicCamera(-radius, radius, halfHeight, -halfHeight, 0.01, 12);
  camera.position.set(0, -2.25, 4.465);
  camera.lookAt(0, 0.024, 0);
  const previous = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    renderer.render(capture, camera);
  } finally {
    renderer.setRenderTarget(previous);
    finishes.forEach(finish => finish.dispose());
  }
}

export function createShowroomPodiumRig(renderer: THREE.WebGLRenderer): PodiumStageRig {
  const root = new THREE.Group();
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



  // Fine vertical brushed-metal roughness: subtle studio reflections, not a noisy texture.
  const brushCanvas = document.createElement('canvas');
  brushCanvas.width = 512;
  brushCanvas.height = 256;
  const brushCtx = brushCanvas.getContext('2d')!;
  brushCtx.fillStyle = 'rgb(178,178,178)';
  brushCtx.fillRect(0, 0, brushCanvas.width, brushCanvas.height);
  let brushSeed = 9271;
  for (let x = 0; x < brushCanvas.width; x++) {
    brushSeed = (brushSeed * 16807) % 2147483647;
    const value = 166 + (brushSeed / 2147483647) * 25;
    brushCtx.fillStyle = `rgba(${value},${value},${value},0.16)`;
    brushCtx.fillRect(x, 0, 1, brushCanvas.height);
  }
  const brushedRoughness = trackTex(new THREE.CanvasTexture(brushCanvas));
  brushedRoughness.wrapS = THREE.RepeatWrapping;
  brushedRoughness.wrapT = THREE.RepeatWrapping;
  brushedRoughness.repeat.set(2, 1);
  brushedRoughness.anisotropy = 4;

  // Match the wide hardware bases instead of losing contact at the ends
  // of an ellipse. The feather stays inside the existing rotating footprint.
  const reflectionTargets: THREE.WebGLRenderTarget[] = [];
  function frontContactMaterial(specOpacity = 0.6) {
    const target = new THREE.WebGLRenderTarget(128, 64, {
      generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    });
    reflectionTargets.push(target);
    const footprint = new THREE.Vector2(1, 1);
    const opacityUniform = { value: specOpacity };
    const material = trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true,
      polygonOffset: true, polygonOffsetFactor: -1,
      uniforms: {
        opacity: opacityUniform, footprint: { value: footprint }, hardware: { value: target.texture },
      },
      vertexShader: `
        varying vec2 deck;
        void main() {
          deck = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 deck;
        uniform vec2 footprint;
        uniform float opacity;
        uniform sampler2D hardware;
        void main() {
          float fade = 1.0 - smoothstep(0.68, 0.90, length(deck));
          // Tight dark core elongated left-right following the hardware base, soft blur outward
          vec2 p = vec2(deck.x / max(footprint.x * 1.08, 0.35), deck.y / max(footprint.y * 0.85, 0.25));
          float core = 1.0 - smoothstep(0.28, 0.92, length(p));
          float contact = opacity * core;
          vec3 reflected = textureLod(hardware, vec2(deck.x, -deck.y) * 0.5 + 0.5, 2.35).rgb;
          gl_FragColor = vec4(0.14 * sqrt(reflected) * (1.0 - contact), contact) * fade;
        }
      `,
    }));
    return { target, footprint, material, opacityUniform };
  }
  // Soft noise maps for platform top (roughness 0.35–0.55, repeat 6×6) and brushed rim (0.30–0.45)
  const stageSize = 256;
  const stageRoughCanvas = document.createElement('canvas');
  const stageNormalCanvas = document.createElement('canvas');
  const rimRoughCanvas = document.createElement('canvas');
  stageRoughCanvas.width = stageNormalCanvas.width = stageSize;
  stageRoughCanvas.height = stageNormalCanvas.height = stageSize;
  rimRoughCanvas.width = 512;
  rimRoughCanvas.height = 64;
  const srCtx = stageRoughCanvas.getContext('2d')!;
  const snCtx = stageNormalCanvas.getContext('2d')!;
  const rrCtx = rimRoughCanvas.getContext('2d')!;
  let stSeed = 51423;
  const stRand = () => (stSeed = (Math.imul(stSeed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const srImg = srCtx.createImageData(stageSize, stageSize);
  const stHeights = new Float32Array(stageSize * stageSize);
  for (let i = 0; i < stageSize * stageSize; i++) {
    const n = stRand();
    stHeights[i] = n;
    // Direct roughness encoding 0.42–0.60 -> 107–153 (average ~0.50 with roughness: 1.0)
    const v = Math.round(107 + n * 46);
    srImg.data[i * 4] = srImg.data[i * 4 + 1] = srImg.data[i * 4 + 2] = v;
    srImg.data[i * 4 + 3] = 255;
  }
  srCtx.putImageData(srImg, 0, 0);
  const snImg = snCtx.createImageData(stageSize, stageSize);
  for (let y = 0; y < stageSize; y++) {
    for (let x = 0; x < stageSize; x++) {
      const xm = (x + stageSize - 1) % stageSize;
      const xp = (x + 1) % stageSize;
      const ym = (y + stageSize - 1) % stageSize;
      const yp = (y + 1) % stageSize;
      const dx = (stHeights[y * stageSize + xp] - stHeights[y * stageSize + xm]) * 0.7;
      const dy = (stHeights[yp * stageSize + x] - stHeights[ym * stageSize + x]) * 0.7;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const i = (y * stageSize + x) * 4;
      snImg.data[i] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      snImg.data[i + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      snImg.data[i + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      snImg.data[i + 3] = 255;
    }
  }
  snCtx.putImageData(snImg, 0, 0);
  // Brushed horizontal metal roughness for rim (0.30–0.45 -> 77–115)
  rrCtx.fillStyle = 'rgb(96,96,96)';
  rrCtx.fillRect(0, 0, 512, 64);
  for (let y = 0; y < 64; y++) {
    const rv = Math.round(77 + stRand() * 38);
    rrCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rrCtx.fillRect(0, y, 512, 1);
  }
  const wrapStageTex = (canvas: HTMLCanvasElement, rx = 6, ry = 6) => {
    const tex = trackTex(new THREE.CanvasTexture(canvas));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 4;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  };
  const stageRoughMap = wrapStageTex(stageRoughCanvas, 6, 6);
  const stageNormalMap = wrapStageTex(stageNormalCanvas, 6, 6);
  const rimRoughMap = wrapStageTex(rimRoughCanvas, 4, 1);

  // Subtle additive teal/blue screen spill texture for front display grounding
  const spillCanvas = document.createElement('canvas');
  spillCanvas.width = spillCanvas.height = 128;
  const spCtx = spillCanvas.getContext('2d')!;
  const spGrad = spCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  spGrad.addColorStop(0.0, 'rgba(90, 175, 225, 0.95)');
  spGrad.addColorStop(0.45, 'rgba(65, 130, 180, 0.38)');
  spGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 128, 128);
  const screenSpillTex = trackTex(new THREE.CanvasTexture(spillCanvas));
  screenSpillTex.colorSpace = THREE.SRGBColorSpace;

  // Tight rounded-rect contact core shadow texture (0.85 center -> 0.55 mid -> 0 edge)
  const makeRoundedRectShadowTexture = () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        const nx = (x / (c.width - 1)) * 2 - 1;
        const ny = (y / (c.height - 1)) * 2 - 1;
        const qx = Math.max(Math.abs(nx) - 0.45, 0);
        const qy = Math.max(Math.abs(ny) - 0.22, 0);
        const d = Math.hypot(qx / 0.55, qy / 0.78);
        let alpha = 0;
        if (d < 0.5) {
          alpha = 0.85 + (0.55 - 0.85) * (d / 0.5);
        } else if (d < 1.0) {
          alpha = 0.55 * (1 - (d - 0.5) / 0.5);
        }
        ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(3)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const contactCoreTex = makeRoundedRectShadowTexture();

  // Soft wide cast shadow texture (0.45 center fading smoothly to 0 at edge)
  const castCanvas = document.createElement('canvas');
  castCanvas.width = castCanvas.height = 128;
  const ccCtx = castCanvas.getContext('2d')!;
  const ccGrad = ccCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  ccGrad.addColorStop(0.0, 'rgba(0,0,0,0.45)');
  ccGrad.addColorStop(0.55, 'rgba(0,0,0,0.20)');
  ccGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ccCtx.fillStyle = ccGrad;
  ccCtx.fillRect(0, 0, 128, 128);
  const castShadowTex = trackTex(new THREE.CanvasTexture(castCanvas));
  castShadowTex.colorSpace = THREE.SRGBColorSpace;

  // A stationary recessed light and a single rotating dark metal + stone stage platter.
  const deck = new THREE.Group();
  deck.position.y = deckY;
  root.add(deck);
  const radius = 5.55;
  const trimSide = trackMat(new THREE.MeshStandardMaterial({
    color: '#2e3134', vertexColors: true, metalness: 0.85, roughness: 1.0,
    roughnessMap: rimRoughMap, envMapIntensity: 0.9, emissive: '#000000', emissiveIntensity: 0,
  }));
  const trimTop = trackMat(new THREE.MeshStandardMaterial({
    color: '#464a50', metalness: 0.88, roughness: 0.32,
    roughnessMap: rimRoughMap, envMapIntensity: 1.05, emissive: '#000000', emissiveIntensity: 0,
  }));
  const surface = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#191a1c', vertexColors: true, roughness: 1.0, metalness: 0.05,
    clearcoat: 0.12, clearcoatRoughness: 0.6,
    roughnessMap: stageRoughMap, normalMap: stageNormalMap,
    normalScale: new THREE.Vector2(0.05, 0.05),
    envMapIntensity: 0.35,
  }));
  const edge = trackMat(new THREE.MeshStandardMaterial({
    color: '#151617', roughness: 0.42, metalness: 0.56, envMapIntensity: 0.28,
  }));
  const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, 0.61, 160)), edge);
  body.position.y = -0.34;
  // Thinner rim (0.042) with vertex-color AO gradient darkening lower half toward #151617
  const plateGeo = trackGeo(new THREE.CylinderGeometry(radius, radius, 0.042, 160));
  const pPos = plateGeo.getAttribute('position');
  const pNorm = plateGeo.getAttribute('normal');
  const pColors = new Float32Array(pPos.count * 3);
  for (let i = 0; i < pPos.count; i++) {
    const ny = pNorm.getY(i);
    if (ny > 0.5) {
      pColors[i * 3] = pColors[i * 3 + 1] = pColors[i * 3 + 2] = 1.0;
    } else {
      const h = THREE.MathUtils.clamp((pPos.getY(i) + 0.021) / 0.042, 0, 1);
      const ao = 0.42 + 0.58 * h;
      pColors[i * 3] = pColors[i * 3 + 1] = pColors[i * 3 + 2] = ao;
    }
  }
  plateGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const plate = new THREE.Mesh(plateGeo, [trimSide, trimTop, edge]);
  plate.position.y = -0.004;
  // Radial AO baked into top disc: center #1e1f21 -> edge near rim #121314 (no uniform grey wash)
  const topGeo = trackGeo(new THREE.CircleGeometry(radius - 0.14, 160));
  const tPos = topGeo.getAttribute('position');
  const tColors = new Float32Array(tPos.count * 3);
  const topR = radius - 0.14;
  for (let i = 0; i < tPos.count; i++) {
    const d = Math.min(1, Math.hypot(tPos.getX(i), tPos.getY(i)) / topR);
    const falloff = 1.0 - 0.42 * d * d;
    tColors[i * 3] = tColors[i * 3 + 1] = tColors[i * 3 + 2] = falloff;
  }
  topGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  const top = new THREE.Mesh(topGeo, surface);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.022;
  top.renderOrder = 0;
  top.receiveShadow = true;
  deck.add(body, plate, top);
  const join = trackMat(new THREE.MeshBasicMaterial({
    color: '#101011', transparent: true, opacity: 0.6, toneMapped: false,
  }));
  const seam = trackGeo(new THREE.BoxGeometry(0.0072, 0.003, radius - 2.72));
  const seams = new THREE.InstancedMesh(seam, join, 8);
  const line = new THREE.Object3D();
  for (let i = 0; i < seams.count; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    line.rotation.y = a;
    line.position.set(4.19 * Math.sin(a), 0.022, 4.19 * Math.cos(a));
    line.updateMatrix();
    seams.setMatrixAt(i, line.matrix);
  }
  deck.add(seams);
  const hub = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.764, 2.776, 128)), join);
  hub.rotation.x = -Math.PI / 2;
  hub.position.y = 0.023;
  deck.add(hub);
  const led = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius + 0.005, 0.033, 10, 180)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0, emissive: '#B7D800', toneMapped: false })));
  led.rotation.x = Math.PI / 2;
  led.position.y = AMPHITHEATER_FLOOR_Y + 0.063;
  root.add(led);
  // Platform AO ring on floor (inner edge 0.70 -> outer 0, above floor layer)
  const platformAo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(radius, radius + 0.9, 128)),
    trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, polygonOffset: true, polygonOffsetFactor: -2,
      uniforms: { innerR: { value: radius }, outerR: { value: radius + 0.9 } },
      vertexShader: `varying vec2 local;
        void main(){ local = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 local; uniform float innerR; uniform float outerR;
        void main(){
          float r = length(local);
          float t = clamp((r - innerR) / (outerR - innerR), 0.0, 1.0);
          float frontFactor = clamp(local.y / max(r, 0.001) * -0.5 + 0.5, 0.0, 1.0);
          float edgeStrength = mix(0.70, 0.52, frontFactor);
          float alpha = edgeStrength * pow(1.0 - t, 1.5);
          gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
        }`,
    }))
  );
  platformAo.rotation.x = -Math.PI / 2;
  platformAo.position.y = AMPHITHEATER_FLOOR_Y + 0.015;
  platformAo.renderOrder = 5;
  platformAo.frustumCulled = false;
  platformAo.layers.enable(1);
  root.add(platformAo);

  // Uneven directional neon spill on floor only (0.25 front-center, 0.13 sides, 0.08 back -> 0 at +1.1 units)
  const spill = new THREE.Mesh(trackGeo(new THREE.RingGeometry(radius, radius + 1.1, 160)),
    trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
      uniforms: { innerR: { value: radius }, outerR: { value: radius + 1.1 } },
      vertexShader: `varying vec2 local;
        void main(){ local = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 local; uniform float innerR; uniform float outerR;
        void main(){
          float r = length(local);
          float t = clamp((r - innerR) / (outerR - innerR), 0.0, 1.0);
          float front = clamp(-local.y / max(r, 0.001), -1.0, 1.0);
          float dirOpacity = front >= 0.0 ? mix(0.13, 0.25, front) : mix(0.13, 0.08, -front);
          float alpha = dirOpacity * pow(1.0 - t, 2.0);
          gl_FragColor = vec4(vec3(0.718, 0.847, 0.0) * alpha, 1.0);
        }`,
    })));
  spill.rotation.x = -Math.PI / 2;
  spill.position.y = AMPHITHEATER_FLOOR_Y + 0.01;
  spill.renderOrder = 6;
  spill.frustumCulled = false;
  root.add(spill);
  const shadowPlane = trackGeo(new THREE.PlaneGeometry(1, 1));
  const assemblies: PodiumAssembly[] = [];
  const hitTargets: THREE.Mesh[] = [];

  PODIUM_SPECS.forEach((spec, idx) => {
    const assemblyRoot = new THREE.Group();
    assemblyRoot.position.copy(spec.homePos);

    const turntable = new THREE.Group();
    assemblyRoot.add(turntable);
    const podiumGroup = new THREE.Group();

    const r = spec.podiumRadius;
    const isRear = spec.id === 'asm' || spec.id === 'x8';
    const shadowScale = isRear ? 0.9 : 1.0;

    // Layer 2: Soft directional cast shadow (1.6× footprint, offset outward 0.22 from platform center)
    const castMat = trackMat(new THREE.MeshBasicMaterial({
      color: '#000000',
      map: castShadowTex,
      transparent: true,
      opacity: 1.0 * shadowScale,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const castShadowPlane = new THREE.Mesh(shadowPlane, castMat);
    castShadowPlane.rotation.x = -Math.PI / 2;
    castShadowPlane.position.y = 0.042;
    castShadowPlane.renderOrder = 10;
    castShadowPlane.frustumCulled = false;
    castShadowPlane.userData.ignoreHover = true;
    castShadowPlane.layers.enable(1);
    podiumGroup.add(castShadowPlane);

    // Layer 3: Tight rounded-rect contact core shadow directly under base (1.15× width, 1.0× depth)
    const coreMat = trackMat(new THREE.MeshBasicMaterial({
      color: '#000000',
      map: contactCoreTex,
      transparent: true,
      opacity: 1.0 * shadowScale,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const productShadow = new THREE.Mesh(shadowPlane, coreMat);
    productShadow.rotation.x = -Math.PI / 2;
    productShadow.position.y = 0.047;
    productShadow.renderOrder = 11;
    productShadow.frustumCulled = false;
    productShadow.userData.ignoreHover = true;
    productShadow.layers.enable(1);
    podiumGroup.add(productShadow);

    // Layer 1: Subtle additive screen light spill (0.9× width, 0.5 depth, opacity 0.07 max)
    let spillDisc: THREE.Mesh | null = null;
    if (spec.id === 'x80' || spec.id === 'asm') {
      spillDisc = new THREE.Mesh(
        shadowPlane,
        trackMat(
          new THREE.MeshBasicMaterial({
            map: screenSpillTex,
            transparent: true,
            opacity: 0.07 * shadowScale,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        )
      );
      spillDisc.rotation.x = -Math.PI / 2;
      spillDisc.position.set(0, 0.028, 0.24);
      spillDisc.renderOrder = 9;
      spillDisc.frustumCulled = false;
      spillDisc.userData.ignoreHover = true;
      spillDisc.layers.enable(1);
      podiumGroup.add(spillDisc);
    }

    // Layer 0 (renderOrder 8): Baked underside reflection on the glossy obsidian deck (0 cost per rotating frame)
    const refTarget = new THREE.WebGLRenderTarget(128, 64, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    reflectionTargets.push(refTarget);
    const reflectionMat = trackMat(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        uniforms: {
          hardware: { value: refTarget.texture },
          strength: { value: isRear ? 0.24 : 0.30 },
        },
        vertexShader: `
          varying vec2 deck;
          void main() {
            deck = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 deck;
          uniform sampler2D hardware;
          uniform float strength;
          void main() {
            float fade = 1.0 - smoothstep(0.45, 0.94, length(deck));
            vec3 reflected = textureLod(hardware, vec2(deck.x, -deck.y) * 0.5 + 0.5, 1.8).rgb;
            gl_FragColor = vec4(sqrt(max(reflected, vec3(0.0))) * strength * fade, 1.0);
          }
        `,
      })
    );
    const reflectionPlane = new THREE.Mesh(shadowPlane, reflectionMat);
    reflectionPlane.rotation.x = -Math.PI / 2;
    reflectionPlane.position.y = 0.025;
    reflectionPlane.renderOrder = 8;
    reflectionPlane.frustumCulled = false;
    reflectionPlane.userData.ignoreHover = true;
    reflectionPlane.layers.enable(1);
    podiumGroup.add(reflectionPlane);

    const modelGroup = new THREE.Group();
    modelGroup.scale.setScalar(spec.homeScale);
    const refreshReflection = () => {
      const model = modelGroup.children[0];
      if (model instanceof THREE.Group) bakeDeckReflection(renderer, model, r, refTarget);
    };
    const fitShadow = (size: THREE.Vector3) => {
      const w = Math.max(size.x, r * 0.95);
      const d = Math.max(size.z, r * 0.72);
      productShadow.scale.set(w * 1.15, d * 1.0, 1);
      castShadowPlane.scale.set(w * 1.6, d * 1.6, 1);
      reflectionPlane.scale.set(w * 1.25, d * 1.35, 1);
      if (spillDisc) spillDisc.scale.set(w * 0.9, 0.5, 1);
      refreshReflection();
    };
    modelGroup.rotation.y = spec.homeYaw;

    // Tag all product & pedestal meshes with podiumIndex for exact front-most raycast hover
    turntable.userData.podiumIndex = idx;
    podiumGroup.userData.podiumIndex = idx;
    modelGroup.userData.podiumIndex = idx;

    // Invisible compact collider around the product silhouette so thin gaps still hover smoothly
    const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const hitTarget = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spec.podiumRadius * 0.85, spec.podiumRadius * 0.85, 1.35, 16)),
      hitMat
    );
    hitTarget.position.y = 0.65;
    hitTarget.userData.podiumIndex = idx;

    turntable.add(podiumGroup, modelGroup, hitTarget);
    root.add(assemblyRoot);

    podiumGroup.traverse((child) => {
      if (!child.userData.ignoreHover) child.userData.podiumIndex = idx;
    });
    modelGroup.traverse((child) => {
      child.userData.podiumIndex = idx;
    });

    hitTargets.push(podiumGroup as unknown as THREE.Mesh, modelGroup as unknown as THREE.Mesh, hitTarget);
    assemblies.push({
      spec,
      root: assemblyRoot,
      turntable,
      podiumGroup,
      hitTarget,
      modelGroup,
      productShadow,
      castShadowPlane,
      reflectionPlane,
      fitShadow,
      refreshReflection,
      hoverAmount: 0,
    });
  });

  const architecture = createAmphitheaterArchitecture(true);
  root.add(architecture.group);
  // Keep the floor within reach of the moving cast shadows live when the
  // distant room is cached, using world-aligned planar UVs to match the main floor.
  const apronGeo = trackGeo(new THREE.RingGeometry(radius - 0.15, 8.2, 160));
  applyPlanarFloorUvs(apronGeo);
  const apronPos = apronGeo.getAttribute('position');
  const apronUv = apronGeo.getAttribute('uv');
  for (let i = 0; i < apronPos.count; i++) {
    apronUv.setY(i, (apronPos.getY(i) + AMPHITHEATER_CENTER_Z) / 6.5);
  }
  apronUv.needsUpdate = true;
  const apron = new THREE.Mesh(apronGeo, architecture.floor.material);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = architecture.floor.position.y;
  apron.receiveShadow = true;
  apron.layers.set(1);
  root.add(apron);
  led.layers.enable(1);
  spill.layers.enable(1);

  // Prominent centered 3D STINNZO wall logo clearly in front of the curved back wall (zero clipping)
  const brandLogo = new THREE.Group();
  const loader = new SVGLoader();
  const whiteLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      metalness: 0.08,
      roughness: 0.3,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.6,
      envMapIntensity: 0.25,
      toneMapped: false,
    })
  );
  const limeLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e5fc80',
      metalness: 0.06,
      roughness: 0.36,
      emissive: new THREE.Color('#e5fc80'),
      emissiveIntensity: 1.65 * 1.25,
      envMapIntensity: 0.15,
      toneMapped: true,
    })
  );

  const logoScale = 0.0091;
  STINNZO_LOGO_PATHS.forEach((glyph) => {
    const doc = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyph.d}" /></svg>`);
    const shapes = doc.paths.flatMap((p) => p.toShapes());
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shapes, {
        depth: 14,
        bevelEnabled: true,
        bevelThickness: 2,
        bevelSize: 1.5,
        bevelSegments: 3,
      })
    );
    geo.rotateX(Math.PI);
    geo.scale(logoScale, logoScale, logoScale);
    geo.computeBoundingBox();
    const box = geo.boundingBox;
    const cx = box ? (box.min.x + box.max.x) * 0.5 : 0;
    const cy = box ? (box.min.y + box.max.y) * 0.5 : 0;
    geo.translate(-cx, -cy, -0.05);
    const mesh = new THREE.Mesh(geo, glyph.accent ? limeLogoMat : whiteLogoMat);
    mesh.position.set((glyph.x - 295) * logoScale + cx, 0, 0);
    brandLogo.add(mesh);
  });
  brandLogo.position.set(0, 2.54, -7.15);
  root.add(brandLogo);

  const mistSprites: THREE.Sprite[] = [];

  const dispose = () => {
    seams.dispose();
    architecture.dispose();
    reflectionTargets.forEach(target => target.dispose());
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    root,
    assemblies,
    deck,
    brandLogo,
    mistSprites,
    hitTargets,
    dispose,
  };
}
