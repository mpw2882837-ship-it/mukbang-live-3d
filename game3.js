/* =========================================================
   Sound (WebAudio synth, no files)
   ========================================================= */
let audioCtx = null;
let masterGain = null;
function initAudio() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioCtx.destination);
}
function noiseBuffer(dur) {
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}
function playChomp(kind) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer(0.16);
  const filt = audioCtx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = kind === 'chicken' ? 1500 : 1100;
  filt.Q.value = kind === 'chicken' ? 0.8 : 1.2;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(kind === 'noodles' ? 0.4 : 0.5, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  src.connect(filt).connect(gain).connect(masterGain);
  src.start(t); src.stop(t + 0.2);
  const osc = audioCtx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(kind === 'noodles' ? 140 : 190, t);
  osc.frequency.exponentialRampToValueAtTime(60, t + 0.12);
  const og = audioCtx.createGain();
  og.gain.setValueAtTime(0.3, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  osc.connect(og).connect(masterGain);
  osc.start(t); osc.stop(t + 0.14);
}
function playSlurp() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer(0.3);
  const filt = audioCtx.createBiquadFilter();
  filt.type = 'bandpass'; filt.Q.value = 4;
  filt.frequency.setValueAtTime(600, t);
  filt.frequency.exponentialRampToValueAtTime(2400, t + 0.26);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.35, t + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  src.connect(filt).connect(gain).connect(masterGain);
  src.start(t); src.stop(t + 0.32);
}
function playGulp() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  for (let i = 0; i < 2; i++) {
    const t0 = t + i * 0.12;
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t0);
    osc.frequency.exponentialRampToValueAtTime(110, t0 + 0.1);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    osc.connect(g).connect(masterGain);
    osc.start(t0); osc.stop(t0 + 0.14);
  }
}
function playDing(up) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(up ? 660 : 880, t);
  osc.frequency.setValueAtTime(up ? 990 : 1320, t + 0.09);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(g).connect(masterGain);
  osc.start(t); osc.stop(t + 0.32);
}

/* =========================================================
   Game state + HUD
   ========================================================= */
const state = {
  phase: 'menu', // menu | playing
  views: 0, shownViews: 0, spice: 0, combo: 0, lastBiteTime: -10,
  shake: 0, chew: 0, fireFlash: 0,
};

const hud = document.getElementById('hud');
const viewsEl = document.getElementById('views');
const spiceBar = document.getElementById('spiceBar');
const multEl = document.getElementById('mult');
const commentsEl = document.getElementById('comments');
const popupsEl = document.getElementById('popups');
const spiceFx = document.getElementById('spicefx');
const flashEl = document.getElementById('flash');
const startScreen = document.getElementById('startScreen');
const hintEl = document.getElementById('hint');
const toastEl = document.getElementById('toast');
const panelEl = document.getElementById('panel');
const panelTitle = document.getElementById('panelTitle');
const panelGrid = document.getElementById('panelGrid');
const btnFood = document.getElementById('btnFood');
const btnJuice = document.getElementById('btnJuice');

const COMMENTS_NOODLES = [
  ['Mimi', 'Those noodles look SO spicy 🥵'], ['Kyaw', 'Slurp it!! 🍜'],
  ['Sora', 'My mouth is burning just watching 🔥'], ['Linh', 'Spicy queen 👑'],
  ['Tun', 'Is that chili oil?? 😱'],
];
const COMMENTS_CHICKEN = [
  ['Alex', 'That crunch!! 🍗'], ['Nandar', 'So crispy 😍'],
  ['Jun', 'Give me one piece pls 🙏'], ['Mya', 'Golden and juicy 🤤'], ['Ben', 'Best mukbang ever 👏'],
];
const COMMENTS_OTHER = [
  ['Mimi', 'That looks delicious 😍'], ['Kyaw', 'I am hungry now 🤤'],
  ['Sora', 'Eat it! Eat it! 👏'], ['Linh', 'Best mukbang ever 🔥'], ['Ben', 'More more more!!'],
];
const COMMENTS_HOT = [
  ['Mimi', 'HER FACE IS RED 🔥🔥🔥'], ['Kyaw', 'She is on fire!! 🌶🌶'],
  ['Sora', 'Drink water!! 💧'], ['Linh', 'Views are blowing up 📈'],
];

