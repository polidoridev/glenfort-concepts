/* Glenfort 3D model kit: procedural materials and the timber structures used by
   the hero build sequence and the "Structures in 3D" viewer. All geometry is
   generated here; UVs are in metres so textures keep a true scale. */
import * as THREE from 'three';
import {RoomEnvironment} from '../vendor/three/RoomEnvironment.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- Procedural textures (cached, shared between renderers) ---------- */

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTexture(c, metresX, metresY) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(1 / metresX, 1 / metresY);
  return t;
}
function grainNoise(g, w, h, amount, r) {
  const img = g.getImageData(0, 0, w, h), a = img.data;
  for (let i = 0; i < a.length; i += 4) { const n = (r() - .5) * amount; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

function woodCanvas(base, grain, seed, {checks = 0} = {}) {
  const w = 256, h = 1024, r = rng(seed), c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    const x = r() * w, bw = 6 + r() * 40, a = .025 + r() * .07;
    g.fillStyle = r() < .6 ? `rgba(${grain},${a})` : `rgba(255,236,205,${a})`;
    for (const o of [-w, 0, w]) g.fillRect(x + o, 0, bw, h);
  }
  for (let i = 0; i < 190; i++) {
    const x0 = r() * w, amp = 1 + r() * 6, k = 1 + Math.floor(r() * 3), ph = r() * 6.283, dark = r() < .66;
    g.strokeStyle = dark ? `rgba(${grain},${.07 + r() * .22})` : `rgba(255,240,215,${.05 + r() * .12})`;
    g.lineWidth = .4 + r() * 1.7;
    for (const o of [-w, 0, w]) {
      g.beginPath();
      for (let y = 0; y <= h; y += 16) { const x = x0 + o + amp * Math.sin(y / h * 6.283 * k + ph); y ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }
  for (let i = 0; i < checks; i++) {
    const x = r() * w, y = r() * h, len = 40 + r() * 160;
    g.strokeStyle = `rgba(${grain},${.35 + r() * .3})`; g.lineWidth = .8 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y + len); g.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const x = r() * w, y = r() * h, rx = 4 + r() * 7;
    const grd = g.createRadialGradient(x, y, 0, x, y, rx * 2.4);
    grd.addColorStop(0, `rgba(${grain},.75)`); grd.addColorStop(.45, `rgba(${grain},.28)`); grd.addColorStop(1, `rgba(${grain},0)`);
    g.fillStyle = grd; g.beginPath(); g.ellipse(x, y, rx * 2.2, rx * 3.6, 0, 0, 6.283); g.fill();
  }
  grainNoise(g, w, h, 16, r);
  return c;
}

function stoneCanvas(seed) {
  const S = 512, r = rng(seed), c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#c3b8a4'; g.fillRect(0, 0, S, S);
  const pal = ['#a89f90', '#9c968b', '#b9aa8d', '#8d8a82', '#c6b89b', '#a3957e', '#858179', '#b5ad9e', '#978b7b', '#beb19a', '#7d7a74'];
  let y = 0;
  while (y < S) {
    let rh = 22 + r() * 30; if (S - y - rh < 22) rh = S - y;
    const widths = []; let sum = 0;
    while (sum < S) { const sw = 34 + r() * 78; widths.push(sw); sum += sw; }
    widths[widths.length - 1] -= sum - S;
    if (widths[widths.length - 1] < 20 && widths.length > 1) { const last = widths.pop(); widths[widths.length - 1] += last; }
    let x = r() * S;
    for (const sw of widths) {
      const col = pal[Math.floor(r() * pal.length)];
      const j = Array.from({length: 8}, () => (r() - .5) * 5);
      const lift = r() * .18;
      for (const o of [-S, 0, S]) {
        const X = x + o + 2.5, Y = y + 2.5, w = sw - 5, h = rh - 5;
        if (X > S || X + w < 0) continue;
        g.save();
        g.beginPath();
        g.moveTo(X + j[0], Y + j[1]); g.lineTo(X + w + j[2], Y + j[3]); g.lineTo(X + w + j[4], Y + h + j[5]); g.lineTo(X + j[6], Y + h + j[7]); g.closePath();
        g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 4; g.lineJoin = 'round'; g.fill(); g.stroke();
        g.clip();
        const grd = g.createLinearGradient(X, Y, X + w * .3, Y + h);
        grd.addColorStop(0, `rgba(255,250,240,${.1 + lift})`); grd.addColorStop(1, 'rgba(40,35,30,.22)');
        g.fillStyle = grd; g.fillRect(X - 4, Y - 4, w + 8, h + 8);
        g.restore();
      }
      x += sw;
    }
    y += rh;
  }
  grainNoise(g, S, S, 22, r);
  return c;
}

function slateCanvas(seed) {
  const S = 512, r = rng(seed), c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#2f3534'; g.fillRect(0, 0, S, S);
  const rows = 12, rh = S / rows, cols = 8, cw = S / cols;
  for (let i = 0; i < rows; i++) {
    const off = i % 2 ? cw / 2 : 0;
    for (let j = -1; j <= cols; j++) {
      const v = 72 + Math.floor(r() * 22), tint = r() * 6;
      g.fillStyle = `rgb(${v - 4 + tint},${v + 2},${v + 5})`;
      const x = j * cw + off + 1.5, y = i * rh + 1.5;
      g.fillRect(x, y, cw - 3, rh - 3);
      const grd = g.createLinearGradient(0, y, 0, y + rh);
      grd.addColorStop(0, 'rgba(255,255,255,.05)'); grd.addColorStop(1, 'rgba(0,0,0,.2)');
      g.fillStyle = grd; g.fillRect(x, y, cw - 3, rh - 3);
    }
  }
  grainNoise(g, S, S, 14, r);
  return c;
}

function boardsCanvas(seed, base) {
  const S = 512, r = rng(seed), c = makeCanvas(S, S), g = c.getContext('2d');
  const n = 14, bw = S / n;
  g.fillStyle = '#3d3a33'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    const shade = (r() - .5) * 26;
    const col = new THREE.Color(base); col.offsetHSL(0, (r() - .5) * .04, shade / 255);
    g.fillStyle = '#' + col.getHexString();
    g.fillRect(i * bw + 1.5, 0, bw - 3, S);
    for (let k = 0; k < 9; k++) {
      g.strokeStyle = `rgba(60,48,36,${.05 + r() * .12})`; g.lineWidth = .5 + r();
      const x = i * bw + 3 + r() * (bw - 6);
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - .5) * 3, S); g.stroke();
    }
  }
  grainNoise(g, S, S, 14, r);
  return c;
}

