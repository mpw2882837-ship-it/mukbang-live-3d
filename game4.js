function biteScoop(item, worldHit) {
  if (!item.scoops.length) return;
  // eat the top scoop first, like licking an ice cream cone
  let best = null, topY = -1e9;
  const wp = new THREE.Vector3();
  for (const s of item.scoops) {
    s.getWorldPosition(wp);
    if (wp.y > topY) { topY = wp.y; best = s; }
  }
  if (!best) return;
  removeFromArr(clickMeshes, best);
  item.root.remove(best);
  removeFromArr(item.scoops, best);
  if (item.scoops.length === 0 && item.cherry) {
    removeFromArr(clickMeshes, item.cherry);
    item.root.remove(item.cherry);
    item.cherry = null;
  }
}

function scoopNoodles(item) {
  item.scoopT = 0;
  for (let k = 0; k < 2; k++) {
    const s = item.strands.pop();
    if (s) { removeFromArr(clickMeshes, s); item.root.remove(s); }
  }
  for (let k = 0; k < 3; k++) {
    const t = item.toppings.pop();
    if (t) { removeFromArr(clickMeshes, t); item.root.remove(t); }
  }
  const left = item.strands.length;
  item.level = left / item.strandCount;
  item.broth.position.y = 0.275 - (1 - item.level) * 0.07;
  item.broth.scale.setScalar(0.72 + 0.28 * item.level);
}

function sipDrink(item) {
  item.level = Math.max(0, item.level - 0.2);
  item.liquid.scale.y = Math.max(0.02, item.level);
  item.liquid.position.y = item.liqBottom + item.liqH * item.level * 0.5;
  for (const ice of item.ice) {
    ice.position.y = item.liqBottom + item.liqH * item.level - 0.012;
    ice.visible = item.level > 0.2;
  }
  if (item.straw3d && item.level <= 0) {
    removeFromArr(clickMeshes, item.straw3d);
    item.root.remove(item.straw3d);
    item.straw3d = null;
  }
}

function performEat(item, worldHit) {
  if (item.kind === 'drink') { sipDrink(item); return; }
  const local = item.root.worldToLocal(worldHit.clone());
  if (item.key === 'noodles') { scoopNoodles(item); return; }
  if (item.key === 'pizza') { bitePizza(item, local); return; }
  if (item.key === 'icecream') { biteScoop(item, worldHit); return; }
  carveChunks(item, local);
}

function pickUpChicken(item) {
  item.held = true;
  item.plateGroup.visible = false;
  item.hand.visible = true;
  camera.add(item.root); // re-parent to the camera
  item.root.scale.setScalar(0.52);
  const narrow = window.innerWidth / window.innerHeight < 1.25;
  item.root.position.set(narrow ? 0 : 0.1, -0.24, -0.72);
  item.root.rotation.set(-Math.PI / 2, 0.25, 0.35);
  toast('Chicken in your hand! Tap it to bite 🍗');
  addComment([['Host', 'Picked up the drumstick 🍗']]);
  playChomp('chicken');
}

