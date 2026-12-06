// La scène : astéroïde SVG, étoiles, drones en orbite, éclats, textes flottants, météorites et comètes.
import { CONFIG as C } from '../config.js';
import { $, h } from './dom.js';

const back = $('#fx-back'), front = $('#fx');
const bctx = back.getContext('2d'), fctx = front.getContext('2d');
const scene = $('#scene'), asteroidBtn = $('#asteroid'), eventLayer = $('#event-layer');

let W = 0, H = 0, DPR = 1;
let stars = [], drones = [], particles = [], texts = [];
let eco = false, warpT = -1;
const cracks = [];

// ---------- Hasard reproductible (un astéroïde différent à chaque partie) ----------
function rng(seed) {
  let x = (seed * 2654435761) % 4294967296 || 1;
  return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

// ---------- Astéroïde ----------
function rockPath(r) {
  const pts = [];
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2, rad = 78 + r() * 14;
    pts.push(`${(Math.cos(a) * rad).toFixed(1)},${(Math.sin(a) * rad).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="url(#ast-fill)" stroke="var(--rim)" stroke-width="3"/>`;
}

function shapeSVG(shape, r) {
  const craters = n => Array.from({ length: n }, () => {
    const a = r() * 6.28, d = r() * 50, s = 6 + r() * 12;
    return `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="${s.toFixed(1)}" fill="#0004" stroke="#fff2" stroke-width="1.5"/>`;
  }).join('');
  switch (shape) {
    case 'moon': return `<circle r="84" fill="url(#ast-fill)" stroke="var(--rim)" stroke-width="3"/>${craters(9)}<circle cx="-18" cy="-10" r="30" fill="#0005"/>`;
    case 'ice': return `<polygon points="0,-90 78,-45 78,45 0,90 -78,45 -78,-45" fill="url(#ast-fill)" stroke="var(--rim)" stroke-width="3"/><path d="M0,-90 L0,90 M-78,-45 L78,45 M78,-45 L-78,45" stroke="#fff6" stroke-width="2"/>`;
    case 'lava': return `<circle r="84" fill="#3a0d05" stroke="var(--rim)" stroke-width="3"/><path d="M-60,-30 Q-20,-10 -5,-50 T50,-40 M-50,40 Q0,10 30,50 T70,20 M-10,-5 L20,25" stroke="#ff7b1f" stroke-width="5" fill="none" stroke-linecap="round"/>${craters(4)}`;
    case 'diamond': return `<polygon points="-50,-70 50,-70 88,-20 0,90 -88,-20" fill="url(#ast-fill)" stroke="var(--rim)" stroke-width="3"/><path d="M-88,-20 L88,-20 M-50,-70 L-25,-20 L0,90 L25,-20 L50,-70 M-25,-20 L0,-70 L25,-20" stroke="#0003" stroke-width="2" fill="none"/>`;
    case 'donut': return `<path d="M0,-86 a86,86 0 1,0 0.1,0 Z M0,-30 a30,30 0 1,1 -0.1,0 Z" fill-rule="evenodd" fill="#c98a4b" stroke="var(--rim)" stroke-width="3"/><path d="M0,-78 a78,78 0 1,0 0.1,0 Z M0,-38 a38,38 0 1,1 -0.1,0 Z" fill-rule="evenodd" fill="url(#ast-fill)"/>${['#fff', '#7df', '#ff6', '#6f6', '#f66'].map((c, k) => `<rect x="${-50 + k * 22}" y="${k % 2 ? 45 : -58}" width="12" height="4" rx="2" fill="${c}" transform="rotate(${k * 37})"/>`).join('')}`;
    case 'cube': return `<polygon points="0,-88 78,-44 0,0 -78,-44" fill="url(#ast-fill)"/><polygon points="-78,-44 0,0 0,88 -78,44" fill="url(#ast-fill)" opacity=".75"/><polygon points="78,-44 0,0 0,88 78,44" fill="#0005"/><polygon points="0,-88 78,-44 78,44 0,88 -78,44 -78,-44" fill="none" stroke="var(--rim)" stroke-width="3"/>`;
    case 'wormhole': return `<circle r="86" fill="#0a0018" stroke="#b36bff" stroke-width="3"/>${[70, 54, 38, 22].map((rr, k) => `<circle r="${rr}" fill="none" stroke="hsl(${270 + k * 15},90%,${55 + k * 8}%)" stroke-width="3" stroke-dasharray="${rr} ${rr / 2}" transform="rotate(${k * 40})"/>`).join('')}<circle r="10" fill="#fff"/>`;
    default: return rockPath(r) + craters(6);
  }
}

// Fissures : apparaissent au fil de la progression dans la couche
function crackSVG(r, lava) {
  let out = '';
  for (let k = 0; k < 8; k++) {
    let a = r() * 6.28, d = 70 + r() * 10;
    let x = Math.cos(a) * d, y = Math.sin(a) * d, path = `M${x.toFixed(1)},${y.toFixed(1)}`;
    for (let j = 0; j < 4; j++) {
      a += (r() - 0.5) * 1.2; d -= 12 + r() * 10;
      x = Math.cos(a) * d; y = Math.sin(a) * d;
      path += ` L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    out += `<path class="crack" data-k="${k}" d="${path}" stroke="${lava ? '#ffb347' : '#000a'}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0"/>`;
  }
  return out;
}

// Image fournie, teintée à la couleur de la couche (multiplication, puis éclaircie)
function imageAsteroid(color) {
  return {
    defs: `<filter id="ast-tint" color-interpolation-filters="sRGB"><feFlood flood-color="${color}" result="c"/><feBlend in="c" in2="SourceGraphic" mode="multiply" result="m"/><feComposite in="m" in2="SourceAlpha" operator="in" result="t"/><feComponentTransfer in="t"><feFuncR type="linear" slope="1.4"/><feFuncG type="linear" slope="1.4"/><feFuncB type="linear" slope="1.4"/></feComponentTransfer></filter>`,
    body: `<image href="${C.images.asteroid}" x="-98" y="-98" width="196" height="196" filter="url(#ast-tint)"/>`,
  };
}

export function renderAsteroid({ skin, layerColor, layerColor2, seed }) {
  const r = rng(seed + 7);
  const img = skin?.image
    ? { defs: '', body: `<image href="${skin.image}" x="-98" y="-98" width="196" height="196"/>` }
    : !skin && C.images?.asteroid ? imageAsteroid(layerColor) : null;
  const fill = skin ? skin.fill : layerColor;
  const fill2 = skin ? skin.fill : (layerColor2 || layerColor);
  asteroidBtn.style.setProperty('--rim', skin ? layerColor : '#0006');
  asteroidBtn.innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true">
    <defs>
      <linearGradient id="ast-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fill}"/><stop offset="1" stop-color="${fill2}"/></linearGradient>
      <radialGradient id="ast-shade" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
      ${img ? img.defs : ''}
    </defs>
    ${img ? img.body : shapeSVG(skin?.shape, r)}
    ${crackSVG(r, skin?.shape === 'lava')}
    ${img ? '' : '<circle r="88" fill="url(#ast-shade)" pointer-events="none"/>'}
  </svg>`;
  cracks.length = 0;
  cracks.push(...asteroidBtn.querySelectorAll('.crack'));
}

export function setCracks(progress) {
  cracks.forEach((c, k) => {
    const o = progress > (k + 0.5) / cracks.length ? '1' : '0';
    if (c.getAttribute('opacity') !== o) c.setAttribute('opacity', o);
  });
}

export function bump() {
  asteroidBtn.classList.add('bump');
  setTimeout(() => asteroidBtn.classList.remove('bump'), 80);
}

// ---------- Canvas ----------
function resize() {
  const rect = scene.getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = rect.width; H = rect.height;
  for (const c of [back, front]) { c.width = W * DPR; c.height = H * DPR; }
  bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.6 + 0.3, p: Math.random() * 6.28 }));
}

function center() {
  const a = asteroidBtn.getBoundingClientRect(), s = scene.getBoundingClientRect();
  return { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2, r: a.width / 2 };
}

// Un point coloré par générateur possédé, 30 au maximum, répartis selon le nombre possédé
export function setDrones(gens, droneSkin) {
  const total = gens.reduce((a, b) => a + b, 0);
  const max = eco ? 12 : C.maxDronesShown;
  const counts = gens.map(n => (n > 0 ? Math.max(1, Math.round((n / Math.max(total, 1)) * max)) : 0));
  while (counts.reduce((a, b) => a + b, 0) > max) { const i = counts.indexOf(Math.max(...counts)); counts[i]--; }
  const wanted = [];
  counts.forEach((n, i) => { for (let k = 0; k < n; k++) wanted.push(i); });
  if (wanted.join() === drones.map(d => d.i).join() && drones.skin === droneSkin?.id) return;
  drones = wanted.map((i, k) => ({
    i, a: (k / wanted.length) * 6.28 + Math.random(), sp: 0.25 + Math.random() * 0.5,
    rr: 1.18 + (i / 10) * 0.45 + Math.random() * 0.08, tilt: 0.45 + Math.random() * 0.25,
    color: droneSkin ? droneSkin.colors[k % droneSkin.colors.length] : C.generators[i].color,
  }));
  drones.skin = droneSkin?.id;
}

export function burst(x, y, color, n = 8) {
  const max = C.maxParticles;
  const count = eco ? Math.ceil(n / 3) : n;
  for (let k = 0; k < count && particles.length + texts.length < max; k++) {
    const a = Math.random() * 6.28, v = 80 + Math.random() * 160;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.6 + Math.random() * 0.3, size: 2 + Math.random() * 3, color });
  }
}

