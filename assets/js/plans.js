/* "Structures in 3D": an orbitable viewer for four illustrative Glenfort structures,
   with complete, frame, exploded and plan views and a highlightable parts list. */
import * as THREE from 'three';
import {OrbitControls} from '../vendor/three/OrbitControls.js';
import {V, makeMaterials, MODELS, setupStage} from './structures.js';

const root = document.querySelector('[data-plans]');

function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function init() {
  const canvas = root.querySelector('[data-plans-canvas]');
  const stage = root.querySelector('.plans-stage');
  const tabs = [...root.querySelectorAll('[data-model]')];
  const modes = [...root.querySelectorAll('[data-mode]')];
  const legend = root.querySelector('[data-legend]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  renderer.localClippingEnabled = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const {sun} = setupStage(scene, renderer, {background: '#e6e9e2', fog: [70, 180], shadowSize: 24});
  const camera = new THREE.PerspectiveCamera(32, 1.6, .1, 400);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enableDamping: true, dampingFactor: .08, enablePan: false, enableZoom: false, maxPolarAngle: Math.PI / 2 - .04, rotateSpeed: .7});
  controls.autoRotate = !reduced.matches; controls.autoRotateSpeed = .55;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  const M = makeMaterials();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(220, 64), new THREE.MeshStandardMaterial({color: '#e3e6de', roughness: 1}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const planClip = new THREE.Plane(V(0, -1, 0), 1.5);
  const modelMats = Object.entries(M).filter(([k]) => k !== 'glass').map(([, m]) => { m.userData.side = m.side; return m; });
  function setSection(on) {
    planClip.constant = current ? current.view.cut : 1.5;
    modelMats.forEach(m => { m.clippingPlanes = on ? [planClip] : null; m.clipShadows = true; m.side = on ? THREE.DoubleSide : m.userData.side; m.needsUpdate = true; });
    M.glass.clippingPlanes = on ? [planClip] : null; M.glass.needsUpdate = true;
  }
  const cache = {};
  let current, mode = 'complete', explode = 0, explodeTarget = 0, tween = null, dist = 1, highlighted = null;

  function getModel(key) {
    if (cache[key]) return cache[key];
    const m = MODELS[key](M);
    // remember resting positions for the exploded view
    Object.entries(m.layers).forEach(([name, g]) => {
      g.userData.home = g.position.clone();
      g.children.forEach(c => { c.userData.home = c.position.clone(); });
      g.userData.name = name;
    });
    scene.add(m.group);
    cache[key] = m;
    return m;
  }

  function frameFor(m, top = false) {
    const {target, radius} = m.view;
    const d = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 1 ? 1.25 / camera.aspect ** .35 : 1) * .64;
    const pos = top ? V(target.x + .02, d * 1.1, target.z) : V(target.x + d * .62, target.y + d * .36, target.z + d * .7);
    return {pos, target: target.clone(), d};
  }

  function flyTo(pos, target, ms = 900) {
    if (reduced.matches) ms = 0;
    tween = {from: camera.position.clone(), fromT: controls.target.clone(), pos, target, t0: performance.now(), ms};
  }

  function applyMode() {
    if (!current) return;
    const m = current;
    const hidden = mode === 'frame' ? m.hideInFrame : mode === 'plan' ? m.hideInPlan : [];
    Object.entries(m.layers).forEach(([name, g]) => { g.visible = !hidden.includes(name); });
    explodeTarget = mode === 'exploded' ? 1 : 0;
    setSection(mode === 'plan');
    legend.querySelectorAll('li').forEach(li => li.classList.toggle('is-hidden', hidden.includes(li.dataset.layer)));
  }

  function setMode(next, {fly = true} = {}) {
    const wasPlan = mode === 'plan', prevMode = mode;
    mode = next;
    modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    applyMode();
    if (fly && !wasPlan && mode !== 'plan' && (mode === 'exploded' || prevMode === 'exploded')) {
      // keep the current angle, step back so the separated layers stay in frame
      const f = frameFor(current), ex = mode === 'exploded';
      const target = f.target.clone(); if (ex) target.y += (current.explode.roof?.y || 0) * .45;
      const off = V().subVectors(camera.position, controls.target).setLength(f.d * (ex ? 1.4 : 1));
      flyTo(target.clone().add(off), target, 700);
    }
    if (fly && (mode === 'plan' || wasPlan)) {
      const f = frameFor(current, mode === 'plan');
      controls.autoRotate = false;
      flyTo(f.pos, f.target);
    }
    if (mode === 'plan') controls.maxPolarAngle = Math.PI / 2 - .04;
  }

  function buildLegend(m) {
    legend.innerHTML = '';
    m.legend.forEach(item => {
      const li = document.createElement('li');
      li.dataset.layer = item.key;
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<span class="swatch swatch-${item.key}" aria-hidden="true"></span><span>${item.label}</span>${item.count ? `<span class="legend-count">×${item.count}</span>` : ''}`;
      b.addEventListener('mouseenter', () => highlight(item.key));
      b.addEventListener('focus', () => highlight(item.key));
      b.addEventListener('mouseleave', () => highlight(null));
      b.addEventListener('blur', () => highlight(null));
      b.addEventListener('click', () => highlight(highlighted === item.key ? null : item.key, true));
      li.appendChild(b);
      legend.appendChild(li);
    });
  }

  function highlight(key) {
    if (!current) return;
    highlighted = key;
    Object.entries(current.layers).forEach(([name, g]) => {
      g.traverse(o => {
        if (!o.isMesh) return;
        if (!o.userData.base) o.userData.base = o.material;
        o.material = key === name && o.userData.base !== M.glass ? M.highlight : o.userData.base;
      });
    });
    legend.querySelectorAll('li').forEach(li => li.classList.toggle('is-active', li.dataset.layer === key));
  }

  function show(key) {
    highlight(null);
    Object.values(cache).forEach(m => { m.group.visible = false; });
    current = getModel(key);
    current.group.visible = true;
    tabs.forEach(t => {
      const on = t.dataset.model === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    root.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== key; });
    buildLegend(current);
    const s = current.view.radius;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -s * 1.6;
    sun.shadow.camera.right = sun.shadow.camera.top = s * 1.6;
    sun.shadow.camera.updateProjectionMatrix();
    applyMode();
    explode = explodeTarget; layoutExplode();
    const f = frameFor(current, mode === 'plan');
    dist = f.d;
    flyTo(f.pos, f.target, tween ? 700 : 0);
    if (!reduced.matches && mode !== 'plan') controls.autoRotate = true;
  }

  function layoutExplode() {
    const m = current, e = explode;
    Object.entries(m.layers).forEach(([name, g]) => {
      const off = m.explode[name];
      g.position.copy(g.userData.home);
      if (off) g.position.addScaledVector(off, e);
      const each = m.explodeEach && m.explodeEach[name];
      g.children.forEach(c => {
        c.position.copy(c.userData.home);
        if (each) {
          const dir = V(c.userData.home.x, 0, c.userData.home.z);
          if (dir.lengthSq() > .01) c.position.addScaledVector(dir.normalize(), each * e);
        }
      });
    });
  }

  function zoom(f) {
    const off = V().subVectors(camera.position, controls.target);
    const len = THREE.MathUtils.clamp(off.length() * f, dist * .45, dist * 1.8);
    flyTo(controls.target.clone().add(off.setLength(len)), controls.target.clone(), 350);
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.dataset.model));
    t.addEventListener('keydown', e => {
      const dir = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key];
      if (!dir) return;
      e.preventDefault();
      const n = tabs[(i + dir + tabs.length) % tabs.length]; n.focus(); show(n.dataset.model);
    });
  });
  modes.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  root.querySelector('[data-zoom="in"]').addEventListener('click', () => zoom(.8));
  root.querySelector('[data-zoom="out"]').addEventListener('click', () => zoom(1.25));
  root.querySelector('[data-reset]').addEventListener('click', () => { const f = frameFor(current, mode === 'plan'); flyTo(f.pos, f.target); if (!reduced.matches && mode !== 'plan') controls.autoRotate = true; });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let running = false, raf = 0;
  function loop(t) {
    raf = 0;
    if (!running) return;
    if (tween) {
      const k = tween.ms ? Math.min(1, (t - tween.t0) / tween.ms) : 1;
      const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(tween.from, tween.pos, e);
      controls.target.lerpVectors(tween.fromT, tween.target, e);
      if (k >= 1) tween = null;
    }
    if (Math.abs(explode - explodeTarget) > .001) {
      explode += (explodeTarget - explode) * (reduced.matches ? 1 : .09);
      layoutExplode();
    }
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver(e => {
    running = e[0].isIntersecting && !document.hidden;
    if (running && !raf) raf = requestAnimationFrame(loop);
  }, {rootMargin: '80px'}).observe(stage);
  document.addEventListener('visibilitychange', () => { running = !document.hidden && stage.getBoundingClientRect().top < innerHeight; if (running && !raf) raf = requestAnimationFrame(loop); });

  const fromHash = (location.hash.match(/^#structures-(\w+)/) || [])[1];
  show(MODELS[fromHash] ? fromHash : tabs.find(t => t.getAttribute('aria-selected') === 'true')?.dataset.model || 'house');
  root.classList.add('is-ready');
}

if (root && /^#structures-\w+/.test(location.hash)) {
  // links such as index.html#structures-hall land on the viewer with that model open
  addEventListener('load', () => root.scrollIntoView({block: 'start'}));
}
if (root) {
  if (!webglAvailable()) root.classList.add('no-webgl');
  else {
    // Build only when the section approaches, so the page and its preview stay light.
    const io = new IntersectionObserver(e => {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      try { init(); } catch (err) { console.error(err); root.classList.add('no-webgl'); }
    }, {rootMargin: '600px'});
    io.observe(root);
  }
}
