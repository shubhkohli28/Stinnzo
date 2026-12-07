import { buildCabinDisplay } from '../products/product-model.js';
import { createAndroidScreen } from './cabin-android.js';
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three';

const products = {
  diamond: { name: 'Diamond', tint: '#efd199', backdrop: '#261b13', wallpaper: ['/diamond.webp', 119, 259, 407, 234], tiles: ['Navigation','Media','Phone'] },
  x80: { name: 'X80', tint: '#d6f884', backdrop: '#151c1b', wallpaper: ['/x80.webp', 104, 292, 451, 192], tiles: ['Maps','Music','Phone','Apps'] },
  ts7: { name: 'TS7', tint: '#ff9b86', backdrop: '#281917', wallpaper: ['/x80.webp', 104, 292, 451, 192], tiles: ['Drive','Audio','Camera'] },
};

function createSurface(mesh, width, height, direct = false) {
  const canvas = document.createElement('canvas');
  const density = direct ? 2 : 1;
  canvas.width = width * density;
  canvas.height = height * density;
  const context = canvas.getContext('2d');
  context.scale(density, density);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = direct ? 8 : 1;
  if (direct) {
    // The screen emits its own light; the canvas colors should survive scene lighting unchanged.
    mesh.material = new MeshBasicMaterial({ map: texture, toneMapped: false });
    return { context, texture, width, height };
  }
  mesh.material = mesh.material.clone();
  mesh.material.emissiveMap = texture;
  mesh.material.emissive.set(0xffffff);
  mesh.material.emissiveIntensity = 1.14;
  mesh.material.roughness = .27;
  mesh.material.envMapIntensity = .24;
  mesh.material.needsUpdate = true;
  return { context, texture, width, height };
}

function background(surface, profile) {
  const { context, width, height } = surface;
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, profile.backdrop);
  gradient.addColorStop(1, '#070a0e');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function label(ctx, value, x, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function paintCluster(surface, profile) {
  background(surface, profile);
  const { context: ctx, width, height } = surface;
  ctx.lineWidth = 11;
  for (const x of [width * .16, width * .84]) {
    ctx.beginPath();
    ctx.arc(x, 160, 66, Math.PI * .78, Math.PI * 2.22);
    ctx.strokeStyle = profile.tint;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  label(ctx, '0', width / 2, 173, '600 88px system-ui', '#f6f8fb');
  label(ctx, 'km/h', width / 2, 214, '500 24px system-ui', profile.tint);
  label(ctx, 'P', width * .16, 173, '600 44px system-ui', '#fff');
  label(ctx, '22°C', width * .84, 168, '600 27px system-ui', '#fff');
  label(ctx, profile.name.toUpperCase(), width / 2, height - 29, '600 20px system-ui', '#e0e6eb');
  surface.texture.needsUpdate = true;
}

export function installDisplays(scene, select, requestRender, announce, onControlsChange, signal) {
  const originalScreen = scene.getObjectByName('infotainment_screen');
  const cluster = scene.getObjectByName('instrument_cluster');
  const originalBezel = scene.getObjectByName('screen_bezel');
  const anchor = originalScreen.parent;
  const origin = originalScreen.position.clone();
  originalScreen.removeFromParent();
  originalBezel.removeFromParent();
  const surface = createSurface(originalScreen, 960, 400, true);
  const android = createAndroidScreen(surface, requestRender, announce, onControlsChange, signal);
  const instruments = createSurface(cluster, 720, 300);
  const variants = new Map();
  const screens = new Set();
  select.replaceChildren();

  for (const [id, profile] of Object.entries(products)) {
    const { model, screen } = buildCabinDisplay(id, originalScreen.material);
    model.scale.setScalar(.100);
    model.position.copy(origin);
    model.position.y += .018;
    model.position.z -= .003;
    anchor.add(model);
    variants.set(id, { model, screen });
    screens.add(screen);
    select.add(new Option(profile.name, id));
  }

  function showProduct() {
    const profile = products[select.value];
    for (const [id, { model }] of variants) {
      model.visible = id === select.value;
      // Raycaster layers keep hidden configurations out of the touchscreen hit test.
      model.traverse(part => part.layers.set(model.visible ? 0 : 1));
    }
    android.setProfile(profile);
    paintCluster(instruments, profile);
    requestRender();
  }
  const fromURL = new URLSearchParams(location.search).get('model')?.toLowerCase();
  select.value = Object.hasOwn(products, fromURL) ? fromURL : 'x80';
  select.addEventListener('change', showProduct, { signal });
  showProduct();
  select.disabled = false;
  return { screens, android, activeScreen: () => variants.get(select.value)?.screen };
}