function addComment(pool) {
  const [name, text] = pool[Math.floor(Math.random() * pool.length)];
  const el = document.createElement('div');
  el.className = 'cmt';
  el.innerHTML = `<b>${name}:</b> ${text}`;
  commentsEl.prepend(el);
  while (commentsEl.children.length > 4) commentsEl.lastChild.remove();
  setTimeout(() => { el.style.transition = 'opacity .5s'; el.style.opacity = '0'; }, 4200);
  setTimeout(() => el.remove(), 4800);
}

function fmt(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(Math.round(n));
}

const _v = new THREE.Vector3();
function popupAt(worldPos, text, color) {
  _v.copy(worldPos).project(camera);
  const x = (_v.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-_v.y * 0.5 + 0.5) * window.innerHeight;
  const el = document.createElement('div');
  el.className = 'pop';
  el.textContent = text;
  if (color) el.style.color = color;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  popupsEl.appendChild(el);
  setTimeout(() => el.remove(), 950);
}
let toastTimer = 0;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2000);
}
function flashScreen(color, alpha) {
  flashEl.style.background = color;
  flashEl.style.transition = 'none';
  flashEl.style.opacity = String(alpha);
  requestAnimationFrame(() => {
    flashEl.style.transition = 'opacity .45s';
    flashEl.style.opacity = '0';
  });
}

/* =========================================================
   Particles
   ========================================================= */
const particles = [];
const crumbGeo = new THREE.SphereGeometry(0.022, 6, 5);
const crumbColors = {
  noodles: 0xf6c84c, chicken: 0xb87333, pizza: 0xf2c14e, cake: 0xff8fb1, icecream: 0xffc9d6,
  rice: 0xf5f0e6, friedrice: 0xf0b24a, burger: 0xd99a55, drink: 0x9fd8ff, fire: 0xff6a00,
};
const crumbMats = {};
function crumbMat(key) {
  if (!crumbMats[key]) {
    const c = crumbColors[key] ?? 0xf6c84c;
    crumbMats[key] = key === 'fire'
      ? new THREE.MeshBasicMaterial({ color: c })
      : new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.7 });
  }
  return crumbMats[key];
}
function spawnBurst(pos, kind, count) {
  for (let i = 0; i < count; i++) {
    if (particles.length > 70) break;
    const m = new THREE.Mesh(crumbGeo, crumbMat(kind));
    m.position.copy(pos);
    m.scale.setScalar(0.6 + Math.random() * 0.9);
    scene.add(m);
    particles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.2 + Math.random() * 1.6, (Math.random() - 0.5) * 1.6),
      life: 0, maxLife: 0.55 + Math.random() * 0.35,
    });
  }
}

/* =========================================================
   Table slots + placed items
   ========================================================= */
const SLOTS_PORTRAIT = [[-0.19, 0.08], [0.19, 0.08], [0, 0.95]];
const SLOTS_LANDSCAPE = [[-0.62, 0.12], [0.62, 0.12], [-0.62, 1.02], [0.62, 1.02]];
let currentSlots = SLOTS_LANDSCAPE;
let itemScale = 0.85;
const placed = [];
const clickMeshes = [];    // real food meshes
const colliderMeshes = []; // invisible fallback spheres

function createItem(def, kind) {
  const mkind = (kind === 'drink' || kind === 'juice') ? 'drink' : 'food';
  const b = mkind === 'drink' ? buildDrink(def) : BUILDERS[def.key]();
  const item = Object.assign(b, {
    def, kind: mkind, key: def.key, name: def.name, base: def.base, spiceDelta: def.spice,
    maxBites: def.maxBites, bitesLeft: def.maxBites,
    held: false, finished: false, slot: -1,
  });
  for (const m of item.clickables) m.userData.item = item;
  for (const m of item.colliders) m.userData.item = item;
  clickMeshes.push(...item.clickables);
  colliderMeshes.push(...item.colliders);
  return item;
}

function removeFromArr(arr, m) {
  const i = arr.indexOf(m);
  if (i >= 0) arr.splice(i, 1);
}

