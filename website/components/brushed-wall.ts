import * as THREE from 'three';
import city from './potsdamer-platz.json';

// Greg Zaal, Potsdamer Platz (CC0), https://polyhaven.com/a/potsdamer_platz
// 16×16 pixel averages of the 1K HDR, stored south-first in linear RGB × 1000.
// Bake the two vertical softboxes into the wall's reflection map. Adding them
// to the shared scene would also light the merchandise and the live deck.
function wallEnvironment() {
  const width = 256, height = 128;
  const pixels = new Uint16Array(width * height * 4);
  const half = THREE.DataUtils.toHalfFloat;
  const strips = [-1, 1].map(side => {
    const light = new THREE.RectAreaLight(0xffffff, 6, 0.4, 6);
    light.position.set(side * 3.6, 0, 1.8);
    light.lookAt(0, 0, 0);
    // Intersect panorama rays with the inward-facing vertical rectangle.
    const distance = light.position.length();
    return {
      azimuth: Math.atan2(light.position.z, light.position.x),
      halfAngle: Math.atan2(light.width / 2, distance),
      elevation: Math.atan2(light.height / 2, distance),
      radiance: light.intensity,
    };
  });

  for (let y = 0; y < height; y++) {
    const elevation = Math.abs((y + 0.5) / height - 0.5) * Math.PI;
    const row = city[y >> 2];
    for (let x = 0; x < width; x++) {
      const angle = ((x + 0.5) / width - 0.5) * 2 * Math.PI;
      // Diffusers soften the edges of the reflected strips on narrow bevels.
      let light = 0;
      for (const strip of strips) {
        const across = Math.abs(angle - strip.azimuth) / strip.halfAngle;
        const along = elevation / strip.elevation;
        light += strip.radiance * 0.22 * Math.exp(-0.07 * across * across - 2 * along * along);
      }
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        pixels[i + c] = half(light + row[(x >> 2) * 3 + c] * 0.00019);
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
  // Generate once, with periodic vertical variation and wrapped derivatives
  // so the surface remains continuous where the two and a half tiles meet.
  const width = 128, height = 512;
  let seed = 418;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const grain = Float32Array.from({ length: width }, () => random() - 0.5);
  const color = new Uint8ClampedArray(width * height * 4);
  const rough = new Uint8ClampedArray(color.length);
  const normal = new Uint8ClampedArray(color.length);
  for (let x = 0; x < width; x++) {
    const slope = grain[(x + 1) % width] - grain[(x + width - 1) % width];
    const phase = random() * Math.PI * 2;
    for (let y = 0; y < height; y++) {
      const i = (y * width + x) * 4;
      const pit = random() < 0.004 ? 1 : 0;
      const streak = grain[x] + 0.2 * Math.sin(y * 4 * Math.PI / height + phase);
      const value = 231 + 36 * streak - 34 * pit;
      color[i] = color[i+1] = color[i+2] = value;
      rough[i+1] = 222 - 52 * streak + 32 * pit;
      normal[i] = 128 + 36 * slope + 13 * streak;
      normal[i+1] = 128 + 5 * (random() - 0.5) - 28 * pit;
      normal[i+2] = 255;
      color[i+3] = rough[i+3] = normal[i+3] = 255;
    }
  }
  function tile(bytes: Uint8ClampedArray) {
    const map = track(new THREE.DataTexture(new Uint8Array(bytes.buffer), width, height));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1, 2.5);
    map.anisotropy = 8;
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  }
  const map = tile(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const aluminum = new THREE.MeshPhysicalMaterial({
    vertexColors: true, color: '#34373a', metalness: 0.88, roughness: 0.51,
    envMap: track(wallEnvironment()), envMapIntensity: 1.1,
    anisotropy: 0.58, anisotropyRotation: Math.PI / 2,
    clearcoat: 0.05, clearcoatRoughness: 0.56,
    map, roughnessMap: tile(rough), normalMap: tile(normal),
    normalScale: new THREE.Vector2(0.24, 0.24),
  });
  // The studio lights are unshadowed on the fixed room. Attenuate their
  // specular contribution inside the grooves, including grazing reflections
  // that a base-color map alone cannot suppress on metallic surfaces.
  aluminum.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float openness = smoothstep(0.15, 0.93, vColor.r);
      vec3 wallLight = outgoingLight * mix(0.065, 0.78, openness);
      outgoingLight = wallLight / (1.0 + wallLight * mix(28.0, 8.0, openness));
      #include <opaque_fragment>
    `);
  };
  return aluminum;
}