function eat(item, worldHit) {
  if (state.phase !== 'playing' || item.finished) return;
  if (item.key === 'chicken' && !item.held) { pickUpChicken(item); return; }
  if (item.key === 'noodles' && item.scoopT >= 0) return; // spoon still moving
  if (item.bitesLeft <= 0) return;

  const now = performance.now() / 1000;
  state.combo = (now - state.lastBiteTime < 1.4) ? state.combo + 1 : 1;
  state.lastBiteTime = now;
  item.bitesLeft--;

  performEat(item, worldHit);

  // spice (drinks cool you down)
  state.spice = Math.max(0, Math.min(100, state.spice + item.spiceDelta * (0.9 + Math.random() * 0.25)));
  if (state.spice >= 100 && state.fireFlash < 0.05) {
    state.fireFlash = 1;
    flashScreen('#ff5a00', 0.35);
    popupAt(new THREE.Vector3(0, 1.75, 1.5), 'ON FIRE! 🔥', '#ff7a1a');
  }

  // views
  const comboMult = 1 + Math.min(state.combo - 1, 6) * 0.2;
  const spiceMult = 1 + (state.spice / 100) * 1.2;
  const gained = Math.round(item.base * comboMult * spiceMult * (0.85 + Math.random() * 0.3));
  state.views += gained;

  // effects
  state.shake = Math.min(1, state.shake + (item.kind === 'drink' ? 0.25 : 0.6));
  state.chew = 1;
  if (item.key === 'noodles') playSlurp();
  else if (item.kind === 'drink') playGulp();
  else playChomp(item.key);
  spawnBurst(worldHit, item.kind === 'drink' ? 'drink' : item.key, item.kind === 'drink' ? 4 : 7);
  if (state.spice > 70) spawnBurst(new THREE.Vector3(0, 1.4, 1.6), 'fire', 4);
  popupAt(worldHit, '+' + fmt(gained), '#ffd166');

  if (state.combo >= 2) {
    multEl.textContent = 'x' + comboMult.toFixed(1) + ' COMBO';
    multEl.classList.add('on');
  } else {
    multEl.classList.remove('on');
  }

  const pool = item.key === 'noodles' ? COMMENTS_NOODLES : item.key === 'chicken' ? COMMENTS_CHICKEN : COMMENTS_OTHER;
  if (Math.random() < 0.7) addComment(pool);
  if (state.spice > 80 && Math.random() < 0.5) addComment(COMMENTS_HOT);

  if (item.bitesLeft <= 0) disposeItem(item, false);
}

/* =========================================================
   Input
   ========================================================= */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (state.phase !== 'playing') return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  let hit = raycaster.intersectObjects(clickMeshes, false).find(h => h.object.userData.item && !h.object.userData.item.finished);
  if (!hit) {
    hit = raycaster.intersectObjects(colliderMeshes, false).find(h => h.object.userData.item && !h.object.userData.item.finished);
  }
  if (!hit) return;
  const item = hit.object.userData.item;
  let pt = hit.point;
  if (hit.object.userData.collider) {
    // pull the fallback hit point close to the food so the bite lands on the food
    const lp = item.root.worldToLocal(pt.clone());
    const ctr = item.center || new THREE.Vector3(0, 0.1, 0);
    lp.sub(ctr);
    if (lp.length() > 0.06) lp.setLength(0.06);
    lp.add(ctr);
    pt = item.root.localToWorld(lp);
  }
  eat(item, pt);
});

/* =========================================================
   Spoon animation (noodles)
   ========================================================= */
const _spoonP = new THREE.Vector3();
const _spoonR = new THREE.Vector3();
const _mouthW = new THREE.Vector3();

function sampleKeys(keys, s, outP, outR) {
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (s >= keys[i].t && s <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
  }
  const k = b.t === a.t ? 0 : (s - a.t) / (b.t - a.t);
  const e = k * k * (3 - 2 * k);
  outP.lerpVectors(a.p, b.p, e);
  outR.lerpVectors(a.r, b.r, e);
}

function updateSpoon(item, s) {
  const rest = item.spoonRest;
  _mouthW.set(0.06, -0.30, -0.55);
  camera.localToWorld(_mouthW);
  item.root.worldToLocal(_mouthW);
  const keys = [
    { t: 0.0, p: rest.p, r: rest.r },
    { t: 0.14, p: new THREE.Vector3(0.0, 0.315, 0.0), r: new THREE.Vector3(0.0, 0.45, -0.62) },
    { t: 0.30, p: new THREE.Vector3(0.02, 0.48, 0.04), r: new THREE.Vector3(0.1, 0.45, -0.3) },
    { t: 0.56, p: _mouthW, r: new THREE.Vector3(0.15, 0.35, 0.55) },
    { t: 0.74, p: new THREE.Vector3(0.02, 0.48, 0.04), r: new THREE.Vector3(0.1, 0.45, -0.3) },
    { t: 1.0, p: rest.p, r: rest.r },
  ];
  sampleKeys(keys, s, _spoonP, _spoonR);
  item.spoon.position.copy(_spoonP);
  item.spoon.rotation.set(_spoonR.x, _spoonR.y, _spoonR.z);
  item.spoonBlob.visible = s >= 0.29 && s <= 0.6;
}