function seamCanvas() {
  const S = 256, c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#7b837f'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) {
    const x = i * S / 4;
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, 0, 3, S);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 3, 0, 3, S);
  }
  return c;
}

function pavingCanvas(seed) {
  const S = 512, r = rng(seed), c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#a49c8c'; g.fillRect(0, 0, S, S);
  const rows = [128, 96, 128, 160];
  let y = 0;
  rows.forEach(rh => {
    let x = -r() * 80;
    while (x < S) {
      const w = 96 + Math.floor(r() * 3) * 48;
      const v = 205 + r() * 22;
      g.fillStyle = `rgb(${v},${v - 8 - r() * 6},${v - 26 - r() * 10})`;
      for (const o of [-S, 0, S]) g.fillRect(x + o + 2, y + 2, w - 4, rh - 4);
      x += w;
    }
    y += rh;
  });
  grainNoise(g, S, S, 18, r);
  return c;
}

let textures;
function getTextures() {
  if (textures) return textures;
  textures = {
    oak: toTexture(woodCanvas('#b9875a', '74,44,20', 11, {checks: 7}), .55, 2.6),
    glulam: toTexture(woodCanvas('#dcbd8f', '128,86,46', 23), .5, 2.4),
    floor: toTexture(woodCanvas('#a8794f', '64,38,18', 31), .9, 3.2),
    stone: toTexture(stoneCanvas(7), 2.4, 2.4),
    slate: toTexture(slateCanvas(5), 2.2, 2.2),
    larch: toTexture(boardsCanvas(17, '#b3a48e'), 2, 2),
    cedar: toTexture(boardsCanvas(29, '#a7774f'), 2, 2),
    seam: toTexture(seamCanvas(), 2, 2),
    paving: toTexture(pavingCanvas(41), 3, 3)
  };
  return textures;
}

/* Each scene gets its own materials so the hero can animate opacity or clipping
   without affecting the viewer. Textures are shared. */
export function makeMaterials() {
  const T = getTextures();
  const std = o => new THREE.MeshStandardMaterial(o);
  return {
    oak: std({map: T.oak, roughness: .78}),
    glulam: std({map: T.glulam, roughness: .7}),
    floor: std({map: T.floor, roughness: .62}),
    stone: std({map: T.stone, roughness: .96}),
    slate: std({map: T.slate, roughness: .6}),
    larch: std({map: T.larch, roughness: .88}),
    cedar: std({map: T.cedar, roughness: .85}),
    zincRoof: std({map: T.seam, roughness: .5, metalness: .25}),
    paving: std({map: T.paving, roughness: .92}),
    concrete: std({color: '#cfcfc8', roughness: .92}),
    granite: std({color: '#b9bab5', roughness: .8}),
    zinc: std({color: '#5f6662', roughness: .45, metalness: .35}),
    frame: std({color: '#2b302d', roughness: .5, metalness: .25}),
    soffit: std({color: '#eeede6', roughness: .9}),
    glass: std({color: '#b8cccd', roughness: .05, metalness: .7, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6}),
    ground: std({color: '#e1e4dc', roughness: 1}),
    site: std({color: '#c9bb9c', roughness: 1}),
    scaffold: std({color: '#d0642f', roughness: .5, metalness: .3}),
    plank: std({color: '#c8a36d', roughness: .85}),
    crane: std({color: '#2b312d', roughness: .55, metalness: .35}),
    craneAccent: std({color: '#d0952a', roughness: .45, metalness: .1}),
    rubber: std({color: '#1c1e1c', roughness: .9}),
    foliage: std({color: '#9eac8e', roughness: .95, flatShading: true}),
    trunk: std({color: '#7a6d5c', roughness: .95}),
    rope: std({color: '#1d201e', roughness: .6}),
    sling: std({color: '#e0a83c', roughness: .6}),
    highlight: std({color: '#a9d1b4', emissive: '#2f6a49', emissiveIntensity: .5, roughness: .6})
  };
}

/* ---------- Geometry helpers ---------- */

const UP = V(0, 1, 0);

// Box with UVs in metres. Side faces run v along local Y, so wood grain follows a member's length.
export function boxGeo(w, h, d, offset = Math.random() * 3) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, uv.getX(k) * dims[f][0] + offset, uv.getY(k) * dims[f][1] + offset * .7);
  }
  return g;
}

function shade(m) { m.castShadow = true; m.receiveShadow = true; return m; }

export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = shade(new THREE.Mesh(boxGeo(w, h, d), mat));
  m.position.set(x, y, z);
  return m;
}

// A member between two points. w = depth in the plane of the bend, d = thickness.
export function beam(a, b, w, d, mat) {
  const dir = V().subVectors(b, a), len = dir.length();
  const m = shade(new THREE.Mesh(boxGeo(w, len, d), mat));
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return m;
}

