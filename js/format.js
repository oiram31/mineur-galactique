// Affichage des nombres et des durées, à la française.
import { CONFIG } from './config.js';

// Suffixe pour un groupe de 3 zéros : K, M… Dc, puis aa, ab, ac…
function suffix(group) {
  const list = CONFIG.suffixes;
  if (group < list.length) return list[group];
  const i = group - list.length;
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  return letters[Math.floor(i / 26) % 26] + letters[i % 26];
}

// 3 chiffres significatifs avec virgule : 1,23 K · 12,3 K · 123 K
export function formatNumber(n, notation = 'standard') {
  if (!Number.isFinite(n)) return n > 0 ? '∞' : '0';
  if (n < 0) return '-' + formatNumber(-n, notation);
  if (n < 1000) {
    if (Number.isInteger(n)) return String(n);
    const digits = n >= 100 ? 0 : n >= 10 ? 1 : n >= 1 ? 2 : 2;
    return trim(n.toFixed(digits)).replace('.', ',');
  }
  let exp = Math.floor(Math.log10(n));
  let mant = Number((n / 10 ** exp).toPrecision(3));
  if (mant >= 10) { mant /= 10; exp += 1; } // 9,995 arrondi devient 10,0
  if (notation === 'scientific') return mant.toFixed(2).replace('.', ',') + 'e' + exp;
  const group = Math.floor(exp / 3);
  const value = mant * 10 ** (exp - group * 3);
  const decimals = 2 - (exp - group * 3);
  return value.toFixed(decimals).replace('.', ',') + ' ' + suffix(group);
}

// Profondeur en mètres : « 1 200 m » jusqu'au million, puis notation courte
export function formatDepth(m, notation = 'standard') {
  const v = Math.floor(m);
  return (v < 1e6 ? v.toLocaleString('fr-FR').replace(/\s/g, ' ') : formatNumber(v, notation)) + ' m';
}

function trim(s) {
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

// Durée lisible : « 45 s », « 12 min », « 3 h 12 », « 2 j 5 h »
export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return s + ' s';
  if (s < 3600) {
    const m = Math.floor(s / 60), r = s % 60;
    return r && m < 10 ? `${m} min ${r} s` : `${m} min`;
  }
  if (s < 86400) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
  }
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600);
  return h ? `${d} j ${h} h` : `${d} j`;
}

// Compte à rebours court pour les pastilles : « 0:27 », « 14:05 », « 1:02:00 »
export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return (h ? h + ':' : '') + mm + ':' + String(r).padStart(2, '0');
}
