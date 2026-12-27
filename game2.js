function buildNoodles() {
  const b = newBite();
  const g = b.root;
  const prof = [[0.03, 0.0], [0.17, 0.015], [0.25, 0.09], [0.31, 0.2], [0.35, 0.31], [0.365, 0.35]];
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 36),
    stdMat(0xf3e3cf, 0.32, { side: THREE.DoubleSide })
  );
  bowl.castShadow = true; bowl.receiveShadow = true; g.add(bowl); b.clickables.push(bowl);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.362, 0.012, 8, 44), stdMat(0xc62828, 0.4));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.35; g.add(rim); b.clickables.push(rim);
  const broth = new THREE.Mesh(new THREE.CircleGeometry(0.335, 36),
    stdMat(0xa8281b, 0.25, { emissive: 0x3a0703, emissiveIntensity: 0.5 }));
  broth.rotation.x = -Math.PI / 2; broth.position.y = 0.275; g.add(broth); b.clickables.push(broth);
  b.broth = broth;
  const noodleMat = stdMat(0xf6c84c, 0.45, { emissive: 0x3b2a05, emissiveIntensity: 0.4 });
  b.strands = []; b.toppings = [];
  for (let s = 0; s < 12; s++) {
    const cp = [];
    const a0 = rnd() * Math.PI * 2;
    for (let i = 0; i < 5; i++) {
      const a = a0 + i * 1.3;
      const r = 0.06 + rnd() * 0.2;
      cp.push(new THREE.Vector3(Math.cos(a) * r, 0.292 + Math.sin(i * 1.7 + s) * 0.018 + (s % 3) * 0.006, Math.sin(a) * r));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 22, 0.019, 6, false), noodleMat);
    tube.castShadow = true; g.add(tube); b.strands.push(tube); b.clickables.push(tube);
  }
  const green = stdMat(0x4caf50, 0.6), red = stdMat(0xd32f2f, 0.5);
  for (let i = 0; i < 12; i++) {
    const a = rnd() * Math.PI * 2, r = 0.05 + rnd() * 0.22;
    const bit = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.018, 0.035), green);
    bit.position.set(Math.cos(a) * r, 0.318 + (i % 3) * 0.008, Math.sin(a) * r);
    bit.rotation.y = rnd() * 3; g.add(bit); b.toppings.push(bit); b.clickables.push(bit);
  }
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2, r = 0.05 + rnd() * 0.2;
    const chili = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.011, 6, 14), red);
    chili.rotation.x = Math.PI / 2; chili.position.set(Math.cos(a) * r, 0.328 + (i % 2) * 0.01, Math.sin(a) * r);
    g.add(chili); b.toppings.push(chili); b.clickables.push(chili);
  }
  const spoon = makeSpoon();
  spoon.position.set(0.10, 0.405, 0.06);
  spoon.rotation.set(0, 0.55, -0.18);
  g.add(spoon);
  b.spoon = spoon;
  b.spoonRest = { p: spoon.position.clone(), r: new THREE.Vector3(0, 0.55, -0.18) };
  b.spoonBlob = spoon.userData.blob;
  b.scoopT = -1;
  b.strandCount = 12;
  addCollider(b, 0.44, 0.2);
  b.center.set(0, 0.25, 0);
  return b;
}