/* =========================================================
   Round flow
   ========================================================= */
function startRound() {
  initAudio();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  for (const it of placed.slice()) disposeItem(it, true);
  state.phase = 'playing';
  state.views = 0; state.shownViews = 0; state.spice = 0; state.combo = 0;
  state.lastBiteTime = -10; state.shake = 0; state.chew = 0; state.fireFlash = 0;
  commentsEl.innerHTML = '';
  multEl.classList.remove('on');
  spiceFx.style.opacity = '0';
  viewsEl.textContent = '0';
  spiceBar.style.width = '0%';
  startScreen.classList.add('hidden');
  hud.classList.add('on');
  hintEl.style.opacity = '1';
  closePanel();
  playDing(true);
  addComment([['Host', 'LIVE is starting! Welcome everyone 👋']]);
}
document.getElementById('startBtn').addEventListener('click', startRound);

/* =========================================================
   Resize + camera framing
   ========================================================= */
function frameScene() {
  const w = window.innerWidth, h = window.innerHeight;
  const aspect = w / h;
  if (aspect < 1.25) {
    // phone portrait: 3 spots on the table (back-left, back-right, front-centre)
    camera.fov = 54; CAM_BASE.set(0, 1.95, 2.35); LOOK_BASE.set(0, 0.85, 0.30);
    currentSlots = SLOTS_PORTRAIT; itemScale = 0.7;
  } else {
    camera.fov = 55; CAM_BASE.set(0, 1.86, 2.25); LOOK_BASE.set(0, 0.92, 0.35);
    currentSlots = SLOTS_LANDSCAPE; itemScale = 0.85;
  }
  camera.aspect = aspect;
  camera.updateProjectionMatrix();

  // re-seat items on the table for the new layout
  const rest = placed.filter(p => !p.held);
  const taken = new Array(currentSlots.length).fill(false);
  for (const it of rest) {
    if (it.slot >= 0 && it.slot < currentSlots.length && !taken[it.slot]) taken[it.slot] = true;
    else it.slot = -1;
  }
  for (const it of rest) {
    if (it.slot < 0) {
      const i = taken.indexOf(false);
      if (i < 0) { disposeItem(it, true); continue; }
      it.slot = i; taken[i] = true;
    }
    it.root.position.set(currentSlots[it.slot][0], TABLE_Y, currentSlots[it.slot][1]);
    it.root.scale.setScalar(itemScale);
  }
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  frameScene();
}
window.addEventListener('resize', onResize);

/* =========================================================
   Animation loop
   ========================================================= */
