import * as THREE from 'three';
import { installDisplays } from './cabin-displays.js';
import { MeshoptDecoder } from 'meshoptimizer';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function mountCabin({ stage, status, view, model, feedback }) {
  const controller = new AbortController();
  const { signal } = controller;
  const cleanup = [];
  const dispose = () => {
    if (signal.aborted) return;
    controller.abort();
    for (const release of cleanup.reverse()) release();
  };

  start(stage, status, view, model, feedback, signal, cleanup).catch(error => {
    if (signal.aborted) return;
    dispose();
    status.hidden = false;
    status.textContent = 'The 3D cabin could not load. Try a WebGL-enabled browser or open the software simulator.';
    console.error(error);
  });
  return dispose;
}

function disposeScene(scene) {
  const resources = new Set();
  scene.traverse(object => {
    if (!object.isMesh) return;
    resources.add(object.geometry);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
    }
  });
  for (const resource of resources) resource.dispose();
}

async function start(stage, status, view, model, feedback, signal, cleanup) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', 'Interactive cabin and Android display');
  renderer.domElement.setAttribute('aria-describedby', 'cabin-instructions');
  stage.prepend(renderer.domElement);
  cleanup.push(() => {
    renderer.setAnimationLoop(null);
    renderer.dispose();
    renderer.domElement.remove();
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9b4be);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  cleanup.push(() => environment.dispose(), () => disposeScene(scene));
  scene.environmentIntensity = .90;
  room.dispose();
  pmrem.dispose();

  const daylight = new THREE.DirectionalLight(0xe9f1ff, 1.8);
  daylight.position.set(-3.6, 7.5, -4.6);
  scene.add(daylight);
  const bounce = new THREE.HemisphereLight(0xe9f0f1, 0x343b39,.76);
  scene.add(bounce);

  const camera = new THREE.PerspectiveCamera(44, 1, .015, 30);
  const orbit = new OrbitControls(camera, renderer.domElement);
  cleanup.push(() => orbit.dispose());
  orbit.enableDamping = true;
  orbit.dampingFactor = .09;
  orbit.enableZoom = false;
  orbit.enablePan = false;
  orbit.rotateSpeed = .4;

  let needsRender = true;
  let viewFov = camera.fov;
  function fitView() {
    const tangent = Math.tan(THREE.MathUtils.degToRad(viewFov / 2));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tangent * Math.max(1, 1.55 / camera.aspect)));
    camera.updateProjectionMatrix();
    needsRender = true;
  }
  orbit.addEventListener('change', () => { needsRender = true; });
  function resize() {
    const { clientWidth, clientHeight } = stage;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / Math.max(clientHeight, 1);
    fitView();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  cleanup.push(() => observer.disconnect());
  resize();

  const response = await fetch('/cabin/stinnzo-sedan.glb', { signal });
  if (!response.ok) throw new Error(`Cabin model request failed (${response.status})`);
  const bytes = await response.arrayBuffer();
  await MeshoptDecoder.ready;
  if (signal.aborted) return;
  const cabin = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');
  if (signal.aborted) {
    disposeScene(cabin.scene);
    return;
  }
  scene.add(cabin.scene);
  cabin.scene.traverse(object => {
    if (object.material?.name === 'Glazed cabin') {
      object.material.envMapIntensity = 1.65;
      object.material.opacity = .24;
    }
  });
  const { screen, android } = installDisplays(
    cabin.scene, model, () => { needsRender = true; },
    message => { feedback.textContent = message; }, signal,
  );

  const presets = {
    cam_driver_eye: ['Driver seat', [.45,1.124,.23], [.18,.84,-.84], 55],
    cam_wide_dashboard: ['Dashboard', [0,1.11,.58], [0,.75,-.76], 55],
    cam_angled_passenger: ['Passenger seat', [-.43,1.11,.19], [-.21,.80,-.79], 54],
    cam_screen_closeup: ['Android display', [0,.98,-.12], [0,.89,-.60], 45],
    cam_center_console: ['Center console', [-.20,1.02,.18], [0,.55,-.33], 50],
  };
  view.replaceChildren();
  for (const [name, [label]] of Object.entries(presets)) view.add(new Option(label, name));

  function chooseView() {
    orbit.enableDamping = false;
    orbit.update();
    const [,eye,target,fov] = presets[view.value];
    camera.position.set(...eye);
    orbit.target.set(...target);
    const angle = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    orbit.minAzimuthAngle = angle.theta - .22;
    orbit.maxAzimuthAngle = angle.theta + .22;
    orbit.minPolarAngle = Math.max(.1, angle.phi - .18);
    orbit.maxPolarAngle = Math.min(Math.PI - .1, angle.phi + .18);
    viewFov = fov;
    orbit.enableDamping = true;
    fitView();
    orbit.update();
  }
  view.addEventListener('change', chooseView, { signal });
  chooseView();

  const mixer = new THREE.AnimationMixer(cabin.scene);
  const wheel = cabin.scene.getObjectByName('steering_wheel');
  const action = mixer.clipAction(cabin.animations.find(clip => clip.name === 'Steering left to right'));
  action.play();
  action.paused = true;
  let steering = 0;
  function steer(degrees) {
    steering = THREE.MathUtils.clamp(degrees, -110, 110);
    action.time = (steering + 110) / 220 * action.getClip().duration;
    needsRender = true;
  }
  steer(0);
  const toggles = new Map();
  for (const [names, label, clipName] of [
    [['driver_door_hinge','driver_exterior_door'],'Driver door','Driver door open'],
    [['passenger_door_hinge','passenger_exterior_door'],'Passenger door','Passenger door open'],
    [['driver_seat_slide'],'Driver seat','Driver seat travel'],
    [['passenger_seat_slide'],'Passenger seat','Passenger seat travel'],
    [['gear_selector_pivot'],'Gear selector','Shift lever forward to back'],
  ]) {
    const action = mixer.clipAction(cabin.animations.find(clip => clip.name === clipName));
    action.play();
    action.paused = true;
    if (clipName === 'Shift lever forward to back') action.time = .5;
    const part = { action, label, value: 0, target: 0, neutral: clipName === 'Shift lever forward to back' ? .5 : 0 };
    for (const name of names) toggles.set(cabin.scene.getObjectByName(name), part);
  }

  function updateToggles() {
    for (const part of new Set(toggles.values())) {
      if (part.value === part.target) continue;
      const diff = part.target - part.value;
      part.value = Math.abs(diff) < .009 ? part.target : part.value + diff * .24;
      part.action.time = (part.neutral + part.value * (1 - part.neutral)) * part.action.getClip().duration;
      needsRender = true;
    }
  }

  const canvas = renderer.domElement;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const center = new THREE.Vector3();
  let drag = null;
  let pressedPart = null;
  let lastPick = -Infinity;

  function pointAt(event) {
    const box = canvas.getBoundingClientRect();
    pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObject(cabin.scene, true).find(({object}) =>
      object.isMesh && !/windows|d_glass|glazed/.test(object.material?.name?.toLowerCase() ?? ''));
    if (hit?.object === screen) return { screenAction: android.actionAt(hit.uv) };
    for (let object = hit?.object; object; object = object.parent) {
      if (object === wheel) return wheel;
      if (toggles.has(object)) return object;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    const part = pointAt(event);
    if (part !== wheel) {
      pressedPart = null;
      const screenAction = part?.screenAction;
      if (screenAction) {
        event.preventDefault();
        event.stopImmediatePropagation();
        canvas.focus({ preventScroll: true });
        canvas.setPointerCapture(event.pointerId);
      }
      if (screenAction || toggles.has(part)) {
        pressedPart = { part, screenAction, id: event.pointerId, x: event.clientX, y: event.clientY };
      }
      return;
    }
    pressedPart = null;
    const box = canvas.getBoundingClientRect();
    wheel.getWorldPosition(center).project(camera);
    const x = box.left + (center.x + 1) * box.width / 2;
    const y = box.top + (1 - center.y) * box.height / 2;
    drag = {
      id: event.pointerId, x, y, lastX: event.clientX,
      angle: Math.atan2(event.clientY - y, event.clientX - x),
      useHub: Math.hypot(event.clientX - x, event.clientY - y) < 28,
    };
    event.preventDefault();
    event.stopImmediatePropagation();
    orbit.enabled = false;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  }, { capture: true, signal });

  canvas.addEventListener('pointermove', event => {
    if (!drag) {
      if (event.pointerType === 'mouse' && performance.now() - lastPick > 85) {
        lastPick = performance.now();
        const part = pointAt(event);
        const screenAction = part?.screenAction;
        android.hover(screenAction?.id ?? '');
        canvas.style.cursor = part === wheel ? 'grab' : screenAction || toggles.has(part) ? 'pointer' : '';
        canvas.title = part === wheel ? 'Drag to steer' : (screenAction?.title ?? toggles.get(part)?.label ?? '');
      }
      return;
    }
    if (event.pointerId !== drag.id) return;
    const angle = Math.atan2(event.clientY - drag.y, event.clientX - drag.x);
    const change = Math.atan2(Math.sin(drag.angle - angle), Math.cos(drag.angle - angle));
    steer(steering + (drag.useHub ? -(event.clientX - drag.lastX) * 1.15 : THREE.MathUtils.radToDeg(change)));
    drag.angle = angle;
    drag.lastX = event.clientX;
  }, { signal });

  function finishDrag(event) {
    if (pressedPart?.id === event.pointerId) {
      const start = pressedPart;
      pressedPart = null;
      const isTap = event.type === 'pointerup' && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 9;
      if (start.screenAction) {
        if (isTap && pointAt(event)?.screenAction?.id === start.screenAction.id) android.activate(start.screenAction.id);
      } else if (isTap) {
        const part = toggles.get(start.part);
        part.target = 1 - part.target;
      }
    }
    if (event.pointerId !== drag?.id) return;
    drag = null;
    orbit.enabled = true;
    canvas.style.cursor = '';
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, finishDrag, { signal });

  canvas.addEventListener('pointerleave', () => android.hover(''), { signal });

  canvas.addEventListener('keydown', event => {
    if (android.key(event.key)) {
      event.preventDefault();
      return;
    }
    const direction = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    steer(steering + direction * 8);
  }, { signal });

  status.hidden = true;
  view.disabled = false;
  renderer.setAnimationLoop(() => {
    orbit.update();
    updateToggles();
    if (!needsRender) return;
    needsRender = false;
    mixer.update(0);
    renderer.render(scene, camera);
  });
}