export function floatText(x, y, text, color = '#fff') {
  if (particles.length + texts.length >= C.maxParticles) particles.shift();
  texts.push({ x, y, text, life: 0.9, color });
}

export function hyperspace() { warpT = 0; asteroidBtn.classList.remove('warp'); void asteroidBtn.offsetWidth; asteroidBtn.classList.add('warp'); }

export function setEco(on) { eco = on; document.body.classList.toggle('eco', on); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const c = center();
  // fond : étoiles (étirées pendant le saut)
  bctx.clearRect(0, 0, W, H);
  for (const st of stars) {
    if (warpT >= 0) {
      const k = Math.sin(Math.min(1, warpT / 2) * Math.PI) * 6;
      const dx = st.x - c.x, dy = st.y - c.y;
      bctx.strokeStyle = '#cfe8ff'; bctx.lineWidth = st.s;
      bctx.beginPath(); bctx.moveTo(st.x, st.y); bctx.lineTo(st.x + dx * k * 0.3, st.y + dy * k * 0.3); bctx.stroke();
    } else {
      bctx.globalAlpha = eco ? 0.7 : 0.45 + 0.4 * Math.sin(st.p + now / 900);
      bctx.fillStyle = '#fff';
      bctx.fillRect(st.x, st.y, st.s, st.s);
    }
  }
  bctx.globalAlpha = 1;
  if (warpT >= 0 && (warpT += dt) > 2) warpT = -1;

  // devant : drones, éclats, textes
  fctx.clearRect(0, 0, W, H);
  for (const d of drones) {
    d.a += d.sp * dt;
    const x = c.x + Math.cos(d.a) * c.r * d.rr, y = c.y + Math.sin(d.a) * c.r * d.rr * d.tilt;
    if (Math.sin(d.a) < -0.2 && Math.abs(x - c.x) < c.r * 0.8) continue; // caché derrière l'astéroïde
    fctx.fillStyle = d.color;
    fctx.beginPath(); fctx.arc(x, y, 3.5, 0, 6.28); fctx.fill();
  }
  for (let k = particles.length - 1; k >= 0; k--) {
    const p = particles[k];
    p.life -= dt; if (p.life <= 0) { particles.splice(k, 1); continue; }
    p.vy += 400 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    fctx.globalAlpha = Math.min(1, p.life * 2);
    fctx.fillStyle = p.color; fctx.fillRect(p.x, p.y, p.size, p.size);
  }
  fctx.font = '800 18px system-ui, sans-serif'; fctx.textAlign = 'center';
  for (let k = texts.length - 1; k >= 0; k--) {
    const t = texts[k];
    t.life -= dt; if (t.life <= 0) { texts.splice(k, 1); continue; }
    t.y -= 70 * dt;
    fctx.globalAlpha = Math.min(1, t.life * 1.6);
    fctx.fillStyle = '#000a'; fctx.fillText(t.text, t.x + 1, t.y + 1);
    fctx.fillStyle = t.color; fctx.fillText(t.text, t.x, t.y);
  }
  fctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}

