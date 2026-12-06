// Sauvegarde dans le compte Claude quand le jeu est publié sur claude.ai :
// la partie se retrouve sur tous les appareils. Ailleurs (serveur local), ce module ne fait rien.
const TIMEOUT_MS = 10000;
let ref = null, writing = false, lastSent = '';

function withTimeout(promise) {
  return Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('délai dépassé')), TIMEOUT_MS))]);
}

// Renvoie la sauvegarde distante { json, savedAt }, {} s'il n'y en a pas, ou null si indisponible
export async function initCloud() {
  const use = globalThis.claude?.use;
  if (typeof use !== 'function') return null;
  try {
    const [db, user] = await Promise.all([globalThis.claude.use('db'), globalThis.claude.use('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    ref = db.doc(`data/users/${id}/partie`);
    const snap = await withTimeout(ref.get());
    return snap.exists ? snap.data() : {};
  } catch {
    ref = null;
    return null;
  }
}

export function cloudReady() { return ref !== null; }

// Une écriture à la fois, seulement si la partie a changé
export async function pushCloud(json) {
  if (!ref || writing || json === lastSent) return;
  writing = true;
  try {
    await ref.set({ json, savedAt: Date.now() });
    lastSent = json;
  } catch (e) {
    if (['invalid_argument', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(e?.code)) ref = null;
  } finally {
    writing = false;
  }
}

export async function deleteCloud() {
  if (!ref) return;
  try { await ref.delete(); } catch { /* rien à faire : la partie locale est effacée quand même */ }
}
