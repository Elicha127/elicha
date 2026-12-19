// Fond 3D de la page : un réseau de ~1 500 points relié par des liens, qui change de forme
// au fil du défilement (sphère → hélice → anneau → grille → cristal → vague → sphère).
// WebGL « brut » : aucune bibliothèque, environ 8 Ko, tout le calcul des points se fait sur le GPU.
//
// Sur la sphère de l'accueil : Lomé (en ambre) et les visiteurs en direct (en lavande).

const FOV_F = 1 / Math.tan((45 * Math.PI) / 360); // facteur de perspective (champ de vision 45°)
const CAM = 4; // distance caméra → centre de la scène
const HALF_H = CAM / FOV_F; // demi-hauteur visible (en unités) au centre de la scène
const LOME = [6.13, 1.22]; // [latitude, longitude]

// ── Formes ───────────────────────────────────────────────────────────────

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function latLon(lat, lon, radius = 1) {
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180;
  return [Math.cos(la) * Math.sin(lo) * radius, Math.sin(la) * radius, Math.cos(la) * Math.cos(lo) * radius];
}

const SHAPES = {
  sphere(n) {
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      out.set([Math.cos(th) * r, y, Math.sin(th) * r], i * 3);
    }
    return out;
  },
  helix(n) {
    // double hélice verticale reliée par des barreaux : un « parcours »
    const out = new Float32Array(n * 3);
    const strand = Math.floor(n * 0.38);
    const rungs = n - strand * 2;
    for (let i = 0; i < strand; i++) {
      const t = i / strand;
      const a = t * Math.PI * 9;
      const y = (t - 0.5) * 3.2;
      out.set([Math.cos(a) * 0.55, y, Math.sin(a) * 0.55], i * 3);
      out.set([Math.cos(a + Math.PI) * 0.55, y, Math.sin(a + Math.PI) * 0.55], (strand + i) * 3);
    }
    for (let i = 0; i < rungs; i++) {
      const t = (Math.floor(i / 4) + 0.5) / (rungs / 4);
      const a = t * Math.PI * 9;
      const k = ((i % 4) + 1) / 5 - 0.5;
      out.set([Math.cos(a) * 0.55 * k * 2, (t - 0.5) * 3.2, Math.sin(a) * 0.55 * k * 2], (strand * 2 + i) * 3);
    }
    return out;
  },
  ring(n) {
    // tore aplati : l'anneau du carrousel de projets
    const rand = rng(7);
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = (i / n) * Math.PI * 2 * 3.0 + rand() * 0.2;
      const v = rand() * Math.PI * 2;
      const R = 1.0, r = 0.24 + rand() * 0.04;
      out.set([(R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v) * 0.9, (R + r * Math.cos(v)) * Math.sin(u)], i * 3);
    }
    return out;
  },
  lattice(n) {
    // réseau cubique : une baie de serveurs
    const side = Math.ceil(Math.cbrt(n));
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = i % side, y = Math.floor(i / side) % side, z = Math.floor(i / (side * side));
      out.set([(x / (side - 1) - 0.5) * 1.5, (y / (side - 1) - 0.5) * 1.5, (z / (side - 1) - 0.5) * 1.5], i * 3);
    }
    return out;
  },
  gem(n) {
    // octaèdre : le « badge » des certifications
    const rand = rng(11);
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let a = rand(), b = rand();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      const c = 1 - a - b;
      out.set([(rand() < 0.5 ? -1 : 1) * a * 1.15, (rand() < 0.5 ? -1 : 1) * b * 1.5, (rand() < 0.5 ? -1 : 1) * c * 1.15], i * 3);
    }
    return out;
  },
  wave(n) {
    // nappe ondulée : un réseau étendu
    const side = Math.ceil(Math.sqrt(n));
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const gx = i % side, gz = Math.floor(i / side);
      const x = (gx / (side - 1) - 0.5) * 2.6, z = (gz / (side - 1) - 0.5) * 2.6;
      out.set([x, Math.sin(x * 2.6) * 0.18 + Math.cos(z * 2.2) * 0.16, z], i * 3);
    }
    return out;
  },
  cloud(n) {
    const rand = rng(3);
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 2 + rand() * 2.2, th = rand() * 6.283, ph = Math.acos(2 * rand() - 1);
      out.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    return out;
  },
};