// Thin cylinder stretched between two points (ropes, scaffold tubes).
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
export function tube(r, mat) { const m = new THREE.Mesh(unitCyl, mat); m.castShadow = true; m.scale.set(r, 1, r); m.userData.r = r; return m; }
export function stretch(m, a, b) {
  const dir = V().subVectors(b, a), len = Math.max(dir.length(), 1e-4);
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  m.scale.set(m.userData.r, len, m.userData.r);
  return m;
}

// Extruded panel from an outline in local XY, with rectangular or round openings.
export function panel(outline, holes, depth, mat) {
  const s = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) {
    const p = new THREE.Path();
    if (h.r) p.absarc(h.x, h.y, h.r, 0, Math.PI * 2, true);
    else { p.moveTo(h.x, h.y); p.lineTo(h.x, h.y + h.h); p.lineTo(h.x + h.w, h.y + h.h); p.lineTo(h.x + h.w, h.y); p.closePath(); }
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false, curveSegments: 24});
  return shade(new THREE.Mesh(g, mat));
}

// Glass pane with a slim dark frame, centred at the origin in local XY.
function pane(w, h, M, {bars = 0, frame = .06} = {}) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glass);
  g.add(glass);
  const f = frame;
  g.add(box(w + f, f, f, M.frame, 0, h / 2, 0), box(w + f, f, f, M.frame, 0, -h / 2, 0), box(f, h, f, M.frame, -w / 2, 0, 0), box(f, h, f, M.frame, w / 2, 0, 0));
  for (let i = 1; i <= bars; i++) g.add(box(f * .7, h, f * .7, M.frame, -w / 2 + w * i / (bars + 1), 0, 0));
  return g;
}

/* King-post truss in local XY. Origin is the bearing level. The principal rafters
   follow yp(x) = foot + (half - |x|) * pitch. */
export function kingPostTruss(mat, {half, pitch, foot = .2, tieY = .35, tie = [.3, .26], raf = [.28, .24], post = [.26, .26], strut = [.2, .2], span = half, collar = 0, d = .26}) {
  const g = new THREE.Group();
  const yp = x => foot + (half - Math.abs(x)) * pitch, apex = yp(0);
  g.add(beam(V(-span, tieY, 0), V(span, tieY, 0), tie[0], d, mat));
  g.add(beam(V(-half, yp(half), 0), V(0, apex + .06, 0), raf[0], d, mat));
  g.add(beam(V(half, yp(half), 0), V(0, apex + .06, 0), raf[0], d, mat));
  g.add(beam(V(0, tieY, 0), V(0, apex, 0), post[0], d * .96, mat));
  g.add(beam(V(0, tieY + .45, 0), V(-half * .5, yp(half * .5), 0), strut[0], d * .9, mat));
  g.add(beam(V(0, tieY + .45, 0), V(half * .5, yp(half * .5), 0), strut[0], d * .9, mat));
  if (collar) { const x = half * (1 - collar); g.add(beam(V(-x, yp(x) - .05, 0), V(x, yp(x) - .05, 0), raf[0] * .85, d * .9, mat)); }
  g.userData.yp = yp;
  return g;
}

function layerSet(root, names) {
  const layers = {};
  names.forEach(n => { const g = new THREE.Group(); g.name = n; layers[n] = g; root.add(g); });
  return layers;
}

/* ---------- Oak-frame house (modelled on the site photograph truss.jpg) ---------- */

export const HOUSE = {W: 8, L: 13, H: 3, Y0: .25, T: .45, k: .9};

