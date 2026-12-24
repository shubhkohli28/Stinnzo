import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { PodiumStageRig } from './podium-models-3d';

// Render only luminous surfaces and their occluders into the bloom mask.
export function createShowroomLighting(renderer: THREE.WebGLRenderer, camera: THREE.Camera, rig: PodiumStageRig) {
  const lights = new THREE.Scene();
  const sources: { source: THREE.Mesh; copy: THREE.Mesh }[] = [];
  const black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide });
  const materials = [black];
  const geometry: THREE.BufferGeometry[] = [];
  const add = (source: THREE.Mesh, color?: THREE.Color) => {
    const material = color ? new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }) : black;
    if (color) materials.push(material);
    let shape = source.geometry;
    if (shape instanceof THREE.TorusGeometry) {
      const { radius, tube } = shape.parameters;
      shape = new THREE.TorusGeometry(radius, Math.max(0.036, tube), 6, 80);
      geometry.push(shape);
      if (source.position.y > 4) {
        material.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
            outgoingLight *= min(1.0, 1.0 / (18.68 * gl_FragCoord.w));
            #include <opaque_fragment>
          `);
        };
      }
    }
    const copy = new THREE.Mesh(shape, material);
    copy.matrixAutoUpdate = false;
    lights.add(copy);
    sources.push({ source, copy });
  };
  // The three silver top trims are reflective and stay out of both LED passes.
  const silverTops = new Set(rig.assemblies.filter(a => a.spec.tier === 'fg').map(a => a.haloMesh));
  rig.root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || silverTops.has(node)) return;
    if (node.geometry instanceof THREE.TorusGeometry && node.material.emissive?.getHex()) {
      add(node, node.material.emissive.clone().multiplyScalar(node.position.y < 4 ? 2 : 1.4));
    } else if (node.parent === rig.brandLogo) {
      add(node, node.material.emissive.clone().multiplyScalar(node.material.color.g > node.material.color.r * 1.2 ? 1.8 * 1.25 : 1.29));
    } else if (node.geometry instanceof THREE.CylinderGeometry) {
      if (rig.assemblies.some(item => item.podiumGroup === node.parent)) add(node);
    }
  });
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const mask = new THREE.WebGLRenderTarget(1, 1, { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
  const bloom = hdr ? new UnrealBloomPass(new THREE.Vector2(64, 64), 0.85, 0.6, 0.2) : null;
  const glow = new THREE.ShaderMaterial({
    uniforms: { lightMap: { value: bloom?.renderTargetsHorizontal[0].texture } },
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D lightMap;
      void main() {
        vec3 light = texture2D(lightMap, vUv).rgb;
        gl_FragColor = vec4(1.0 - exp(-0.083 * light), 1.0);
      }`,
  });
  const quad = new FullScreenQuad(glow);
  const resolution = new THREE.Vector2();
  function prepare() {
    if (!bloom) return;
    renderer.getDrawingBufferSize(resolution);
    const ratio = Math.min(0.65, 1000 / Math.max(resolution.x, resolution.y));
    const w = Math.max(64, Math.round(resolution.x * ratio));
    const h = Math.max(64, Math.round(resolution.y * ratio));
    if (mask.width !== w || mask.height !== h) {
      mask.setSize(w, h);
      bloom.setSize(w, h);
    }
    rig.root.updateMatrixWorld();
    for (const { source, copy } of sources) {
      copy.visible = true;
      for (let obj: THREE.Object3D | null = source; obj; obj = obj.parent) {
        if (!obj.visible) { copy.visible = false; break; }
      }
      copy.matrix.copy(source.matrixWorld);
      copy.matrixWorldNeedsUpdate = true;
    }
    renderer.setRenderTarget(mask);
    renderer.render(lights, camera);
    bloom.render(renderer, mask, mask, 0, false);
    renderer.setRenderTarget(null);
  }
  const cores = new THREE.Scene();
  const coreMaterial = new THREE.MeshBasicMaterial({ color: 0xc6ff00, toneMapped: false, depthWrite: false });
  const coresBySource = rig.assemblies.filter(item => !silverTops.has(item.haloMesh)).map(item => {
    const mesh = new THREE.Mesh(item.haloMesh.geometry, coreMaterial);
    mesh.matrixAutoUpdate = false;
    cores.add(mesh);
    return { item, mesh };
  });
  function composite() {
    if (!bloom) return;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    quad.render(renderer);
    for (const { item, mesh } of coresBySource) {
      mesh.visible = item.root.visible;
      mesh.matrix.copy(item.haloMesh.matrixWorld);
      mesh.matrixWorldNeedsUpdate = true;
    }
    renderer.render(cores, camera);
    renderer.autoClear = auto;
  }
  function dispose() {
    geometry.forEach(g => g.dispose());
    materials.forEach(m => m.dispose());
    coreMaterial.dispose();
    quad.dispose();
    glow.dispose();
    bloom?.dispose();
    mask.dispose();
  }
  return { prepare, composite, dispose };
}
