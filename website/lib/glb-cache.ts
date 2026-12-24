import * as THREE from 'three';
import { configureX80Display } from './x80-display';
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
        if (url === '/models/stinnzo-x80.glb') {
          scene.traverse(node => {
            if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
              configureX80Display(node.material);
            }
          });
        }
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
  // The X80 ships face-up. Orient the clone before either viewer measures it.
  if (url === '/models/stinnzo-x80.glb') clone.rotation.x = Math.PI / 2;
  applyTextureQuality(clone, maxAnisotropy);
  return clone;
}

/** Starts warming all foreground showroom GLBs quietly in the background. */
export function preloadShowroomGlbs() {
  if (typeof window === 'undefined') return;
  void loadTemplate('/models/stinnzo-x6.glb').catch(() => {});
  void loadTemplate('/models/stinnzo-x80.glb').catch(() => {});
  void loadTemplate('/models/stinnzo-x8.glb').catch(() => {});
}
