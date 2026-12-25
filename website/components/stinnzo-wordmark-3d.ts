import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

export type LetterPiece = {
  char: string;
  word: 'STINNZO' | 'WORLD';
  index: number;
  isAccent: boolean;
  mesh: THREE.Mesh;
  basePosition: THREE.Vector3;
  // Staggered starting offset so the wordmark sweeps into formation on load.
  entryOffset: THREE.Vector3;
  entryRotation: THREE.Euler;
  hoverBoost: number;
  clickPulse: number;
};

export type WordmarkRig = {
  root: THREE.Group;
  stinnzoGroup: THREE.Group;
  worldGroup: THREE.Group;
  portalCenter: THREE.Vector3;
  particles: THREE.Points;
  letters: LetterPiece[];
  dispose: () => void;
};

type GlyphSpec = {
  char: string;
  word: 'STINNZO' | 'WORLD';
  x: number;
  d: string;
  isAccent?: boolean;
};

// Exact glyph paths from public/branding/stinnzo-logo-on-dark.svg (height 120, y -120..0).
const STINNZO_GLYPHS: GlyphSpec[] = [
  {
    char: 'S',
    word: 'STINNZO',
    x: 68.26,
    d: 'M 11.6875 0 L 28.46875 0 C 49.453125 0 62.796875 -25.203125 50.8125 -43.375 L 24.421875 -82.6875 C 22.78125 -85.828125 22.1875 -89.59375 22.9375 -93.484375 C 24.578125 -100.984375 31.46875 -104.75 38.671875 -104.890625 L 51.25 -105.046875 L 51.25 -120.046875 L 36.5625 -120.046875 C 23.234375 -120.046875 11.390625 -110.75 8.390625 -97.390625 C 6 -87.34375 9 -78.484375 15.59375 -69.921875 L 36.875 -39.015625 C 42.109375 -28.96875 38.515625 -15 27.734375 -15 L 11.6875 -15 Z',
  },
  {
    char: 'T',
    word: 'STINNZO',
    x: 118.32,
    d: 'M 7.5 -105.046875 L 29.96875 -105.046875 L 29.96875 0 L 44.96875 0 L 44.96875 -105.046875 L 67.4375 -105.046875 L 67.4375 -120.046875 L 7.5 -120.046875 Z',
  },
  {
    char: 'I',
    word: 'STINNZO',
    x: 184.12,
    d: 'M 7.5 0 L 22.484375 0 L 22.484375 -120.046875 L 7.5 -120.046875 Z',
  },
  {
    char: 'N',
    word: 'STINNZO',
    x: 208.7,
    d: 'M 52.453125 0 L 67.4375 0 L 67.4375 -120.046875 L 52.453125 -120.046875 L 52.453125 -81.484375 L 7.5 -120.046875 L 7.5 0 L 22.484375 0 L 22.484375 -87.484375 L 52.453125 -61.828125 Z',
  },
  {
    char: 'N',
    word: 'STINNZO',
    x: 278.24,
    d: 'M 52.453125 0 L 67.4375 0 L 67.4375 -120.046875 L 52.453125 -120.046875 L 52.453125 -81.484375 L 7.5 -120.046875 L 7.5 0 L 22.484375 0 L 22.484375 -87.484375 L 52.453125 -61.828125 Z',
  },
  {
    char: 'Z',
    word: 'STINNZO',
    x: 344.04,
    d: 'M 40.3125 -105.046875 L 7.5 0 L 60.84375 0 L 60.84375 -15 L 27.875 -15 L 60.703125 -120.046875 L 7.5 -120.046875 L 7.5 -105.046875 Z',
  },
  {
    char: 'O',
    word: 'STINNZO',
    x: 392.01,
    isAccent: true,
    d: 'M 7.5 -60.03125 C 7.5 -26.859375 34.328125 0 67.4375 0 C 100.5625 0 127.390625 -26.859375 127.390625 -60.03125 C 127.390625 -93.1875 100.5625 -120.046875 67.4375 -120.046875 C 34.328125 -120.046875 7.5 -93.1875 7.5 -60.03125 Z M 22.484375 -60.03125 C 22.484375 -84.9375 42.5625 -105.046875 67.4375 -105.046875 C 92.328125 -105.046875 112.40625 -84.9375 112.40625 -60.03125 C 112.40625 -35.109375 92.328125 -15 67.4375 -15 C 42.5625 -15 22.484375 -35.109375 22.484375 -60.03125 Z',
  },
];

