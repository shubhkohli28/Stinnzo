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
  // The five rear contact planes share a material and never overlap.
  // Keep the originals for uncached frames, raycasting and mobile close-ups.
  const rear = assemblies.filter(a => a.spec.tier !== 'fg');
  const contact = rear[0].productShadow;
  const contacts = new THREE.InstancedMesh(contact.geometry, contact.material, rear.length);
  contacts.layers.set(1);
  contacts.frustumCulled = false;
  contacts.matrixAutoUpdate = false;
  scene.add(contacts);
  const lighting = createShowroomLighting(renderer, camera, rig);
  let shadowsDirty = true;
  let saved: THREE.FramebufferTexture | undefined;
  let cached = false;
  let glowReady = false;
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
    assemblies[index].modelGroup.traverse(node => {
      node.layers.enable(1);
      if (node instanceof THREE.Mesh) node.castShadow = !node.userData.glassOverlay;
    });
    invalidate();
  };
  assemblies.forEach((_, index) => register(index));
  plane.layers.enable(1);

  function invalidate() {
    glowReady = false;
    cached = false;
    shadowsDirty = true;
  }

  function render(useCache: boolean, moving: boolean, cameraMoving = false) {
    renderer.shadowMap.needsUpdate = moving || shadowsDirty;
    shadowsDirty = false;
    const { width, height } = renderer.domElement;
    // Avoid a large extra allocation on very high resolution displays.
    if (!useCache || width * height > 5000000) {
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
      renderer.render(scene, camera);
      renderer.copyFramebufferToTexture(saved);
      rig.deck.visible = true;
      renderer.shadowMap.needsUpdate = true;
      assemblies.forEach(item => {
        item.modelGroup.visible = true;
        item.productShadow.layers.enable(0);
      });
      cached = true;
    }
    contacts.count = 0;
    for (const item of rear) {
      item.productShadow.layers.disable(1);
      if (!item.root.visible) continue;
      item.productShadow.updateWorldMatrix(true, false);
      contacts.setMatrixAt(contacts.count++, item.productShadow.matrixWorld);
    }
    contacts.visible = contacts.count > 0;
    contacts.instanceMatrix.needsUpdate = true;
    camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0);
    lighting.composite();
  }

  function dispose() {
    lighting.dispose();
    saved?.dispose();
    contacts.dispose();
    scene.remove(contacts);
    plane.geometry.dispose();
    plane.material.dispose();
    scene.remove(plane);
  }
  return { register, render, invalidate, dispose };
}
