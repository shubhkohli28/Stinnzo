import * as THREE from 'three';
import type { PodiumAssembly } from './podium-models-3d';

/**
 * With a fixed camera, the podiums and other products don't change during a turn.
 * Copy the stationary pixels on the GPU once per group, then render only the
 * moving meshes, still with the original camera, lighting and depth testing.
 * Layer 0 is the complete scene. Layers 1–3 each hold one presentation group.
 */
export function createPodiumBackdrop(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  assemblies: PodiumAssembly[],
  groups: number[],
) {
  let saved: THREE.FramebufferTexture | undefined;
  let cachedGroup = -1;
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
    assemblies[index].modelGroup.traverse(node => node.layers.enable(groups[index] + 1));
  };
  assemblies.forEach((_, index) => register(index));
  groups.forEach(group => plane.layers.enable(group + 1));

  function invalidate() {
    cachedGroup = -1;
  }

  function render(group: number) {
    const { width, height } = renderer.domElement;
    // Avoid a large extra allocation on very high resolution displays.
    if (group < 0 || width * height > 5000000) {
      invalidate();
      renderer.render(scene, camera);
      return;
    }
    if (cachedGroup !== group) {
      if (!saved || saved.image.width !== width || saved.image.height !== height) {
        saved?.dispose();
        saved = new THREE.FramebufferTexture(width, height);
        plane.material.uniforms.frame.value = saved;
      }
      assemblies.forEach((item, i) => { item.modelGroup.visible = groups[i] !== group; });
      renderer.render(scene, camera);
      renderer.copyFramebufferToTexture(saved);
      assemblies.forEach(item => { item.modelGroup.visible = true; });
      cachedGroup = group;
    }
    camera.layers.set(group + 1);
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
