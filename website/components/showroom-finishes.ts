import * as THREE from 'three';

export function opticalGlass() {
  return new THREE.MeshPhysicalMaterial({
    color: '#0d1822', metalness: 0.1, roughness: 0.03, reflectivity: 1,
    clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.9,
  });
}

// These product surfaces cast shadows but never sample shadow maps. Three
// otherwise sends eight unused light-space coordinates for every vertex.
// Keep the original light equations for every contributing light.
const productLights = THREE.ShaderChunk.lights_fragment_begin.replaceAll(
  'RE_Direct( directLight,', 'if (directLight.visible) RE_Direct( directLight,'
);

const lensIslands = { x6: [1941, 1963, 84], x8: [1861, 760, 63] };

// Group the body indices by how far each face points away from local +Z.
// No vertices are simplified. Shadow passes and picking use the complete mesh.
function groupRearFaces(mesh: THREE.Mesh, geometry: THREE.BufferGeometry, indices: Uint32Array, count: number) {
  const positions = geometry.getAttribute('position');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const bins = 16;
  const sizes = new Uint32Array(bins);
  const tags = new Uint8Array(count / 3);
  for (let i = 0; i < count; i += 3) {
    a.fromBufferAttribute(positions, indices[i]);
    b.fromBufferAttribute(positions, indices[i + 1]).sub(a);
    c.fromBufferAttribute(positions, indices[i + 2]).sub(a);
    const normal = b.cross(c).normalize();
    const bin = Math.min(bins - 1, Math.floor(Math.max(0, -normal.z) * bins));
    tags[i / 3] = bin;
    sizes[bin] += 3;
  }
  const ends = new Uint32Array(bins);
  for (let i = 1; i < bins; i++) ends[i] = ends[i - 1] + sizes[i - 1];
  const body = indices.slice(0, count);
  for (let i = 0; i < count; i += 3) {
    const bin = tags[i / 3];
    const dst = ends[bin];
    indices[dst] = body[i];
    indices[dst + 1] = body[i + 1];
    indices[dst + 2] = body[i + 2];
    ends[bin] += 3;
  }

  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const sphere = geometry.boundingSphere!;
  const eye = new THREE.Vector3();
  const housing = geometry.groups[0];
  mesh.onBeforeRender = (_, _scene, camera, geo, material) => {
    if (!(camera instanceof THREE.PerspectiveCamera) || material.side !== THREE.FrontSide ||
        geo !== geometry || !Array.isArray(mesh.material) || material !== mesh.material[0]) return;
    eye.setFromMatrixPosition(camera.matrixWorld);
    mesh.worldToLocal(eye).sub(sphere.center);
    const distance = eye.length();
    if (distance <= sphere.radius || eye.z <= 0) return;
    // Bound every possible viewing ray by the sphere's angular radius.
    // Skip only whole bins outside this cone, with a margin for roundoff.
    const angle = Math.acos(Math.min(1, eye.z / distance)) + Math.asin(sphere.radius / distance);
    if (angle < Math.PI / 2) {
      const bin = Math.floor((Math.sin(angle) + 0.001) * bins);
      housing.count = ends[bin] ?? count;
    }
  };
  mesh.onAfterRender = () => { housing.count = count; };
}