const clock = new THREE.Clock();
let idleT = 0;

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  idleT += dt;

  if (state.phase === 'playing') {
    state.spice = Math.max(0, state.spice - dt * 4.5);
  }
  state.fireFlash = Math.max(0, state.fireFlash - dt * 2);

  // HUD numbers (smooth count-up)
  if (state.shownViews !== state.views) {
    state.shownViews += (state.views - state.shownViews) * Math.min(1, dt * 10);
    if (Math.abs(state.views - state.shownViews) < 1) state.shownViews = state.views;
    viewsEl.textContent = fmt(state.shownViews);
  }
  spiceBar.style.width = state.spice.toFixed(0) + '%';
  spiceFx.style.opacity = String(Math.max(0, (state.spice - 55) / 45) * 0.5);

  // spoon scoop animation
  for (const it of placed) {
    if (it.key === 'noodles' && it.scoopT >= 0) {
      it.scoopT += dt / 0.9;
      if (it.scoopT >= 1) {
        it.scoopT = -1;
        it.spoon.position.copy(it.spoonRest.p);
        it.spoon.rotation.set(it.spoonRest.r.x, it.spoonRest.r.y, it.spoonRest.r.z);
        it.spoonBlob.visible = false;
      } else {
        updateSpoon(it, it.scoopT);
      }
    }
  }

  // vlogger chew + head bob
  state.chew = Math.max(0, state.chew - dt * 3.2);
  const chewPhase = Math.sin(idleT * 26);
  avatar.mouth.scale.set(1.25 + state.chew * 0.25, 0.28 + state.chew * 1.1 * Math.abs(chewPhase), 0.5);
  avatar.head.position.y = 0.16 + Math.sin(t * 1.6) * 0.008 + state.chew * 0.03 * Math.abs(chewPhase);
  avatar.head.rotation.x = -state.chew * 0.14 + Math.sin(t * 0.9) * 0.02;
  avatar.head.rotation.z = Math.sin(t * 1.3) * 0.03;
  const blushOp = Math.min(1, state.spice / 75);
  avatar.blush.forEach(b => { b.material.opacity = blushOp * 0.85; });

  // neon flicker
  neonRing.material.emissiveIntensity = 2.2 + Math.sin(t * 3.1) * 0.5;
  pinkRim.intensity = 13 + Math.sin(t * 2.2) * 2.5;

  // particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    p.vel.y -= 5.5 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    const k = 1 - p.life / p.maxLife;
    p.mesh.scale.setScalar(Math.max(0.001, k) * 1.1);
    if (p.life >= p.maxLife) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
    }
  }

  // camera breathing + bite shake
  state.shake = Math.max(0, state.shake - dt * 4.5);
  const camX = Math.sin(t * 0.7) * 0.012 + (Math.random() - 0.5) * 0.05 * state.shake;
  const camY = CAM_BASE.y + Math.sin(t * 1.1) * 0.01 + (Math.random() - 0.5) * 0.045 * state.shake - state.chew * 0.02;
  camera.position.set(camX, camY, CAM_BASE.z + state.chew * 0.035);
  camera.lookAt(LOOK_BASE.x + (Math.random() - 0.5) * 0.03 * state.shake,
                LOOK_BASE.y + (Math.random() - 0.5) * 0.03 * state.shake - state.chew * 0.012,
                LOOK_BASE.z);
  camera.rotation.z += Math.sin(t * 0.5) * 0.004 + (Math.random() - 0.5) * 0.02 * state.shake;

  // phone camera follows the avatar a little
  phoneCam.position.set(0, 1.42 + Math.sin(t * 0.4) * 0.004, -0.5);
  phoneCam.lookAt(0, 1.40, 2.75);

  // --- main render (the vlogger is behind the camera) ---
  avatar.group.visible = false;
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  avatar.group.visible = true;

  // --- phone screen render (hide screen + things only the player should see) ---
  phone.screen.visible = false;
  phone.led.visible = false;
  const camKids = camera.children.filter(c => c.visible);
  camKids.forEach(c => { c.visible = false; });
  const hiddenSpoons = [];
  for (const it of placed) {
    if (it.spoon && it.spoon.visible) { it.spoon.visible = false; hiddenSpoons.push(it.spoon); }
  }
  renderer.setRenderTarget(screenRT);
  renderer.clear();
  renderer.render(scene, phoneCam);
  renderer.setRenderTarget(null);
  phone.screen.visible = true;
  phone.led.visible = state.phase === 'playing';
  camKids.forEach(c => { c.visible = true; });
  hiddenSpoons.forEach(s => { s.visible = true; });

  requestAnimationFrame(animate);
}

/* =========================================================
   Start
   ========================================================= */
window.__game = { placed, state, camera, clickMeshes }; // debug hook
buildThumbs();
document.getElementById('iconFood').src = thumbURLs.burger;
document.getElementById('iconJuice').src = thumbURLs.orange;
frameScene();
requestAnimationFrame(animate);

