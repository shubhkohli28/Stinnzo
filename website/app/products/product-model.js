import * as THREE from 'three';

export const openings = {
  diamond: [-.48, .035],
  x80: [-.49, .08],
  ts7: [-.63, .055],
};

const silverRibbon = { source: '/x80.webp', corners: [[92,224],[572,286],[571,505],[92,539]] };
const displays = {
  diamond: { size: [3.53, 2.9], cut: .23, face: [3.13, 2.33, .075], source: '/diamond.webp', corners: [[103,159],[534,200],[545,531],[110,545]] },
  x80: { size: [3.85, 2.13], cut: .045, face: [3.58, 1.76, .024], ...silverRibbon },
  ts7: { size: [3.62, 2.03], cut: .05, face: [3.40, 1.69, .025], ...silverRibbon },
};

function plate(width, height, corner, depth, bevel, material, openings = []) {
  const shape = shapeFor(width, height, corner);
  for (const [x, y, w, h, cut] of openings) {
    const offset = new THREE.Vector2(x, y);
    const points = shapeFor(w, h, cut).getPoints().map(point => point.add(offset));
    shape.holes.push(new THREE.Path(points));
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
  });
  return new THREE.Mesh(geometry, material);
}

function shapeFor(width, height, corner) {
  const x = width / 2;
  const y = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + corner, -y);
  for (const [px, py] of [[x-corner,-y],[x,-y+corner],[x,y-corner],[x-corner,y],[-x+corner,y],[-x,y-corner],[-x,-y+corner]]) {
    shape.lineTo(px, py);
  }
  shape.closePath();
  return shape;
}

function box(group, material, size, position) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

function cylinder(group, radius, depth, material, position) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 20), material);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...position);
  group.add(mesh);
}

function wordmark(group, x, y, z, width, color = '#ebebdf') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 60;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = '600 31px Arial, sans-serif';
  ctx.fillText('S T I N N Z O', 128, 31);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width * 60 / 256),
    new THREE.MeshBasicMaterial({ map, transparent: true }),
  );
  mesh.position.set(x, y, z);
  group.add(mesh);
}

// Perspective-correct UVs map the glass area of the existing concept render to a flat 3D display.
function screenGeometry(width, height, corner, corners) {
  const [a, b, c, d] = corners;
  const dx1 = b[0]-c[0], dx2 = d[0]-c[0], dx3 = a[0]-b[0]+c[0]-d[0];
  const dy1 = b[1]-c[1], dy2 = d[1]-c[1], dy3 = a[1]-b[1]+c[1]-d[1];
  const determinant = dx1*dy2 - dx2*dy1;
  const g = (dx3*dy2 - dx2*dy3) / determinant;
  const h = (dx1*dy3 - dx3*dy1) / determinant;
  const geometry = new THREE.PlaneGeometry(width, height, 36, 28);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i);
    const y = 1 - uv.getY(i);
    const w = 1 + g*x + h*y;
    const px = (a[0] + ((1+g)*b[0]-a[0])*x + ((1+h)*d[0]-a[0])*y) / w;
    const py = (a[1] + ((1+g)*b[1]-a[1])*x + ((1+h)*d[1]-a[1])*y) / w;
    uv.setXY(i, px/586, 1-py/744);
  }
  // Clip only the physical glass corners, so none of the source photo surrounds the screen.
  const local = geometry.attributes.position;
  const index = geometry.index;
  const keep = [];
  for (let i = 0; i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i+1), index.getX(i+2)];
    if (triangle.some(j => Math.abs(local.getX(j))+Math.abs(local.getY(j)) <= (width+height)/2-corner)) keep.push(...triangle);
  }
  geometry.setIndex(keep);
  return geometry;
}

function rearConnectors(group, materials, front) {
  const { plastic, pin, steel } = materials;
  const row = new THREE.Group();
  if (!front) row.rotation.y = Math.PI;
  row.position.z = front ? .36 : -.82;
  group.add(row);
  for (const [x, w] of [[-.71,.74],[-.13,.34],[.29,.34],[.70,.34]]) {
    box(row, steel, [w+.085,.40,.075], [x,-.40,0]);
    box(row, plastic, [w,.32,.085], [x,-.40,.028]);
    for (let col = 0; col < Math.floor(w/.082); col++) {
      for (const y of [-.47,-.40,-.33]) box(row, pin, [.026,.020,.018], [x-w/2+.041+col*.082,y,.075]);
    }
  }
  for (const x of [1.02, 1.22]) {
    cylinder(row, .087,.095,pin,[x,-.40,.047]);
    cylinder(row, .035,.102,plastic,[x,-.40,.053]);
  }
}