export function buildHouse(M) {
  const {W, L, H, Y0, T, k} = HOUSE;
  const root = new THREE.Group();
  const layers = layerSet(root, ['base', 'walls', 'frame', 'trusses', 'rafters', 'roof', 'glazing']);
  const refs = {posts: [], plates: [], interiorTrusses: [], purlins: [], commonRafters: [], roofStrips: [], roofTrim: [], windows: []};
  const bear = Y0 + H;                                   // truss bearing level
  const yRoof = x => bear + .75 + (W / 2 - Math.abs(x)) * k; // top of roof covering
  const zF = L / 2 - .3;                                 // feature truss position

  // Base: slab and oak floor
  const slab = box(W + 1.6, Y0, L + 1.6, M.concrete, 0, Y0 / 2, .2);
  layers.base.add(slab); refs.slab = slab;
  const floor = box(W - 2 * T, .03, L - .7, M.floor, 0, Y0 + .015, -.2);
  floor.rotation.y = 0; layers.base.add(floor); refs.floor = floor;

  // Stone walls with openings
  const Ls = L - .6, wins = [2.6, 6.2, 9.8];
  const holes = wins.map(c => ({x: c - .55, y: .9, w: 1.1, h: 1.7}));
  for (const side of [1, -1]) {
    const wall = panel([[0, 0], [Ls, 0], [Ls, H], [0, H]], holes, T, M.stone);
    wall.rotation.y = -Math.PI / 2;
    wall.position.set(side > 0 ? W / 2 : -W / 2 + T, Y0, -L / 2);
    layers.walls.add(wall);
    wins.forEach(c => {
      const w = pane(1.1, 1.7, M, {bars: 1});
      w.rotation.y = Math.PI / 2;
      w.position.set(side * (W / 2 - T / 2), Y0 + .9 + .85, -L / 2 + c);
      layers.glazing.add(w); refs.windows.push(w);
    });
  }
  const gableTop = H + .45 + (W / 2) * k;
  const back = panel([[-W / 2, 0], [W / 2, 0], [W / 2, H + .45], [0, gableTop], [-W / 2, H + .45]], [{x: 0, y: H + 1.75, r: .45}], T, M.stone);
  back.position.set(0, Y0, -L / 2);
  layers.walls.add(back);
  const roundWin = new THREE.Mesh(new THREE.CircleGeometry(.45, 32), M.glass);
  roundWin.position.set(0, Y0 + H + 1.75, -L / 2 + T / 2);
  layers.glazing.add(roundWin);
  refs.wallTop = Y0 + gableTop;

  // Oak frame: feature posts and wall plates
  for (const s of [-1, 1]) {
    const p = box(.32, H + .2, .32, M.oak, s * (W / 2 - .2), Y0 + (H + .2) / 2, zF);
    layers.frame.add(p); refs.posts.push(p);
    const plate = beam(V(s * (W / 2 - T / 2), bear + .1, -L / 2), V(s * (W / 2 - T / 2), bear + .1, L / 2 - .1), .2, .3, M.oak);
    layers.frame.add(plate); refs.plates.push(plate);
  }

  // Trusses
  const trussOpts = {half: W / 2 - .05, pitch: k, foot: .2, tieY: .35, span: W / 2 - .05};
  const feature = kingPostTruss(M.oak, {...trussOpts, tie: [.34, .3], raf: [.32, .28], d: .3, collar: 0});
  feature.position.set(0, bear, zF);
  layers.trusses.add(feature); refs.frontTruss = feature;
  for (const z of [2.1, -2.1]) {
    const t = kingPostTruss(M.oak, trussOpts);
    t.position.set(0, bear, z);
    layers.trusses.add(t); refs.interiorTrusses.push(t);
  }
  const yp = feature.userData.yp;
  refs.trussYp = yp; refs.bear = bear; refs.zF = zF;

  // Ridge, purlins and common rafters
  const zA = -L / 2 - .35, zB = L / 2 + .55;
  const ridge = beam(V(0, bear + yp(0) + .22, zA), V(0, bear + yp(0) + .22, zB), .3, .22, M.oak);
  layers.rafters.add(ridge); refs.purlins.push(ridge);
  for (const x of [-2.8, -1.4, 1.4, 2.8]) {
    const pz = beam(V(x, bear + yp(x) + .27, zA), V(x, bear + yp(x) + .27, zB), .22, .26, M.oak);
    layers.rafters.add(pz); refs.purlins.push(pz);
  }
  for (let z = zA + .25; z <= zB - .15; z += .78) {
    for (const s of [-1, 1]) {
      const r = beam(V(s * (W / 2 + .55), yRoof(W / 2 + .55) - .16, z), V(s * .06, yRoof(.06) - .16, z), .17, .08, M.oak);
      layers.rafters.add(r); refs.commonRafters.push(r);
    }
  }

  // Slate roof in courses, eave to ridge
  const xe = W / 2 + .65, courses = 7;
  for (let i = 0; i < courses; i++) {
    for (const s of [-1, 1]) {
      const x0 = s * xe * (1 - i / courses), x1 = s * xe * (1 - (i + 1) / courses) + s * -.02;
      const strip = beam(V(x0, yRoof(x0) + .03, (zA + zB) / 2), V(x1, yRoof(x1) + .03, (zA + zB) / 2), .08, zB - zA + .2, M.slate);
      strip.userData.course = i; strip.userData.side = s;
      layers.roof.add(strip); refs.roofStrips.push(strip);
    }
  }
  const trim = [];
  for (const z of [zA - .1, zB + .1]) for (const s of [-1, 1]) {
    trim.push(beam(V(s * (xe + .05), yRoof(xe + .05) - .02, z), V(0, yRoof(0) + .09, z), .34, .06, M.zinc));
  }
  for (const s of [-1, 1]) trim.push(box(.1, .26, zB - zA + .3, M.zinc, s * (xe + .02), yRoof(xe) - .06, (zA + zB) / 2));
  const cap = box(.42, .1, zB - zA + .3, M.zinc, 0, yRoof(0) + .09, (zA + zB) / 2);
  cap.rotation.z = 0; trim.push(cap);
  trim.forEach(t => { layers.roof.add(t); refs.roofTrim.push(t); });

  // Glazed gable behind the feature truss
  const zg = zF - .3, gx = W / 2 - .36, gH = H + .2;
  const lower = new THREE.Group();
  const glassLow = new THREE.Mesh(new THREE.PlaneGeometry(gx * 2, gH), M.glass);
  glassLow.position.set(0, Y0 + gH / 2, zg); lower.add(glassLow);
  for (const x of [-2.45, -1.15, 1.15, 2.45]) lower.add(box(.07, gH, .1, M.frame, x, Y0 + gH / 2, zg));
  lower.add(box(gx * 2, .07, .1, M.frame, 0, Y0 + 2.35, zg));
  lower.add(box(gx * 2, .07, .1, M.frame, 0, Y0 + gH - .03, zg));
  const triShape = new THREE.Shape([new THREE.Vector2(-W / 2 + .2, 0), new THREE.Vector2(W / 2 - .2, 0), new THREE.Vector2(0, yp(0) - .45)]);
  const tri = new THREE.Mesh(new THREE.ShapeGeometry(triShape), M.glass);
  tri.position.set(0, bear + .52, zg); lower.add(tri);
  for (const x of [-1.9, 1.9]) lower.add(box(.07, yp(Math.abs(x)) - .55, .1, M.frame, x, bear + .52 + (yp(Math.abs(x)) - .55) / 2, zg));
  layers.glazing.add(lower); refs.gableGlass = lower;

  return {
    group: root, layers, refs,
    legend: [
      {key: 'walls', label: 'Stone walls'},
      {key: 'frame', label: 'Oak posts and wall plates', count: 2},
      {key: 'trusses', label: 'Oak king-post trusses', count: 3},
      {key: 'rafters', label: 'Ridge, purlins and rafters'},
      {key: 'roof', label: 'Slate roof'},
      {key: 'glazing', label: 'Glazed gable and windows'}
    ],
    explode: {roof: V(0, 6, 0), rafters: V(0, 4, 0), trusses: V(0, 2.2, 0), glazing: V(0, 0, 3), frame: V(0, .6, 0)},
    hideInFrame: ['walls', 'roof', 'glazing'],
    hideInPlan: ['roof', 'rafters', 'trusses'],
    view: {target: V(0, 3, 0), radius: 13, cut: 1.75}
  };
}

