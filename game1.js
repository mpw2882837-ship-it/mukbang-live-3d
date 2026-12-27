const THREE = window.THREE;

/* =========================================================
   Setup
   ========================================================= */
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x140d17);
scene.fog = new THREE.Fog(0x140d17, 5, 10);

// Main (player) camera
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.05, 30);
const CAM_BASE = new THREE.Vector3(0, 1.86, 2.25);
const LOOK_BASE = new THREE.Vector3(0, 0.92, 0.35);
scene.add(camera); // so the hand-held chicken can be a child of the camera

// Phone camera (portrait)
const phoneCam = new THREE.PerspectiveCamera(42, 0.5, 0.05, 30);
phoneCam.position.set(0, 1.42, -0.5);
phoneCam.lookAt(0, 1.40, 2.75);

// Render target for the phone screen (live camera preview)
const screenRT = new THREE.WebGLRenderTarget(384, 768, {
  minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
});
screenRT.texture.colorSpace = THREE.SRGBColorSpace;

/* =========================================================
   Lights
   ========================================================= */
scene.add(new THREE.HemisphereLight(0xffe2c4, 0x2a1626, 0.5));

const keyLight = new THREE.SpotLight(0xffe7c2, 30, 10, Math.PI / 3.6, 0.55, 1.5);
keyLight.position.set(0.3, 3.1, 1.6);
keyLight.target.position.set(0, 0.8, 0.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.bias = -0.0005;
scene.add(keyLight, keyLight.target);

const pinkRim = new THREE.PointLight(0xff3d81, 13, 7, 1.8);
pinkRim.position.set(-1.5, 1.9, -0.9);
scene.add(pinkRim);

const cyanRim = new THREE.PointLight(0x35d0ff, 8, 6, 1.8);
cyanRim.position.set(1.5, 1.7, -0.6);
scene.add(cyanRim);

const phoneGlow = new THREE.PointLight(0x9fd8ff, 1.0, 1.6, 2);
phoneGlow.position.set(0, 1.28, -0.55);
scene.add(phoneGlow);

/* =========================================================
   Room + table
   ========================================================= */
const roomMat = new THREE.MeshStandardMaterial({ color: 0x241722, roughness: 0.95 });
const wallBack = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), roomMat);
wallBack.position.set(0, 2, -1.9);
scene.add(wallBack);
const wallL = new THREE.Mesh(new THREE.PlaneGeometry(5, 4.5), roomMat);
wallL.rotation.y = Math.PI / 2; wallL.position.set(-2.6, 2, 0.4);
scene.add(wallL);
const wallR = wallL.clone(); wallR.rotation.y = -Math.PI / 2; wallR.position.x = 2.6;
scene.add(wallR);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: 0x1b1119, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
scene.add(floor);

// Neon signs on the back wall
function neonBar(w, h, color, x, y, rot) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 2.4, roughness: 0.4 })
  );
  m.position.set(x, y, -1.87); m.rotation.z = rot;
  scene.add(m);
  const l = new THREE.PointLight(color, 4, 3, 2); l.position.set(x, y, -1.6); scene.add(l);
  return m;
}
neonBar(1.1, 0.05, 0xff2d7a, -1.15, 1.95, 0.0);
neonBar(0.7, 0.05, 0xffb347, -1.35, 1.7, 0.0);
neonBar(0.9, 0.05, 0x35d0ff, 1.25, 1.85, 0.0);
const neonRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 12, 40),
  new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff2d7a, emissiveIntensity: 2.6 }));
neonRing.position.set(1.0, 1.15, -1.86);
scene.add(neonRing);

// Table (empty at the start)
const tableMat = new THREE.MeshStandardMaterial({ color: 0x452810, roughness: 0.78 });
const TABLE_Y = 0.75;
const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 2.4), tableMat);
table.position.set(0, TABLE_Y - 0.04, 0.7);
table.receiveShadow = true; table.castShadow = true;
scene.add(table);
const legMat = new THREE.MeshStandardMaterial({ color: 0x4a2d19, roughness: 0.8 });
for (const [lx, lz] of [[-1.15, -0.3], [1.15, -0.3], [-1.15, 1.6], [1.15, 1.6]]) {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, TABLE_Y, 0.09), legMat);
  leg.position.set(lx, TABLE_Y / 2 - 0.04, lz);
  leg.castShadow = true;
  scene.add(leg);
}
// Table runner (red cloth strip)
const runner = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.0),
  new THREE.MeshStandardMaterial({ color: 0x450c14, roughness: 0.9 }));