function display(group, id, materials, texture) {
  const { steel, alloy, glass, plastic, fastener } = materials;
  const config = displays[id];
  const [w,h] = config.size;
  const [sw,sh,sc] = config.face;
  const chassis = plate(w*(id === 'diamond' ? .98 : .95),h*.80,.07,.61,.035,alloy);
  chassis.position.z = -.77;
  group.add(chassis);
  for (const x of [-w*.46,w*.46]) {
    for (const y of [-h*.31,h*.31]) {
      const screw = new THREE.Group();
      screw.position.set(x,y,-.43);
      screw.rotation.y = Math.sign(x)*Math.PI/2;
      group.add(screw);
      cylinder(screw,.058,.028,fastener,[0,0,0]);
      box(screw,plastic,[.060,.012,.008],[0,0,.016]);
    }
  }
  for (let i = -8; i <= 8; i++) box(group, alloy, [.058,h*.41,.19], [i*.15,h*.17,-.84]);
  rearConnectors(group, materials, false);
  const screenMaterial = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  mountDisplayFace(group, id, { steel, glass }, screenMaterial, screenGeometry(sw,sh,sc,config.corners));
}

function interactiveGlass(width, height, corner) {
  const geometry = new THREE.ShapeGeometry(shapeFor(width, height, corner));
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, .5 + positions.getX(i) / width, .5 - positions.getY(i) / height);
  }
  return geometry;
}

function mountDisplayFace(group, id, { steel, glass }, material, geometry) {
  const config = displays[id];
  const [w,h] = config.size;
  const rim = plate(w,h,config.cut,.145,id === 'diamond' ? .07 : .042,steel);
  rim.position.z = -.11;
  group.add(rim);
  const face = plate(w-.16,h-.17,config.cut*.85,.028,.015,glass);
  face.position.z = .080;
  group.add(face);
  const screen = new THREE.Mesh(geometry, material);
  screen.position.set(0,.052,.126);
  group.add(screen);
  wordmark(group,0,-h/2+.137,.132,.65);
  return screen;
}

export function buildCabinDisplay(id, material) {
  const config = displays[id];
  const [w, h] = config.size;
  const model = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({color:id === 'diamond' ? 0xb8b4ae : 0x62686b, metalness:.87, roughness:.21});
  const glass = new THREE.MeshStandardMaterial({color:0x0d1011, metalness:.38, roughness:.21});
  const housing = new THREE.MeshStandardMaterial({color:id === 'ts7' ? 0x552321 : 0x24292c, metalness:.51, roughness:.34});
  const shell = plate(w-.14,h-.17,config.cut,.35,.048,housing);
  shell.position.z = -.43;
  model.add(shell);
  const screen = mountDisplayFace(model, id, {steel:metal, glass}, material, interactiveGlass(...config.face));
  screen.userData.cornerCut = config.face[2];
  return { model, screen };
}

function coolingFin(group, material, x, y, length, height, depth, rake = 0) {
  // The fin has a tapered leading edge and a machined shoulder at each end.
  const profile = new THREE.Shape();
  profile.moveTo(-length / 2, 0);
  profile.lineTo(-length / 2 + length * .16, depth * .66);
  profile.lineTo(-length / 2 + length * .28, depth);
  profile.lineTo(length / 2 - length * .15, depth);
  profile.lineTo(length / 2, depth * .72);
  profile.lineTo(length / 2, 0);
  profile.closePath();
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: height, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2,
  });
  geometry.translate(0, 0, -height / 2);
  geometry.rotateX(Math.PI / 2);
  geometry.rotateZ(Math.PI / 2 + rake);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, .21);
  group.add(mesh);
}

function ts7Sockets(group, materials) {
  const { glass, plastic, pin } = materials;
  const well = plate(2.66,.51,.07,.016,.012,glass);
  well.position.set(.057,-.46,.158);
  group.add(well);

  for (const [x,w] of [[-.81,.76],[-.18,.43],[.31,.42],[.79,.41]]) {
    // The four walls sit ahead of the contacts, leaving an open socket.
    box(group, plastic, [w,.055,.14], [x,-.31,.288]);
    box(group, plastic, [w,.055,.14], [x,-.61,.288]);
    for (const side of [-1,1]) box(group, plastic, [.049,.25,.14], [x+side*(w-.049)/2,-.46,.288]);
    box(group, plastic, [.13,.029,.11], [x,-.34,.31]);
    const columns = Math.floor((w-.07)/.064);
    for (let col = 0; col < columns; col++) {
      for (const y of [-.512,-.45,-.388]) box(group, pin, [.023,.013,.030], [x + (col-(columns-1)/2)*.064,y,.247]);
    }
  }

  for (const x of [1.055,1.244]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(.077,.082,.13,18,1,true),pin);
    collar.rotation.x = Math.PI/2;
    collar.position.set(x,-.46,.305);
    group.add(collar);
    cylinder(group,.062,.019,plastic,[x,-.46,.254]);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.069,.011,10,24),pin);
    rim.position.set(x,-.46,.371);
    group.add(rim);
    cylinder(group,.017,.031,pin,[x,-.46,.273]);
  }
}

