/* Scroll-driven construction sequence: an oak-frame house is built, and a crane
   lifts the feature king-post truss into place before the roof goes on. */
import * as THREE from 'three';
import {V, makeMaterials, buildHouse, buildCrane, buildScaffold, buildTrees, setupStage, tube, stretch, HOUSE} from './structures.js';

export const STAGES = [
  {at: 0, n: '01', label: 'Groundworks'},
  {at: .06, n: '02', label: 'Stonework'},
  {at: .21, n: '03', label: 'Oak frame'},
  {at: .3, n: '04', label: 'The truss goes in'},
  {at: .6, n: '05', label: 'Roof structure'},
  {at: .7, n: '06', label: 'Roofing and glazing'},
  {at: .9, n: '07', label: 'Complete'}
];
export const stageFor = p => STAGES.reduce((s, st) => (p >= st.at ? st : s), STAGES[0]);

const clamp = n => Math.max(0, Math.min(1, n));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

// Camera path: [progress, position, target]
const SHOTS = [
  [0, [26, 19, 30], [0, 1, 0]],
  [.12, [20, 11, 24], [0, 2, 0]],
  [.25, [20, 8, 25], [3, 3, 2]],
  [.34, [23, 5, 28], [9, 3.5, 4]],
  [.42, [20, 3.5, 26], [11, 7.2, 10]],
  [.5, [11, 2.4, 21], [3, 7, 8]],
  [.585, [5.5, 2.8, 17.5], [0, 4.8, 6.3]],
  [.68, [9, 6.5, 20], [0, 4.6, 2]],
  [.82, [17, 7.5, 21], [0, 3.6, 0]],
  [1, [16, 3.2, 19], [0, 3.4, .5]]
];

