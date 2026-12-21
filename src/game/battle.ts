import { B, BType, N, T, TROOPS, TroopId, defStat, hpOf, maxCount } from './data';

export interface BB { id: number; type: BType; level: number; x: number; y: number; hp: number; maxHp: number; cd: number; gold: number; wood: number }
export interface BT { id: number; kind: TroopId; x: number; y: number; hp: number; maxHp: number; target: number; ang: number; hit: number }
export interface Shot { x1: number; y1: number; x2: number; y2: number; ttl: number; big?: boolean }
export interface Battle {
  buildings: BB[]; troops: BT[]; shots: Shot[];
  time: number; left: Record<TroopId, number>; used: Record<TroopId, number>;
  pct: number; stars: number; gold: number; wood: number; availGold: number; availWood: number;
  over: boolean; started: boolean; seq: number;
}
export interface EnemyBase { name: string; buildings: { type: BType; level: number; x: number; y: number }[]; gold: number; wood: number }

export const BATTLE_TIME = 120;
const isTarget = (t: BType) => B[t].cat !== 'decor' && B[t].cat !== 'obstacle';

// Générateur aléatoire reproductible : une même graine donne toujours la même île.
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const NAMES_A = ['Île', 'Récif', 'Crique', 'Atoll', 'Baie', 'Cap', 'Anse', 'Rocher'];
const NAMES_B = ['du Crâne', 'des Brumes', 'Écarlate', 'du Kraken', 'aux Mouettes', 'Sans-Retour', 'des Sept Vents', 'du Borgne', 'de Corail', 'Maudite', 'du Requin', 'des Naufragés'];
const CHIEFS = ['Barbe-Sel', 'Capitaine Tempête', 'Margot la Rouge', 'Œil-de-Verre', 'Jo le Harpon', 'La Murène', 'Vieux Corail', 'Anne Sabord', 'Tom Grand-Vent', 'Dame Écume'];

export function genBase(seed: number, power: number, chief = false): EnemyBase {
  const r = rng(seed * 7919 + 13);
  const hq = Math.max(1, Math.min(8, Math.round(power * 0.75)));
  const lvl = () => Math.max(1, Math.min(8, hq + (r() < 0.3 ? -1 : 0)));
  const list: BType[] = ['hq'];
  const add = (t: BType, frac = 1) => { const n = Math.round(maxCount(t, hq) * frac); for (let i = 0; i < n; i++) list.push(t); };
  add('cannon'); add('tower'); add('mortar'); add('goldmine', 0.7); add('sawmill', 0.7); add('goldstore'); add('woodstore'); list.push('camp');
  if (power > 1.4) list.push('barracks');
  const used = new Set<string>();
  const out: EnemyBase['buildings'] = [];
  const c = Math.floor(N / 2);
  list.forEach((type, i) => {
    let x = c, y = c, tries = 0;
    const rad = i === 0 ? 0 : Math.min(3, 1 + Math.floor(i / 7));
    do {
      x = c - (i === 0 ? 1 : 0) + Math.round((r() * 2 - 1) * rad) - (i === 0 ? 0 : r() < 0.5 ? 1 : 0);
      y = c - (i === 0 ? 1 : 0) + Math.round((r() * 2 - 1) * rad) - (i === 0 ? 0 : r() < 0.5 ? 1 : 0);
      x = Math.max(2, Math.min(N - 3, x)); y = Math.max(2, Math.min(N - 3, y));
      tries++;
    } while (used.has(`${x},${y}`) && tries < 60);
    if (used.has(`${x},${y}`)) return;
    used.add(`${x},${y}`);
    out.push({ type, level: type === 'barracks' ? Math.min(4, lvl()) : lvl(), x, y });
  });
  // un peu de décor sur les bords
  const deco: BType[] = ['palm', 'rock', 'bush', 'palm', 'flag'];
  deco.forEach(type => {
    const x = Math.floor(r() * N), y = r() < 0.5 ? (r() < 0.5 ? 0 : N - 1) : Math.floor(r() * N);
    const xx = y === 0 || y === N - 1 ? x : r() < 0.5 ? 0 : N - 1;
    if (!used.has(`${xx},${y}`)) { used.add(`${xx},${y}`); out.push({ type, level: 1, x: xx, y }); }
  });
  const loot = Math.round((260 * Math.pow(1.55, power)) / 10) * 10;
  const name = chief ? CHIEFS[Math.floor(r() * CHIEFS.length)] : `${NAMES_A[Math.floor(r() * NAMES_A.length)]} ${NAMES_B[Math.floor(r() * NAMES_B.length)]}`;
  return { name, buildings: out, gold: Math.round(loot * (0.8 + r() * 0.5)), wood: Math.round(loot * (0.8 + r() * 0.5)) };
}

export function newBattle(base: EnemyBase, army: Record<TroopId, number>): Battle {
  const holders = base.buildings.filter(b => ['goldmine', 'sawmill', 'goldstore', 'woodstore'].includes(b.type)).length;
  const hasHq = base.buildings.some(b => b.type === 'hq');
  const buildings: BB[] = base.buildings.map((b, i) => {
    const share = b.type === 'hq' ? (holders ? 0.3 : 1) : ['goldmine', 'sawmill', 'goldstore', 'woodstore'].includes(b.type) ? (hasHq ? 0.7 : 1) / holders : 0;
    const hp = hpOf(b.type, b.level);
    return { id: i, ...b, hp, maxHp: hp, cd: 0, gold: Math.round(base.gold * share), wood: Math.round(base.wood * share) };
  });
  return {
    buildings, troops: [], shots: [], time: BATTLE_TIME, left: { ...army }, used: { mousse: 0, archer: 0, brute: 0, sapeur: 0 },
    pct: 0, stars: 0, gold: 0, wood: 0, availGold: base.gold, availWood: base.wood, over: false, started: false, seq: 1,
  };
}