function disposeItem(item, silent) {
  if (item.finished) return;
  item.finished = true;
  const wp = new THREE.Vector3();
  item.root.getWorldPosition(wp);
  wp.y += 0.15;
  for (const m of item.clickables) removeFromArr(clickMeshes, m);
  for (const m of item.colliders) removeFromArr(colliderMeshes, m);
  item.root.removeFromParent();
  removeFromArr(placed, item);
  if (!silent) {
    popupAt(wp, item.name + ' done! ✨', '#9ff5c8');
    addComment([['Host', `${item.name} finished! 😋`]]);
  }
}

function useItem(def, kind) {
  if (state.phase !== 'playing') return;
  closePanel();
  if (placed.some(p => p.key === def.key)) { toast(def.name + ' is already on the table'); return; }
  let slot = -1;
  for (let i = 0; i < currentSlots.length; i++) if (!placed.some(p => p.slot === i)) { slot = i; break; }
  if (slot < 0) { toast('Table is full! Finish some food first.'); return; }
  const item = createItem(def, kind);
  item.slot = slot;
  item.root.position.set(currentSlots[slot][0], TABLE_Y, currentSlots[slot][1]);
  item.root.scale.setScalar(itemScale);
  item.root.rotation.y = (rnd() - 0.5) * 0.5;
  scene.add(item.root);
  placed.push(item);
  hintEl.style.opacity = '0';
  toast(def.name + ' is on the table. Tap it to eat!');
  playDing(false);
}

/* =========================================================
   Food / Juice menu
   ========================================================= */
let openKind = null;
function renderMenu(kind) {
  const list = kind === 'food' ? FOODS : DRINKS;
  panelTitle.textContent = kind === 'food' ? 'Food' : 'Juice';
  panelGrid.innerHTML = '';
  for (const def of list) {
    const tile = document.createElement('div'); tile.className = 'tile';
    const img = document.createElement('img'); img.src = thumbURLs[def.key]; img.alt = def.name; img.draggable = false;
    const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = def.name;
    const btn = document.createElement('button'); btn.className = 'use'; btn.textContent = 'Use';
    btn.addEventListener('click', (e) => { e.stopPropagation(); useItem(def, kind); });
    tile.append(img, nm, btn);
    panelGrid.appendChild(tile);
  }
}
function openPanel(kind) {
  if (openKind === kind) { closePanel(); return; }
  openKind = kind;
  renderMenu(kind);
  panelEl.classList.remove('hidden');
  btnFood.classList.toggle('active', kind === 'food');
  btnJuice.classList.toggle('active', kind === 'juice');
  hintEl.style.opacity = '0';
}
function closePanel() {
  openKind = null;
  panelEl.classList.add('hidden');
  btnFood.classList.remove('active');
  btnJuice.classList.remove('active');
}
btnFood.addEventListener('click', (e) => { e.stopPropagation(); openPanel('food'); });
btnJuice.addEventListener('click', (e) => { e.stopPropagation(); openPanel('juice'); });
document.getElementById('panelClose').addEventListener('click', (e) => { e.stopPropagation(); closePanel(); });

/* =========================================================
   Eating
   ========================================================= */
function carveChunks(item, local) {
  const radius = item.carveR || 0.075;
  let removed = 0;
  for (let i = item.chunks.length - 1; i >= 0; i--) {
    const c = item.chunks[i];
    if (!c.visible) continue;
    if (c.position.distanceTo(local) <= radius) {
      c.visible = false;
      removeFromArr(clickMeshes, c);
      removed++;
    }
  }
  if (removed === 0) {
    let best = null, bd = 1e9;
    for (const c of item.chunks) {
      if (!c.visible) continue;
      const d = c.position.distanceTo(local);
      if (d < bd) { bd = d; best = c; }
    }
    if (best) { best.visible = false; removeFromArr(clickMeshes, best); }
  }
}

function bitePizza(item, local) {
  let best = null, bd = 1e9;
  for (const sg of item.slices) {
    const d = sg.userData.center.distanceTo(local);
    if (d < bd) { bd = d; best = sg; }
  }
  if (!best) return;
  for (const c of best.children) removeFromArr(clickMeshes, c);
  item.root.remove(best);
  removeFromArr(item.slices, best);
}