export function createBuildScene(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const {sun} = setupStage(scene, renderer, {fog: [55, 140], shadowSize: 26});
  const camera = new THREE.PerspectiveCamera(30, 2, .5, 400);

  const M = makeMaterials();
  // Ground and building site
  const ground = new THREE.Mesh(new THREE.CircleGeometry(200, 64), M.ground);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const site = new THREE.Mesh(new THREE.PlaneGeometry(30, 34), M.site);
  site.rotation.x = -Math.PI / 2; site.position.set(3, .01, 2); site.receiveShadow = true; scene.add(site);
  const lawn = new THREE.Color('#a9b693'), soil = new THREE.Color('#c9bb9c');
  scene.add(buildTrees(M, [[-14, -9, 1.2], [-18, 5, 1], [-10, -17, 1.4], [9, -17, 1.1], [-22, 16, 1.3], [24, -10, 1.2], [-6, -24, 1]]));

  const house = buildHouse(M);
  scene.add(house.group);
  const R = house.refs, {W, L, H, Y0} = HOUSE;

  // Walls rise course by course via a clipping plane
  const clip = new THREE.Plane(V(0, -1, 0), 0);
  M.stone.clippingPlanes = [clip]; M.stone.clipShadows = true; M.stone.side = THREE.DoubleSide;
  M.frame.transparent = true;
  const glassOpacity = M.glass.opacity;

  const scaffold = buildScaffold(M, {x0: W / 2 + .9, x1: W / 2 + 1.9, z0: -L / 2 - .4, z1: L / 2 - .9, top: H + 1.5});
  scene.add(scaffold);

  // Crane geometry: fixed radius, the hook follows the slew
  const target = V(0, 0, R.zF);
  const craneBase = V(13, 0, -6);
  const reach = Math.hypot(target.x - craneBase.x, target.z - craneBase.z);
  const pivot = -1, tipH = 15.2, supY = 1.6 + 1.4;
  const boomLen = Math.hypot(reach - pivot, tipH - supY), boomAngle = Math.atan2(tipH - supY, reach - pivot);
  const crane = buildCrane(M, {boomLen, pivot});
  scene.add(crane.group);
  const phi1 = Math.atan2(target.z - craneBase.z, target.x - craneBase.x);
  const phi0 = phi1 - .95;
  const rope = tube(.035, M.rope); scene.add(rope);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(.45, .6, .3), M.craneAccent); hook.castShadow = true; scene.add(hook);
  const slings = [tube(.03, M.sling), tube(.03, M.sling)]; slings.forEach(s => scene.add(s));
  const hookAbove = 6.1;
  const slingPts = [-2.2, 2.2].map(x => V(x, R.trussYp(2.2) + .16, 0));
  const truss = R.frontTruss;
  const trussFinal = truss.position.clone();
  const startXZ = V(craneBase.x + reach * Math.cos(phi0), 0, craneBase.z + reach * Math.sin(phi0));
  const hoistY = 6.1, restY = .12, startYaw = Math.PI / 2 + .25;

  // Warm light inside once complete
  const interior = new THREE.PointLight('#ffbe78', 0, 18, 1.6); interior.position.set(0, 2.6, 1.5); scene.add(interior);
  const sunCool = new THREE.Color('#fff2de'), sunWarm = new THREE.Color('#ffdcae');

  const camCurve = new THREE.CatmullRomCurve3(SHOTS.map(s => V(...s[1])), false, 'centripetal');
  const tgtCurve = new THREE.CatmullRomCurve3(SHOTS.map(s => V(...s[2])), false, 'centripetal');
  const tmp = V(), tmp2 = V();

  function cameraAt(p) {
    let i = 0; while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
    const t = easeInOut(seg(p, SHOTS[i][0], SHOTS[i + 1][0]));
    const u = (i + t) / (SHOTS.length - 1);
    camCurve.getPoint(u, camera.position);
    camera.lookAt(tgtCurve.getPoint(u, tmp));
    applyShift(p);
  }

  // Optional lens shift (fraction of width, + moves the subject right) so page copy can sit beside it.
  let vw = 0, vh = 0, lastShift = NaN;
  function applyShift(p) {
    const f = opts.shift && vw ? opts.shift(p, vw / vh) : 0;
    if (Math.abs(f - lastShift) < 1e-4) return;
    lastShift = f;
    if (f) camera.setViewOffset(vw, vh, -f * vw, 0, vw, vh); else camera.clearViewOffset();
  }

  let lastP = null;
  function setProgress(p) {
    p = clamp(p); lastP = p;
    // 01 Groundworks
    const s0 = easeOut(seg(p, 0, .06));
    R.slab.scale.y = Math.max(.02, s0); R.slab.position.y = Y0 / 2 * R.slab.scale.y;
    R.slab.visible = p > .002;
    R.floor.visible = p > .8;

    // 02 Stonework: stepped courses
    const wallRise = seg(p, .06, .25) * (R.wallTop + .05), course = .24;
    const c = Math.floor(wallRise / course), f = wallRise / course - c;
    clip.constant = p >= .25 ? 99 : (c + easeInOut(f)) * course;
    house.layers.walls.visible = p > .06;
    const sc = p < .86 ? easeOut(seg(p, .06, .2)) : 1 - easeInOut(seg(p, .86, .9));
    scaffold.scale.y = Math.max(.001, sc); scaffold.visible = sc > .002;

    // 03 Oak frame
    R.posts.forEach((m, i) => { const t = easeOut(seg(p, .21 + i * .015, .26 + i * .015)); m.visible = t > 0; m.position.y = Y0 + (H + .2) / 2 + (1 - t) * 4.5; });
    R.plates.forEach((m, i) => { const t = easeInOut(seg(p, .24 + i * .012, .29 + i * .012)); m.visible = t > 0; m.scale.y = Math.max(.001, t); });

    // 04 Crane and truss lift
    const arrive = easeInOut(seg(p, .255, .31)), leave = easeInOut(seg(p, .72, .8));
    crane.group.visible = p > .255 && p < .8;
    crane.group.position.set(craneBase.x + (1 - arrive) * 26 + leave * 30, 0, craneBase.z);
    crane.group.rotation.y = Math.PI / 2 + .15;
    crane.boom.rotation.z = lerp(.08, boomAngle, easeInOut(seg(p, .29, .33)));
    const lift = easeInOut(seg(p, .335, .41)), slew = easeInOut(seg(p, .41, .51)), lower = easeOut(seg(p, .51, .59));
    const away = easeInOut(seg(p, .66, .72));
    let phi = lerp(phi0, phi1, slew); phi = lerp(phi, phi1 + .7, away);
    // the superstructure turns in world space; cancel the carrier's own yaw
    crane.sup.rotation.y = -phi - crane.group.rotation.y;
    const tx = craneBase.x + reach * Math.cos(lerp(phi0, phi1, slew)), tz = craneBase.z + reach * Math.sin(lerp(phi0, phi1, slew));
    let ty = lerp(restY, hoistY, lift); ty = lerp(ty, trussFinal.y, lower);
    if (p < .59) {
      truss.position.set(tx, ty, tz);
      truss.rotation.set(Math.sin(slew * Math.PI * 2) * .035 * (1 - lower), lerp(startYaw, 0, easeInOut(seg(p, .42, .55))), 0);
    } else {
      truss.position.copy(trussFinal); truss.rotation.set(0, 0, 0);
    }
    if (p < .335) truss.position.set(startXZ.x, restY, startXZ.z);
    crane.group.updateMatrixWorld(true);
    const tip = crane.tip.getWorldPosition(tmp2);
    const hookOn = p > .325 && p < .615;
    const release = easeInOut(seg(p, .6, .67));
    const hookPos = V(truss.position.x, truss.position.y + hookAbove, truss.position.z);
    if (!hookOn) { hookPos.set(tip.x, tip.y - lerp(3, 1.5, release), tip.z); }
    if (p <= .325) hookPos.set(tip.x, tip.y - 3, tip.z);
    hook.position.copy(hookPos);
    const craneUp = crane.group.visible && p > .31;
    hook.visible = rope.visible = craneUp;
    if (craneUp) stretch(rope, tip, V(hookPos.x, hookPos.y + .3, hookPos.z));
    truss.updateMatrixWorld(true);
    slings.forEach((s, i) => {
      s.visible = hookOn;
      if (hookOn) stretch(s, V(hookPos.x, hookPos.y - .3, hookPos.z), truss.localToWorld(slingPts[i].clone()));
    });

    // 05 Roof structure
    R.interiorTrusses.forEach((t, i) => { const e = easeOut(seg(p, .6 + i * .03, .645 + i * .03)); t.visible = e > 0; t.position.y = R.bear + (1 - e) * 5; });
    R.purlins.forEach((m, i) => { const e = easeInOut(seg(p, .63 + i * .008, .67 + i * .008)); m.visible = e > 0; m.scale.y = Math.max(.001, e); });
    const nR = R.commonRafters.length;
    R.commonRafters.forEach((m, i) => { const e = easeOut(seg(p, .66 + (i / nR) * .05, .675 + (i / nR) * .05)); m.visible = e > 0; m.scale.y = Math.max(.001, e); });

    // 06 Roofing and glazing
    R.roofStrips.forEach(m => {
      const i = m.userData.course, e = easeOut(seg(p, .7 + i * .016, .735 + i * .016));
      m.visible = e > 0; m.scale.y = Math.max(.001, e);
    });
    R.roofTrim.forEach(m => { m.visible = p > .83; });
    const g = easeInOut(seg(p, .8, .9));
    house.layers.glazing.visible = g > 0;
    M.glass.opacity = glassOpacity * g; M.frame.opacity = g;

    // 07 Complete
    const done = easeInOut(seg(p, .88, .98));
    M.site.color.copy(soil).lerp(lawn, done);
    interior.intensity = done * 22;
    sun.color.copy(sunCool).lerp(sunWarm, done * .6);

    cameraAt(p);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the horizontal framing on narrow screens
    const hFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(30) / 2) * 1.9);
    camera.fov = Math.min(66, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hFov / 2) / camera.aspect)));
    vw = w; vh = h; lastShift = NaN;
    camera.updateProjectionMatrix();
    if (lastP != null) applyShift(lastP);
  }

  function render() { renderer.render(scene, camera); }
  resize();
  setProgress(0);
  return {setProgress, resize, render, renderer, dispose() { renderer.dispose(); }};
}