// Each dashcam has one indexed mesh and a 2048 px atlas. Partition its
// indices once, sharing the immutable attributes with the cached GLB.
function isolateLens(mesh: THREE.Mesh, id: keyof typeof lensIslands, glass: THREE.Material) {
  const source = mesh.geometry;
  const index = source.index;
  const uv = source.getAttribute('uv');
  if (!index || !uv || Array.isArray(mesh.material)) return;
  const [cx, cy, radius] = lensIslands[id];
  const indices = new Uint32Array(index.count);
  let start = 0;
  let end = index.count;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const x = (uv.getX(a) + uv.getX(b) + uv.getX(c)) * (2048 / 3) - cx;
    const y = (uv.getY(a) + uv.getY(b) + uv.getY(c)) * (2048 / 3) - cy;
    const lens = x * x + y * y <= radius * radius;
    const offset = lens ? (end -= 3) : start;
    if (!lens) start += 3;
    indices[offset] = a;
    indices[offset + 1] = b;
    indices[offset + 2] = c;
  }
  if (end === index.count) return;
  const geometry = new THREE.BufferGeometry();
  for (const [key, attribute] of Object.entries(source.attributes)) geometry.setAttribute(key, attribute);
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.addGroup(0, start, 0);
  geometry.addGroup(end, index.count - end, 1);
  geometry.boundingBox = source.boundingBox?.clone() ?? null;
  geometry.boundingSphere = source.boundingSphere?.clone() ?? null;
  mesh.geometry = geometry;
  mesh.material = [mesh.material, glass];
  groupRearFaces(mesh, geometry, indices, start);
  return geometry;
}

function microRoughness() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(256, 256);
  let seed = 5831;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    image.data[i + 1] = seed >>> 24;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  return texture;
}