runner.rotation.x = -Math.PI / 2; runner.position.set(0, TABLE_Y + 0.002, 0.7);
runner.receiveShadow = true;
scene.add(runner);

/* =========================================================
   Phone on a tripod (records the player)
   ========================================================= */
const PHONE_POS = new THREE.Vector3(0, 1.3, -0.62);

function makePhone() {
  const g = new THREE.Group();
  g.position.copy(PHONE_POS);
  g.rotation.x = -0.2; // tilt screen slightly up toward the player

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.7, 0.028),
    new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.35, metalness: 0.5 }));
  body.castShadow = true;
  g.add(body);

  const screenMat = new THREE.MeshBasicMaterial({ map: screenRT.texture, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.325, 0.635), screenMat);
  screen.position.z = 0.0155;
  g.add(screen);

  const notch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.028, 0.004),
    new THREE.MeshStandardMaterial({ color: 0x050507 }));
  notch.position.set(0, 0.3, 0.016);
  g.add(notch);

  const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
  led.position.set(-0.13, 0.3, 0.018);
  g.add(led);

  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.5, metalness: 0.6 });
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.07), metal);
  clamp.position.set(0, -0.33, -0.01);
  g.add(clamp);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.52, 12), metal);
  pole.position.set(0, -0.62, -0.02);
  pole.castShadow = true;
  g.add(pole);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), metal);
  hub.position.set(0, -0.88, -0.02);
  g.add(hub);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), metal);
    leg.position.set(Math.cos(a) * 0.12, -1.015, -0.02 + Math.sin(a) * 0.12);
    leg.rotation.z = Math.cos(a) * 0.62;
    leg.rotation.x = -Math.sin(a) * 0.62;
    leg.castShadow = true;
    g.add(leg);
  }

  scene.add(g);
  return { group: g, screen, led, body };
}

/* =========================================================
   The vlogger (only seen on the phone screen)
   ========================================================= */
function makeAvatar() {
  const g = new THREE.Group();
  g.position.set(0, 1.30, 2.75);

  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c29b, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1210, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x3f5efb, roughness: 0.75 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.22, 6, 16), shirtMat);
  body.position.y = -0.28;
  body.scale.set(1.15, 1, 0.7);
  g.add(body);

  const head = new THREE.Group();
  head.position.y = 0.16;
  g.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 18), skin);
  skull.scale.set(1, 1.08, 0.95);
  head.add(skull);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 0.02;
  hair.scale.set(1.02, 1.1, 1.0);
  head.add(hair);

  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), white);
    eye.position.set(s * 0.068, 0.035, -0.162);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), black);
    pupil.position.set(s * 0.068, 0.035, -0.192);
    head.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.012), hairMat);
    brow.position.set(s * 0.068, 0.1, -0.172);
    brow.rotation.z = s * 0.18;
    head.add(brow);
  }

  const blush = [];
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.CircleGeometry(0.035, 14),
      new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0 }));
    ch.position.set(s * 0.11, -0.02, -0.168);
    ch.lookAt(s * 0.11, -0.02, -1);
    head.add(ch);
    blush.push(ch);
  }

  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x5a1b1b, roughness: 0.5 }));
  mouth.scale.set(1.25, 0.28, 0.5);
  mouth.position.set(0, -0.075, -0.17);
  head.add(mouth);

  scene.add(g);
  return { group: g, head, mouth, blush };
}

const phone = makePhone();
const avatar = makeAvatar();

/* =========================================================
   Food definitions
   ========================================================= */