// ---------- Météorite et comètes (boutons, pour être touchables) ----------
const METEOR_SVG = `<svg viewBox="-40 -40 80 80" aria-hidden="true"><defs><radialGradient id="mg" cx="35%" cy="35%"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#ffc94a"/><stop offset="1" stop-color="#b3720b"/></radialGradient></defs>
  <path d="M-8,-10 L-40,-34 L-14,4 Z" fill="#ffd96680"/><circle r="20" fill="url(#mg)" stroke="#fff3b0" stroke-width="2"/><circle cx="6" cy="5" r="4" fill="#b3720b88"/><circle cx="-6" cy="8" r="3" fill="#b3720b88"/></svg>`;
const COMET_SVG = `<svg viewBox="-30 -30 60 60" aria-hidden="true"><path d="M-6,-4 L-30,-14 L-8,6 Z" fill="#9be7ff88"/><circle r="10" fill="#dff7ff" stroke="#6fe3ff" stroke-width="3"/></svg>`;

function flyAcross(el, seconds, delay = 0) {
  const fromLeft = Math.random() < 0.5;
  const y0 = H * (0.1 + Math.random() * 0.5), y1 = H * (0.3 + Math.random() * 0.6);
  const x0 = fromLeft ? -70 : W + 10, x1 = fromLeft ? W + 10 : -70;
  el.style.transform = `translate(${x0}px, ${y0}px)`;
  if (!fromLeft) el.firstElementChild.style.transform = 'scaleX(-1)';
  return el.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x1}px, ${y1}px)` }],
    { duration: seconds * 1000, delay: delay * 1000, fill: 'forwards' });
}

function elCenter(el) {
  const r = el.getBoundingClientRect(), s = scene.getBoundingClientRect();
  return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
}

let meteorEl = null;
export function showMeteor(seconds, onCatch) {
  hideMeteor();
  meteorEl = h('button', { class: 'meteor', 'aria-label': 'Météorite dorée : touche-la !', html: C.images?.meteor ? `<img src="${C.images.meteor}" alt="" draggable="false">` : METEOR_SVG });
  meteorEl.addEventListener('pointerdown', e => { e.preventDefault(); const p = elCenter(meteorEl); onCatch(p); });
  eventLayer.append(meteorEl);
  flyAcross(meteorEl, seconds);
}
export function meteorPos() { return meteorEl ? elCenter(meteorEl) : { x: W / 2, y: H / 2 }; }
export function hideMeteor() { meteorEl?.remove(); meteorEl = null; }

let cometEls = [];
export function showSwarm(cfg, onCatch) {
  hideSwarm();
  for (let k = 0; k < cfg.count; k++) {
    const el = h('button', { class: 'comet', 'aria-label': 'Comète', html: C.images?.comet ? `<img src="${C.images.comet}" alt="" draggable="false">` : COMET_SVG });
    el.addEventListener('pointerdown', e => { e.preventDefault(); const p = elCenter(el); el.remove(); onCatch(p); });
    eventLayer.append(el);
    flyAcross(el, cfg.duration * 0.45, (k / cfg.count) * cfg.duration * 0.5);
    cometEls.push(el);
  }
}
export function hideSwarm() { cometEls.forEach(e => e.remove()); cometEls = []; }

export function scenePoint(clientX, clientY) {
  const s = scene.getBoundingClientRect();
  return { x: clientX - s.left, y: clientY - s.top };
}

export function initScene() {
  resize();
  new ResizeObserver(resize).observe(scene);
  requestAnimationFrame(frame);
}
