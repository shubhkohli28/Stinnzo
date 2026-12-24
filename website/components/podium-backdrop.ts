import * as THREE from 'three';
import type { PodiumAssembly } from './podium-models-3d';

// Cache the fixed room on layer 0 and composite the turning products on layer 1.
export function createPodiumBackdrop(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  assemblies: PodiumAssembly[],
) {
  let saved: THREE.FramebufferTexture | undefined;
  let cached = false;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { frame: { value: null } },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    // Captured pixels already include exposure, tone mapping and output conversion.
    fragmentShader: 'uniform sampler2D frame; void main() { gl_FragColor = texelFetch(frame, ivec2(gl_FragCoord.xy), 0); }',
  }));
  plane.layers.disable(0);
  plane.frustumCulled = false;
  plane.renderOrder = -1000;
  scene.add(plane);
  scene.traverse(node => { if (node instanceof THREE.Light) node.layers.enableAll(); });
  const register = (index: number) => {
    assemblies[index].modelGroup.traverse(node => node.layers.enable(1));
  };
  assemblies.forEach((_, index) => register(index));
  plane.layers.enable(1);

  function invalidate() {
    cached = false;
  }

  function render(useCache: boolean) {
    const { width, height } = renderer.domElement;
    // Avoid a large extra allocation on very high resolution displays.
    if (!useCache || width * height > 5000000) {
      invalidate();
      renderer.render(scene, camera);
      return;
    }
    if (!cached) {
      if (!saved || saved.image.width !== width || saved.image.height !== height) {
        saved?.dispose();
        saved = new THREE.FramebufferTexture(width, height);
        plane.material.uniforms.frame.value = saved;
      }
      assemblies.forEach(item => { item.modelGroup.visible = false; });
      renderer.render(scene, camera);
      renderer.copyFramebufferToTexture(saved);
      assemblies.forEach(item => { item.modelGroup.visible = true; });
      cached = true;
    }
    camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0);
  }

  function dispose() {
    saved?.dispose();
    plane.geometry.dispose();
    plane.material.dispose();
    scene.remove(plane);
  }
  return { register, render, invalidate, dispose };
}