/* ---------- Garden building / shed ---------- */

export function buildShed(M) {
  const W = 4.4, D = 3.4, H = 2.25, Y0 = .18, k = .72;
  const root = new THREE.Group();
  const layers = layerSet(root, ['base', 'frame', 'trusses', 'rafters', 'cladding', 'roof', 'glazing']);
  const bear = Y0 + H;
  const yRoof = x => bear + .32 + (W / 2 - Math.abs(x)) * k;

  layers.base.add(box(W + .4, Y0, D + .4, M.concrete, 0, Y0 / 2, 0));
  const deck = box(W + .4, .08, 1.3, M.floor, 0, Y0 - .04, D / 2 + .85);
  layers.base.add(deck);

  // Oak frame: posts, studs, plates
  const P = .14;
  const postXs = [-W / 2 + P / 2, W / 2 - P / 2];
  for (const x of postXs) for (const z of [-D / 2 + P / 2, D / 2 - P / 2]) layers.frame.add(box(P, H, P, M.oak, x, Y0 + H / 2, z));
  for (const x of [-.55, .55]) layers.frame.add(box(P, H, P, M.oak, x, Y0 + H / 2, D / 2 - P / 2));
  for (const x of postXs) for (let z = -D / 2 + .85; z < D / 2 - .3; z += .85) layers.frame.add(box(.08, H, .1, M.oak, x, Y0 + H / 2, z));
  for (let x = -W / 2 + .9; x < W / 2 - .3; x += .9) layers.frame.add(box(.1, H, .08, M.oak, x, Y0 + H / 2, -D / 2 + P / 2));
  for (const x of postXs) layers.frame.add(box(P, .12, D, M.oak, x, bear + .06, 0), box(P, .12, D, M.oak, x, Y0 + .06, 0));
  for (const z of [-D / 2 + P / 2, D / 2 - P / 2]) layers.frame.add(box(W, .12, P, M.oak, 0, bear + .06, z));
  layers.frame.add(box(1.24, .14, P, M.oak, 0, Y0 + 2.05, D / 2 - P / 2));

  const opts = {half: W / 2 - .05, pitch: k, foot: .12, tieY: .2, tie: [.16, .12], raf: [.16, .12], post: [.12, .12], strut: [.1, .1], d: .12};
  const trusses = [-D / 2 + .1, 0, D / 2 - .1].map(z => { const t = kingPostTruss(M.oak, opts); t.position.set(0, bear, z); layers.trusses.add(t); return t; });
  const yp = trusses[0].userData.yp;
  const zA = -D / 2 - .3, zB = D / 2 + .8;
  layers.rafters.add(beam(V(0, bear + yp(0) + .12, zA), V(0, bear + yp(0) + .12, zB), .16, .12, M.oak));
  for (const x of [-1.1, 1.1]) layers.rafters.add(beam(V(x, bear + yp(x) + .14, zA), V(x, bear + yp(x) + .14, zB), .12, .12, M.oak));
  for (let z = zA + .15; z <= zB; z += .6) for (const s of [-1, 1]) layers.rafters.add(beam(V(s * (W / 2 + .35), yRoof(W / 2 + .35) - .1, z), V(s * .04, yRoof(.04) - .1, z), .1, .05, M.oak));

  // Larch cladding with openings
  const Tc = .04, ch = H + .32 + (W / 2) * k - .06;
  const front = panel([[-W / 2, 0], [W / 2, 0], [W / 2, H + .26], [0, ch], [-W / 2, H + .26]], [{x: -.48, y: .02, w: .96, h: 1.98}, {x: .85, y: .95, w: .9, h: .9}, {x: -1.75, y: .95, w: .9, h: .9}], Tc, M.cedar);
  front.position.set(0, Y0, D / 2); layers.cladding.add(front);
  const backP = panel([[-W / 2, 0], [W / 2, 0], [W / 2, H + .26], [0, ch], [-W / 2, H + .26]], [], Tc, M.cedar);
  backP.position.set(0, Y0, -D / 2 - Tc); layers.cladding.add(backP);
  for (const s of [1, -1]) {
    const side = panel([[0, 0], [D, 0], [D, H + .2], [0, H + .2]], s > 0 ? [{x: 1.0, y: .95, w: 1.4, h: .9}] : [], Tc, M.cedar);
    side.rotation.y = -Math.PI / 2;
    side.position.set(s > 0 ? W / 2 + Tc : -W / 2, Y0, -D / 2);
    layers.cladding.add(side);
  }
  const door = pane(.9, 1.94, M, {bars: 0}); door.position.set(0, Y0 + 1.0, D / 2 + .02); layers.glazing.add(door);
  for (const x of [1.3, -1.3]) { const w = pane(.86, .86, M, {bars: 1}); w.position.set(x, Y0 + 1.4, D / 2 + .02); layers.glazing.add(w); }
  const sw = pane(1.36, .86, M, {bars: 2}); sw.rotation.y = Math.PI / 2; sw.position.set(W / 2 + .02, Y0 + 1.4, -D / 2 + 1.7); layers.glazing.add(sw);

  const xe = W / 2 + .45;
  for (const s of [-1, 1]) {
    layers.roof.add(beam(V(s * xe, yRoof(xe) + .03, (zA + zB) / 2), V(s * -.02, yRoof(0) + .03, (zA + zB) / 2), .06, zB - zA + .12, M.slate));
    for (const z of [zA - .06, zB + .06]) layers.roof.add(beam(V(s * (xe + .03), yRoof(xe + .03), z), V(0, yRoof(0) + .07, z), .22, .04, M.zinc));
  }
  layers.roof.add(box(.26, .06, zB - zA + .16, M.zinc, 0, yRoof(0) + .07, (zA + zB) / 2));

  return {
    group: root, layers,
    legend: [
      {key: 'frame', label: 'Oak posts, studs and plates'},
      {key: 'trusses', label: 'King-post trusses', count: 3},
      {key: 'rafters', label: 'Ridge, purlins and rafters'},
      {key: 'cladding', label: 'Timber cladding'},
      {key: 'roof', label: 'Slate roof'},
      {key: 'glazing', label: 'Door and windows'}
    ],
    explode: {roof: V(0, 3.4, 0), rafters: V(0, 2.4, 0), trusses: V(0, 1.3, 0), cladding: V(0, 0, 0), glazing: V(0, 0, 1.6)},
    explodeEach: {cladding: 1.4},
    hideInFrame: ['cladding', 'roof', 'glazing'],
    hideInPlan: ['roof', 'rafters', 'trusses'],
    view: {target: V(0, 1.7, .3), radius: 6.2, cut: 1.35}
  };
}

