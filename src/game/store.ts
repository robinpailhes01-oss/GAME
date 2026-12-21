import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  B, BType, DAILY, N, ResKind, T, TROOPS, TroopId, campCap, collectorCap, costOf, gemsForRes, gemsForTime,
  hqCap, maxCount, maxLevelFor, prodPerHour, storeCap, timeOf, ICON, RES_NAME, fmtNum,
} from './data';

export interface Building {
  id: string; type: BType; level: number; x: number; y: number;
  upStart?: number; upEnd?: number; // chantier en cours
  last?: number; // dernière récolte (mines, scieries)
}
export interface Stats { upgrades: number; stars: number; goldLooted: number; obstacles: number; wins: number; trained: number }
export interface BattleResult { stars: number; gold: number; wood: number; used: Record<TroopId, number>; campaign?: number; pct: number }

interface State {
  gold: number; wood: number; gems: number; xp: number; trophies: number;
  buildings: Building[];
  army: Record<TroopId, number>;
  queue: TroopId[]; queueStart: number;
  stats: Stats;
  claimed: string[];
  campaign: Record<number, number>;
  daily: { last: string; streak: number };
  starterEnds: number; starterBought: boolean;
  now: number;
  toast: { msg: string; id: number } | null;
  say: (msg: string) => void;
  tick: () => void;
  place: (t: BType, x: number, y: number) => boolean;
  upgrade: (id: string) => boolean;
  finishNow: (id: string) => boolean;
  collect: (id: string) => number;
  collectAll: () => void;
  move: (id: string, x: number, y: number) => boolean;
  removeObstacle: (id: string) => boolean;
  train: (t: TroopId) => boolean;
  untrain: (i: number) => void;
  finishTraining: () => boolean;
  buyPack: (gems: number) => void;
  buyStarter: () => void;
  buyRes: (res: 'gold' | 'wood', frac: number) => boolean;
  claimDaily: () => void;
  claimQuest: (id: string, gems: number) => void;
  spend: (res: ResKind, n: number) => boolean;
  endBattle: (r: BattleResult) => { trophies: number; bonusGems: number };
  reset: () => void;
}

// Sauvegarde tolérante : si le téléphone ou le navigateur refuse l'écriture, le jeu continue quand même.
const safeStorage = {
  getItem: async (k: string) => { try { return await AsyncStorage.getItem(k); } catch { return null; } },
  setItem: async (k: string, v: string) => { try { await AsyncStorage.setItem(k, v); } catch {} },
  removeItem: async (k: string) => { try { await AsyncStorage.removeItem(k); } catch {} },
};
const uid = () => Math.random().toString(36).slice(2, 10);
export const today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

// ---- Calculs dérivés (fonctions pures) ----
type S = Pick<State, 'buildings' | 'army' | 'queue' | 'gold' | 'wood' | 'gems'>;
export const hqLevel = (s: Pick<State, 'buildings'>) => Math.max(1, s.buildings.find(b => b.type === 'hq')?.level ?? 1);
export const capOf = (s: Pick<State, 'buildings'>, res: 'gold' | 'wood') => {
  const st = res === 'gold' ? 'goldstore' : 'woodstore';
  return hqCap(hqLevel(s)) + s.buildings.filter(b => b.type === st && b.level > 0).reduce((a, b) => a + storeCap(b.level), 0);
};
export const buildersTotal = (s: Pick<State, 'buildings'>) => s.buildings.filter(b => b.type === 'builder').length;
export const buildersBusy = (s: Pick<State, 'buildings'>) => s.buildings.filter(b => b.upEnd).length;
export const armyCap = (s: Pick<State, 'buildings'>) => s.buildings.filter(b => b.type === 'camp' && b.level > 0).reduce((a, b) => a + campCap(b.level), 0);
export const armySize = (s: Pick<State, 'army'>) => TROOPS.reduce((a, t) => a + s.army[t] * T[t].housing, 0);
export const queueSize = (s: Pick<State, 'queue'>) => s.queue.reduce((a, t) => a + T[t].housing, 0);
export const barracksLevel = (s: Pick<State, 'buildings'>) => s.buildings.find(b => b.type === 'barracks')?.level ?? 0;
export const countOf = (s: Pick<State, 'buildings'>, t: BType) => s.buildings.filter(b => b.type === t).length;
export const stored = (b: Building, now: number) => {
  if ((b.type !== 'goldmine' && b.type !== 'sawmill') || b.level < 1 || b.upEnd) return 0;
  return Math.min(collectorCap(b.level), Math.floor(((now - (b.last ?? now)) / 3600000) * prodPerHour(b.level)));
};
export const freeTile = (s: Pick<State, 'buildings'>, x: number, y: number, except?: string) =>
  x >= 0 && y >= 0 && x < N && y < N && !s.buildings.some(b => b.x === x && b.y === y && b.id !== except);