/* ---- Chicken drumstick (picked up by hand, bite holes) ---- */
function buildChicken() {
  const b = newBite();
  const g = b.root;
  addPlate(b, 0.22);
  const meatMats = [stdMat(0x9a5417, 0.9), stdMat(0xa85f1c, 0.9), stdMat(0x8a4712, 0.88), stdMat(0xb96b25, 0.92)];
  const cy = 0.115, cz = 0.02;
  let idx = 0;
  for (let x = -0.10; x <= 0.101; x += 0.05)
    for (let y = 0.02; y <= 0.231; y += 0.05)
      for (let z = -0.14; z <= 0.181; z += 0.05) {
        const q = (x / 0.10) ** 2 + ((y - cy) / 0.11) ** 2 + ((z - cz) / 0.15) ** 2;
        if (q <= 1.0) addChunk(b, meatMats[idx++ % 4], x, y, z, 0.039);
      }
  const boneMat = stdMat(0xf3ead6, 0.5);
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.16, 10), boneMat);
  bone.position.set(0, 0.155, -0.2); bone.rotation.x = Math.PI / 2 - 0.25; bone.castShadow = true; g.add(bone);
  for (const s of [-1, 1]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), boneMat);
    knob.position.set(s * 0.024, 0.165, -0.275); g.add(knob);
  }
  // hand that holds the bone (shown only while held)
  const hand = new THREE.Group();
  const skin = stdMat(0xf0c29b, 0.65);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), skin);
  palm.scale.set(1.15, 0.85, 1.0); palm.position.set(0, 0.10, -0.235); hand.add(palm);
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), skin);
    finger.scale.set(1.0, 0.8, 1.9);
    finger.position.set(-0.036 + i * 0.024, 0.185, -0.2); hand.add(finger);
  }
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), skin);
  thumb.scale.set(1.4, 0.8, 1.0); thumb.position.set(0.055, 0.155, -0.195); hand.add(thumb);
  hand.visible = false; g.add(hand);
  b.hand = hand;
  addCollider(b, 0.21, 0.13);
  b.center.set(0, 0.13, 0.02);
  b.carveR = 0.072;
  return b;
}

/* ---- Pizza: 8 slices ---- */
function buildPizza() {
  const b = newBite();
  const g = b.root;
  addPlate(b, 0.27, 0xf3efe8);
  const N = 8, R = 0.19, FULL = Math.PI * 2;
  const crustMat = stdMat(0xc0762a, 0.88), cheeseMat = stdMat(0xe9a520, 0.5), pepMat = stdMat(0x9c2a22, 0.55);
  b.slices = [];
  for (let i = 0; i < N; i++) {
    const sg = new THREE.Group();
    const th0 = i * (FULL / N) + 0.014, dth = (FULL / N) - 0.028;
    const crust = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.018, R + 0.018, 0.03, 5, 1, false, th0, dth), crustMat);
    crust.position.y = 0.04; sg.add(crust);
    const cheese = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.004, R - 0.004, 0.02, 6, 1, false, th0 + 0.018, dth - 0.036), cheeseMat);
    cheese.position.y = 0.05; sg.add(cheese);
    const mid = th0 + dth / 2;
    for (const [rr, off] of [[0.085, 0.0], [0.135, 0.04]]) {
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 12), pepMat);
      pep.position.set(Math.sin(mid + off * 3) * rr, 0.063, Math.cos(mid + off * 3) * rr);
      sg.add(pep);
    }
    sg.traverse(o => { if (o.isMesh) b.clickables.push(o); });
    g.add(sg); b.slices.push(sg);
    sg.userData.center = new THREE.Vector3(Math.sin(mid) * 0.12, 0.05, Math.cos(mid) * 0.12);
  }
  addCollider(b, 0.25, 0.05);
  b.center.set(0, 0.05, 0);
  return b;
}

/* ---- Cake: layered chunks + strawberries ---- */
function buildCake() {
  const b = newBite();
  addPlate(b, 0.20);
  const sponge = stdMat(0xd9a066, 0.8), cream = stdMat(0xfff0e2, 0.6), frost = stdMat(0xff8fb1, 0.5), berry = stdMat(0xd62839, 0.4);
  const layers = [
    { y: 0.040, mat: sponge, R: 0.125 }, { y: 0.078, mat: sponge, R: 0.125 },
    { y: 0.110, mat: cream, R: 0.122 }, { y: 0.140, mat: frost, R: 0.118 },
  ];
  const step = 0.055;
  for (const L of layers) {
    for (let x = -L.R; x <= L.R + 1e-6; x += step)
      for (let z = -L.R; z <= L.R + 1e-6; z += step)
        if (x * x + z * z <= L.R * L.R) addChunk(b, L.mat, x, L.y, z, 0.04);
  }
  for (const [x, z] of [[0.06, 0.05], [-0.07, 0.02], [0.0, -0.07]]) {
    addChunk(b, frost, x, 0.165, z, 0.033);
    addChunk(b, berry, x + 0.005, 0.195, z + 0.004, 0.022);
  }
  addCollider(b, 0.19, 0.12);
  b.center.set(0, 0.11, 0);
  b.carveR = 0.07;
  return b;
}

