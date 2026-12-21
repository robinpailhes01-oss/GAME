// Toutes les règles du jeu (coûts, temps, puissance) sont ici : c'est le fichier à modifier pour équilibrer.
export const N = 10; // taille de l'île (cases)

export type ResKind = 'gold' | 'wood' | 'gems';
export type BType =
  | 'hq' | 'goldmine' | 'sawmill' | 'goldstore' | 'woodstore'
  | 'barracks' | 'camp' | 'cannon' | 'tower' | 'mortar' | 'builder'
  | 'palm' | 'fire' | 'flag' | 'statue' | 'rock' | 'bush';
export type Cat = 'resource' | 'army' | 'defense' | 'decor' | 'obstacle';
export type TroopId = 'mousse' | 'archer' | 'brute' | 'sapeur';

export interface BDef {
  name: string;
  desc: string;
  cat: Cat;
  res: ResKind;
  baseCost: number;
  growth: number;
  timeMul: number;
  maxLevel: number;
  hp: number;
  counts: number[]; // nombre max selon le niveau du Phare (index 0 = Phare niv. 1)
}

// Durée des travaux selon le niveau visé (en secondes) : rapide au début, puis ça s'allonge.
export const TIMES = [8, 45, 240, 900, 3600, 3 * 3600, 8 * 3600, 16 * 3600];
export const HQ_MAX = 8;
const all = (n: number) => Array(HQ_MAX).fill(n);

export const B: Record<BType, BDef> = {
  hq: { name: 'Phare', desc: "Le cœur de ton île. L'améliorer débloque de nouveaux bâtiments.", cat: 'resource', res: 'gold', baseCost: 300, growth: 2.4, timeMul: 2, maxLevel: HQ_MAX, hp: 900, counts: all(1) },
  goldmine: { name: "Mine d'or", desc: "Produit de l'or en continu, même quand tu ne joues pas.", cat: 'resource', res: 'wood', baseCost: 120, growth: 2.1, timeMul: 1, maxLevel: 8, hp: 300, counts: [1, 2, 3, 3, 4, 4, 5, 5] },
  sawmill: { name: 'Scierie', desc: 'Produit du bois en continu, même quand tu ne joues pas.', cat: 'resource', res: 'gold', baseCost: 120, growth: 2.1, timeMul: 1, maxLevel: 8, hp: 300, counts: [1, 2, 3, 3, 4, 4, 5, 5] },
  goldstore: { name: 'Coffre-fort', desc: "Augmente la quantité d'or que tu peux garder.", cat: 'resource', res: 'wood', baseCost: 250, growth: 2.1, timeMul: 1, maxLevel: 8, hp: 380, counts: [1, 1, 2, 2, 2, 3, 3, 3] },
  woodstore: { name: 'Hangar à bois', desc: 'Augmente la quantité de bois que tu peux garder.', cat: 'resource', res: 'gold', baseCost: 250, growth: 2.1, timeMul: 1, maxLevel: 8, hp: 380, counts: [1, 1, 2, 2, 2, 3, 3, 3] },
  barracks: { name: 'Caserne', desc: 'Forme tes troupes. Chaque niveau débloque une nouvelle unité.', cat: 'army', res: 'wood', baseCost: 200, growth: 2.3, timeMul: 1.2, maxLevel: 4, hp: 350, counts: all(1) },
  camp: { name: 'Campement', desc: 'Loge tes troupes. Plus il est grand, plus ton armée est grosse.', cat: 'army', res: 'wood', baseCost: 250, growth: 2.2, timeMul: 1.2, maxLevel: 8, hp: 320, counts: [1, 1, 2, 2, 3, 3, 3, 4] },
  cannon: { name: 'Canon', desc: 'Défense solide à courte portée.', cat: 'defense', res: 'gold', baseCost: 200, growth: 2.1, timeMul: 1, maxLevel: 8, hp: 420, counts: [1, 2, 2, 3, 3, 4, 4, 5] },
  tower: { name: 'Tour de guet', desc: 'Tire de loin sur les assaillants.', cat: 'defense', res: 'gold', baseCost: 450, growth: 2.1, timeMul: 1.2, maxLevel: 8, hp: 380, counts: [0, 1, 1, 2, 2, 3, 3, 4] },
  mortar: { name: 'Bombarde', desc: 'Lance des boulets qui touchent plusieurs ennemis à la fois.', cat: 'defense', res: 'gold', baseCost: 2000, growth: 2.0, timeMul: 1.5, maxLevel: 8, hp: 400, counts: [0, 0, 1, 1, 1, 2, 2, 2] },
  builder: { name: "Cabane d'ouvrier", desc: 'Un ouvrier de plus = un chantier de plus en même temps.', cat: 'army', res: 'gems', baseCost: 250, growth: 2, timeMul: 0, maxLevel: 1, hp: 250, counts: all(5) },
  palm: { name: 'Palmier', desc: 'Un peu de verdure.', cat: 'decor', res: 'gold', baseCost: 200, growth: 1, timeMul: 0, maxLevel: 1, hp: 1, counts: all(12) },
  fire: { name: 'Feu de camp', desc: 'Pour les veillées.', cat: 'decor', res: 'wood', baseCost: 300, growth: 1, timeMul: 0, maxLevel: 1, hp: 1, counts: all(6) },
  flag: { name: 'Étendard', desc: 'Montre tes couleurs.', cat: 'decor', res: 'gold', baseCost: 1000, growth: 1, timeMul: 0, maxLevel: 1, hp: 1, counts: all(6) },
  statue: { name: 'Statue dorée', desc: 'Le décor des grands chefs.', cat: 'decor', res: 'gems', baseCost: 50, growth: 1, timeMul: 0, maxLevel: 1, hp: 1, counts: all(4) },
  rock: { name: 'Rocher', desc: 'Gêne la construction. Le retirer peut cacher des gemmes.', cat: 'obstacle', res: 'gold', baseCost: 100, growth: 1, timeMul: 0, maxLevel: 1, hp: 1, counts: all(99) },
  bush: { name: 'Buisson', desc: 'Gêne la construction. Le retirer peut cacher des gemmes.', cat: 'obstacle', res: 'wood', baseCost: 60, growth: 1, timeMul: 0, maxLevel: 1, hp: 1, counts: all(99) },
};

