// Petits outils DOM partagés par l'interface.
export const $ = sel => document.querySelector(sel);

// Crée un élément : h('button', { class: 'btn', onclick }, 'texte', enfant…)
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

// Ne touche au DOM que si le texte change
export function setText(el, text) {
  if (el && el.textContent !== text) el.textContent = text;
}
export function setDisabled(el, disabled) {
  if (el && el.disabled !== disabled) el.disabled = disabled;
}
export function setStyle(el, prop, value) {
  if (el && el.style[prop] !== value) el.style[prop] = value;
}
export function toggleClass(el, cls, on) {
  if (el && el.classList.contains(cls) !== on) el.classList.toggle(cls, on);
}

// ---------- Fenêtres ----------
// openModal({ title, body: [noeuds], actions: [{ label, class, onclick, keepOpen }], dismiss: true })
export function openModal({ title, body = [], actions = [{ label: 'OK' }], dismiss = true }) {
  const root = $('#modal-root');
  const close = () => back.remove();
  const box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    title ? h('h3', {}, title) : null,
    ...body.map(b => (typeof b === 'string' ? h('p', {}, b) : b)),
    h('div', { class: 'actions' }, actions.map(a => h('button', {
      class: 'btn wide ' + (a.class || ''),
      onclick: () => { if (!a.keepOpen) close(); a.onclick?.(close); },
    }, a.label))));
  const back = h('div', { class: 'modal-back', onclick: e => { if (dismiss && e.target === back) close(); } }, box);
  root.append(back);
  box.querySelector('button')?.focus({ preventScroll: true });
  return close;
}

export function modalOpen() { return $('#modal-root').children.length > 0; }

// ---------- Bannière (succès, nouvelle couche) : 3 secondes ----------
// Une seule à la fois ; en cas d'avalanche, la file défile plus vite.
const bannerQueue = [];
let bannerBusy = false;
export function banner(html, seconds = 3) {
  bannerQueue.push({ html, seconds });
  if (!bannerBusy) nextBanner();
}
function nextBanner() {
  const item = bannerQueue.shift();
  if (!item) { bannerBusy = false; return; }
  bannerBusy = true;
  const el = h('div', { class: 'banner', role: 'status', html: item.html });
  $('#banner-root').append(el);
  const secs = bannerQueue.length > 2 ? 1 : item.seconds;
  setTimeout(() => { el.remove(); nextBanner(); }, secs * 1000);
}

export function vibrate(enabled, ms = 10) {
  if (enabled && navigator.vibrate) navigator.vibrate(ms);
}
