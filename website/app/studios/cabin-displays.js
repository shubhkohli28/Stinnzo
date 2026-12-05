import { CanvasTexture, Color, SRGBColorSpace } from 'three';

export const products = {
  diamond: { name: 'Diamond', tint: '#eccc93', backdrop: '#211b17', frame: '#44392a', width: .88, height: 1.09, tiles: ['Navigation','Media','Phone'] },
  x80: { name: 'X80', tint: '#a9d8ff', backdrop: '#101d2b', frame: '#1b2632', width: 1.06, height: 1, tiles: ['Maps','Music','Phone','Apps'] },
  ts7: { name: 'TS7', tint: '#fa9184', backdrop: '#28171b', frame: '#3c2224', width: .92, height: .93, tiles: ['Drive','Audio','Camera'] },
};

function createSurface(mesh, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  mesh.material = mesh.material.clone();
  mesh.material.emissiveMap = texture;
  mesh.material.emissive.set(0xffffff);
  mesh.material.emissiveIntensity = 1.14;
  mesh.material.roughness = .27;
  mesh.material.envMapIntensity = .24;
  mesh.material.needsUpdate = true;
  return { context: canvas.getContext('2d'), texture, width, height };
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

function paintLauncher(surface, profile) {
  background(surface, profile);
  const { context: ctx, width, height } = surface;
  label(ctx, '09:41', 34, 44, '600 25px system-ui', '#fff');
  label(ctx, profile.name.toUpperCase(), width - 215, 44, '600 25px system-ui', profile.tint);
  label(ctx, 'Home', 34, 130, '600 51px system-ui', '#fff');
  const gap = 14;
  const tileWidth = (width - 68 - gap * (profile.tiles.length - 1)) / profile.tiles.length;
  for (const [index, title] of profile.tiles.entries()) {
    const x = 34 + index * (tileWidth + gap);
    ctx.beginPath();
    ctx.roundRect(x, 163, tileWidth, 167, 14);
    ctx.fillStyle = '#ffffff11';
    ctx.fill();
    label(ctx, String(index + 1).padStart(2, '0'), x + 18, 213, '600 29px system-ui', profile.tint);
    label(ctx, title, x + 18, 293, '600 25px system-ui', '#edf1f5');
  }
  label(ctx, 'STINNZO', 34, height - 24, '600 18px system-ui', '#a5adb9');
  surface.texture.needsUpdate = true;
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

export function installDisplays(scene, select, requestRender, signal) {
  const screen = scene.getObjectByName('infotainment_screen');
  const cluster = scene.getObjectByName('instrument_cluster');
  const frame = scene.getObjectByName('screen_bezel');
  const launcher = createSurface(screen, 960, 400);
  const instruments = createSurface(cluster, 720, 300);
  frame.material = frame.material.clone();
  const faceScale = screen.scale.clone(), frameScale = frame.scale.clone();

  select.replaceChildren();
  for (const [key, profile] of Object.entries(products)) select.add(new Option(profile.name, key));
  function showProduct() {
    const profile = products[select.value];
    paintLauncher(launcher, profile);
    paintCluster(instruments, profile);
    // Both parts share the same center so the fitted screen stays inside its bezel.
    screen.scale.set(faceScale.x * profile.width, faceScale.y * profile.height, faceScale.z);
    frame.scale.set(frameScale.x * profile.width, frameScale.y * profile.height, frameScale.z);
    frame.material.color.copy(new Color(profile.frame));
    requestRender();
  }
  const fromURL = new URLSearchParams(location.search).get('model')?.toLowerCase();
  select.value = Object.hasOwn(products, fromURL) ? fromURL : 'x80';
  select.addEventListener('change', showProduct, { signal });
  showProduct();
  select.disabled = false;
}