// Geometric companion glyphs for "WORLD" using the same 120u height & 15u stroke weight.
const WORLD_OFFSET_X = 576;
const WORLD_GLYPHS: GlyphSpec[] = [
  {
    char: 'W',
    word: 'WORLD',
    x: WORLD_OFFSET_X + 0,
    d: 'M 0 -120 L 15.5 -120 L 29 -28 L 41.5 -86 L 54.5 -86 L 67 -28 L 80.5 -120 L 96 -120 L 75 0 L 59 0 L 48 -54 L 37 0 L 21 0 Z',
  },
  {
    char: 'O',
    word: 'WORLD',
    x: WORLD_OFFSET_X + 106,
    d: 'M 4 -60 C 4 -26.86 30.86 0 64 0 C 97.14 0 124 -26.86 124 -60 C 124 -93.14 97.14 -120 64 -120 C 30.86 -120 4 -93.14 4 -60 Z M 19 -60 C 19 -84.85 39.15 -105 64 -105 C 88.85 -105 109 -84.85 109 -60 C 109 -35.15 88.85 -15 64 -15 C 39.15 -15 19 -35.15 19 -60 Z',
  },
  {
    char: 'R',
    word: 'WORLD',
    x: WORLD_OFFSET_X + 244,
    d: 'M 0 0 L 15 0 L 15 -51 L 39 -51 L 60 0 L 77 0 L 54.5 -53.5 C 67 -59 74 -71.5 74 -86 C 74 -106.5 59.5 -120 37.5 -120 L 0 -120 Z M 15 -105 L 36.5 -105 C 50.5 -105 58.5 -97.5 58.5 -85.5 C 58.5 -73.5 50.5 -66 36.5 -66 L 15 -66 Z',
  },
  {
    char: 'L',
    word: 'WORLD',
    x: WORLD_OFFSET_X + 336,
    d: 'M 0 0 L 58 0 L 58 -15 L 15 -15 L 15 -120 L 0 -120 Z',
  },
  {
    char: 'D',
    word: 'WORLD',
    x: WORLD_OFFSET_X + 408,
    d: 'M 0 0 L 35 0 C 64 0 80 -22 80 -60 C 80 -98 64 -120 35 -120 L 0 -120 Z M 15 -105 L 34 -105 C 53.5 -105 64.5 -89 64.5 -60 C 64.5 -31 53.5 -15 34 -15 L 15 -15 Z',
  },
];

const SVG_SCALE = 0.0112;
const CENTER_X = 562;
const CENTER_Y = -60;

function parseGlyphShapes(d: string): THREE.Shape[] {
  const loader = new SVGLoader();
  const svgDoc = loader.parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}" /></svg>`
  );
  return svgDoc.paths.flatMap((path) => path.toShapes());
}