/* ---------- Large-span hall with glulam trusses ---------- */

function glulamTruss(M, {half, rise, eaveRise = .5, panels = 6}) {
  const g = new THREE.Group(), d = .24;
  const top = x => eaveRise + (half - Math.abs(x)) * (rise - eaveRise) / half;
  g.add(beam(V(-half, 0, 0), V(half, 0, 0), .5, d, M.glulam));
  g.add(beam(V(-half - .15, top(half) - .05, 0), V(0, top(0) + .12, 0), .55, d, M.glulam));
  g.add(beam(V(half + .15, top(half) - .05, 0), V(0, top(0) + .12, 0), .55, d, M.glulam));
  for (let i = 0; i < panels; i++) {
    const x = half * i / panels;
    for (const s of i ? [-1, 1] : [1]) g.add(beam(V(s * x, 0, 0), V(s * x, top(x), 0), .22, d * .85, M.glulam));
    const x2 = half * (i + 1) / panels;
    if (i < panels - 1) for (const s of [-1, 1]) g.add(beam(V(s * x, top(x) - .1, 0), V(s * x2, .1, 0), .2, d * .8, M.glulam));
  }
  g.userData.top = top;
  return g;
}

export function buildHall(M) {
  const half = 9, Lh = 30, Ye = 5.2, Y0 = .3, rise = 3.2;
  const root = new THREE.Group();
  const layers = layerSet(root, ['base', 'walls', 'frame', 'trusses', 'rafters', 'roof', 'glazing']);
  const bear = Y0 + Ye;
  layers.base.add(box(half * 2 + 2.4, Y0, Lh + 2.4, M.concrete, 0, Y0 / 2, 0));

  const zs = []; for (let z = -Lh / 2; z <= Lh / 2 + .01; z += 5) zs.push(z);
  let top;
  zs.forEach(z => {
    const t = glulamTruss(M, {half, rise});
    t.position.set(0, bear, z); layers.trusses.add(t); top = t.userData.top;
    for (const s of [-1, 1]) {
      layers.frame.add(box(.42, Ye, .3, M.glulam, s * half, Y0 + Ye / 2, z));
      layers.frame.add(beam(V(s * half, bear - 1.7, z), V(s * (half - 1.6), bear - .05, z), .26, .22, M.glulam));
    }
  });
  const zA = -Lh / 2 - .6, zB = Lh / 2 + .6;
  for (let i = 1; i <= 5; i++) for (const s of [-1, 1]) {
    const x = s * half * (i - .5) / 5;
    layers.rafters.add(beam(V(x, bear + top(x) + .42, zA), V(x, bear + top(x) + .42, zB), .34, .2, M.glulam));
  }
  for (const s of [-1, 1]) layers.frame.add(beam(V(s * half, bear + .1, zA + .3), V(s * half, bear + .1, zB - .3), .28, .42, M.glulam));

  const roofY = x => bear + top(x) + .66, xe = half + .9;
  for (const s of [-1, 1]) {
    layers.roof.add(beam(V(s * xe, roofY(xe) + .02, 0), V(s * -.03, roofY(0) + .02, 0), .09, zB - zA + .3, M.zincRoof));
    for (const z of [zA - .2, zB + .2]) layers.roof.add(beam(V(s * (xe + .05), roofY(xe + .05), z), V(0, roofY(0) + .09, z), .38, .07, M.zinc));
    layers.roof.add(box(.12, .3, zB - zA + .45, M.zinc, s * (xe + .03), roofY(xe) - .06, 0));
  }

  // Sides: concrete plinth, full-height glazing, larch fins
  for (const s of [-1, 1]) {
    layers.walls.add(box(.3, .6, Lh, M.concrete, s * (half + .1), Y0 + .3, 0));
    const g = new THREE.Mesh(new THREE.PlaneGeometry(Lh, Ye - .6), M.glass);
    g.rotation.y = Math.PI / 2; g.position.set(s * (half + .05), Y0 + .6 + (Ye - .6) / 2, 0); layers.glazing.add(g);
    layers.glazing.add(box(.08, .08, Lh, M.frame, s * (half + .06), Y0 + 2.9, 0));
    for (let z = -Lh / 2 + .6; z <= Lh / 2 - .5; z += 1.2) layers.walls.add(box(.36, Ye - .02, .08, M.larch, s * (half + .32), Y0 + Ye / 2, z));
  }
  // Gable ends: larch cladding, glazed entrance on the front
  const gh = Ye + top(half) + .35, ga = Ye + top(0) + .55;
  const outline = [[-half - .15, 0], [half + .15, 0], [half + .15, gh], [0, ga], [-half - .15, gh]];
  const front = panel(outline, [{x: -4.5, y: 0, w: 9, h: 4.4}], .12, M.larch);
  front.position.set(0, Y0, Lh / 2 + .2); layers.walls.add(front);
  const back = panel(outline, [], .12, M.larch);
  back.position.set(0, Y0, -Lh / 2 - .32); layers.walls.add(back);
  const entry = pane(9, 4.4, M, {bars: 5}); entry.position.set(0, Y0 + 2.2, Lh / 2 + .26); layers.glazing.add(entry);

  return {
    group: root, layers,
    legend: [
      {key: 'frame', label: 'Glulam columns and braces', count: zs.length * 2},
      {key: 'trusses', label: 'Glulam trusses', count: zs.length},
      {key: 'rafters', label: 'Glulam purlins'},
      {key: 'walls', label: 'Larch cladding and fins'},
      {key: 'roof', label: 'Standing-seam roof'},
      {key: 'glazing', label: 'Curtain glazing'}
    ],
    explode: {roof: V(0, 9, 0), rafters: V(0, 6, 0), trusses: V(0, 3.2, 0), glazing: V(0, 0, 0), walls: V(0, 0, 0)},
    explodeEach: {walls: 4, glazing: 4},
    hideInFrame: ['walls', 'roof', 'glazing'],
    hideInPlan: ['roof', 'rafters', 'trusses'],
    view: {target: V(0, 4, 0), radius: 27, cut: 1.9}
  };
}

