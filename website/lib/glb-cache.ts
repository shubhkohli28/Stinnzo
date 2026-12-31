import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const dracoLoader = new DRACOLoader().setDecoderPath('/draco/');
loader.setDRACOLoader(dracoLoader);
const templateCache = new Map<string, Promise<THREE.Group>>();

function applyTextureQuality(model: THREE.Object3D, maxAnisotropy: number) {
  if (maxAnisotropy <= 0) return;
  model.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      mat.envMapIntensity = 1.25;
      for (const tex of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
        if (tex && tex.anisotropy < maxAnisotropy) {
          tex.anisotropy = maxAnisotropy;
          tex.needsUpdate = true;
        }
      }
    }
  });
}

function loadTemplate(url: string) {
  let promise = templateCache.get(url);
  if (!promise) {
    promise = loader
      .loadAsync(url)
      .then(({ scene }) => {
        scene.updateMatrixWorld(true);
        return scene;
      })
      .catch((error) => {
        templateCache.delete(url);
        throw error;
      });
    templateCache.set(url, promise);
  }

  return promise;
}

/** Clone only when a viewer mounts the model. Preloading needs just the template. */
export async function loadCachedGlbClone(url: string, maxAnisotropy = 4): Promise<THREE.Group> {
  const template = await loadTemplate(url);
  const clone = template.clone(true);
  // Orient the two displays on their stands without touching the loaded scene.
  if (url === '/models/stinnzo-x80.glb' || url === '/models/asm-pbr-metallic-roughness.glb') {
    const mount = new THREE.Group();
    mount.rotation.x = url === '/models/stinnzo-x80.glb' ? Math.PI / 2 : -Math.PI / 2;
    mount.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), Math.PI);
    mount.add(clone);
    return mount;
  }
  applyTextureQuality(clone, maxAnisotropy);
  return clone;
}

/** Starts warming all foreground showroom GLBs quietly in the background. */
export function preloadShowroomGlbs() {
  if (typeof window === 'undefined') return;
  void loadTemplate('/models/stinnzo-x6.glb').catch(() => {});
  void loadTemplate('/models/stinnzo-x80.glb').catch(() => {});
  void loadTemplate('/models/asm-pbr-metallic-roughness.glb').catch(() => {});
  void loadTemplate('/models/stinnzo-x8.glb').catch(() => {});
}