/* ---- Ice cream: cone + 3 scoops ---- */
function buildIceCream() {
  const b = newBite();
  const g = b.root;
  addPlate(b, 0.12);
  const coneMat = stdMat(0xd9a05b, 0.85);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.012, 0.23, 18), coneMat);
  cone.position.y = 0.14; cone.castShadow = true; g.add(cone); b.clickables.push(cone);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.008, 6, 24), coneMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.255; g.add(rim);
  const defs = [
    { y: 0.285, r: 0.088, color: 0x6b3e26, rough: 0.8 },
    { y: 0.385, r: 0.082, color: 0xff9db5, rough: 0.6 },
    { y: 0.475, r: 0.074, color: 0xfff1d6, rough: 0.65 },
  ];
  b.scoops = [];
  defs.forEach((d, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(d.r, 18, 14), stdMat(d.color, d.rough));
    m.position.set(i % 2 ? 0.008 : -0.008, d.y, 0);
    m.scale.set(1, 0.9, 1);
    m.castShadow = true;
    g.add(m); b.clickables.push(m); b.scoops.push(m);
  });
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), stdMat(0xd62839, 0.3));
  cherry.position.set(0.01, 0.535, 0); g.add(cherry); b.clickables.push(cherry); b.cherry = cherry;
  addCollider(b, 0.2, 0.3);
  b.center.set(0, 0.33, 0);
  return b;
}

/* ---- Rice / Fried rice: mound of chunks ---- */
function buildRice(fried) {
  const b = newBite();
  addPlate(b, 0.21);
  const mats = fried
    ? [stdMat(0xe8c16a, 0.85), stdMat(0xe8c16a, 0.85), stdMat(0xe8c16a, 0.85), stdMat(0xf0a43a, 0.8), stdMat(0x6fbf5a, 0.75), stdMat(0xffd95a, 0.7), stdMat(0xf28a8a, 0.7)]
    : [stdMat(0xfbf8f1, 0.9), stdMat(0xf3eee2, 0.9), stdMat(0xfffaf2, 0.9)];
  const step = 0.052;
  let i = 0;
  for (let x = -0.16; x <= 0.161; x += step)
    for (let z = -0.16; z <= 0.161; z += step)
      for (let y = 0.06; y <= 0.181; y += step) {
        const q = (x * x + z * z) / (0.155 * 0.155) + ((y - 0.035) / 0.14) ** 2;
        if (q <= 1) addChunk(b, mats[i++ % mats.length], x, y, z, 0.039);
      }
  addCollider(b, 0.19, 0.1);
  b.center.set(0, 0.1, 0);
  b.carveR = 0.072;
  return b;
}

/* ---- Burger: chunk layers ---- */
function buildBurger() {
  const b = newBite();
  addPlate(b, 0.19);
  const mats = {
    bun: stdMat(0xd99a55, 0.75), patty: stdMat(0x5d3a22, 0.85), cheese: stdMat(0xf5c542, 0.5),
    lettuce: stdMat(0x69b34c, 0.75), tomato: stdMat(0xd6473d, 0.6),
  };
  const step = 0.052;
  const layer = (mat, y, R) => {
    for (let x = -R; x <= R + 1e-6; x += step)
      for (let z = -R; z <= R + 1e-6; z += step)
        if (x * x + z * z <= R * R) addChunk(b, mat, x, y, z, 0.04);
  };
  layer(mats.bun, 0.042, 0.12);
  layer(mats.patty, 0.078, 0.126);
  layer(mats.cheese, 0.107, 0.132);
  layer(mats.lettuce, 0.132, 0.138);
  layer(mats.tomato, 0.152, 0.108);
  for (let y = 0.18; y <= 0.271; y += 0.045) {
    const R = 0.128 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.175) / 0.115) ** 2));
    layer(mats.bun, y, R);
  }
  addCollider(b, 0.2, 0.15);
  b.center.set(0, 0.14, 0);
  b.carveR = 0.075;
  return b;
}