export function screenGlare(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const light = ctx.createLinearGradient(156, 256, 284, 0);
  for (const [stop, alpha] of [[0, 0], [0.32, 0], [0.4, 1], [0.47, 0.82], [0.78, 0], [1, 0]]) {
    light.addColorStop(stop, `rgba(255,255,255,${alpha})`);
  }
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 512, 256);
  const map = new THREE.CanvasTexture(canvas);
  const material = new THREE.MeshBasicMaterial({
    map, transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  plane.position.z = 0.002;
  plane.userData.ignoreHover = true;
  plane.userData.glassOverlay = true;
  plane.raycast = () => {};
  const eye = new THREE.Vector3();
  plane.onBeforeRender = (_renderer, _scene, camera) => {
    plane.worldToLocal(camera.getWorldPosition(eye));
    map.offset.x = THREE.MathUtils.clamp(0.56 * eye.x / Math.max(eye.z, 0.1), -0.23, 0.23);
    map.offset.y = THREE.MathUtils.clamp(0.15 * eye.y / Math.max(eye.z, 0.1), -0.08, 0.08);
  };
  return plane;
}

export function createShowroomFinishes() {
  const noise = microRoughness();
  const coatings: THREE.MeshPhysicalMaterial[] = [];
  const glare = screenGlare(1.68, 0.946);
  glare.position.set(0.002, 0.705, 0.08903 + 0.002);

  // X80 coordinates are in normalized product space, including its 0.025 lift.
  // The original lip is at z = 0.2195, with a 0.133 inner radius.
  const speakers = new THREE.Group();
  const coneGeometry = new THREE.LatheGeometry([
    new THREE.Vector2(0.133, 0.186), new THREE.Vector2(0.123, 0.188),
    new THREE.Vector2(0.113, 0.183), new THREE.Vector2(0.106, 0.178),
    new THREE.Vector2(0.042, 0.15), new THREE.Vector2(0, 0.15),
  ], 40);
  coneGeometry.rotateX(Math.PI / 2);
  const coneMaterial = new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.6 });
  const domeGeometry = new THREE.SphereGeometry(0.043, 24, 12);
  const domeMaterial = new THREE.MeshStandardMaterial({ color: '#191919', roughness: 0.32, metalness: 0.18 });
  for (const x of [-0.81843, 0.81843]) {
    const cone = new THREE.Mesh(coneGeometry, coneMaterial);
    cone.position.set(x, 0.22437 + 0.025, 0);
    const dome = new THREE.Mesh(domeGeometry, domeMaterial);
    dome.position.z = 0.15;
    dome.scale.z = 0.6;
    cone.add(dome);
    speakers.add(cone);
  }
  const adjusted = new WeakSet<THREE.MeshStandardMaterial>();

  const geometries: THREE.BufferGeometry[] = [];
  return {
    glare,
    speakers,
    highlightProduct(group: THREE.Group) {
      group.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
          if (!(mat instanceof THREE.MeshStandardMaterial) || adjusted.has(mat)) continue;
          adjusted.add(mat);
          const previous = mat.envMapIntensity;
          mat.envMapIntensity = Math.max(previous + 0.2, 0.8);
          // Three uses the scene's intensity for implicit environment maps.
          // Boost only grazing specular reflections, leaving diffuse light alone.
          if (mat.envMap) continue;
          const compile = mat.onBeforeCompile;
          const key = mat.customProgramCacheKey();
          mat.customProgramCacheKey = () => key + '-product-bevel-' + node.receiveShadow;
          mat.onBeforeCompile = (shader, renderer) => {
            compile.call(mat, shader, renderer);
            if (!node.receiveShadow) {
              shader.vertexShader = shader.vertexShader
                .replace('#include <shadowmap_pars_vertex>', '')
                .replace('#include <shadowmap_vertex>', '');
              shader.fragmentShader = '#undef USE_SHADOWMAP\n' + shader.fragmentShader
                .replace('#include <shadowmap_pars_fragment>', '')
                .replace('#include <lights_fragment_begin>', productLights);
            }
            shader.uniforms.bevelBoost = { value: mat.envMapIntensity - previous };
            shader.fragmentShader = 'uniform float bevelBoost;\n' + shader.fragmentShader.replace(
              '#include <lights_fragment_maps>', `
                #include <lights_fragment_maps>
                #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
                  float edgeWeight = smoothstep(0.2, 0.92, 1.0 - saturate(dot(geometryNormal, geometryViewDir)));
                  float boost = 1.0 + edgeWeight * bevelBoost / max(envMapIntensity, 0.001);
                  radiance *= boost;
                  #ifdef USE_CLEARCOAT
                    clearcoatRadiance *= boost;
                  #endif
                #endif
              `);
          };
        }
      });
    },
    finishCamera(mesh: THREE.Mesh, id: 'x6' | 'x8') {
      if (!(mesh.material instanceof THREE.MeshStandardMaterial)) return;
      const housing = mesh.material;
      const original = housing.onBeforeCompile;
      housing.roughnessMap = noise;
      housing.roughness = 1;
      housing.customProgramCacheKey = () => 'showroom-housing-' + id;
      housing.onBeforeCompile = (shader, renderer) => {
        original.call(housing, shader, renderer);
        // Keep the authored metal map and X8 red-pad hue. The green noise
        // channel replaces only the surface roughness, never the albedo.
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          float grain = roughnessFactor;
        `).replace('#include <metalnessmap_fragment>', `
          #include <metalnessmap_fragment>
          float metal = smoothstep(0.25, 0.75, metalnessFactor);
          float matte = mix(0.78, 0.88, grain);
          float brushed = mix(0.28, 0.42, grain);
          roughnessFactor = mix(matte, brushed, metal);
          ${id === 'x8' ? 'if (diffuseColor.r > 1.9 * max(diffuseColor.g, diffuseColor.b)) roughnessFactor = matte;' : ''}
        `);
      };
      const glass = opticalGlass();
      coatings.push(glass);
      // Retain the designer's iris details under the reflective coating.
      if (housing.map) {
        glass.map = housing.map;
        glass.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
            diffuseColor.rgb += texture2D(map, vMapUv).rgb * 0.065;
          `);
        };
      }
      const geometry = isolateLens(mesh, id, glass);
      if (geometry) geometries.push(geometry);
    },
    dispose() {
      coneGeometry.dispose();
      coneMaterial.dispose();
      domeGeometry.dispose();
      domeMaterial.dispose();
      noise.dispose();
      coatings.forEach(material => material.dispose());
      glare.geometry.dispose();
      glare.material.map?.dispose();
      glare.material.dispose();
      geometries.forEach(geometry => geometry.dispose());
    },
  };
}