export const playerLevel = (xp: number) => Math.floor(Math.sqrt(xp / 12)) + 1;
export const xpForLevel = (lvl: number) => 12 * (lvl - 1) * (lvl - 1);

function initial(): Pick<State, 'gold' | 'wood' | 'gems' | 'xp' | 'trophies' | 'buildings' | 'army' | 'queue' | 'queueStart' | 'stats' | 'claimed' | 'campaign' | 'daily' | 'starterEnds' | 'starterBought'> {
  const now = Date.now();
  const mk = (type: BType, x: number, y: number, level = 1): Building => ({ id: uid(), type, level, x, y, last: now });
  const buildings = [mk('hq', 4, 4), mk('goldmine', 2, 4), mk('sawmill', 6, 4), mk('camp', 4, 6), mk('builder', 1, 1), mk('builder', 2, 1)];
  const obstacles: BType[] = ['rock', 'bush', 'rock', 'bush', 'bush', 'rock', 'bush', 'rock', 'bush'];
  const spots = [[8, 1], [7, 8], [0, 6], [9, 5], [5, 0], [1, 8], [8, 6], [3, 9], [6, 1]];
  obstacles.forEach((t, i) => buildings.push(mk(t, spots[i][0], spots[i][1])));
  return {
    gold: 750, wood: 750, gems: 250, xp: 0, trophies: 0, buildings,
    army: { mousse: 0, archer: 0, brute: 0, sapeur: 0 }, queue: [], queueStart: now,
    stats: { upgrades: 0, stars: 0, goldLooted: 0, obstacles: 0, wins: 0, trained: 0 },
    claimed: [], campaign: {}, daily: { last: '', streak: 0 },
    starterEnds: now + 48 * 3600 * 1000, starterBought: false,
  };
}

