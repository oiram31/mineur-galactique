// Les 95 succès : définitions construites depuis config.js, vérification pure de l'état.
import { CONFIG as C } from './config.js';
import { formatNumber } from './format.js';
import { emit } from './game.js';

const A = C.achievements;

function family(key, thresholds, names, desc, value) {
  return thresholds.map((t, k) => ({ id: `${key}-${k}`, name: names[k], desc: desc(t), test: s => value(s) >= t }));
}

export const ACHIEVEMENTS = [
  ...family('ore', A.ore.thresholds, A.ore.names, t => `Extraire ${formatNumber(t)} de minerai à vie`, s => s.oreLife),
  ...family('taps', A.taps.thresholds, A.taps.names, t => `Taper ${formatNumber(t)} fois`, s => s.stats.taps),
  ...C.generators.flatMap((g, i) => family(`gen${i}`, A.gens.thresholds, A.gens.names[i], t => `Posséder ${t} × ${g.name}`, s => s.gens[i])),
  ...A.layers.names.map((name, k) => ({ id: `layer-${k}`, name, desc: `Atteindre la couche ${k + 2} : ${C.layers[k + 1].name}`, test: s => s.stats.maxLayer >= k + 1 })),
  ...family('jumps', A.jumps.thresholds, A.jumps.names, t => `Faire ${t} saut${t > 1 ? 's' : ''} hyperespace`, s => s.stats.jumps),
  ...family('meteors', A.meteors.thresholds, A.meteors.names, t => `Toucher ${t} météorite${t > 1 ? 's' : ''} dorée${t > 1 ? 's' : ''}`, s => s.stats.meteors),
  ...family('swarms', A.swarms.thresholds, A.swarms.names, t => `Attraper ${t} essaim${t > 1 ? 's' : ''} de comètes complet${t > 1 ? 's' : ''}`, s => s.stats.swarms),
  ...family('techs', A.techs.thresholds, A.techs.names, t => `Acheter ${t} technologie${t > 1 ? 's' : ''}`, s => s.stats.techs),
  ...family('drill', A.drill.thresholds, A.drill.names, t => `Foreuse au niveau ${t}`, s => s.drill),
  ...family('daily', A.daily.thresholds, A.daily.names, t => `Prendre ${t} récompenses quotidiennes`, s => s.stats.dailyClaims),
  ...family('missions', A.missions.thresholds, A.missions.names, t => `Terminer ${t} missions quotidiennes`, s => s.stats.missionsDone),
  ...family('galaxies', A.galaxies.thresholds, A.galaxies.names, t => `Terminer ${t} galaxie${t > 1 ? 's' : ''}`, s => s.stats.galaxies),
  ...A.secrets.map(x => ({
    id: `secret-${x.id}`, name: x.name, desc: x.desc, secret: true,
    test: x.id === 'collection' ? s => C.skins.asteroid.every(k => s.cosmetics.owned.includes(k.id)) : () => false,
  })),
];

export function unlock(s, id) {
  if (s.achievements[id]) return false;
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (!a) return false;
  s.achievements[id] = Date.now();
  const gems = a.secret ? A.secretReward : A.reward;
  s.gems += gems;
  s.stats.gemsEarned += gems;
  emit('achievement', a);
  return true;
}

// Vérifie tous les succès ; renvoie ceux qui viennent d'être débloqués
export function checkAchievements(s) {
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!s.achievements[a.id] && a.test(s) && unlock(s, a.id)) fresh.push(a);
  return fresh;
}