/* ---------- Oak entrance canopy (modelled on deerpark.jpg) ---------- */

export function buildCanopy(M) {
  const hx = 3.3, hz = 2.55, Y0 = .06, Hp = 3.35, k = .82;
  const root = new THREE.Group();
  const layers = layerSet(root, ['base', 'frame', 'trusses', 'rafters', 'roof']);
  layers.base.add(box(13, Y0, 11, M.paving, 0, Y0 / 2, .6));
  const bear = Y0 + .38 + Hp;
  const half = hx + .2;
  for (const x of [-hx, hx]) for (const z of [-hz, hz]) {
    layers.base.add(box(.44, .38, .44, M.granite, x, Y0 + .19, z));
    layers.frame.add(box(.32, Hp, .32, M.oak, x, Y0 + .38 + Hp / 2, z));
    layers.frame.add(beam(V(x, bear - 1.05, z), V(x - Math.sign(x) * .95, bear + .05, z), .2, .2, M.oak));
    layers.frame.add(beam(V(x, bear - 1.05, z), V(x, bear + .05, z - Math.sign(z) * .95), .2, .2, M.oak));
  }
  for (const x of [-hx, hx]) layers.frame.add(beam(V(x, bear + .14, -hz - .55), V(x, bear + .14, hz + .9), .26, .3, M.oak));
  const opts = {half, pitch: k, foot: .3, tieY: .38, span: half, tie: [.3, .28], raf: [.28, .26], d: .28, collar: .55};
  const ts = [-hz, 0, hz].map(z => { const t = kingPostTruss(M.oak, opts); t.position.set(0, bear, z); layers.trusses.add(t); return t; });
  const yp = ts[0].userData.yp;
  const yRoof = x => bear + yp(x) + .58;
  const zA = -hz - .7, zB = hz + 1.05;
  layers.rafters.add(beam(V(0, bear + yp(0) + .24, zA), V(0, bear + yp(0) + .24, zB), .3, .22, M.oak));
  for (const x of [-2.3, -1.15, 1.15, 2.3]) layers.rafters.add(beam(V(x, bear + yp(x) + .28, zA), V(x, bear + yp(x) + .28, zB), .2, .2, M.oak));
  for (let z = zA + .12; z <= zB - .05; z += .42) for (const s of [-1, 1]) layers.rafters.add(beam(V(s * (half + .55), yRoof(half + .55) - .17, z), V(s * .05, yRoof(.05) - .17, z), .14, .07, M.oak));
  const xe = half + .6;
  for (const s of [-1, 1]) {
    layers.roof.add(beam(V(s * xe, yRoof(xe) - .07, (zA + zB) / 2), V(s * -.02, yRoof(0) - .07, (zA + zB) / 2), .04, zB - zA + .05, M.soffit));
    layers.roof.add(beam(V(s * xe, yRoof(xe) + .03, (zA + zB) / 2), V(s * -.02, yRoof(0) + .03, (zA + zB) / 2), .07, zB - zA + .12, M.slate));
    for (const z of [zA - .06, zB + .06]) layers.roof.add(beam(V(s * (xe + .04), yRoof(xe + .04) - .03, z), V(0, yRoof(0) + .08, z), .32, .05, M.frame));
    layers.roof.add(box(.12, .22, zB - zA + .2, M.frame, s * (xe + .02), yRoof(xe) - .05, (zA + zB) / 2));
  }
  layers.roof.add(box(.3, .07, zB - zA + .2, M.frame, 0, yRoof(0) + .08, (zA + zB) / 2));

  return {
    group: root, layers,
    legend: [
      {key: 'frame', label: 'Oak posts, plates and knee braces', count: 4},
      {key: 'trusses', label: 'Oak king-post trusses', count: 3},
      {key: 'rafters', label: 'Ridge, purlins and rafters'},
      {key: 'roof', label: 'Boarded soffit and roof'}
    ],
    explode: {roof: V(0, 4.2, 0), rafters: V(0, 2.8, 0), trusses: V(0, 1.4, 0)},
    hideInFrame: ['roof'],
    hideInPlan: ['roof', 'rafters', 'trusses'],
    view: {target: V(0, 2.6, .2), radius: 9, cut: 1.6}
  };
}