export const BUILD_ORDER: BType[] = ['goldmine', 'sawmill', 'goldstore', 'woodstore', 'barracks', 'camp', 'builder', 'cannon', 'tower', 'mortar', 'palm', 'fire', 'flag', 'statue'];

const nice = (v: number) => {
  if (v < 100) return Math.round(v);
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
};
/** Coût pour ATTEINDRE ce niveau (niveau 1 = construction). */
export const costOf = (t: BType, level: number) => nice(B[t].baseCost * Math.pow(B[t].growth, level - 1));
/** Durée des travaux pour atteindre ce niveau, en secondes. */
export const timeOf = (t: BType, level: number) => Math.round(TIMES[Math.min(level, TIMES.length) - 1] * B[t].timeMul);
export const hpOf = (t: BType, level: number) => Math.round(B[t].hp * Math.pow(1.25, Math.max(level, 1) - 1));
export const maxCount = (t: BType, hq: number) => B[t].counts[Math.max(1, Math.min(hq, HQ_MAX)) - 1];
export const maxLevelFor = (t: BType, hq: number) => (t === 'hq' ? HQ_MAX : Math.min(B[t].maxLevel, hq));

export const prodPerHour = (level: number) => Math.round(900 * Math.pow(1.45, level - 1));
export const collectorCap = (level: number) => prodPerHour(level) * 3;
export const storeCap = (level: number) => nice(1500 * Math.pow(1.9, level - 1));
export const hqCap = (level: number) => 1500 * level;
export const campCap = (level: number) => 15 + 5 * level;

export interface DefStat { range: number; dps: number; splash?: number; reload?: number; minRange?: number }
export const defStat = (t: BType, level: number): DefStat | null => {
  const k = Math.pow(1.22, level - 1);
  if (t === 'cannon') return { range: 3.5, dps: 11 * k };
  if (t === 'tower') return { range: 4.8, dps: 8 * k };
  if (t === 'mortar') return { range: 5.5, minRange: 1.5, dps: 24 * k, splash: 1.3, reload: 2.5 };
  return null;
};

