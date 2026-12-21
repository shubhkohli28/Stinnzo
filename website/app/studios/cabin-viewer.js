import * as THREE from 'three';
import { installDisplays } from './cabin-displays.js';
import { pinCockpitScreen } from './cabin-screen.js';
import { MeshoptDecoder } from 'meshoptimizer';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function mountCabin({ stage, status, view, model, display, feedback, onViewChange, onControlsChange }, onFallback) {
  const controller = new AbortController();
  const { signal } = controller;
  const cleanup = [];
  const dispose = () => {
    if (signal.aborted) return;
    controller.abort();
    for (const release of cleanup.reverse()) release();
  };

  start({ stage, status, view, model, display, feedback, onViewChange, onControlsChange }, signal, cleanup).catch(error => {
    if (signal.aborted) return;
    dispose();
    status.hidden = false;
    status.textContent = 'The 3D cabin could not load. Switching to the software simulator.';
    onFallback?.(error);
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

async function start({ stage, status, view, model, display, feedback, onViewChange, onControlsChange }, signal, cleanup) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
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
  // The studio backdrop is rendered in world space so it stays put as the camera moves.
  const backdrop = new THREE.Mesh(
    new THREE.SphereGeometry(13, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDirection;
        void main() {
          vec3 direction = normalize(vDirection);
          float horizon = exp(-abs(direction.y - 0.03) * 7.0);
          float softbox = pow(max(dot(direction, normalize(vec3(-0.45, 0.12, -1.0))), 0.0), 11.0);
          vec3 color = vec3(0.010, 0.014, 0.019)
            + horizon * vec3(0.023, 0.030, 0.035)
            + softbox * vec3(0.073, 0.094, 0.111);
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  scene.add(backdrop);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  cleanup.push(() => environment.dispose(), () => disposeScene(scene));
  scene.environmentIntensity = .60;
  room.dispose();
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xdbeaff, 1.45);
  key.position.set(-2.1, 2.4, -0.8);
  const fill = new THREE.DirectionalLight(0xffe5c6, .68);
  fill.position.set(2, 1.5, 1.3);
  scene.add(key, fill, new THREE.HemisphereLight(0xdcecff, 0x2b2420, .49));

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
  const finish = new Map([
    ['textured silver fascia', { color: 0x91918b, roughness: .58 }],
    ['brushed titanium trim', { color: 0x8b8980, roughness: .46 }],
    ['Saddle leather fascia', { color: 0x94694e, roughness: .81 }],
    ['Saddle rear upholstery', { color: 0x895d45, roughness: .83 }],
    ['Glazed cabin', { envMapIntensity: .72, opacity: .16 }],
  ]);
  const tuned = new Set();
  cabin.scene.traverse(object => {
    const material = object.material;
    if (!finish.has(material?.name) || tuned.has(material)) return;
    tuned.add(material);
    const { color, ...properties } = finish.get(material.name);
    if (color) material.color.multiply(new THREE.Color(color));
    Object.assign(material, properties);
  });
  const { screens, android, activeScreen } = installDisplays(
    cabin.scene, model, () => { needsRender = true; },
    message => { feedback.textContent = message; }, onControlsChange, signal,
  );

  const updateCockpit = pinCockpitScreen(display, stage, cabin.scene, camera);
  let cockpitReady = false;
  const syncCockpitModel = () => display.contentWindow?.postMessage({ type: 'stinnzo-cockpit-model', model: model.value }, location.origin);
  const onCockpitReady = event => {
    if (event.origin !== location.origin || event.source !== display.contentWindow || event.data?.type !== 'stinnzo-cockpit-ready') return;
    cockpitReady = true;
    syncCockpitModel();
    needsRender = true;
  };
  window.addEventListener('message', onCockpitReady, { signal });
  model.addEventListener('change', syncCockpitModel, { signal });
  document.addEventListener('fullscreenchange', () => {
    display.contentWindow?.postMessage({ type: 'stinnzo-cockpit-fullscreen', expanded: document.fullscreenElement === display }, location.origin);
    needsRender = true;
  }, { signal });
  // Start loading only after the ready listener and display model are in place.
  display.src = '/STINNZO-Experience.html?embed=1&cockpit=1#sim';

  const presets = {
    cam_driver_eye: ['Driver seat', [.32,1.075,.085], [.065,.863,-.64], 46],
    cam_wide_dashboard: ['Dashboard', [0,1.11,.58], [0,.75,-.76], 55],
    cam_angled_passenger: ['Passenger seat', [-.43,1.11,.19], [-.21,.80,-.79], 54],
    cam_screen_closeup: ['Android display', [0,.949,-.216], [0,.905,-.60], 43],
    cam_center_console: ['Center console', [-.20,1.02,.18], [0,.55,-.33], 50],
  };
  view.replaceChildren();
  for (const [name, [label]] of Object.entries(presets)) view.add(new Option(label, name));

  function chooseView() {
    orbit.enableDamping = false;
    orbit.update();
    const [,eye,target,fov] = presets[view.value];
    const close = view.value === 'cam_screen_closeup';
    camera.position.set(...eye);
    orbit.target.set(...target);
    const angle = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    const swing = close ? .035 : .22;
    const tilt = close ? .025 : .18;
    orbit.minAzimuthAngle = angle.theta - swing;
    orbit.maxAzimuthAngle = angle.theta + swing;
    orbit.minPolarAngle = Math.max(.1, angle.phi - tilt);
    orbit.maxPolarAngle = Math.min(Math.PI - .1, angle.phi + tilt);
    viewFov = fov;
    orbit.enableDamping = true;
    fitView();
    orbit.update();
    onViewChange(view.value);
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
    if (screens.has(hit?.object) && !cockpitReady) return { screenAction: android.actionAt(hit.uv) };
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
    if (!cockpitReady && android.key(event.key)) {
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
    if (cockpitReady) updateCockpit(activeScreen());
  });
}
