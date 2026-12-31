import * as THREE from 'three';
import city from './potsdamer-platz.json';

// Greg Zaal, Potsdamer Platz (CC0), https://polyhaven.com/a/potsdamer_platz
// 16×16 pixel averages of the 1K HDR, stored south-first in linear RGB × 1000.
// Symmetrical pure-white vertical softboxes baked into the wall reflection map.
function wallEnvironment() {
  const width = 256, height = 128;
  const pixels = new Uint16Array(width * height * 4);
  const half = THREE.DataUtils.toHalfFloat;
  const strips = [-1, 1].map(side => {
    const light = new THREE.RectAreaLight(0xffffff, 2.8, 0.28, 6.5);
    light.position.set(side * 4.2, 0, 1.4);
    light.lookAt(0, 0, -2.0);
    const distance = light.position.length();
    return {
      azimuth: Math.atan2(light.position.z, light.position.x),
      halfAngle: Math.max(0.012, Math.atan2(light.width / 2, distance)),
      elevation: Math.atan2(light.height / 2, distance),
      radiance: light.intensity,
    };
  });

  for (let y = 0; y < height; y++) {
    const elevation = Math.abs((y + 0.5) / height - 0.5) * Math.PI;
    const row = city[y >> 2];
    for (let x = 0; x < width; x++) {
      const angle = ((x + 0.5) / width - 0.5) * 2 * Math.PI;
      let light = 0;
      for (const strip of strips) {
        const across = Math.abs(angle - strip.azimuth) / strip.halfAngle;
        const along = elevation / strip.elevation;
        light += strip.radiance * 0.24 * Math.exp(-0.22 * across * across - 1.15 * along * along);
      }
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        pixels[i + c] = half(light + row[(x >> 2) * 3 + c] * 0.00028);
      }
      pixels[i + 3] = half(1);
    }
  }
  const env = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  env.mapping = THREE.EquirectangularReflectionMapping;
  env.minFilter = env.magFilter = THREE.LinearFilter;
  env.needsUpdate = true;
  return env;
}

export function brushedWall(track: <T extends THREE.Texture>(texture: T) => T) {
  // True per-pixel anisotropic brushed aluminum maps (512×512).
  // roughness is set to 1.0 on the material so roughnessMap directly encodes
  // physical roughness (0.28–0.66) without double-multiplication or clamping flat.
  const width = 512, height = 512;
  let seed = 41827;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  const colGrain = new Float32Array(width);
  const colRough = new Float32Array(width);
  const colPhase = new Float32Array(width);
  const colFreq = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    // Cluster neighboring columns slightly so fine grain reads clearly without aliasing to flat grey.
    const prev = x > 0 ? colGrain[x - 1] : 0;
    const raw = (random() - 0.5) * 2;
    colGrain[x] = THREE.MathUtils.clamp(raw * 0.72 + prev * 0.28, -1, 1);
    colRough[x] = (random() - 0.5) * 2;
    colPhase[x] = random() * Math.PI * 2;
    colFreq[x] = 1 + Math.floor(random() * 3);
  }

  const colorBytes = new Uint8Array(width * height * 4);
  const roughBytes = new Uint8Array(width * height * 4);
  const heightField = new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    const v = (y / height) * Math.PI * 2;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // Continuous vertical fiber modulation + subtle micro-pitting
      const fiberWave = Math.sin(v * colFreq[x] + colPhase[x]) * 0.28;
      const micro = (random() - 0.5) * 0.22;
      const pit = random() < 0.0025 ? -0.45 : 0;
      const h = THREE.MathUtils.clamp(colGrain[x] * 0.75 + fiberWave + micro + pit, -1, 1);
      heightField[y * width + x] = h;

      // Crisp albedo contrast (148–244) so brushing reads clearly even in shadow
      const albedo = Math.round(THREE.MathUtils.clamp(198 + h * 46, 128, 248));
      colorBytes[i] = colorBytes[i + 1] = colorBytes[i + 2] = albedo;
      colorBytes[i + 3] = 255;

      // Physical roughness directly in [0.28, 0.66] -> [71, 168]
      const rNorm = THREE.MathUtils.clamp(0.46 - colRough[x] * 0.14 - fiberWave * 0.08 + (pit < 0 ? 0.16 : 0), 0.28, 0.66);
      const rByte = Math.round(rNorm * 255);
      roughBytes[i] = roughBytes[i + 1] = roughBytes[i + 2] = rByte;
      roughBytes[i + 3] = 255;
    }
  }

  // Derive crisp tangent-space normalMap from the vertical brushed heightField
  const normalBytes = new Uint8Array(width * height * 4);
  const strength = 2.4;
  for (let y = 0; y < height; y++) {
    const ym = (y + height - 1) % height;
    const yp = (y + 1) % height;
    for (let x = 0; x < width; x++) {
      const xm = (x + width - 1) % width;
      const xp = (x + 1) % width;
      const dx = (heightField[y * width + xp] - heightField[y * width + xm]) * strength;
      const dy = (heightField[yp * width + x] - heightField[ym * width + x]) * (strength * 0.25);
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const i = (y * width + x) * 4;
      normalBytes[i] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalBytes[i + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalBytes[i + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      normalBytes[i + 3] = 255;
    }
  }

  function makeDataTex(bytes: Uint8Array, isColor = false) {
    const map = track(new THREE.DataTexture(bytes, width, height, THREE.RGBAFormat));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1, 2);
    map.anisotropy = 8;
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    if (isColor) map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
    return map;
  }

  const aluminum = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    color: '#2a2d32',
    metalness: 0.90,
    // Keep roughness at 1.0 so roughnessMap (0.28–0.66) is NOT double-multiplied to mirror-smooth 0.17.
    roughness: 1.0,
    envMap: track(wallEnvironment()),
    envMapIntensity: 1.15,
    anisotropy: 0.72,
    anisotropyRotation: Math.PI / 2,
    clearcoat: 0.04,
    clearcoatRoughness: 0.45,
    map: makeDataTex(colorBytes, true),
    roughnessMap: makeDataTex(roughBytes, false),
    normalMap: makeDataTex(normalBytes, false),
    normalScale: new THREE.Vector2(0.55, 0.55),
  });

  // Per-plate random UV offset.x and subtle roughness multiplier (0.88–1.14) preserving all grain contrast.
  aluminum.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 aPlateVar;
        varying vec2 vPlateVar;`
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vPlateVar = aPlateVar;
        #ifdef USE_MAP
          vMapUv.x += aPlateVar.x;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv.x += aPlateVar.x;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv.x += aPlateVar.x;
        #endif`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vPlateVar;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * mix(0.88, 1.14, vPlateVar.y), 0.24, 0.74);`
      )
      .replace(
        '#include <opaque_fragment>',
        `float openness = smoothstep(0.12, 0.92, vColor.r);
        vec3 wallLight = outgoingLight * mix(0.20, 0.95, openness);
        outgoingLight = wallLight / (1.0 + wallLight * mix(7.5, 3.2, openness));
        #include <opaque_fragment>`
      );
  };
  return aluminum;
}