/** Peut-on poser une troupe ici ? (pas collé aux bâtiments encore debout) */
export const canDeploy = (b: Battle, x: number, y: number) =>
  x >= 0 && y >= 0 && x < N && y < N &&
  !b.buildings.some(k => k.hp > 0 && isTarget(k.type) && Math.abs(k.x - Math.floor(x)) <= 1 && Math.abs(k.y - Math.floor(y)) <= 1);

export function deploy(b: Battle, kind: TroopId, x: number, y: number): boolean {
  if (b.over || b.left[kind] <= 0 || !canDeploy(b, x, y)) return false;
  b.left[kind]--; b.used[kind]++; b.started = true;
  const d = T[kind];
  b.troops.push({ id: b.seq++, kind, x: x + (Math.random() - 0.5) * 0.4, y: y + (Math.random() - 0.5) * 0.4, hp: d.hp, maxHp: d.hp, target: -1, ang: Math.random() * 6.28, hit: 0 });
  return true;
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function pickTarget(b: Battle, t: BT): number {
  let alive = b.buildings.filter(k => k.hp > 0 && isTarget(k.type));
  if (T[t.kind].prefersDefense) {
    const defs = alive.filter(k => B[k.type].cat === 'defense');
    if (defs.length) alive = defs;
  }
  let best = -1, bd = 1e9;
  for (const k of alive) { const d = dist(t.x, t.y, k.x + 0.5, k.y + 0.5); if (d < bd) { bd = d; best = k.id; } }
  return best;
}

function recount(b: Battle) {
  const all = b.buildings.filter(k => isTarget(k.type));
  const dead = all.filter(k => k.hp <= 0).length;
  b.pct = Math.round((dead / Math.max(1, all.length)) * 100);
  const hqDown = all.some(k => k.type === 'hq' && k.hp <= 0);
  b.stars = (b.pct >= 50 ? 1 : 0) + (hqDown ? 1 : 0) + (b.pct >= 100 ? 1 : 0);
}

export function step(b: Battle, dt: number) {
  if (b.over) return;
  b.shots = b.shots.filter(s => (s.ttl -= dt) > 0);
  if (!b.started) return;
  b.time -= dt;

  // Troupes : avancer vers la cible puis frapper
  for (const t of b.troops) {
    if (t.hp <= 0) continue;
    const d = T[t.kind];
    let k = b.buildings[t.target];
    if (!k || k.hp <= 0) { t.target = pickTarget(b, t); k = b.buildings[t.target]; }
    if (!k) continue;
    const cx = k.x + 0.5 + Math.cos(t.ang) * 0.15, cy = k.y + 0.5 + Math.sin(t.ang) * 0.15;
    const dd = dist(t.x, t.y, cx, cy);
    const reach = d.range + 0.62;
    if (dd > reach) {
      const s = Math.min(d.speed * dt, dd - reach + 0.01);
      t.x += ((cx - t.x) / dd) * s; t.y += ((cy - t.y) / dd) * s;
    } else {
      k.hp -= d.dps * dt;
      t.hit += dt;
      if (d.range > 1 && t.hit > 0.6) { t.hit = 0; b.shots.push({ x1: t.x, y1: t.y, x2: k.x + 0.5, y2: k.y + 0.5, ttl: 0.15 }); }
      if (k.hp <= 0) { k.hp = 0; b.gold = Math.min(b.availGold, b.gold + k.gold); b.wood = Math.min(b.availWood, b.wood + k.wood); recount(b); }
    }
  }

  // Défenses : tirer sur la troupe la plus proche à portée
  const live = b.troops.filter(t => t.hp > 0);
  for (const k of b.buildings) {
    if (k.hp <= 0) continue;
    const st = defStat(k.type, k.level);
    if (!st) continue;
    k.cd -= dt;
    let best: BT | null = null, bd = 1e9;
    for (const t of live) {
      const d = dist(t.x, t.y, k.x + 0.5, k.y + 0.5);
      if (d <= st.range && d >= (st.minRange ?? 0) && d < bd && t.hp > 0) { bd = d; best = t; }
    }
    if (!best) continue;
    if (st.reload) {
      if (k.cd > 0) continue;
      k.cd = st.reload;
      for (const t of live) if (dist(t.x, t.y, best.x, best.y) <= (st.splash ?? 0)) t.hp -= st.dps;
      b.shots.push({ x1: k.x + 0.5, y1: k.y + 0.5, x2: best.x, y2: best.y, ttl: 0.35, big: true });
    } else {
      best.hp -= st.dps * dt;
      if (k.cd <= 0) { k.cd = 0.45; b.shots.push({ x1: k.x + 0.5, y1: k.y + 0.5, x2: best.x, y2: best.y, ttl: 0.12 }); }
    }
  }
  b.troops = b.troops.filter(t => t.hp > 0);

  const noneLeft = TROOPS.every(t => b.left[t] <= 0) && b.troops.length === 0;
  if (b.time <= 0 || b.pct >= 100 || noneLeft) { b.time = Math.max(0, b.time); b.over = true; }
}