const FOODS = [
  { key: 'noodles', name: 'Spicy Noodle', base: 1500, spice: 14, maxBites: 6 },
  { key: 'chicken', name: 'Chicken', base: 1400, spice: 5, maxBites: 6 },
  { key: 'pizza', name: 'Pizza', base: 1600, spice: 2, maxBites: 8 },
  { key: 'cake', name: 'Cake', base: 1200, spice: 0, maxBites: 5 },
  { key: 'icecream', name: 'Ice Cream', base: 1100, spice: 0, maxBites: 3 },
  { key: 'rice', name: 'Rice', base: 950, spice: 0, maxBites: 6 },
  { key: 'friedrice', name: 'Fried Rice', base: 1200, spice: 3, maxBites: 6 },
  { key: 'burger', name: 'Burger', base: 1500, spice: 1, maxBites: 6 },
];
const DRINKS = [
  { key: 'water', name: 'Water', base: 450, spice: -22, maxBites: 5, liquid: 0xbfe4ff, op: 0.5, straw: 0x35a7ff, ice: true },
  { key: 'cola', name: 'Coca-Cola', base: 650, spice: 0, maxBites: 5, liquid: 0x2a1108, op: 0.98, straw: 0xff3b3b, ice: true },
  { key: 'orange', name: 'Orange Juice', base: 600, spice: 0, maxBites: 5, liquid: 0xffa324, op: 0.96, straw: 0xff8a1f, ice: true },
  { key: 'watermelon', name: 'Watermelon Juice', base: 600, spice: 0, maxBites: 5, liquid: 0xff4d6d, op: 0.95, straw: 0x2e9d55, ice: true },
  { key: 'apple', name: 'Apple Juice', base: 600, spice: 0, maxBites: 5, liquid: 0xf2d64b, op: 0.92, straw: 0x62b24b, ice: true },
  { key: 'mango', name: 'Mango Juice', base: 600, spice: 0, maxBites: 5, liquid: 0xffc233, op: 0.95, straw: 0xff5a3c, ice: true },
  { key: 'milk', name: 'Milk', base: 600, spice: -15, maxBites: 5, liquid: 0xfaf6ee, op: 1, straw: 0, ice: false },
  { key: 'strawberry', name: 'Strawberry Juice', base: 650, spice: 0, maxBites: 5, liquid: 0xff6b93, op: 0.95, straw: 0xff9db5, ice: true },
];

/* =========================================================
   Builders (procedural 3D food)
   ========================================================= */
function stdMat(color, rough = 0.6, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
}
let _seed = 987654321;
function rnd() { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; }

const CHUNK_GEO = new THREE.SphereGeometry(1, 9, 7);
const COLLIDER_MAT = new THREE.MeshBasicMaterial({ visible: false });

function newBite() {
  return { root: new THREE.Group(), clickables: [], colliders: [], chunks: [], center: new THREE.Vector3(0, 0.1, 0) };
}
function addCollider(b, r, y = 0.14) {
  const c = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), COLLIDER_MAT);
  c.position.y = y; c.userData.collider = true;
  b.root.add(c); b.colliders.push(c);
  return c;
}
function addChunk(b, mat, x, y, z, r) {
  const m = new THREE.Mesh(CHUNK_GEO, mat);
  m.position.set(x + (rnd() - 0.5) * 0.008, y + (rnd() - 0.5) * 0.008, z + (rnd() - 0.5) * 0.008);
  m.scale.setScalar(r * (0.9 + rnd() * 0.2));
  m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
  b.root.add(m); b.chunks.push(m); b.clickables.push(m);
  return m;
}
function addPlate(b, r, color = 0xf7f3ee) {
  const group = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.86, 0.022, 36), stdMat(color, 0.3));
  plate.position.y = 0.013; plate.castShadow = true; plate.receiveShadow = true;
  group.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 6, 40), stdMat(color, 0.35));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.024;
  group.add(rim);
  b.root.add(group);
  b.plateGroup = group;
  return group;
}

/* ---- Spicy noodles: bowl + strands + spoon with hand ---- */
function makeSpoon() {
  const g = new THREE.Group();
  const metal = stdMat(0xd8dde3, 0.25, { metalness: 0.85 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.013, 0.26, 10), metal);
  handle.rotation.z = Math.PI / 2; handle.position.set(-0.13, 0, 0); g.add(handle);
  const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), metal);
  scoop.scale.set(1.25, 0.26, 0.85); scoop.position.set(0.025, -0.008, 0); g.add(scoop);
  const blob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), stdMat(0xf6c84c, 0.5));
  blob.scale.set(1.2, 0.6, 0.85); blob.position.set(0.025, 0.022, 0); blob.visible = false; g.add(blob);
  const skin = stdMat(0xf0c29b, 0.65);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skin);
  palm.scale.set(1.0, 0.85, 1.15); palm.position.set(-0.27, -0.02, 0.01); g.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.045, 4, 8), skin);
    f.position.set(-0.265 + i * 0.024, 0.02, 0.004);
    f.rotation.x = Math.PI / 2;
    g.add(f);
  }
  g.userData.blob = blob;
  return g;
}