export const MODELS = {house: buildHouse, shed: buildShed, hall: buildHall, canopy: buildCanopy};

/* ---------- Site props for the build sequence ---------- */

export function buildTrees(M, spots) {
  const g = new THREE.Group(), r = rng(3);
  spots.forEach(([x, z, s]) => {
    const t = new THREE.Group();
    t.add(box(.28 * s, 2.2 * s, .28 * s, M.trunk, 0, 1.1 * s, 0));
    for (let i = 0; i < 4; i++) {
      const b = shade(new THREE.Mesh(new THREE.IcosahedronGeometry((1.3 + r() * .7) * s, 0), M.foliage));
      b.position.set((r() - .5) * 1.4 * s, (2.6 + r() * 1.6) * s, (r() - .5) * 1.4 * s);
      b.rotation.set(r() * 3, r() * 3, 0);
      t.add(b);
    }
    t.position.set(x, 0, z); g.add(t);
  });
  return g;
}

export function buildScaffold(M, {x0, x1, z0, z1, top}) {
  const g = new THREE.Group();
  const xs = [x0, x1], zs = []; for (let z = z0; z <= z1 + .01; z += 2.1) zs.push(z);
  const lifts = [1.6, 3.2, top];
  xs.forEach(x => zs.forEach(z => g.add(stretch(tube(.035, M.scaffold), V(x, 0, z), V(x, top + .9, z)))));
  xs.forEach(x => lifts.forEach(y => g.add(stretch(tube(.03, M.scaffold), V(x, y, z0), V(x, y, z1)))));
  zs.forEach(z => lifts.forEach(y => g.add(stretch(tube(.03, M.scaffold), V(x0, y, z), V(x1, y, z)))));
  for (let i = 0; i < zs.length - 1; i += 2) g.add(stretch(tube(.025, M.scaffold), V(x1, 0, zs[i]), V(x1, lifts[1], zs[i + 1])));
  lifts.slice(0, 2).forEach(y => g.add(box(Math.abs(x1 - x0) - .1, .05, z1 - z0, M.plank, (x0 + x1) / 2, y + .05, (z0 + z1) / 2)));
  return g;
}

export function buildCrane(M, {boomLen, pivot}) {
  const base = new THREE.Group();
  base.add(box(2.6, .9, 9.5, M.craneAccent, 0, 1.15, 0));
  base.add(box(2.5, 1.5, 1.8, M.crane, 0, 1.65, 4.3));
  for (const z of [-3.4, -2, 2.2, 3.6]) for (const x of [-1.15, 1.15]) {
    const w = shade(new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .5, 20), M.rubber));
    w.rotation.z = Math.PI / 2; w.position.set(x, .55, z); base.add(w);
  }
  for (const z of [-3.8, 3.2]) for (const s of [-1, 1]) {
    base.add(box(2.4, .22, .3, M.craneAccent, s * 2.2, .95, z));
    base.add(box(.5, .9, .5, M.crane, s * 3.3, .5, z));
  }
  const sup = new THREE.Group(); sup.position.y = 1.6; base.add(sup);
  sup.add(shade(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, .3, 24), M.crane)));
  sup.add(box(3.6, 1.1, 2.4, M.craneAccent, -.6, .7, 0));
  sup.add(box(1.4, 1.4, 1.1, M.crane, .9, 1.0, 1.25));
  sup.add(box(1.6, 1.3, 2.6, M.crane, -2.6, .9, 0));
  const boom = new THREE.Group(); boom.position.set(pivot, 1.4, 0); sup.add(boom);
  const bw = .55;
  for (const y of [-bw, bw]) for (const z of [-bw, bw]) boom.add(beam(V(0, y * .8, z * .8), V(boomLen, y * .35, z * .35), .12, .12, M.craneAccent));
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = boomLen * i / n, b = boomLen * (i + 1) / n, s0 = .8 - .45 * i / n, s1 = .8 - .45 * (i + 1) / n;
    for (const z of [-1, 1]) boom.add(beam(V(a, -bw * s0, z * bw * s0), V(b, bw * s1, z * bw * s1), .05, .05, M.craneAccent));
    for (const y of [-1, 1]) boom.add(beam(V(a, y * bw * s0, -bw * s0), V(b, y * bw * s1, bw * s1), .05, .05, M.craneAccent));
  }
  boom.add(box(.7, .7, .7, M.crane, boomLen, 0, 0));
  const tip = new THREE.Object3D(); tip.position.set(boomLen + .1, -.3, 0); boom.add(tip);
  return {group: base, sup, boom, tip};
}

/* ---------- Shared lighting and ground ---------- */

export function setupStage(scene, renderer, {background = '#e4e7e0', fog = [60, 150], shadowSize = 28} = {}) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .42;
  pmrem.dispose();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(background, fog[0], fog[1]);
  const hemi = new THREE.HemisphereLight('#f6f7f3', '#b6ac97', 1.05);
  const sun = new THREE.DirectionalLight('#fff2de', 2.7);
  sun.position.set(-18, 28, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 1, far: 100});
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target);
  return {hemi, sun};
}
