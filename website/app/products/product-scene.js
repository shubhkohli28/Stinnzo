import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildProduct, openings } from './product-model';

export async function mountProduct(stage, id, signal) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = id === 'ts7' ? 1.10 : 1.25;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 50);
  let controls, observer, environment, model;
  const dispose = () => {
    observer?.disconnect();
    controls?.dispose();
    environment?.dispose();
    for (const light of scene.children) if (light.shadow) light.shadow.dispose();
    if (model) {
      const resources = new Set();
      model.traverse(object => {
        if (!object.isMesh) return;
        resources.add(object.geometry);
        resources.add(object.material);
        if (object.material.map) resources.add(object.material.map);
      });
      for (const resource of resources) resource.dispose();
    }
    renderer.dispose();
    renderer.domElement.remove();
  };

  try {
    model = await buildProduct(id, renderer);
    signal.throwIfAborted();
    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    environment = pmrem.fromScene(room, .035);
    pmrem.dispose();
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.28;
    const key = new THREE.DirectionalLight(0xffe8ca, 2.7);
    key.position.set(-3, 3, 4);
    const rim = new THREE.DirectionalLight(0xe2ebff, 2.2);
    rim.position.set(4, 1, -3);
    scene.add(key, rim, new THREE.HemisphereLight(0xfbfbfa, 0x6e6c6a, 1.0), model);

    if (id === 'ts7') {
      key.position.set(-3.5, 4.1, 2.8);
      scene.environmentIntensity = 1.04;
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = key.shadow.camera.bottom = -3.2;
      key.shadow.camera.right = key.shadow.camera.top = 3.2;
      key.shadow.normalBias = .009;
      key.shadow.bias = -.00025;
      model.traverse(object => {
        if (object.isMesh && !object.material.transparent) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      renderer.shadowMap.enabled = true;
      // Only the camera moves in this viewer, so the product's shadows can be cached.
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
    }

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = .70;
    controls.minPolarAngle = .45;
    controls.maxPolarAngle = Math.PI-.45;
    renderer.domElement.style.touchAction = 'pan-y';
    const orbit = new THREE.Spherical();
    const render = () => renderer.render(scene, camera);
    const setAngles = (yaw, pitch) => {
      orbit.setFromVector3(camera.position);
      orbit.theta = yaw;
      orbit.phi = THREE.MathUtils.clamp(Math.PI/2-pitch, controls.minPolarAngle, controls.maxPolarAngle);
      camera.position.setFromSpherical(orbit);
      controls.update();
      render();
    };
    const reset = () => setAngles(...openings[id]);
    const view = name => {
      if (name === 'opening') reset();
      else setAngles(name === 'rear' ? Math.PI-.26 : 0, .13);
    };
    const turn = (yaw, pitch) => {
      orbit.setFromVector3(camera.position);
      setAngles(orbit.theta+yaw, Math.PI/2-orbit.phi+pitch);
    };
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    const resize = () => {
      const width = Math.max(stage.clientWidth, 1), height = Math.max(stage.clientHeight, 1);
      camera.aspect = width/height;
      camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const distance = Math.max(size.y / (2*tangent), size.x / (2*tangent*camera.aspect))*1.14 + size.z/2;
      camera.position.setLength(distance);
      controls.update();
      render();
    };
    camera.position.set(0,0,8);
    renderer.domElement.style.opacity = '0';
    stage.append(renderer.domElement);
    controls.addEventListener('change',render);
    resize();
    reset();
    renderer.domElement.style.opacity = '1';
    observer = new ResizeObserver(resize);
    observer.observe(stage);
    signal.addEventListener('abort', dispose, { once: true });
    return { view, turn };
  } catch (error) {
    dispose();
    throw error;
  }
}
