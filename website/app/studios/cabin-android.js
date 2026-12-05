const WIDTH = 960;
const HEIGHT = 400;
const tracks = ['Night Drive', 'Open Roads', 'After Hours'];
const contacts = ['Alex Morgan', 'Sam Taylor'];
const driveModes = ['Comfort', 'Sport', 'Eco'];
const mediaApps = new Set(['Music', 'Media', 'Audio']);
const mapApps = new Set(['Maps', 'Navigation']);

export function createAndroidScreen(surface, invalidate, announce) {
  const { context: ctx, texture } = surface;
  let profile;
  let page = 'Home';
  let buttons = [];
  let hovered = '';
  let track = 0;
  let playing = false;
  let guidance = false;
  let contact = contacts[0];
  let inCall = false;
  let parkingGuides = true;
  let driveMode = driveModes[0];

  function text(value, x, y, size, color = '#f2f6fb', weight = 600) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui`;
    ctx.fillText(value, x, y);
  }

  function box(x, y, width, height, color, radius = 13) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function button(id, title, x, y, width, height, action, selected = false) {
    buttons.push({ id, title, x, y, width, height, action });
    const highlighted = selected || id === hovered;
    box(x, y, width, height, highlighted ? profile.tint : '#ffffff19');
    text(title, x + 17, y + height / 2 + 9, 25, highlighted ? '#131c22' : '#f2f6fb');
  }

  function tiles(names) {
    const gap = 13;
    const width = (WIDTH - 64 - gap * (names.length - 1)) / names.length;
    names.forEach((name, i) => button(name, name, 32 + i * (width + gap), 157, width, 169, () => { page = name; }));
  }

  function line(points, width, color) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point => ctx.lineTo(...point));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawMap() {
    box(32, 144, 552, 195, '#253740');
    line([[53, 303], [228, 205], [411, 232], [554, 161]], 13, '#50616a');
    line([[141, 164], [322, 314], [552, 287]], 11, '#50616a');
    line([[55, 236], [170, 273], [294, 209], [426, 264], [552, 207]], guidance ? 11 : 6, profile.tint);
    box(538, 194, 24, 24, profile.tint, 12);
    text('Studio District', 612, 183, 32);
    text(guidance ? 'Route active · 12 min' : 'Sample route · 4.8 km', 612, 222, 22, '#b7c6cb');
    button('guidance', guidance ? 'End guidance' : 'Start route', 612, 266, 305, 62, () => { guidance = !guidance; });
  }

  function drawMedia() {
    text(tracks[track], 32, 193, 46);
    text(playing ? 'Playing · demo track' : 'Paused · demo track', 32, 235, 25, '#a8b6c3');
    button('previous', 'Previous', 32, 269, 168, 66, () => { track = (track + tracks.length - 1) % tracks.length; });
    button('playback', playing ? 'Pause' : 'Play', 214, 269, 152, 66, () => { playing = !playing; }, playing);
    button('next', 'Next', 380, 269, 152, 66, () => { track = (track + 1) % tracks.length; });
  }

  function drawPhone() {
    text(inCall ? `In demo call · ${contact}` : 'Demo contacts', 32, 186, 38);
    if (!inCall) {
      contacts.forEach((name, index) => button(name, name, 32 + index * 269, 259, 250, 65, () => { contact = name; }, contact === name));
    }
    button('call', inCall ? 'End call' : 'Call', 720, 259, 198, 65, () => { inCall = !inCall; });
  }

  function drawDrive() {
    text(`Drive mode · ${driveMode}`, 32, 186, 38);
    driveModes.forEach((mode, i) => button(mode, mode, 32 + i * 202, 250, 184, 67, () => { driveMode = mode; }, driveMode === mode));
  }

  function drawCamera() {
    box(32, 147, 528, 197, '#30383e');
    line([[61, 193], [532, 193]], 5, '#6c747a');
    if (parkingGuides) {
      line([[150, 324], [210, 257], [238, 202]], 7, profile.tint);
      line([[444, 324], [386, 257], [358, 202]], 7, profile.tint);
      line([[164, 308], [430, 308]], 5, '#f38978');
    }
    text('Parking preview', 595, 189, 33);
    button('guides', parkingGuides ? 'Hide guides' : 'Show guides', 595, 258, 320, 65, () => { parkingGuides = !parkingGuides; });
  }

  function draw() {
    buttons = [];
    const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    gradient.addColorStop(0, profile.backdrop);
    gradient.addColorStop(1, '#080d13');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    text('09:41', 32, 43, 26);
    text(profile.name.toUpperCase(), 776, 43, 25, profile.tint);
    text(page, 32, 110, 47);
    if (page !== 'Home') button('home', 'Home', 778, 64, 150, 54, () => { page = 'Home'; });
    if (page === 'Home') tiles(profile.tiles);
    else if (page === 'Apps') tiles(profile.tiles.filter(name => name !== 'Apps'));
    else if (mapApps.has(page)) drawMap();
    else if (mediaApps.has(page)) drawMedia();
    else if (page === 'Phone') drawPhone();
    else if (page === 'Drive') drawDrive();
    else if (page === 'Camera') drawCamera();
    text('STINNZO', 32, 378, 20, '#aab9c3');
    texture.needsUpdate = true;
    invalidate();
  }

  function actionAt(uv) {
    if (!uv) return null;
    const x = uv.x * WIDTH;
    const y = uv.y * HEIGHT;
    return buttons.find(button => x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height) ?? null;
  }

  function activate(id) {
    const button = buttons.find(item => item.id === id);
    if (!button) return false;
    hovered = '';
    button.action();
    draw();
    announce(`${button.title}. ${page}. Available actions: ${buttons.map(item => item.title).join(', ')}.`);
    return true;
  }

  return {
    setProfile(next) {
      profile = next;
      page = 'Home';
      hovered = '';
      draw();
    },
    actionAt,
    activate,
    hover(id) {
      if (id === hovered) return;
      hovered = id;
      draw();
    },
    key(key) {
      if (key === 'Escape' && page !== 'Home') return activate('home');
      if (!/^[1-4]$/.test(key)) return false;
      return activate(buttons.filter(button => button.id !== 'home')[Number(key) - 1]?.id);
    },
  };
}