/* ---------- Page wiring ---------- */

function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function stageText(p) { const s = stageFor(p); return [s.n, s.label]; }

const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function initHero() {
  const track = document.querySelector('[data-build-track]');
  const canvas = document.querySelector('[data-build-canvas]');
  if (!track || !canvas) return;
  if (!webglAvailable()) { track.classList.add('no-webgl'); return; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const label = track.querySelector('[data-build-progress]');
  const num = track.querySelector('[data-build-num]');
  const name = track.querySelector('[data-build-name]');
  const items = [...track.querySelectorAll('[data-stage]')];
  let scene;
  // Wide screens: nudge the house right of the headline at the start and of the end card at the finish.
  const shift = (p, aspect) => aspect < 1.25 ? 0 : (.1 * (1 - smoothstep(.04, .14, p)) + .13 * smoothstep(.86, .97, p)) * Math.min(1, (aspect - 1.25) * 2);
  try { scene = createBuildScene(canvas, {shift}); } catch (e) { track.classList.add('no-webgl'); return; }
  track.classList.add('is-ready');
  let shown = -1, smooth = 0, raf = 0, visible = false, lastStage = '';

  function paint(p) {
    scene.setProgress(p); scene.render();
    track.style.setProperty('--p', p.toFixed(4));
    track.classList.toggle('is-complete', p > .93);
    const st = stageFor(p);
    if (st.n !== lastStage) {
      lastStage = st.n;
      if (num) num.textContent = st.n;
      if (name) name.textContent = st.label;
      items.forEach(li => li.classList.toggle('is-active', li.dataset.stage === st.n));
      items.forEach(li => li.classList.toggle('is-done', li.dataset.stage < st.n));
    }
  }
  if (reduced.matches) { paint(1); if (label) label.textContent = 'Motion paused'; }

  function tick() {
    raf = 0;
    if (!visible || reduced.matches) return;
    const rect = track.getBoundingClientRect();
    const travel = Math.max(1, rect.height - innerHeight);
    const progress = clamp(-rect.top / travel);
    smooth += (progress - smooth) * .14;
    if (Math.abs(progress - smooth) < .0004) smooth = progress;
    if (Math.abs(smooth - shown) > .00005) { paint(smooth); shown = smooth; }
    if (label) label.textContent = Math.round(progress * 100) + '%';
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick); };
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) start(); }, {rootMargin: '120px'}).observe(track);
  new ResizeObserver(() => { scene.resize(); scene.render(); }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { if (reduced.matches) { paint(1); if (label) label.textContent = 'Motion paused'; } else start(); });
}

