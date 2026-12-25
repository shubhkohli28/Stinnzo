import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { opticalGlass, screenGlare } from './showroom-finishes';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import {
  AMPHITHEATER_FLOOR_Y,
  createAmphitheaterArchitecture,
  makeContactShadowTexture,
} from './amphitheater-stage-3d';

export type PodiumTier = 'fg' | 'mid' | 'bg';

export type PodiumModelSpec = {
  id: string;
  name: string;
  shortLabel: string;
  category: string;
  tagline: string;
  href: string;
  tier: PodiumTier;
  homePos: THREE.Vector3;
  labelOffset: THREE.Vector3;
  homeScale: number;
  homeYaw: number;
  podiumRadius: number;
  podiumHeight: number;
};

export type PodiumAssembly = {
  spec: PodiumModelSpec;
  root: THREE.Group;
  turntable: THREE.Group;
  podiumGroup: THREE.Group;
  haloMesh: THREE.Mesh;
  hitTarget: THREE.Mesh;
  modelGroup: THREE.Group;
  productShadow: THREE.Mesh;
  fitShadow: (size: THREE.Vector3) => void;
  refreshReflection?: () => void;
  hoverAmount: number;
};

export type PodiumStageRig = {
  root: THREE.Group;
  assemblies: PodiumAssembly[];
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

export const PODIUM_SPECS: PodiumModelSpec[] = [
  // Foreground tier (lowest wide circular risers on main concrete floor y = -2.10)
  {
    id: 'x6',
    name: 'Stinnzo X6 Dashcam',
    shortLabel: 'Stinnzo X6',
    category: '4K DASHCAM',
    tagline: 'Compact front-facing 4K dashcam with precision optical lens & vent cooling.',
    href: '/products',
    tier: 'fg',
    homePos: new THREE.Vector3(-3.55, AMPHITHEATER_FLOOR_Y + 0.46, 1.45),
    labelOffset: new THREE.Vector3(0, 1.5, 0),
    homeScale: 1.0,
    homeYaw: 0.26,
    podiumRadius: 1.48,
    podiumHeight: 0.46,
  },
  {
    id: 'x80',
    name: 'Stinnzo Diamond X80',
    shortLabel: 'Diamond X80',
    category: 'FLAGSHIP ANDROID DISPLAY',
    tagline: 'Dual-rotary diamond control deck with wide-angle smart cockpit interface.',
    href: '/products',
    tier: 'fg',
    homePos: new THREE.Vector3(0, AMPHITHEATER_FLOOR_Y + 0.4, 2.35),
    labelOffset: new THREE.Vector3(0, 1.15, 0),
    homeScale: 1.0,
    homeYaw: 0,
    podiumRadius: 1.32,
    podiumHeight: 0.4,
  },
  {
    id: 'x8',
    name: 'Stinnzo X8 Dashcam',
    shortLabel: 'Stinnzo X8',
    category: 'TRI-CHANNEL DASHCAM',
    tagline: 'Multi-angle cabin & highway recorder with twin articulated side pods.',
    href: '/products',
    tier: 'fg',
    homePos: new THREE.Vector3(3.55, AMPHITHEATER_FLOOR_Y + 0.46, 1.45),
    labelOffset: new THREE.Vector3(0, 1.54, 0),
    homeScale: 1.0,
    homeYaw: -0.26,
    podiumRadius: 1.48,
    podiumHeight: 0.46,
  },
  // Midground tier (center hero behind X80 + curved flanking pair)
  {
    id: 'wedge-cam',
    name: 'Stinnzo Stealth Wedge Cam',
    shortLabel: 'Stealth Wedge Cam',
    category: 'FLUSH WINDSHIELD CAM',
    tagline: 'Low-profile OEM wedge architecture with hidden USB-C routing.',
    href: '/products',
    tier: 'mid',
    homePos: new THREE.Vector3(0, -0.58, -2.9),
    labelOffset: new THREE.Vector3(0, 1.04, 0),
    homeScale: 0.96,
    homeYaw: -0.08,
    podiumRadius: 1.12,
    podiumHeight: 1.22,
  },
  {
    id: 'dual-swivel',
    name: 'Stinnzo Twin-Lens Recorder',
    shortLabel: 'Twin-Lens Recorder',
    category: 'CABIN + ROAD CAM',
    tagline: 'Articulated twin wide-angle pods with live flip preview.',
    href: '/products',
    tier: 'mid',
    homePos: new THREE.Vector3(-2.65, -0.1, -3.55),
    labelOffset: new THREE.Vector3(0, 1.16, 0),
    homeScale: 0.92,
    homeYaw: 0.24,
    podiumRadius: 1.02,
    podiumHeight: 1.36,
  },
  {
    id: 'moto-pod',
    name: 'Stinnzo Smart Pod Display',
    shortLabel: 'Smart Pod Display',
    category: 'COMPACT CARPLAY SCREEN',
    tagline: 'Weatherproof articulated mount with instant wireless CarPlay.',
    href: '/products',
    tier: 'mid',
    homePos: new THREE.Vector3(2.65, -0.1, -3.55),
    labelOffset: new THREE.Vector3(0, 1.28, 0),
    homeScale: 0.94,
    homeYaw: -0.24,
    podiumRadius: 1.02,
    podiumHeight: 1.36,
  },
  // Background highest outer tier flanking the STINNZO logo
  {
    id: 'component-audio',
    name: 'Stinnzo Carbon Acoustics',
    shortLabel: 'Carbon Acoustics',
    category: 'COMPONENT AUDIO',
    tagline: 'Woven composite woofer cone paired with silk-dome tweeter.',
    href: '/products',
    tier: 'bg',
    homePos: new THREE.Vector3(-5.35, 0.52, -4.25),
    labelOffset: new THREE.Vector3(0, 1.74, 0),
    homeScale: 0.95,
    homeYaw: 0.34,
    podiumRadius: 1.08,
    podiumHeight: 1.64,
  },
  {
    id: 'fog-projector',
    name: 'Stinnzo Bi-LED Projector Pod',
    shortLabel: 'Bi-LED Projector',
    category: 'AUXILIARY OPTICS',
    tagline: 'Dual precision glass projector barrels with finned cooling.',
    href: '/products',
    tier: 'bg',
    homePos: new THREE.Vector3(5.35, 0.52, -4.25),
    labelOffset: new THREE.Vector3(0, 1.02, 0),
    homeScale: 0.92,
    homeYaw: -0.32,
    podiumRadius: 1.08,
    podiumHeight: 1.64,
  },
];

function createRoundedPlateGeometry(
  width: number,
  height: number,
  radius: number,
  depth: number,
  bevel = 0.03
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

export function makeAndroidScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, 768, 384);

  // Left vertical touch controls rail
  ctx.fillStyle = '#0f1218';
  ctx.fillRect(0, 0, 62, 384);
  ctx.strokeStyle = 'rgba(245,245,240,0.35)';
  ctx.lineWidth = 2;
  const iconsY = [46, 108, 170, 240, 304];
  iconsY.forEach((y, i) => {
    ctx.fillStyle = 'rgba(245,245,240,0.7)';
    ctx.font = '600 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(['⏻', '⌂', '↩', '+', '−'][i], 31, y + 6);
  });

  // Map terrain area
  const mapGrad = ctx.createLinearGradient(62, 0, 520, 320);
  mapGrad.addColorStop(0, '#162118');
  mapGrad.addColorStop(1, '#0d1117');
  ctx.fillStyle = mapGrad;
  ctx.fillRect(68, 12, 456, 302);

  // Topographic grid lines
  ctx.strokeStyle = 'rgba(183,216,0,0.14)';
  ctx.lineWidth = 1;
  for (let x = 90; x < 510; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x - 36, 314);
    ctx.stroke();
  }
  for (let y = 40; y < 310; y += 44) {
    ctx.beginPath();
    ctx.moveTo(68, y);
    ctx.lineTo(524, y);
    ctx.stroke();
  }

  // Glowing lime navigation path
  ctx.strokeStyle = '#B7D800';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#B7D800';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(276, 290);
  ctx.bezierCurveTo(250, 210, 340, 175, 296, 118);
  ctx.bezierCurveTo(260, 74, 340, 42, 360, 22);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Navigation chevron
  ctx.fillStyle = '#B7D800';
  ctx.beginPath();
  ctx.moveTo(276, 220);
  ctx.lineTo(294, 260);
  ctx.lineTo(276, 250);
  ctx.lineTo(258, 260);
  ctx.closePath();
  ctx.fill();

  // Right media & equalizer panel
  ctx.fillStyle = '#11141c';
  ctx.fillRect(536, 12, 216, 302);
  ctx.fillStyle = '#1a2314';
  ctx.fillRect(560, 28, 168, 116);
  for (let b = 0; b < 14; b++) {
    const h = 22 + Math.abs(Math.sin(b * 0.8)) * 66;
    ctx.fillStyle = b % 3 === 0 ? '#B7D800' : 'rgba(183,216,0,0.45)';
    ctx.fillRect(574 + b * 10, 134 - h, 6, h);
  }
  ctx.fillStyle = '#F5F5F0';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏮   ⏸   ⏭', 644, 198);
  ctx.fillStyle = '#252a36';
  ctx.fillRect(568, 238, 152, 6);
  ctx.fillStyle = '#B7D800';
  ctx.fillRect(568, 238, 92, 6);

  // Bottom app dock + STINNZO mark
  ctx.fillStyle = '#0c0e14';
  ctx.fillRect(68, 322, 684, 52);
  ['▲', '📞', '⊞', '🎵', '⚙'].forEach((glyph, idx) => {
    ctx.fillStyle = idx === 0 ? '#B7D800' : '#EAEAE4';
    ctx.font = '600 20px Arial, sans-serif';
    ctx.fillText(glyph, 160 + idx * 124, 355);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoadScreenTexture(accentTint: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, '#102438');
  sky.addColorStop(1, '#31546b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 320);

  // Mountains
  ctx.fillStyle = '#182b2e';
  ctx.beginPath();
  ctx.moveTo(0, 175);
  ctx.lineTo(130, 86);
  ctx.lineTo(245, 162);
  ctx.lineTo(370, 74);
  ctx.lineTo(512, 175);
  ctx.closePath();
  ctx.fill();

  // Highway asphalt
  ctx.fillStyle = '#14171d';
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(210, 175);
  ctx.lineTo(302, 175);
  ctx.lineTo(512, 320);
  ctx.closePath();
  ctx.fill();

  // Center lime lane ribbon
  ctx.strokeStyle = accentTint;
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.moveTo(256, 320);
  ctx.lineTo(256, 176);
  ctx.stroke();
  ctx.setLineDash([]);

  // Left CarPlay dock
  ctx.fillStyle = 'rgba(10,12,16,0.88)';
  ctx.fillRect(0, 0, 62, 320);
  ['#B7D800', '#F5F5F0', '#38BDF8'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(16, 46 + i * 74, 30, 30);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  grad.addColorStop(0, 'rgba(183, 216, 0, 0.24)');
  grad.addColorStop(0.45, 'rgba(154, 186, 10, 0.08)');
  grad.addColorStop(1, 'rgba(10, 10, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBadgeTexture(text = 'STINNZO'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '700 28px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  const prefix = text.slice(0, -1);
  const last = text.slice(-1);
  const prefixWidth = ctx.measureText(prefix).width;
  const lastWidth = ctx.measureText(last).width;
  const startX = (256 - (prefixWidth + lastWidth)) * 0.5;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#EAEAE4';
  ctx.fillText(prefix, startX, 32);
  ctx.fillStyle = '#B7D800';
  ctx.fillText(last, startX + prefixWidth + 1, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

  // Build architectural tiered amphitheater room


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

  // Shared materials matching brushed dark gunmetal, anodized aluminum, optical glass, and LED accents
  const obsidianPodiumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#15181e',
      metalness: 0.34,
      roughness: 0.86,
      roughnessMap: brushedRoughness,
      envMapIntensity: 0.52,
    })
  );
  const podiumRecessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111316',
      metalness: 0.55,
      roughness: 0.52,
      envMapIntensity: 0.45,
    })
  );
  const podiumDeckMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#161616', roughness: 0.18, metalness: 0.36,
    clearcoat: 0.18, clearcoatRoughness: 0.22, envMapIntensity: 0.36,
  }));
  const sideMat = trackMat(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.4, metalness: 0.34, envMapIntensity: 0.52,
  }));
  // One continuous gradient across the cap and column, even at the LED gap.
  const topShade = new THREE.Color('#1e1e1e');
  const baseShade = new THREE.Color('#050505');
  function pedestalSide(top: number, bottom: number, height: number, y: number, total: number) {
    const geo = trackGeo(new THREE.CylinderGeometry(top, bottom, height, 56));
    const positions = geo.getAttribute('position');
    const colors = new Float32Array(positions.count * 3);
    const shade = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      const t = THREE.MathUtils.clamp(-(y + positions.getY(i)) / total, 0, 1);
      shade.lerpColors(topShade, baseShade, t).toArray(colors, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const side = new THREE.Mesh(geo, sideMat);
    side.position.y = y;
    return side;
  }
  // Retain the original front bevel's finish on all eight edges.
  const rimMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#070809', roughness: 0.25, metalness: 0.58,
    clearcoat: 0.34, clearcoatRoughness: 0.27, envMapIntensity: 0.36,
  }));
  const darkMetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#393c42',
      metalness: 0.72,
      roughness: 0.32,
      clearcoat: 0.6,
      envMapIntensity: 1.28,
    })
  );
  const gunmetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#5a6270',
      metalness: 0.84,
      roughness: 0.22,
      clearcoat: 0.65,
      envMapIntensity: 1.3,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#cfd4dc',
      metalness: 0.84,
      roughness: 0.28,
      clearcoat: 0.45,
      envMapIntensity: 0.9,
    })
  );
  // One shared, material-local directional rim. It cannot illuminate the wall
  // or enter the renderer's frozen shadow maps.
  const rimDirection = new THREE.Vector3(-0.72, 1, -0.36).normalize();
  const rimRadiance = new THREE.Color('#e0eeff').multiplyScalar(0.54);
  const rearRim: THREE.Material['onBeforeCompile'] = shader => {
    shader.uniforms.rimDirection = { value: rimDirection };
    shader.uniforms.rimRadiance = { value: rimRadiance };
    shader.fragmentShader = `
      uniform vec3 rimDirection;
      uniform vec3 rimRadiance;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 rimL = mat3(viewMatrix) * rimDirection;
      float grazing = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      float bevel = smoothstep(0.25, 0.94, grazing);
      outgoingLight += rimRadiance * bevel * max(dot(normal, rimL), 0.0);
      #include <opaque_fragment>
    `);
  };
  darkMetalMat.onBeforeCompile = gunmetalMat.onBeforeCompile = rearRim;
  const redStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b82525',
      metalness: 0.12,
      roughness: 0.75,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    })
  );
  const lensGlassMat = trackMat(opticalGlass());

  const roadTex = trackTex(makeRoadScreenTexture('#B7D800'));
  const badgeTex = trackTex(makeBadgeTexture('STINNZO'));
  const badgeMat = trackMat(new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true }));
  const roadScreenMat = trackMat(new THREE.MeshBasicMaterial({ map: roadTex, color: 0xbfbfbf, toneMapped: true }));

  function addScreenGlare(screen: THREE.Mesh<THREE.PlaneGeometry>) {
    const { width, height } = screen.geometry.parameters;
    const glare = screenGlare(width, height);
    trackGeo(glare.geometry);
    trackMat(glare.material);
    trackTex(glare.material.map!);
    screen.add(glare);
  }

  const addBadge = (group: THREE.Group, x: number, y: number, z: number, width: number) => {
    const plane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width, width * 0.25)), badgeMat);
    plane.position.set(x, y, z);
    group.add(plane);
  };

  // Helper builders for each of the 8 real 3D hardware products
  const buildModelById = (id: string): THREE.Group => {
    const g = new THREE.Group();

    if (id === 'x6' || id === 'x80' || id === 'x8') {
      // Leave empty until stinnzo-x6.glb / stinnzo-x80.glb / stinnzo-x8.glb mount so no old mesh flashes.
      return g;
    } else if (id === 'wedge-cam') {
      const shape = new THREE.Shape();
      shape.moveTo(-0.55, -0.35);
      shape.lineTo(0.55, -0.35);
      shape.lineTo(0.55, 0.12);
      shape.lineTo(-0.32, 0.42);
      shape.lineTo(-0.55, 0.42);
      shape.closePath();
      const bodyGeo = trackGeo(
        new THREE.ExtrudeGeometry(shape, {
          depth: 1.28,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.03,
          bevelSegments: 3,
        })
      );
      bodyGeo.center();
      bodyGeo.rotateY(Math.PI / 2);
      // Local normals keep the two brushed highlights on the same edges
      // as the box turns. The badge and bright circular insert stay separate.
      const anodized = trackMat(darkMetalMat.clone());
      anodized.onBeforeCompile = shader => {
        shader.uniforms.faceColor = { value: new THREE.Color('#111111') };
        shader.vertexShader = 'varying vec3 boxNormal;\n' + shader.vertexShader.replace(
          '#include <beginnormal_vertex>', `
            #include <beginnormal_vertex>
            boxNormal = normal;
          `);
        shader.fragmentShader = 'varying vec3 boxNormal; uniform vec3 faceColor;\n' + shader.fragmentShader
          .replace('#include <color_fragment>', `
            #include <color_fragment>
            vec3 localN = normalize(boxNormal);
            diffuseColor.rgb = mix(diffuseColor.rgb, faceColor, smoothstep(0.6, 0.99, localN.z));
          `)
          .replace('#include <opaque_fragment>', `
            float rim = max(localN.y, -localN.x);
            outgoingLight += vec3(0.15, 0.17, 0.19) * smoothstep(0.15, 0.7, rim) * smoothstep(0.0, 0.38, localN.z);
            #include <opaque_fragment>
          `);
      };
      const body = new THREE.Mesh(bodyGeo, anodized);
      const redMount = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.12, 0.06, 0.58)),
        redStripMat
      );
      redMount.position.set(0, 0.22, 0.15);
      redMount.rotation.x = 0.34;
      const lens = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 24)),
        chromeMat
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0.36, -0.1, 0.55);
      const glass = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 24)),
        lensGlassMat
      );
      glass.rotation.x = Math.PI / 2;
      glass.position.set(0.36, -0.1, 0.62);
      g.add(body, redMount, lens, glass);
      addBadge(g, -0.12, -0.16, 0.61, 0.44);
      g.position.y = 0.42;
    } else if (id === 'component-audio') {
      const sculptureFinish = (source: THREE.MeshStandardMaterial) => {
        const finish = trackMat(source.clone());
        finish.onBeforeCompile = rearRim;
        finish.metalness = 0.9;
        finish.roughness = 0.25;
        finish.roughnessMap = finish.metalnessMap = null;
        return finish;
      };
      const wooferRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.68, 0.1, 20, 40)),
        sculptureFinish(darkMetalMat)
      );
      const cone = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.62, 0.32, 32, 1, true)),
        sculptureFinish(gunmetalMat)
      );
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = -0.06;
      const dustCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.22, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48)),
        sculptureFinish(obsidianPodiumMat)
      );
      dustCap.rotation.x = Math.PI / 2;
      dustCap.position.z = -0.05;
      const tweeter = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.24, 24)),
        sculptureFinish(darkMetalMat)
      );
      tweeter.rotation.x = Math.PI / 2;
      tweeter.position.set(-0.56, -0.44, 0.26);
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 16, 12)),
        sculptureFinish(chromeMat)
      );
      dome.position.set(-0.56, -0.44, 0.35);
      g.add(wooferRing, cone, dustCap, tweeter, dome);
      addBadge(g, 0, 0, 0.14, 0.38);
      g.position.y = 0.8;
    } else if (id === 'dual-swivel') {
      const bar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.48, 24)),
        darkMetalMat
      );
      bar.rotation.z = Math.PI / 2;
      const leftPod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.17, 0.19, 0.28, 24)),
        gunmetalMat
      );
      leftPod.rotation.x = Math.PI / 2;
      leftPod.position.set(-0.58, 0, 0.18);
      const rightPod = leftPod.clone();
      rightPod.position.x = 0.58;
      const screenMount = new THREE.Mesh(
        trackGeo(createRoundedPlateGeometry(0.96, 0.62, 0.06, 0.1, 0.02)),
        darkMetalMat
      );
      screenMount.position.set(0, 0.48, -0.02);
      screenMount.rotation.x = -0.18;
      const preview = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.84, 0.5)),
        roadScreenMat
      );
      preview.position.set(0, 0.48, 0.055);
      preview.rotation.x = -0.18;
      addScreenGlare(preview);
      g.add(bar, leftPod, rightPod, screenMount, preview);
      addBadge(g, 0, 0, 0.24, 0.42);
      g.position.y = 0.26;
    } else if (id === 'moto-pod') {
      const arm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.2, 0.55, 0.22)),
        gunmetalMat
      );
      arm.position.set(0, 0.28, -0.12);
      const clamp = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 20)),
        darkMetalMat
      );
      clamp.position.set(0, 0.1, -0.12);
      const screenBody = new THREE.Mesh(
        trackGeo(createRoundedPlateGeometry(1.38, 0.84, 0.1, 0.16, 0.025)),
        darkMetalMat
      );
      screenBody.position.set(0, 0.66, 0.05);
      const display = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.22, 0.7)),
        roadScreenMat
      );
      display.position.set(0, 0.66, 0.156);
      addScreenGlare(display);
      g.add(arm, clamp, screenBody, display);
      g.position.y = 0.06;
    } else {
      // fog-projector
      const housing = new THREE.Mesh(
        trackGeo(createRoundedPlateGeometry(1.62, 0.72, 0.16, 0.62, 0.03)),
        darkMetalMat
      );
      [-0.4, 0.4].forEach((cx) => {
        const barrel = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.3, 0.32, 0.25, 28)),
          chromeMat
        );
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(cx, 0, 0.26);
        const optic = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.46)),
          lensGlassMat
        );
        optic.rotation.x = Math.PI / 2;
        optic.position.set(cx, 0, 0.26);
        g.add(barrel, optic);
      });
      g.add(housing);
    }

    // Ground every procedural model flush on top of its pedestal surface (y = 0.024)
    if (g.children.length > 0) {
      g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g);
      if (Number.isFinite(box.min.y)) {
        g.position.y += 0.024 - box.min.y;
      }
    }

    // Merge rigid siblings only within one rotating product. Each shared
    // finish stays intact and the model group remains the picking target.
    const parts = new Map<THREE.Material, THREE.Mesh[]>();
    for (const mesh of g.children) {
      if (!(mesh instanceof THREE.Mesh) || mesh.children.length || Array.isArray(mesh.material) ||
          mesh.material.transparent || !mesh.geometry.index) continue;
      const list = parts.get(mesh.material) ?? [];
      list.push(mesh);
      parts.set(mesh.material, list);
    }
    for (const [material, meshes] of parts) {
      if (meshes.length < 2) continue;
      const copies = meshes.map(mesh => mesh.geometry.clone().applyMatrix4(mesh.matrix));
      const merged = mergeGeometries(copies);
      copies.forEach(copy => copy.dispose());
      if (!merged) continue;
      g.remove(...meshes);
      g.add(new THREE.Mesh(trackGeo(merged), material));
    }
    return g;
  };

  // Soft contact shadow texture reused under every product & foreground riser
  const contactShadowTex = trackTex(makeContactShadowTexture());
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  // Match the wide hardware bases instead of losing contact at the ends
  // of an ellipse. The feather stays inside the existing rotating footprint.
  const reflectionTargets: THREE.WebGLRenderTarget[] = [];
  function frontContactMaterial() {
    const target = new THREE.WebGLRenderTarget(128, 64, {
      generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    });
    reflectionTargets.push(target);
    const footprint = new THREE.Vector2(1, 1);
    const material = trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true,
      polygonOffset: true, polygonOffsetFactor: -1,
      uniforms: {
        opacity: { value: 0.72 }, footprint: { value: footprint }, hardware: { value: target.texture },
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
          float fade = 1.0 - smoothstep(0.67, 0.86, length(deck));
          vec2 p = deck / footprint;
          float contact = opacity * (1.0 - smoothstep(0.50, 0.93, length(p * p)));
          vec3 reflected = textureLod(hardware, vec2(deck.x, -deck.y) * 0.5 + 0.5, 2.35).rgb;
          gl_FragColor = vec4(0.085 * sqrt(reflected) * (1.0 - contact), contact) * fade;
        }
      `,
    }));
    return { target, footprint, material };
  }
  const floorShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: trackTex(makeContactShadowTexture(true)),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
  );

  const silverTopMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#b8bec6', emissive: '#b8bec6', emissiveIntensity: 0.08,
    metalness: 0.72, roughness: 0.48, roughnessMap: brushedRoughness,
  }));
  const limeSkirtMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: '#B7D800', emissiveIntensity: 1,
    metalness: 1, roughness: 1, envMapIntensity: 0, toneMapped: false,
  }));
  const haloMaterial = trackMat(new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: 0xc6ff00, emissiveIntensity: 2,
    metalness: 1, roughness: 1, envMapIntensity: 0, toneMapped: false,
  }));
  haloMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight = totalEmissiveRadiance / max(1.0, totalEmissiveRadiance.g);
      #include <opaque_fragment>
    `);
  };
  const tubeRadius = 0.028;
  const shadowPlane = trackGeo(new THREE.PlaneGeometry(1, 1));
  // Build all 8 architectural cylindrical pedestals + hardware assemblies
  const assemblies: PodiumAssembly[] = [];
  const hitTargets: THREE.Mesh[] = [];

  PODIUM_SPECS.forEach((spec, idx) => {
    const assemblyRoot = new THREE.Group();
    assemblyRoot.position.copy(spec.homePos);

    const turntable = new THREE.Group();
    assemblyRoot.add(turntable);
    const podiumGroup = new THREE.Group();

    const r = spec.podiumRadius;
    const h = spec.podiumHeight;

    // Subtle matte recessed pedestal top deck (surface top sits at y = 0.022)
    const topDeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r * 0.96, r, 0.044, 56)),
      [rimMat, podiumDeckMat, podiumDeckMat]
    );
    topDeck.position.y = 0;
    topDeck.receiveShadow = true;

    let haloMesh: THREE.Mesh;

    if (spec.tier === 'fg') {
      // Wide low cylindrical body + recessed lime base ring + subtle warm-white top rim ring
      const lowerBody = pedestalSide(r * 0.985, r * 1.01, h - 0.03, -(h - 0.03) / 2 - 0.02, h);

      const baseSkirt = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r * 1.01, r * 1.03, 0.05, 56)),
        podiumRecessMat
      );
      baseSkirt.position.y = -h + 0.02;

      const limeSkirtRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(r * 1.012, 0.015, 12, 72)),
        limeSkirtMat
      );
      limeSkirtRing.rotation.x = Math.PI / 2;
      limeSkirtRing.position.y = -h + 0.03;

      haloMesh = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(r * 0.89, tubeRadius, 10, 72)),
        silverTopMat
      );
      haloMesh.rotation.x = Math.PI / 2;
      haloMesh.scale.set(1, 1, 0.28);
      haloMesh.position.y = 0.022;

      const floorShadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r * 1.3, 44)), floorShadowMat);
      floorShadow.rotation.x = -Math.PI / 2;
      floorShadow.position.y = -h + 0.004;
      floorShadow.userData.ignoreHover = true;

      podiumGroup.add(topDeck, lowerBody, baseSkirt, limeSkirtRing, floorShadow);
    } else {
      // Mid/back cylindrical riser with top cap slab + deeply recessed #a3e635 mid-ring slot + stepped plinth
      const capHeight = 0.14;
      const upperCap = pedestalSide(r * 0.985, r * 1.005, capHeight - 0.04, -capHeight / 2, h);

      const grooveCore = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r * 0.935, r * 0.935, 0.068, 48)),
        podiumRecessMat
      );
      grooveCore.position.y = -capHeight - 0.012;

      const mainColumnH = h - capHeight - 0.02;
      const mainColumn = pedestalSide(r * 0.998, r * 1.01, mainColumnH, -capHeight - 0.036 - mainColumnH / 2, h);

      const plinth = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r * 1.02, r * 1.045, 0.07, 48)),
        podiumRecessMat
      );
      plinth.position.y = -h - 0.025;
      mainColumn.castShadow = plinth.castShadow = true;

      haloMesh = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(r * 0.958, tubeRadius, 10, 72)),
        haloMaterial
      );
      haloMesh.rotation.x = Math.PI / 2;
      haloMesh.position.y = -capHeight - 0.008;

      podiumGroup.add(topDeck, upperCap, grooveCore, mainColumn, plinth);
    }

    // Soft contact shadow directly under each product on top of the pedestal
    const front = spec.tier === 'fg' ? frontContactMaterial() : null;
    const productShadow = new THREE.Mesh(shadowPlane, front?.material ?? contactShadowMat);
    productShadow.rotation.x = -Math.PI / 2;
    productShadow.position.y = 0.0235;
    productShadow.userData.ignoreHover = true;
    productShadow.layers.enable(1);
    podiumGroup.add(productShadow);

    const modelGroup = buildModelById(spec.id);
    modelGroup.scale.setScalar(spec.homeScale);
    const refreshReflection = front ? () => {
      const model = modelGroup.children[0];
      if (model instanceof THREE.Group) bakeDeckReflection(renderer, model, r, front.target);
    } : undefined;
    const fitShadow = (size: THREE.Vector3) => {
      if (front) {
        front.footprint.set(size.x, size.z).multiplyScalar(1.3 / (2 * r));
        productShadow.scale.set(2 * r, 2 * r, 1);
        refreshReflection?.();
      } else {
        productShadow.scale.set(size.x * 1.3, size.z * 1.3, 1);
      }
    };
    if (!front) fitShadow(new THREE.Box3().setFromObject(modelGroup).getSize(new THREE.Vector3()));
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

    turntable.add(podiumGroup, haloMesh, modelGroup, hitTarget);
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
      haloMesh,
      hitTarget,
      modelGroup,
      productShadow,
      fitShadow,
      refreshReflection,
      hoverAmount: 0,
    });
  });

  const architecture = createAmphitheaterArchitecture(assemblies.filter(item => item.spec.tier !== 'fg'));
  root.add(architecture.group);

  // Prominent centered 3D STINNZO wall logo clearly in front of the curved back wall (zero clipping)
  const brandLogo = new THREE.Group();
  const loader = new SVGLoader();
  const whiteLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d8dcdf',
      metalness: 0.08,
      roughness: 0.3,
      emissive: new THREE.Color('#d8dcdf'),
      emissiveIntensity: 0.32,
      envMapIntensity: 0.25,
      toneMapped: true,
    })
  );
  const limeLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9be02e',
      metalness: 0.06,
      roughness: 0.36,
      emissive: new THREE.Color('#9be02e'),
      emissiveIntensity: 1.65 * 1.25,
      envMapIntensity: 0.15,
      toneMapped: true,
    })
  );

  const logoScale = 0.0094;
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
  brandLogo.position.set(0, 2.52, -6.38);
  root.add(brandLogo);

  const mistSprites: THREE.Sprite[] = [];

  const dispose = () => {
    architecture.dispose();
    reflectionTargets.forEach(target => target.dispose());
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    root,
    assemblies,
    brandLogo,
    mistSprites,
    hitTargets,
    dispose,
  };
}

