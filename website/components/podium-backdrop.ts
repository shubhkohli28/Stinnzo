import { createShowroomLighting } from './showroom-lighting';
import * as THREE from 'three';
import type { PodiumStageRig } from './podium-models-3d';

// Cache the fixed room on layer 0 and composite the turning products on layer 1.
export function createPodiumBackdrop(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  rig: PodiumStageRig,
) {
  const { assemblies } = rig;
  rig.deck.traverse(node => node.layers.enable(1));
  const lighting = createShowroomLighting(renderer, camera, rig);
  let shadowsDirty = true;
  let saved: THREE.FramebufferTexture | undefined;
  let cached = false;
  let glowReady = false;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { frame: { value: null } },
    // Fill only samples left uncovered by the opaque deck and products.
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }',
    // Captured pixels already include exposure, tone mapping and output conversion.
    fragmentShader: 'uniform sampler2D frame; void main() { gl_FragColor = texelFetch(frame, ivec2(gl_FragCoord.xy), 0); }',
  }));
  plane.layers.disable(0);
  plane.frustumCulled = false;
  plane.renderOrder = 1000;
  scene.add(plane);
  scene.traverse(node => {
    if (node instanceof THREE.Light && !node.userData.staticRoomOnly) node.layers.enableAll();
  });
  const register = (index: number) => {
    assemblies[index].modelGroup.traverse(node => {
      node.layers.enable(1);
    });
    // Hardware is excluded from both the room capture and the glow mask.
    shadowsDirty = true;
  };
  assemblies.forEach((_, index) => register(index));
  plane.layers.enable(1);

  function invalidate() {
    glowReady = false;
    cached = false;
    shadowsDirty = true;
  }

  function render(useCache: boolean, moving: boolean, cameraMoving = false) {
    // Only bake directional shadows on load, focus change, or camera move (product contact shadows + reflections turn live).
    void moving;
    renderer.shadowMap.needsUpdate = shadowsDirty || cameraMoving;
    shadowsDirty = false;
    const { width, height } = renderer.domElement;
    // Keep the static room cached across desktop & high-DPI displays up to 9 MP.
    if (!useCache || width * height > 9000000) {
      cached = false;
      // Only fixed emitters and concentric deck cylinders contribute to bloom.
      // Keep the moving seams, models and cast shadows in the live scene.
      if (!glowReady || cameraMoving) {
        lighting.prepare();
        glowReady = !cameraMoving;
      }
      renderer.render(scene, camera);
      lighting.composite();
      return;
    }
    if (!cached) {
      if (!saved || saved.image.width !== width || saved.image.height !== height) {
        saved?.dispose();
        saved = new THREE.FramebufferTexture(width, height);
        plane.material.uniforms.frame.value = saved;
      }
      if (!glowReady) lighting.prepare();
      glowReady = true;
      rig.deck.visible = false;
      assemblies.forEach(item => {
        item.modelGroup.visible = false;
        item.productShadow.layers.disable(0);
      });
      // All casters are hidden for this pass. Bake room + bloom together into saved texture once.
      renderer.shadowMap.needsUpdate = false;
      renderer.render(scene, camera);
      lighting.composite();
      renderer.copyFramebufferToTexture(saved);
      rig.deck.visible = true;
      renderer.shadowMap.needsUpdate = true;
      assemblies.forEach(item => {
        item.modelGroup.visible = true;
        item.productShadow.layers.enable(0);
      });
      cached = true;
    }
    // Single lightweight pass per rotating frame (bloom is already baked into the cached backdrop)
    camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0);
  }

  function dispose() {
    lighting.dispose();
    saved?.dispose();
    plane.geometry.dispose();
    plane.material.dispose();
    scene.remove(plane);
  }
  return { register, render, invalidate, dispose };
}
