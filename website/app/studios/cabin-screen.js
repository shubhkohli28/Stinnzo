import { Raycaster, Vector2, Vector3 } from 'three';

// A homography pins the four DOM corners to the four projected corners of the glass.
function screenTransform([a, b, c, d], width, height) {
  const dx1 = b.x - c.x, dx2 = d.x - c.x, dx3 = a.x - b.x + c.x - d.x;
  const dy1 = b.y - c.y, dy2 = d.y - c.y, dy3 = a.y - b.y + c.y - d.y;
  const determinant = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(determinant) < .01) return null;
  const g = (dx3 * dy2 - dx2 * dy3) / determinant;
  const h = (dx1 * dy3 - dx3 * dy1) / determinant;
  return `matrix3d(${[
    ((1 + g) * b.x - a.x) / width, ((1 + g) * b.y - a.y) / width, 0, g / width,
    ((1 + h) * d.x - a.x) / height, ((1 + h) * d.y - a.y) / height, 0, h / height,
    0, 0, 1, 0, a.x, a.y, 0, 1,
  ].join(',')})`;
}

export function pinCockpitScreen(frame, stage, scene, camera) {
  const ray = new Raycaster();
  const cursor = new Vector2();
  const corner = new Vector3();
  const scale = new Vector3();
  const corners = Array.from({ length: 4 }, () => new Vector2());
  const width = 800;
  let lastSize = 0;
  let lastTransform = '';
  let lastVisible = false;

  function show(visible) {
    if (lastVisible === visible) return;
    lastVisible = visible;
    frame.style.visibility = visible ? 'visible' : 'hidden';
    frame.tabIndex = visible ? 0 : -1;
  }

  return screen => {
    if (document.fullscreenElement === frame) return;
    if (!screen) return show(false);
    if (!screen.geometry.boundingBox) screen.geometry.computeBoundingBox();
    const { min, max } = screen.geometry.boundingBox;
    let i = 0;
    for (const [x, y] of [[min.x, max.y], [max.x, max.y], [max.x, min.y], [min.x, min.y]]) {
      corner.set(x, y, 0).applyMatrix4(screen.matrixWorld).project(camera);
      if (corner.z < -1 || corner.z > 1) return show(false);
      corners[i++].set((corner.x + 1) * stage.clientWidth / 2, (1 - corner.y) * stage.clientHeight / 2);
    }
    const [a, b, c, d] = corners;
    const winding = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
    if (winding < 500) return show(false);

    // Hide the DOM surface if cabin geometry, such as the steering wheel, is in front of it.
    for (const [u, v] of [[.5,.5], [.14,.16], [.86,.16], [.86,.84], [.14,.84]]) {
      corner.set(min.x + (max.x - min.x) * u, min.y + (max.y - min.y) * v, 0)
        .applyMatrix4(screen.matrixWorld).project(camera);
      if (Math.abs(corner.x) > 1 || Math.abs(corner.y) > 1) return show(false);
      cursor.set(corner.x, corner.y);
      ray.setFromCamera(cursor, camera);
      const hit = ray.intersectObject(scene, true).find(({object}) =>
        object.isMesh && !/windows|d_glass|glazed/.test(object.material?.name?.toLowerCase() ?? ''));
      if (hit?.object !== screen) return show(false);
    }

    screen.getWorldScale(scale);
    const height = Math.round(width * (max.y - min.y) * scale.y / ((max.x - min.x) * scale.x));
    if (height !== lastSize) {
      frame.style.width = width + 'px';
      frame.style.height = height + 'px';
      const cut = screen.userData.cornerCut;
      const cutX = cut / (max.x - min.x) * 100;
      const cutY = cut / (max.y - min.y) * 100;
      frame.style.clipPath = `polygon(${cutX}% 0, ${100 - cutX}% 0, 100% ${cutY}%, 100% ${100 - cutY}%, ${100 - cutX}% 100%, ${cutX}% 100%, 0 ${100 - cutY}%, 0 ${cutY}%)`;
      lastSize = height;
    }
    const transform = screenTransform(corners, width, height);
    if (!transform) return show(false);
    if (transform !== lastTransform) {
      frame.style.transform = transform;
      lastTransform = transform;
    }
    show(true);
  };
}
