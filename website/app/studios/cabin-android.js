const WIDTH = 960;
const HEIGHT = 400;
const tracks = ['Night Drive', 'Open Roads', 'After Hours'];
const contacts = ['Alex Morgan', 'Sam Taylor'];
const driveModes = ['Comfort', 'Sport', 'Eco'];
const mediaApps = new Set(['Music', 'Media', 'Audio']);
const mapApps = new Set(['Maps', 'Navigation']);
const icons = {
  map: 'M3 10L21 3l-7 18-3-8-8-3Z',
  music: 'M9 18V5l11-2v13M9 7l11-2M9 18c0 3-6 4-6 1s6-4 6-1ZM20 16c0 3-6 4-6 1s6-4 6-1Z',
  Phone: 'M6 3h4l2 5-3 2a14 14 0 0 0 5 5l2-3 5 2v4c0 2-2 3-4 3C10 20 4 14 3 7c0-2 1-4 3-4Z',
  Apps: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  Drive: 'M3 15a9 9 0 1 1 18 0M3 15h18M12 15l4-6M7 19h10',
  Camera: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
};

export function createAndroidScreen(surface, invalidate, announce, onControlsChange, signal) {
  const { context: ctx, texture } = surface;
  const wallpapers = new Map();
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
    buttons.push({ id, title, x, y, width, height, action, selected });
    const highlighted = selected || id === hovered;
    box(x, y, width, height, highlighted ? profile.tint : '#263346', 16);
    text(title, x + 16, y + height / 2 + 10, 28, highlighted ? '#111923' : '#f8fbff', 700);
  }

  function tiles(names) {
    const gap = 14;
    const width = (WIDTH - 64 - gap * (names.length - 1)) / names.length;
    names.forEach((name, index) => {
      const x = 32 + index * (width + gap);
      const y = 237;
      const height = 120;
      const isHovered = name === hovered;
      buttons.push({ id: name, title: name, x, y, width, height, action: () => { page = name; } });
      box(x, y, width, height, isHovered ? profile.tint : '#111718e8', 16);
      ctx.strokeStyle = isHovered ? profile.tint : '#747c6d';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const icon = mapApps.has(name) ? icons.map : mediaApps.has(name) ? icons.music : icons[name];
      ctx.save();
      ctx.translate(x + 16, y + 18);
      ctx.scale(1.26, 1.26);
      ctx.lineWidth = 1.8;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = isHovered ? '#111923' : profile.tint;
      ctx.stroke(new Path2D(icon));
      ctx.restore();
      text(name, x + 16, y + 91, 27, isHovered ? '#111923' : '#f5f8fc', 680);
    });
  }

  function drawWallpaper() {
    const [source, ...crop] = profile.wallpaper;
    const image = wallpapers.get(source);
    if (!image?.naturalWidth) return;
    ctx.globalAlpha = .8;
    ctx.drawImage(image, ...crop, 0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    const shade = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    shade.addColorStop(0, '#080c0ce8');
    shade.addColorStop(.58, '#0c110b30');
    shade.addColorStop(1, '#0b1012ac');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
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
    if (page === 'Home' || page === 'Apps') {
      drawWallpaper();
      text('STINNZO   /   ' + profile.name.toUpperCase(), 32, 44, 24, profile.tint, 690);
      text(page === 'Home' ? '09:41' : page, 32, 172, 83, '#f5f8fc', 480);
      if (page === 'Apps') button('home', 'Home', 778, 30, 150, 54, () => { page = 'Home'; });
      tiles(page === 'Home' ? profile.tiles : profile.tiles.filter(name => name !== 'Apps'));
    } else {
      text('STINNZO   /   ' + profile.name.toUpperCase(), 32, 43, 23, profile.tint, 650);
      text(page, 32, 111, 52, '#f5f8fc', 700);
      button('home', 'Home', 778, 64, 150, 54, () => { page = 'Home'; });
      if (mapApps.has(page)) drawMap();
      else if (mediaApps.has(page)) drawMedia();
      else if (page === 'Phone') drawPhone();
      else if (page === 'Drive') drawDrive();
      else if (page === 'Camera') drawCamera();
    }
    line([[433, 381], [527, 381]], 4, '#d8e4d7');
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
    publishControls();
    announce(`${button.title}. ${page}. Available actions: ${buttons.map(item => item.title).join(', ')}.`);
    return true;
  }

  function publishControls() {
    onControlsChange({
      page,
      buttons: buttons.map(({ id, title, selected }) => ({ id, title, selected })),
      activate,
    });
  }

  return {
    setProfile(next) {
      profile = next;
      const [source] = next.wallpaper;
      if (!wallpapers.has(source)) {
        const image = new Image();
        wallpapers.set(source, image);
        image.addEventListener('load', draw, { signal, once: true });
        image.src = source;
      }
      page = 'Home';
      hovered = '';
      draw();
      publishControls();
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