function initDialog() {
  const dialog = document.querySelector('.film-dialog');
  const opener = document.querySelector('.open-film');
  if (!dialog || !opener) return;
  const canvas = dialog.querySelector('[data-dialog-canvas]');
  const play = dialog.querySelector('[data-dialog-play]');
  const range = dialog.querySelector('[data-dialog-range]');
  const num = dialog.querySelector('[data-build-num]');
  const name = dialog.querySelector('[data-build-name]');
  const DURATION = 18000;
  let scene, p = 0, playing = false, last = 0, raf = 0;

  function paint() {
    scene.setProgress(p); scene.render();
    range.value = Math.round(p * 1000);
    const [n, l] = stageText(p); num.textContent = n; name.textContent = l;
  }
  function loop(t) {
    raf = 0;
    if (!playing) return;
    const dt = last ? t - last : 16; last = t;
    p = Math.min(1, p + dt / DURATION);
    paint();
    if (p >= 1) setPlaying(false); else raf = requestAnimationFrame(loop);
  }
  function setPlaying(on) {
    playing = on; last = 0;
    play.textContent = on ? 'Pause' : (p >= 1 ? 'Replay' : 'Play');
    play.setAttribute('aria-pressed', String(on));
    if (on) { if (p >= 1) p = 0; raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
  }
  opener.addEventListener('click', () => {
    dialog.showModal(); document.body.classList.add('dialog-open');
    if (!scene) {
      if (!webglAvailable()) { dialog.classList.add('no-webgl'); return; }
      scene = createBuildScene(canvas);
      new ResizeObserver(() => { scene.resize(); paint(); }).observe(canvas);
    }
    p = 0; paint();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true); else setPlaying(false);
  });
  play.addEventListener('click', () => setPlaying(!playing));
  range.addEventListener('input', () => { setPlaying(false); p = range.value / 1000; paint(); play.textContent = 'Play'; });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => { setPlaying(false); document.body.classList.remove('dialog-open'); opener.focus(); });
}

initHero();
initDialog();