// Une entrée par section de la page (même ordre que SECTION_IDS).
// x, y : centre de la forme en fraction de l'écran · r : rayon en fraction de la hauteur · rx : inclinaison
const STAGES = [
  { shape: 'sphere',  desk: { x: 0.71, y: 0.5, r: 0.42 }, mob: { x: 0.5, y: 0.7, r: 0.3 }, rx: 0.15, ry: 0.22, ryMob: 0.3 },
  { shape: 'helix',   desk: { x: 0.5, y: 0.5, r: 0.3 },  mob: { x: 0.5, y: 0.5, r: 0.22 }, rx: 0 },
  { shape: 'ring',    desk: { x: 0.5, y: 0.46, r: 0.5 }, mob: { x: 0.5, y: 0.4, r: 0.34 }, rx: 0.95 },
  { shape: 'lattice', desk: { x: 0.5, y: 0.5, r: 0.32 }, mob: { x: 0.5, y: 0.5, r: 0.24 }, rx: 0.5 },
  { shape: 'gem',     desk: { x: 0.5, y: 0.5, r: 0.3 },  mob: { x: 0.5, y: 0.5, r: 0.22 }, rx: 0.2 },
  { shape: 'wave',    desk: { x: 0.5, y: 0.55, r: 0.48 },mob: { x: 0.5, y: 0.5, r: 0.36 }, rx: 0.75 },
  { shape: 'sphere',  desk: { x: 0.5, y: 0.5, r: 0.42 }, mob: { x: 0.5, y: 0.45, r: 0.3 }, rx: 0.15 },
];

/** Relie chaque point à ses plus proches voisins (liste de paires d'indices pour gl.LINES). */
function neighbourLinks(pos, n) {
  const pairs = new Set();
  const out = [];
  const best = [[Infinity, -1], [Infinity, -1], [Infinity, -1]];
  for (let i = 0; i < n; i++) {
    best.forEach(b => { b[0] = Infinity; b[1] = -1; });
    const ix = pos[i * 3], iy = pos[i * 3 + 1], iz = pos[i * 3 + 2];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dx = pos[j * 3] - ix, dy = pos[j * 3 + 1] - iy, dz = pos[j * 3 + 2] - iz;
      const d = dx * dx + dy * dy + dz * dz;
      if (d >= best[2][0]) continue;
      best[2][0] = d; best[2][1] = j;
      if (best[2][0] < best[1][0]) { const t = best[1]; best[1] = best[2]; best[2] = t; }
      if (best[1][0] < best[0][0]) { const t = best[0]; best[0] = best[1]; best[1] = t; }
    }
    for (const [, j] of best) {
      if (j < 0) continue;
      const key = i < j ? i * n + j : j * n + i;
      if (!pairs.has(key)) { pairs.add(key); out.push(i, j); }
    }
  }
  return new Uint16Array(out);
}

// ── Shaders ──────────────────────────────────────────────────────────────

const VERT = `
attribute vec3 aA; attribute vec3 aB; attribute float aSeed;
uniform float uMix, uAspect, uPx, uTime, uScale, uSize;
uniform vec3 uOff; uniform vec2 uRot, uPointer;
varying float vDepth, vBig;
void main() {
  vec3 p = mix(aA, aB, uMix) * uScale;
  float cy = cos(uRot.y), sy = sin(uRot.y);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  float cx = cos(uRot.x), sx = sin(uRot.x);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  p += uOff;
  float w = ${CAM.toFixed(1)} - p.z;
  vec2 ndc = vec2(p.x * ${FOV_F.toFixed(4)} / uAspect, p.y * ${FOV_F.toFixed(4)}) / w;
  vec2 d = ndc - uPointer; d.x *= uAspect;
  float dist = length(d);
  ndc += normalize(d + 1e-5) * smoothstep(0.32, 0.0, dist) * 0.07 * vec2(1.0 / uAspect, 1.0);
  gl_Position = vec4(ndc * w, 0.0, w);
  vDepth = clamp(0.5 + (p.z - uOff.z) / (uScale * 2.4), 0.0, 1.0);
  float tw = 0.85 + 0.15 * sin(uTime * 1.8 + aSeed * 40.0);
  vBig = step(0.965, aSeed) * step(uSize, 1.5);
  gl_PointSize = uPx * uSize * (0.7 + aSeed * 0.9) * (1.0 + vBig * 2.6) * tw * (${CAM.toFixed(1)} / w);
}`;