function redModule(group, materials) {
  const { red, alloy, fastener, plastic } = materials;
  const body = plate(3.10,1.86,.115,.41,.035,alloy);
  body.position.z = -.45;
  group.add(body);

  const cover = plate(3.16,1.93,.075,.21,.039,red, [
    [-.16,-.47,2.25,.55,.057],
    [1.154,-.47,.36,.55,.044],
  ]);
  cover.position.z = -.03;
  group.add(cover);

  const spine = plate(1.59,.47,.07,.065,.027,red);
  spine.position.set(.28,-.141,.216);
  group.add(spine);
  for (let i = 0; i < 15; i++) {
    const x = -1.18+i*.168;
    coolingFin(group,red,x,.759,.29,.059,.20);
    coolingFin(group,red,x,-.842,.19,.050,.16);
  }
  for (let i = 0; i < 14; i++) {
    const x = -.997+i*.174;
    const length = i < 3 ? .68 : i > 10 ? .78 : .54;
    coolingFin(group,red,x,.65-length/2,length,.085,.305);
  }
  for (let i = 0; i < 3; i++) {
    coolingFin(group,red,-1.25,.42-i*.28,.53,.080,.305,.83);
  }

  ts7Sockets(group,materials);
  for (const x of [-1.418,1.418]) for (const y of [-.785,.785]) {
    cylinder(group,.098,.018,plastic,[x,y,.239]);
    cylinder(group,.071,.041,fastener,[x,y,.254]);
    box(group,plastic,[.081,.016,.007],[x,y,.277]).rotation.z=.45;
    box(group,plastic,[.081,.016,.007],[x,y,.277]).rotation.z=.45+Math.PI/2;
  }
  wordmark(group,.32,-.133,.314,.78);

  for (const side of [-1, 1]) {
    const panel = new THREE.Group();
    panel.position.set(side * 1.578, 0, -.14);
    panel.rotation.y = side * Math.PI / 2;
    group.add(panel);
    for (const y of [-.55,.33,.58]) {
      const slot = plate(.075,.145,.013,.004,.004,plastic);
      slot.position.set(side*.09,y,.006);
      panel.add(slot);
    }
  }

  for (const x of [-1.274,1.274]) {
    const mount = plate(.31,1.50,.08,.085,.020,alloy);
    mount.position.set(x,0,-.57);
    group.add(mount);
    for (const y of [-.49,.49]) cylinder(group,.068,.022,plastic,[x,y,-.591]);
  }
}

export async function buildProduct(id, renderer) {
  const standard = (color, metalness, roughness) => new THREE.MeshStandardMaterial({color, metalness, roughness});
  const config = displays[id];
  const texture = await new THREE.TextureLoader().loadAsync(config.source);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const materials = {
    steel: standard(id === 'diamond' ? 0xa5a6a7 : id === 'ts7' ? 0x4a5054 : 0x92989b,.94,.23),
    alloy: standard(0x565d63,.77,.35),
    glass: standard(0x111315,.40,.17),
    plastic: standard(0x101217,.08,.43),
    fastener: standard(0x969ba1,.82,.30),
    pin: standard(0xcba158,.76,.26),
    red: new THREE.MeshStandardMaterial({
      color: 0xb82525,
      metalness: 0.12,
      roughness: 0.75,
      emissive: 0x000000,
      emissiveIntensity: 0,
    }),
  };
  const result = new THREE.Group();
  if (id === 'ts7') {
    const screen = new THREE.Group();
    display(screen, id, materials, texture);
    screen.position.set(.73,.73,-.56);
    result.add(screen);
    const module = new THREE.Group();
    redModule(module, materials);
    module.position.set(-.32,-.39,.64);
    result.add(module);
  } else {
    display(result, id, materials, texture);
  }
  const center = new THREE.Box3().setFromObject(result).getCenter(new THREE.Vector3());
  result.position.sub(center);
  const pivot = new THREE.Group();
  pivot.add(result);
  return pivot;
}