export const useGame = create<State>()(
  persist(
    (set, get) => {
      const lack = (res: ResKind, n: number) => get().say(`Il te manque ${fmtNum(n - get()[res])} ${ICON[res]} ${RES_NAME[res]}`);
      const pay = (res: ResKind, n: number) => {
        if (get()[res] < n) { lack(res, n); return false; }
        set({ [res]: get()[res] - n } as any);
        return true;
      };
      const gain = (res: ResKind, n: number) => {
        const s = get();
        const v = res === 'gems' ? s.gems + n : Math.min(capOf(s, res), s[res] + n);
        const got = v - s[res];
        set({ [res]: v } as any);
        return got;
      };
      return {
        ...initial(),
        now: Date.now(),
        toast: null,
        say: msg => set({ toast: { msg, id: Date.now() + Math.random() } }),
        spend: pay,

        // Appelé chaque seconde : termine les chantiers et l'entraînement, même après une absence.
        tick: () => {
          const now = Date.now();
          const s = get();
          let { buildings, xp, army, queue, queueStart, stats } = s;
          let changed = false;
          if (buildings.some(b => b.upEnd && b.upEnd <= now)) {
            buildings = buildings.map(b => {
              if (!b.upEnd || b.upEnd > now) return b;
              changed = true;
              xp += 4 + (b.level + 1) * 3;
              stats = { ...stats, upgrades: stats.upgrades + 1 };
              return { ...b, level: b.level + 1, upEnd: undefined, upStart: undefined, last: b.upEnd };
            });
          }
          if (queue.length) {
            const cap = armyCap({ buildings });
            army = { ...army }; queue = [...queue];
            while (queue.length && now >= queueStart + T[queue[0]].time * 1000) {
              if (armySize({ army }) + T[queue[0]].housing > cap) { queueStart = now; break; }
              queueStart += T[queue[0]].time * 1000;
              army[queue.shift()!]++;
              changed = true;
            }
          }
          set(changed ? { now, buildings, xp, army, queue, queueStart, stats } : { now });
        },

        place: (t, x, y) => {
          const s = get();
          const def = B[t];
          if (!freeTile(s, x, y)) { s.say('Cette case est déjà prise'); return false; }
          if (countOf(s, t) >= maxCount(t, hqLevel(s))) { s.say('Améliore ton Phare pour en construire plus'); return false; }
          const dur = timeOf(t, 1);
          if (dur > 0 && buildersBusy(s) >= buildersTotal(s)) { s.say('Tous tes ouvriers sont occupés'); return false; }
          const cost = t === 'builder' ? costOf(t, countOf(s, t) - 1) : costOf(t, 1);
          if (!pay(def.res, cost)) return false;
          const now = Date.now();
          const b: Building = dur > 0
            ? { id: uid(), type: t, level: 0, x, y, upStart: now, upEnd: now + dur * 1000 }
            : { id: uid(), type: t, level: 1, x, y, last: now };
          set({ buildings: [...get().buildings, b] });
          return true;
        },

        upgrade: id => {
          const s = get();
          const b = s.buildings.find(x => x.id === id);
          if (!b || b.upEnd) return false;
          const hq = hqLevel(s);
          if (b.level >= maxLevelFor(b.type, hq)) { s.say(b.type === 'hq' ? 'Niveau maximum atteint' : 'Améliore ton Phare d\'abord'); return false; }
          if (buildersBusy(s) >= buildersTotal(s)) { s.say('Tous tes ouvriers sont occupés'); return false; }
          get().collect(id);
          if (!pay(B[b.type].res, costOf(b.type, b.level + 1))) return false;
          const now = Date.now();
          set({ buildings: get().buildings.map(x => x.id === id ? { ...x, upStart: now, upEnd: now + timeOf(b.type, b.level + 1) * 1000 } : x) });
          return true;
        },

        finishNow: id => {
          const s = get();
          const b = s.buildings.find(x => x.id === id);
          if (!b?.upEnd) return false;
          if (!pay('gems', gemsForTime((b.upEnd - Date.now()) / 1000))) return false;
          set({ buildings: get().buildings.map(x => x.id === id ? { ...x, upEnd: Date.now() - 1 } : x) });
          get().tick();
          return true;
        },

        collect: id => {
          const s = get();
          const b = s.buildings.find(x => x.id === id);
          if (!b) return 0;
          const now = Date.now();
          const n = stored(b, now);
          if (n <= 0) return 0;
          const res = b.type === 'goldmine' ? 'gold' : 'wood';
          const got = gain(res, n);
          if (got <= 0) { s.say(`Ton stock ${RES_NAME[res]} est plein : construis ou améliore un entrepôt`); return 0; }
          // ce qui ne rentre pas reste dans le bâtiment
          const leftMs = ((n - got) / prodPerHour(b.level)) * 3600000;
          set({ buildings: get().buildings.map(x => x.id === id ? { ...x, last: now - leftMs } : x) });
          return got;
        },
        collectAll: () => get().buildings.forEach(b => { if (stored(b, Date.now()) > 0) get().collect(b.id); }),

        move: (id, x, y) => {
          const s = get();
          if (!freeTile(s, x, y, id)) { s.say('Cette case est déjà prise'); return false; }
          set({ buildings: s.buildings.map(b => b.id === id ? { ...b, x, y } : b) });
          return true;
        },

        removeObstacle: id => {
          const s = get();
          const b = s.buildings.find(x => x.id === id);
          if (!b || B[b.type].cat !== 'obstacle') return false;
          if (!pay(B[b.type].res, costOf(b.type, 1))) return false;
          const found = 1 + Math.floor(Math.random() * 3);
          set({ buildings: get().buildings.filter(x => x.id !== id), gems: get().gems + found, xp: get().xp + 3, stats: { ...get().stats, obstacles: get().stats.obstacles + 1 } });
          get().say(`Tu as trouvé ${found} 💎 dessous !`);
          return true;
        },

        train: t => {
          const s = get();
          if (barracksLevel(s) < T[t].unlock) { s.say(`Caserne niveau ${T[t].unlock} nécessaire`); return false; }
          if (armySize(s) + queueSize(s) + T[t].housing > armyCap(s)) { s.say('Campement plein : agrandis-le pour une plus grosse armée'); return false; }
          if (!pay('gold', T[t].cost)) return false;
          set({ queue: [...get().queue, t], queueStart: get().queue.length ? get().queueStart : Date.now(), stats: { ...get().stats, trained: get().stats.trained + 1 } });
          return true;
        },
        untrain: i => {
          const s = get();
          const t = s.queue[i];
          if (!t) return;
          gain('gold', T[t].cost);
          set({ queue: s.queue.filter((_, k) => k !== i), queueStart: i === 0 ? Date.now() : s.queueStart });
        },
        finishTraining: () => {
          const s = get();
          if (!s.queue.length) return false;
          const left = s.queue.reduce((a, t) => a + T[t].time, 0) - (Date.now() - s.queueStart) / 1000;
          if (!pay('gems', gemsForTime(left))) return false;
          const army = { ...s.army };
          s.queue.forEach(t => army[t]++);
          set({ army, queue: [] });
          return true;
        },

        buyPack: gems => { set({ gems: get().gems + gems }); get().say(`+${fmtNum(gems)} 💎 ajoutées (mode démo, aucun paiement)`); },
        buyStarter: () => {
          set({ gems: get().gems + 600, starterBought: true });
          gain('gold', 5000); gain('wood', 5000);
          get().say('Pack de départ reçu (mode démo, aucun paiement)');
        },
        buyRes: (res, frac) => {
          const s = get();
          const cap = capOf(s, res);
          const n = Math.min(cap - s[res], Math.round(cap * frac));
          if (n <= 0) { s.say('Ton stock est déjà plein'); return false; }
          if (!pay('gems', gemsForRes(n))) return false;
          gain(res, n);
          return true;
        },

        claimDaily: () => {
          const s = get();
          const t = today();
          if (s.daily.last === t) return;
          const cont = s.daily.last === today(Date.now() - 86400000);
          const streak = cont ? (s.daily.streak % 7) + 1 : 1;
          const r = DAILY[streak - 1];
          set({ daily: { last: t, streak } });
          gain(r.res, r.n);
          get().say(`Cadeau du jour ${streak} : +${fmtNum(r.n)} ${ICON[r.res]}`);
        },
        claimQuest: (id, gems) => {
          if (get().claimed.includes(id)) return;
          set({ claimed: [...get().claimed, id], gems: get().gems + gems });
          get().say(`Récompense : +${gems} 💎`);
        },

        endBattle: r => {
          const s = get();
          const army = { ...s.army };
          TROOPS.forEach(t => { army[t] = Math.max(0, army[t] - (r.used[t] || 0)); });
          const delta = r.campaign != null ? 0 : r.stars > 0 ? 6 + r.stars * 6 : -8;
          let bonusGems = 0;
          const campaign = { ...s.campaign };
          if (r.campaign != null) {
            const prev = campaign[r.campaign] || 0;
            if (r.stars > prev) { bonusGems = (r.stars - prev) * 2; campaign[r.campaign] = r.stars; }
          }
          set({
            army, campaign, trophies: Math.max(0, s.trophies + delta), gems: s.gems + bonusGems, xp: s.xp + r.stars * 4,
            stats: { ...s.stats, stars: s.stats.stars + r.stars, goldLooted: s.stats.goldLooted + r.gold, wins: s.stats.wins + (r.stars > 0 ? 1 : 0) },
          });
          gain('gold', r.gold); gain('wood', r.wood);
          return { trophies: delta, bonusGems };
        },

        reset: () => set({ ...initial(), now: Date.now() }),
      };
    },
    {
      name: 'arkipel-save-v1',
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ toast, now, ...rest }) => Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as any,
    },
  ),
);