const FRAG_POINT = `
precision mediump float;
uniform vec3 uColor; uniform float uAlpha;
varying float vDepth, vBig;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d);
  a = a * a * (1.0 - vBig * 0.6);
  gl_FragColor = vec4(uColor, a * uAlpha * (0.25 + 0.75 * vDepth));
}`;

const FRAG_LINE = `
precision mediump float;
uniform vec3 uColor; uniform float uAlpha;
varying float vDepth, vBig;
void main() { gl_FragColor = vec4(uColor, uAlpha * (0.25 + 0.75 * vDepth)); }`;

// ── Moteur ───────────────────────────────────────────────────────────────

const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

export function initScene({ canvas, sectionIds, getVisitors, label }) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const N = coarse || (navigator.hardwareConcurrency || 8) <= 4 ? 1100 : 1900;
  let dprCap = coarse ? 1.5 : 1.75;

  function program(frag) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, 'aA');
    gl.bindAttribLocation(p, 1, 'aB');
    gl.bindAttribLocation(p, 2, 'aSeed');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {};
    for (const name of ['uMix', 'uAspect', 'uPx', 'uTime', 'uScale', 'uSize', 'uOff', 'uRot', 'uPointer', 'uColor', 'uAlpha']) u[name] = gl.getUniformLocation(p, name);
    return { p, u };
  }
  const points = program(FRAG_POINT);
  const lines = program(FRAG_LINE);
  if (!points || !lines) return null;

  // Données des formes (toutes avec le même nombre de points : la transition se fait point par point)
  const shapes = {};
  for (const s of new Set([...STAGES.map(s => s.shape), 'cloud'])) shapes[s] = SHAPES[s](N);
  const linkSets = {};
  const linksFor = shape => (linkSets[shape] ||= neighbourLinks(shapes[shape], N));

  const seeds = new Float32Array(N);
  const rand = rng(5);
  for (let i = 0; i < N; i++) seeds[i] = rand();

  const bufA = gl.createBuffer(), bufB = gl.createBuffer(), bufSeed = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferData(gl.ARRAY_BUFFER, N * 12, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferData(gl.ARRAY_BUFFER, N * 12, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufSeed); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

  const indexBuffers = {};
  const indexFor = shape => {
    if (!indexBuffers[shape]) {
      const idx = linksFor(shape);
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      indexBuffers[shape] = { b, count: idx.length };
    }
    return indexBuffers[shape];
  };

  // Marqueurs : Lomé + visiteurs (positions fixes sur la sphère)
  const markerBuf = gl.createBuffer();
  const lomePos = new Float32Array(latLon(LOME[0], LOME[1], 1.0));
  let visitorKey = null;
  let visitorCount = 0;

  function useShapeBuffers() {
    gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSeed); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
  }
  function useMarkerBuffer() {
    gl.bindBuffer(gl.ARRAY_BUFFER, markerBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1); gl.vertexAttrib3f(1, 0, 0, 0);
    gl.disableVertexAttribArray(2); gl.vertexAttrib1f(2, 0.9);
  }

  let pairIndex = -1;
  function loadPair(i) {
    if (i === pairIndex) return;
    pairIndex = i;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes[STAGES[i].shape]);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes[STAGES[i + 1].shape]);
  }

  // Couleurs selon le thème (variable CSS --gl : "r g b" entre 0 et 1)
  let color = [0.8, 0.88, 1], additive = true, lineAlpha = 0.16, pointAlpha = 0.9;
  function readTheme() {
    const light = document.documentElement.dataset.theme === 'light';
    const v = getComputedStyle(document.documentElement).getPropertyValue('--gl').trim().split(/\s+/).map(Number);
    if (v.length === 3 && v.every(Number.isFinite)) color = v;
    additive = !light;
    lineAlpha = light ? 0.55 : 0.62;
    pointAlpha = light ? 0.85 : 0.9;
  }
  readTheme();
  new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Mise en page : position de chaque section, pour savoir quelle forme afficher
  let tops = [], vw = 1, vh = 1, aspect = 1;
  function measure() {
    const dpr = Math.min(devicePixelRatio || 1, dprCap);
    vw = innerWidth; vh = innerHeight; aspect = vw / vh;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    tops = sectionIds.map(id => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + scrollY : 0;
    });
  }
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);
  if (document.fonts?.ready) document.fonts.ready.then(measure);
  new ResizeObserver(measure).observe(document.body);

  function targetStage() {
    const y = scrollY + vh * 0.5;
    let i = 0;
    for (let k = 0; k < tops.length; k++) if (tops[k] <= y) i = k;
    if (i >= STAGES.length - 1) return STAGES.length - 1;
    const t = (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
    return i + smooth(0.55, 1, t); // la forme est tenue pendant la première moitié de la section
  }

  const pointer = { x: -9, y: -9, tx: -9, ty: -9, ax: 0, ay: 0 };
  addEventListener('pointermove', e => {
    pointer.tx = (e.clientX / vw) * 2 - 1;
    pointer.ty = 1 - (e.clientY / vh) * 2;
  }, { passive: true });
  addEventListener('pointerleave', () => { pointer.tx = pointer.ty = -9; });

  // État animé
  let f = 0; // position continue entre les formes (0 → 6)
  let intro = reduced ? 1 : 0;
  const startTime = performance.now();
  let last = startTime, frames = 0, slowFrames = 0, running = true;

  function stageParams(idx) {
    const s = STAGES[idx];
    const g = aspect < 0.85 ? s.mob : s.desk;
    return { x: (g.x - 0.5) * 2 * HALF_H * aspect, y: (0.5 - g.y) * 2 * HALF_H, scale: g.r * 2 * HALF_H, rx: s.rx, ry: (aspect < 0.85 ? s.ryMob : s.ry) || 0 };
  }

  function drawMarkers(mix, alpha, rotX, rotY, off, scale, time) {
    if (alpha <= 0.01) return;
    gl.useProgram(points.p);
    useMarkerBuffer();
    gl.uniform1f(points.u.uMix, 0);

    // visiteurs en direct
    const visitors = getVisitors?.() || [];
    const key = visitors.map(v => v.lat + ',' + v.lon).join('|');
    if (key !== visitorKey) {
      visitorKey = key;
      visitorCount = Math.min(visitors.length, 200);
      const data = new Float32Array(3 * (visitorCount + 1));
      data.set(lomePos, 0);
      visitors.slice(0, visitorCount).forEach((v, i) => data.set(latLon(v.lat, v.lon, 1.0), 3 + i * 3));
      gl.bindBuffer(gl.ARRAY_BUFFER, markerBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    }
    if (visitorCount) {
      gl.uniform3f(points.u.uColor, 0.74, 0.62, 1);
      gl.uniform1f(points.u.uSize, 4.2);
      gl.uniform1f(points.u.uAlpha, alpha);
      gl.drawArrays(gl.POINTS, 1, visitorCount);
    }
    gl.uniform3f(points.u.uColor, 1, 0.69, 0.18);
    gl.uniform1f(points.u.uSize, 9 + Math.sin(time * 2.4) * 2.2);
    gl.uniform1f(points.u.uAlpha, alpha);
    gl.drawArrays(gl.POINTS, 0, 1);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = (now - startTime) / 1000;

    // adaptation : si l'appareil peine, on baisse la résolution du canvas
    if (++frames > 40 && frames < 160 && dt > 0.034 && ++slowFrames > 25 && dprCap > 1) { dprCap = 1; measure(); }

    pointer.x = pointer.tx < -5 ? pointer.x : lerp(pointer.x, pointer.tx, 1 - Math.pow(0.001, dt));
    pointer.y = pointer.ty < -5 ? pointer.y : lerp(pointer.y, pointer.ty, 1 - Math.pow(0.001, dt));
    if (pointer.tx < -5) { pointer.x = -9; pointer.y = -9; }
    pointer.ax = lerp(pointer.ax, pointer.tx < -5 ? 0 : pointer.tx, 1 - Math.pow(0.05, dt));
    pointer.ay = lerp(pointer.ay, pointer.tx < -5 ? 0 : pointer.ty, 1 - Math.pow(0.05, dt));

    f = lerp(f, targetStage(), reduced ? 1 : 1 - Math.pow(0.02, dt));
    if (intro < 1) intro = reduced ? 1 : Math.min(1, (now - startTime) / 2600);

    const i = Math.min(STAGES.length - 2, Math.floor(f));
    const frac = f - i;
    const eased = smooth(0, 1, frac);

    // pendant l'introduction : du nuage aléatoire vers la sphère
    let mix = eased, groupA = i, groupB = i + 1, alphaA = 1 - eased, alphaB = eased;
    if (intro < 1) {
      if (pairIndex !== -2) {
        pairIndex = -2;
        gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes.cloud);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shapes[STAGES[0].shape]);
      }
      mix = 1 - Math.pow(1 - intro, 3);
      groupA = 0; groupB = 0; alphaA = 0; alphaB = mix;
    } else {
      loadPair(i);
    }

    const a = stageParams(intro < 1 ? 0 : i), b = stageParams(intro < 1 ? 0 : i + 1);
    const m = intro < 1 ? 0 : eased;
    const off = [lerp(a.x, b.x, m), lerp(a.y, b.y, m), 0];
    const scale = lerp(a.scale, b.scale, m);
    const sway = reduced ? 0 : Math.sin(time * 0.22) * 0.25;
    const whirl = Math.sin(Math.PI * m) * 1.1 + (intro < 1 ? (1 - intro) * 2.2 : 0);
    const rotY = lerp(a.ry, b.ry, m) + sway * 0.5 + whirl + pointer.ax * 0.35;
    const rotX = lerp(a.rx, b.rx, m) - pointer.ay * 0.22 + Math.sin(time * 0.17) * (reduced ? 0 : 0.05);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);

    const dpr = canvas.width / vw;
    const common = prog => {
      gl.useProgram(prog.p);
      gl.uniform1f(prog.u.uAspect, aspect);
      gl.uniform1f(prog.u.uTime, time);
      gl.uniform1f(prog.u.uScale, scale);
      gl.uniform1f(prog.u.uPx, 6.5 * dpr);
      gl.uniform3fv(prog.u.uOff, off);
      gl.uniform2f(prog.u.uRot, rotX, rotY);
      gl.uniform2f(prog.u.uPointer, pointer.x, pointer.y);
      gl.uniform3fv(prog.u.uColor, color);
      gl.uniform1f(prog.u.uMix, mix);
    };

    // liens
    useShapeBuffers();
    common(lines);
    for (const [g, al] of [[groupA, alphaA], [groupB, alphaB]]) {
      if (al < 0.02) continue;
      const shape = STAGES[intro < 1 ? 0 : g].shape;
      const ib = indexFor(shape);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib.b);
      gl.uniform1f(lines.u.uAlpha, lineAlpha * Math.pow(al, 1.3));
      gl.drawElements(gl.LINES, ib.count, gl.UNSIGNED_SHORT, 0);
    }

    // points
    common(points);
    gl.uniform1f(points.u.uSize, 1);
    gl.uniform1f(points.u.uAlpha, pointAlpha);
    gl.drawArrays(gl.POINTS, 0, N);

    // Lomé et les visiteurs : visibles tant que la forme est une sphère
    const isSphere = k => STAGES[k].shape === 'sphere';
    let markerAlpha = intro < 1 ? 0 : (isSphere(i) ? 1 - eased : 0) + (isSphere(i + 1) ? eased : 0);
    markerAlpha = Math.pow(clamp01(markerAlpha), 2) * clamp01((intro - 0.6) / 0.4 + (intro >= 1 ? 1 : 0));
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    common(points);
    drawMarkers(mix, markerAlpha, rotX, rotY, off, scale, time);

    // Étiquette HTML collée à Lomé : même transformation, calculée côté CPU
    if (label) {
      const [x0, y0, z0] = lomePos;
      const s = scale;
      let x = x0 * s, y = y0 * s, z = z0 * s;
      const cy = Math.cos(rotY), sy = Math.sin(rotY);
      [x, z] = [x * cy + z * sy, -x * sy + z * cy];
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      [y, z] = [y * cx - z * sx, y * sx + z * cx];
      x += off[0]; y += off[1];
      const w = CAM - z;
      const px = (x * FOV_F / aspect / w * 0.5 + 0.5) * vw;
      const py = (0.5 - y * FOV_F / w * 0.5) * vh;
      const facing = clamp01((z - off[2]) / (scale * 0.35) + 0.2);
      label.style.opacity = String(markerAlpha * facing);
      label.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
    }

    if (!reduced || frames < 3 || intro < 1) requestAnimationFrame(frame);
    else running = false;
  }

  // En mouvement réduit : une seule image, redessinée seulement quand on défile
  if (reduced) {
    let queued = false;
    addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(now => { queued = false; running = true; frames = 0; last = now; frame(now); });
    }, { passive: true });
  }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; });
  requestAnimationFrame(frame);

  // Calcule en arrière-plan les liens des formes pas encore affichées
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
  STAGES.forEach((s, k) => idle(() => { linksFor(s.shape); }, { timeout: 2000 + k * 300 }));

  return { measure };
}