/* ---- Drinks: glass + liquid + straw + ice ---- */
function buildDrink(def) {
  const b = newBite();
  const g = b.root;
  const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 24), stdMat(0x2b2530, 0.7));
  coaster.position.y = 0.004; g.add(coaster);
  const BOTTOM = 0.022, H = 0.175;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.215, 24, 1, true), glassMat);
  glass.position.y = 0.008 + 0.215 / 2; glass.renderOrder = 1; g.add(glass); b.clickables.push(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 24), glassMat);
  base.position.y = 0.014; g.add(base);
  const liqMat = new THREE.MeshStandardMaterial({
    color: def.liquid, roughness: def.key === 'water' ? 0.1 : 0.35,
    transparent: true, opacity: def.op ?? 1, emissive: def.liquid, emissiveIntensity: 0.05,
  });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.045, H, 24), liqMat);
  liquid.position.y = BOTTOM + H / 2; g.add(liquid); b.clickables.push(liquid);
  b.liquid = liquid; b.liqH = H; b.liqBottom = BOTTOM; b.level = 1;
  if (def.straw) {
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.3, 10), stdMat(def.straw, 0.4));
    straw.position.set(0.024, 0.2, 0.012); straw.rotation.z = 0.22; straw.rotation.x = 0.12; g.add(straw); b.straw3d = straw;
  }
  b.ice = [];
  if (def.ice) {
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false });
    for (const [x, z, r] of [[-0.018, 0.012, 0.4], [0.02, -0.014, 1.1]]) {
      const ice = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), iceMat);
      ice.position.set(x, BOTTOM + H - 0.018, z); ice.rotation.set(r, r * 1.7, 0); g.add(ice); b.ice.push(ice);
    }
  }
  addCollider(b, 0.13, 0.12);
  b.center.set(0, 0.12, 0);
  return b;
}

const BUILDERS = {
  noodles: buildNoodles, chicken: buildChicken, pizza: buildPizza, cake: buildCake,
  icecream: buildIceCream, rice: () => buildRice(false), friedrice: () => buildRice(true), burger: buildBurger,
};

/* =========================================================
   Menu pictures (rendered from the 3D food models)
   ========================================================= */
const thumbURLs = {};
function buildThumbs() {
  const size = 256;
  const tr = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  tr.setPixelRatio(1); tr.setSize(size, size, false);
  tr.toneMapping = THREE.ACESFilmicToneMapping; tr.toneMappingExposure = 1.05;
  tr.outputColorSpace = THREE.SRGBColorSpace;
  const ts = new THREE.Scene(); ts.background = new THREE.Color(0x241724);
  ts.add(new THREE.HemisphereLight(0xfff0e0, 0x30202a, 1.15));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.4); key.position.set(1.2, 2.4, 1.8); ts.add(key);
  const rim = new THREE.DirectionalLight(0xff6aa5, 1.3); rim.position.set(-1.6, 1.4, -1.4); ts.add(rim);
  const fill = new THREE.DirectionalLight(0x9fd8ff, 0.6); fill.position.set(-1.2, 1.0, 1.8); ts.add(fill);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 60);
  const all = [...FOODS.map(d => [d, 'food']), ...DRINKS.map(d => [d, 'drink'])];
  for (const [def, kind] of all) {
    const b = kind === 'drink' ? buildDrink(def) : BUILDERS[def.key]();
    const g = b.root;
    if (kind === 'food') g.rotation.y = 0.45;
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3());
    const sz = box.getSize(new THREE.Vector3());
    g.position.sub(c);
    ts.add(g);
    const radius = sz.length() / 2;
    const dist = radius / Math.sin(THREE.MathUtils.degToRad(15)) * 1.02;
    cam.position.set(0.42, 0.52, 1.0).normalize().multiplyScalar(dist);
    cam.lookAt(0, 0, 0);
    tr.render(ts, cam);
    thumbURLs[def.key] = tr.domElement.toDataURL('image/jpeg', 0.9);
    ts.remove(g);
  }
  tr.dispose(); tr.forceContextLoss();
}