// ---- Objectifs : la petite carotte toujours visible ----
export interface Quest { id: string; title: string; cur: number; goal: number; gems: number; done: boolean }
const TIERS: { key: string; title: (g: number) => string; goals: number[]; gems: number[]; val: (s: State) => number }[] = [
  { key: 'build', title: g => `Termine ${g} chantiers`, goals: [3, 10, 30, 75, 150], gems: [5, 10, 20, 50, 100], val: s => s.stats.upgrades },
  { key: 'hq', title: g => `Phare au niveau ${g}`, goals: [2, 3, 4, 6, 8], gems: [10, 15, 25, 60, 150], val: s => hqLevel(s) },
  { key: 'stars', title: g => `Gagne ${g} étoiles au combat`, goals: [3, 15, 40, 100, 250], gems: [5, 15, 30, 60, 120], val: s => s.stats.stars },
  { key: 'loot', title: g => `Pille ${fmtNum(g)} 🪙`, goals: [2000, 20000, 200000, 1000000], gems: [5, 20, 50, 150], val: s => s.stats.goldLooted },
  { key: 'clean', title: g => `Retire ${g} obstacles`, goals: [3, 6, 9], gems: [5, 10, 20], val: s => s.stats.obstacles },
  { key: 'cup', title: g => `Atteins ${g} 🏆`, goals: [50, 200, 500, 1000], gems: [10, 25, 60, 150], val: s => s.trophies },
  { key: 'army', title: g => `Forme ${g} soldats`, goals: [10, 50, 200, 600], gems: [5, 10, 25, 60], val: s => s.stats.trained },
];
export const quests = (s: State): Quest[] =>
  TIERS.map(q => {
    let i = q.goals.findIndex((_, k) => !s.claimed.includes(`${q.key}${k}`));
    const finished = i < 0;
    if (finished) i = q.goals.length - 1;
    const cur = q.val(s);
    return { id: `${q.key}${i}`, title: q.title(q.goals[i]), cur: Math.min(cur, q.goals[i]), goal: q.goals[i], gems: q.gems[i], done: finished };
  });

/** Le prochain petit pas conseillé au joueur. */
export const nextGoal = (s: State): string => {
  const has = (t: BType) => s.buildings.some(b => b.type === t);
  const hq = hqLevel(s);
  if (!has('cannon')) return 'Construis un Canon pour défendre ton île';
  if (!has('barracks')) return 'Construis une Caserne';
  if (armySize(s) + queueSize(s) < 10 && !s.stats.wins) return 'Forme 10 Moussaillons dans la Caserne';
  if (!s.stats.wins) return 'Lance ta première attaque ⚔️';
  if (!has('goldstore')) return 'Construis un Coffre-fort pour stocker plus d\'or';
  if (!has('woodstore')) return 'Construis un Hangar à bois';
  if (hq < 8) return `Améliore ton Phare au niveau ${hq + 1}`;
  return 'Grimpe au classement 🏆';
};