export function createStinnzoWordmarkRig(): WordmarkRig {
  const root = new THREE.Group();
  const stinnzoGroup = new THREE.Group();
  const worldGroup = new THREE.Group();
  root.add(stinnzoGroup, worldGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const primaryMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#EAEAE4'),
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    reflectivity: 0.95,
    emissive: new THREE.Color('#14141C'),
    emissiveIntensity: 0.35,
  });

  const worldMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#A8B0BC'),
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    emissive: new THREE.Color('#0E131A'),
    emissiveIntensity: 0.45,
  });

  const accentLime = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#223000'),
    metalness: 0,
    roughness: 0.85,
    envMapIntensity: 0,
    emissive: new THREE.Color('#8FB800'),
    emissiveIntensity: 0.92,
    toneMapped: false,
  });

  materials.push(primaryMetal, worldMetal, accentLime);

  const allGlyphs = [...STINNZO_GLYPHS, ...WORLD_GLYPHS];
  const letters: LetterPiece[] = [];
  let portalCenter = new THREE.Vector3(-0.9, 0, 0);

  allGlyphs.forEach((spec, index) => {
    const shapes = parseGlyphShapes(spec.d);
    const geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: 22,
      bevelEnabled: true,
      bevelThickness: 3.2,
      bevelSize: 2.2,
      bevelSegments: 4,
      curveSegments: 28,
    });

    // Rigidly flip Y up (+Y) without inverting triangle winding, then center depth around Z=0.
    geometry.rotateX(Math.PI);
    geometry.scale(SVG_SCALE, SVG_SCALE, SVG_SCALE);
    geometry.computeBoundingBox();

    const box = geometry.boundingBox;
    const localCenterX = box ? (box.min.x + box.max.x) * 0.5 : 0;
    const localCenterY = box ? (box.min.y + box.max.y) * 0.5 : 0;
    const localCenterZ = box ? (box.min.z + box.max.z) * 0.5 : 0;
    geometry.translate(-localCenterX, -localCenterY, -localCenterZ);
    geometry.computeVertexNormals();
    geometries.push(geometry);

    const baseMat = spec.isAccent
      ? accentLime
      : spec.word === 'STINNZO'
        ? primaryMetal
        : worldMetal;

    // Clone per-letter material so hover/click pulse can flash a single letter cleanly.
    const letterMat = baseMat.clone();
    materials.push(letterMat);

    const mesh = new THREE.Mesh(geometry, letterMat);
    const worldX = (spec.x - CENTER_X) * SVG_SCALE + localCenterX;
    const worldY = (CENTER_Y - 0) * SVG_SCALE + localCenterY;
    const basePosition = new THREE.Vector3(worldX, worldY, 0);
    mesh.position.copy(basePosition);
    mesh.userData.letterIndex = index;

    if (spec.isAccent) {
      portalCenter = basePosition.clone();
    }

    if (spec.word === 'STINNZO') {
      stinnzoGroup.add(mesh);
    } else {
      worldGroup.add(mesh);
    }

    // Alternating Z-depth and subtle tilt for the opening assembly wave.
    const spreadSign = index % 2 === 0 ? 1 : -1;
    const entryOffset = new THREE.Vector3(
      (index - 5.5) * 0.35,
      spreadSign * 0.9,
      -6.5 - index * 0.55
    );
    const entryRotation = new THREE.Euler(
      spreadSign * 0.45,
      (index - 5.5) * 0.08,
      spreadSign * 0.18
    );

    letters.push({
      char: spec.char,
      word: spec.word,
      index,
      isAccent: Boolean(spec.isAccent),
      mesh,
      basePosition,
      entryOffset,
      entryRotation,
      hoverBoost: 0,
      clickPulse: 0,
    });
  });

  // Render the two metal words in two draws. Keep the individual meshes for
  // exact ray hits and animate each glyph with its existing local matrix.
  function batchLetters(parent: THREE.Group, material: THREE.MeshPhysicalMaterial) {
    const glyphs = letters.filter(l => l.mesh.parent === parent && !l.isAccent);
    const transforms = glyphs.map(l => l.mesh.matrix);
    const glow = glyphs.map(() => new THREE.Color());
    const parts = glyphs.map(({ mesh }, i) => {
      const geometry = mesh.geometry;
      // No letter material samples a UV texture.
      geometry.deleteAttribute('uv');
      const ids = new Uint8Array(geometry.getAttribute('position').count).fill(i);
      geometry.setAttribute('glyph', new THREE.BufferAttribute(ids, 1));
      return geometry;
    });
    const merged = mergeGeometries(parts);
    if (!merged) return;
    geometries.push(merged);
    for (const { mesh } of glyphs) mesh.visible = false;
    material.customProgramCacheKey = () => 'wordmark-' + glyphs.length;
    material.onBeforeCompile = shader => {
      shader.uniforms.glyphMatrices = { value: transforms };
      shader.uniforms.glyphColors = { value: glow };
      shader.vertexShader = `
        attribute float glyph;
        uniform mat4 glyphMatrices[${glyphs.length}];
        uniform vec3 glyphColors[${glyphs.length}];
        varying vec3 letterGlow;
      ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        mat4 letter = glyphMatrices[int(glyph)];
        letterGlow = glyphColors[int(glyph)];
        objectNormal = mat3(letter) * objectNormal;
      `).replace('#include <begin_vertex>', 'vec3 transformed = (letter * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = 'varying vec3 letterGlow;\n' + shader.fragmentShader
        .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = letterGlow;');
    };
    const batch = new THREE.Mesh(merged, material);
    batch.frustumCulled = false; // Vertex transforms include the dive and drag.
    batch.onBeforeRender = () => {
      for (let i = 0; i < glyphs.length; i++) {
        const m = glyphs[i].mesh.material as THREE.MeshStandardMaterial;
        glow[i].copy(m.emissive).multiplyScalar(m.emissiveIntensity);
      }
    };
    parent.add(batch);
  }
  batchLetters(stinnzoGroup, primaryMetal);
  batchLetters(worldGroup, worldMetal);

  // Ambient depth dust field for futuristic spatial scale during scroll.
  const particleCount = 260;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 22;
    positions[i3 + 1] = (Math.random() - 0.5) * 11;
    positions[i3 + 2] = (Math.random() - 0.5) * 18 - 2;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: '#B7D800',
    size: 0.036,
    transparent: true,
    opacity: 0.55,
    sizeAttenuation: true,
  });
  geometries.push(particleGeo);
  materials.push(particleMat);

  const particles = new THREE.Points(particleGeo, particleMat);
  root.add(particles);

  const dispose = () => {
    for (const geo of geometries) geo.dispose();
    for (const mat of materials) mat.dispose();
  };

  return {
    root,
    stinnzoGroup,
    worldGroup,
    portalCenter,
    particles,
    letters,
    dispose,
  };
}