export interface TDef { name: string; desc: string; housing: number; cost: number; time: number; hp: number; dps: number; speed: number; range: number; unlock: number; color: string; prefersDefense?: boolean }
export const T: Record<TroopId, TDef> = {
  mousse: { name: 'Moussaillon', desc: 'Pas cher, rapide, fonce au corps à corps.', housing: 1, cost: 25, time: 4, hp: 48, dps: 9, speed: 2, range: 0.2, unlock: 1, color: '#e8553d' },
  archer: { name: 'Arbalétrière', desc: 'Fragile mais tire à distance.', housing: 1, cost: 50, time: 6, hp: 24, dps: 8, speed: 1.9, range: 2.6, unlock: 2, color: '#3d9be8' },
  brute: { name: 'Colosse', desc: 'Très résistant. Vise les défenses en premier.', housing: 5, cost: 250, time: 25, hp: 340, dps: 14, speed: 1.2, range: 0.2, unlock: 3, color: '#8a5cf0', prefersDefense: true },
  sapeur: { name: 'Artificier', desc: 'Fait très mal aux bâtiments, mais meurt vite.', housing: 2, cost: 120, time: 12, hp: 30, dps: 42, speed: 2.6, range: 0.2, unlock: 4, color: '#f0a81e' },
};
export const TROOPS: TroopId[] = ['mousse', 'archer', 'brute', 'sapeur'];

// Gemmes nécessaires pour sauter une attente / acheter une ressource manquante.
const lerp = (v: number, a: number, b: number, ga: number, gb: number) => Math.round(ga + ((v - a) / (b - a)) * (gb - ga));
export const gemsForTime = (sec: number) => {
  if (sec <= 0) return 0;
  if (sec <= 60) return 1;
  if (sec <= 3600) return lerp(sec, 60, 3600, 1, 20);
  if (sec <= 86400) return lerp(sec, 3600, 86400, 20, 260);
  return lerp(sec, 86400, 7 * 86400, 260, 1000);
};
export const gemsForRes = (a: number) => {
  if (a <= 0) return 0;
  if (a <= 100) return 1;
  if (a <= 1000) return lerp(a, 100, 1000, 1, 5);
  if (a <= 10000) return lerp(a, 1000, 10000, 5, 25);
  if (a <= 100000) return lerp(a, 10000, 100000, 25, 125);
  return lerp(a, 100000, 1000000, 125, 600);
};

// Boutique de gemmes. PRIX INDICATIFS : à valider par Robin avant toute vraie mise en vente.
export const GEM_PACKS = [
  { id: 'p1', name: 'Poignée de gemmes', gems: 80, price: '0,99 €' },
  { id: 'p2', name: 'Bourse de gemmes', gems: 500, price: '4,99 €', tag: 'Populaire' },
  { id: 'p3', name: 'Sac de gemmes', gems: 1200, price: '9,99 €' },
  { id: 'p4', name: 'Caisse de gemmes', gems: 2500, price: '19,99 €' },
  { id: 'p5', name: 'Coffre de gemmes', gems: 6500, price: '49,99 €', tag: 'Meilleur prix' },
  { id: 'p6', name: 'Trésor de gemmes', gems: 14000, price: '99,99 €' },
];

export const DAILY = [
  { res: 'gold' as ResKind, n: 500 }, { res: 'wood' as ResKind, n: 500 }, { res: 'gems' as ResKind, n: 5 },
  { res: 'gold' as ResKind, n: 2500 }, { res: 'wood' as ResKind, n: 2500 }, { res: 'gems' as ResKind, n: 15 },
  { res: 'gems' as ResKind, n: 50 },
];

export const ICON: Record<ResKind, string> = { gold: '🪙', wood: '🪵', gems: '💎' };
export const RES_NAME: Record<ResKind, string> = { gold: "d'or", wood: 'de bois', gems: 'de gemmes' };

export const fmtTime = (sec: number) => {
  sec = Math.max(0, Math.ceil(sec));
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (d) return `${d} j ${h} h`;
  if (h) return `${h} h ${String(m).padStart(2, '0')}`;
  if (m) return `${m} min ${String(s).padStart(2, '0')}`;
  return `${s} s`;
};
export const fmtNum = (n: number) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
