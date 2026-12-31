import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import {
  AMPHITHEATER_FLOOR_Y,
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
function slot(degrees: number) {
  const angle = THREE.MathUtils.degToRad(degrees);
  return new THREE.Vector3(4.08 * Math.sin(angle), deckY, 4.08 * Math.cos(angle));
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
        opacity: { value: 0.62 }, footprint: { value: footprint }, hardware: { value: target.texture },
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
          gl_FragColor = vec4(0.16 * sqrt(reflected) * (1.0 - contact), contact) * fade;
        }
      `,
    }));
    return { target, footprint, material };
  }
  // A stationary recessed light and a single rotating, inlaid platter.
  const deck = new THREE.Group();
  deck.position.y = deckY;
  root.add(deck);
  const radius = 5.55;
  const trim = trackMat(new THREE.MeshStandardMaterial({
    color: '#959596', metalness: 0.74, roughness: 0.46, roughnessMap: brushedRoughness,
    emissive: '#d6d2cc', emissiveIntensity: 0.045,
  }));
  const surface = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#212121', roughness: 0.32, metalness: 0.46, clearcoat: 0.2,
    clearcoatRoughness: 0.32, envMapIntensity: 0.28,
  }));
  const edge = trackMat(new THREE.MeshStandardMaterial({
    color: '#0d0c0b', roughness: 0.36, metalness: 0.56, envMapIntensity: 0.3,
  }));
  const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, 0.61, 160)), edge);
  body.position.y = -0.34;
  const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, 0.056, 160)), [trim, trim, edge]);
  plate.position.y = -0.011;
  const top = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(radius - 0.2, 160)), surface);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.022;
  top.receiveShadow = true;
  deck.add(body, plate, top);
  const join = trackMat(new THREE.MeshBasicMaterial({ color: '#090908', toneMapped: false }));
  const seam = trackGeo(new THREE.BoxGeometry(0.012, 0.003, radius - 2.72));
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
  const hub = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.76, 2.78, 128)), join);
  hub.rotation.x = -Math.PI / 2;
  hub.position.y = 0.023;
  deck.add(hub);
  const led = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius + 0.005, 0.033, 10, 180)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0, emissive: '#ddfa51', toneMapped: false })));
  led.rotation.x = Math.PI / 2;
  led.position.y = AMPHITHEATER_FLOOR_Y + 0.063;
  root.add(led);
  const spill = new THREE.Mesh(trackGeo(new THREE.RingGeometry(radius - 0.08, radius + 0.4, 160)),
    trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 local;
        void main(){ local = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 local;
        void main(){ gl_FragColor = vec4(0.46,0.55,0.04, exp(-12. * abs(length(local) - ${radius + 0.005}))); }`,
    })));
  spill.rotation.x = -Math.PI / 2;
  spill.position.y = AMPHITHEATER_FLOOR_Y + 0.004;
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
    const front = frontContactMaterial();
    const productShadow = new THREE.Mesh(shadowPlane, front.material);
    productShadow.rotation.x = -Math.PI / 2;
    productShadow.position.y = 0.0235;
    productShadow.userData.ignoreHover = true;
    productShadow.layers.enable(1);
    podiumGroup.add(productShadow);

    const modelGroup = new THREE.Group();
    modelGroup.scale.setScalar(spec.homeScale);
    const refreshReflection = () => {
      const model = modelGroup.children[0];
      if (model instanceof THREE.Group) bakeDeckReflection(renderer, model, r, front.target);
    };
    const fitShadow = (size: THREE.Vector3) => {
      front.footprint.set(size.x, size.z).multiplyScalar(1.3 / (2 * r));
      productShadow.scale.set(2 * r, 2 * r, 1);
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
      fitShadow,
      refreshReflection,
      hoverAmount: 0,
    });
  });

  const architecture = createAmphitheaterArchitecture(true);
  root.add(architecture.group);
  // Keep the floor within reach of the moving cast shadows live when the
  // distant room is cached. The solid floor material has no UV-dependent maps.
  const apron = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(radius - 0.15, 8.2, 160)), architecture.floor.material
  );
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
