import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { B, BType, ICON, N, campCap, collectorCap, costOf, defStat, fmtNum, fmtTime, gemsForTime, hpOf, maxLevelFor, prodPerHour, storeCap, timeOf } from '../game/data';
import { Building, armyCap, armySize, buildersBusy, buildersTotal, capOf, hqLevel, nextGoal, playerLevel, quests, stored, today, useGame, xpForLevel } from '../game/store';
import { EnemyBase } from '../game/battle';
import { IsoMap, MapItem } from './IsoMap';
import { AttackModal, BuildModal, DailyModal, GemShop, QuestModal, TrainModal } from './Modals';
import { Bar, Btn, C, Txt, buzz, s } from './theme';

type Mode = null | { place: BType } | { move: string };
type ModalId = null | 'build' | 'gems' | 'train' | 'attack' | 'quests' | 'daily';

function infoLines(b: Building): string[] {
  const l = Math.max(1, b.level), nx = b.level + 1, more = b.level < B[b.type].maxLevel && b.level > 0;
  const arrow = (a: string | number, n: string | number) => (more ? `${a} → ${n}` : `${a}`);
  switch (b.type) {
    case 'goldmine': case 'sawmill': return [`Production : ${arrow(fmtNum(prodPerHour(l)), fmtNum(prodPerHour(nx)))} / heure`, `Réserve max : ${arrow(fmtNum(collectorCap(l)), fmtNum(collectorCap(nx)))}`];
    case 'goldstore': case 'woodstore': return [`Capacité : ${arrow(fmtNum(storeCap(l)), fmtNum(storeCap(nx)))}`];
    case 'camp': return [`Places : ${arrow(campCap(l), campCap(nx))}`];
    case 'cannon': case 'tower': case 'mortar': { const a = defStat(b.type, l)!, n = defStat(b.type, nx)!; return [`Dégâts : ${arrow(Math.round(a.dps), Math.round(n.dps))}${a.reload ? ' par tir' : ' / s'}`, `Portée : ${a.range} cases · Solidité : ${arrow(hpOf(b.type, l), hpOf(b.type, nx))}`]; }
    case 'hq': return [`Solidité : ${arrow(hpOf('hq', l), hpOf('hq', nx))}`, more ? 'Niveau suivant : nouveaux bâtiments et niveaux débloqués' : 'Niveau maximum'];
    case 'barracks': return [more ? `Niveau ${nx} : débloque une nouvelle unité` : 'Toutes les unités sont débloquées'];
    default: return [];
  }
}

export function Home({ onFight }: { onFight: (base: EnemyBase, campaign?: number) => void }) {
  const g = useGame();
  const ins = useSafeAreaInsets();
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [modal, setModal] = useState<ModalId>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { if (g.daily.last !== today()) setModal('daily'); }, []);
  useEffect(() => {
    if (!g.toast || Date.now() - g.toast.id > 2000) return;
    setToast(g.toast.msg);
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [g.toast]);

  const hq = hqLevel(g);
  const selB = g.buildings.find(b => b.id === sel) || null;
  const items: MapItem[] = useMemo(() => g.buildings.map(b => {
    const n = stored(b, g.now);
    return { ...b, bubble: n >= Math.max(20, collectorCap(Math.max(1, b.level)) * 0.04) ? (b.type === 'goldmine' ? '🪙' : '🪵') : undefined };
  }), [g.buildings, Math.floor(g.now / 5000)]);
  const marks = useMemo(() => {
    if (!mode) return undefined;
    const out = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (!g.buildings.some(b => b.x === x && b.y === y)) out.push({ x, y, color: '#ffffff44' });
    return out;
  }, [mode, g.buildings]);

  const onTap = (tx: number, ty: number, _fx: number, _fy: number, hit?: MapItem) => {
    if (mode && 'place' in mode) {
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) return;
      if (g.place(mode.place, tx, ty)) { buzz(); setMode(null); }
      return;
    }
    if (mode && 'move' in mode) {
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) return;
      if (g.move(mode.move, tx, ty)) { buzz(); setMode(null); }
      return;
    }
    if (!hit) { setSel(null); return; }
    buzz();
    const got = g.collect(hit.id);
    if (got > 0) { g.say(`+${fmtNum(got)} ${hit.type === 'goldmine' ? '🪙' : '🪵'}`); setSel(null); return; }
    setSel(hit.id);
  };

  const lvl = playerLevel(g.xp);
  const qReady = quests(g).filter(q => !q.done && q.cur >= q.goal).length;
  const free = buildersTotal(g) - buildersBusy(g);
  const Res = ({ res }: { res: 'gold' | 'wood' }) => (
    <View style={[s.pill, { minWidth: 104 }]}>
      <Text style={{ fontSize: 14 }}>{ICON[res]} </Text>
      <View style={{ flex: 1 }}>
        <Text style={s.pillT}>{fmtNum(g[res])}</Text>
        <Bar value={g[res] / capOf(g, res)} color={res === 'gold' ? C.gold : '#c98d4b'} height={4} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <IsoMap items={items} now={g.now} selectedId={sel} marks={marks} onTap={onTap} />

      {/* Barre du haut */}
      <View pointerEvents="box-none" style={[st.top, { paddingTop: ins.top + 6 }]}>
        <View style={{ gap: 5 }}>
          <View style={s.pill}>
            <View style={st.lvl}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>{lvl}</Text></View>
            <View style={{ width: 62, marginLeft: 6 }}>
              <Text style={[s.pillT, { fontSize: 11 }]}>Chef</Text>
              <Bar value={(g.xp - xpForLevel(lvl)) / (xpForLevel(lvl + 1) - xpForLevel(lvl))} color={C.blue} height={4} />
            </View>
          </View>
          <View style={s.pill}><Text style={s.pillT}>🏆 {g.trophies}</Text></View>
          <View style={s.pill}><Text style={s.pillT}>🔨 {free}/{buildersTotal(g)}</Text></View>
        </View>
        <View style={{ gap: 5, alignItems: 'flex-end' }}>
          <Res res="gold" /><Res res="wood" />
          <Pressable onPress={() => setModal('gems')} style={[s.pill, { minWidth: 104 }]} accessibilityRole="button" accessibilityLabel="Boutique de gemmes">
            <Text style={[s.pillT, { flex: 1 }]}>💎 {fmtNum(g.gems)}</Text>
            <View style={st.plus}><Text style={{ color: '#fff', fontWeight: '900', lineHeight: 16 }}>+</Text></View>
          </Pressable>
        </View>
      </View>

      {/* Conseil du moment */}
      {!mode && !selB && <View pointerEvents="none" style={[st.goal, { top: ins.top + 112 }]}><Text style={st.goalT}>🎯 {nextGoal(g)}</Text></View>}
      {!!toast && <View pointerEvents="none" style={[st.toast, { top: ins.top + 150 }]}><Text style={st.toastT}>{toast}</Text></View>}

      {/* Bas d'écran */}
      <View pointerEvents="box-none" style={[st.bottom, { paddingBottom: ins.bottom + 10 }]}>
        {mode ? (
          <View style={[s.panel, { gap: 8 }]}>
            <Txt style={{ textAlign: 'center' }}>{'place' in mode ? `Touche une case libre pour poser : ${B[mode.place].name}` : 'Touche une case libre pour déplacer le bâtiment'}</Txt>
            <Btn color={C.grey} label="Annuler" onPress={() => setMode(null)} />
          </View>
        ) : selB ? (
          <BuildingPanel b={selB} hq={hq} onClose={() => setSel(null)} onMove={() => { setMode({ move: selB.id }); setSel(null); }} onTrain={() => setModal('train')} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Btn color={C.coral} label="⚔️ Attaquer" sub={`${armySize(g)}/${armyCap(g)} troupes`} style={{ flex: 1.2, minHeight: 58 }} onPress={() => setModal('attack')} />
            <View style={{ gap: 6 }}>
              <Btn small color={C.gem} label={`🎯${qReady ? ` (${qReady})` : ''}`} onPress={() => setModal('quests')} />
              <Btn small color={C.gold} label={g.daily.last === today() ? '🎁' : '🎁 !'} onPress={() => setModal('daily')} />
            </View>
            <Btn color={C.green} label="🔨 Construire" sub={`Phare niv. ${hq}`} style={{ flex: 1.2, minHeight: 58 }} onPress={() => setModal('build')} />
          </View>
        )}
      </View>

      {modal === 'build' && <BuildModal onClose={() => setModal(null)} onPick={t => { setModal(null); setSel(null); setMode({ place: t }); }} />}
      {modal === 'gems' && <GemShop onClose={() => setModal(null)} />}
      {modal === 'train' && <TrainModal onClose={() => setModal(null)} />}
      {modal === 'quests' && <QuestModal onClose={() => setModal(null)} />}
      {modal === 'daily' && <DailyModal onClose={() => setModal(null)} />}
      {modal === 'attack' && <AttackModal onClose={() => setModal(null)} onFight={(b, c) => { setModal(null); onFight(b, c); }} />}
    </View>
  );
}

function BuildingPanel({ b, hq, onClose, onMove, onTrain }: { b: Building; hq: number; onClose: () => void; onMove: () => void; onTrain: () => void }) {
  const g = useGame();
  const d = B[b.type];
  const obstacle = d.cat === 'obstacle', decor = d.cat === 'decor';
  const left = b.upEnd ? (b.upEnd - g.now) / 1000 : 0;
  const canUp = !b.upEnd && !obstacle && !decor && b.type !== 'builder' && b.level < maxLevelFor(b.type, hq);
  const capped = !b.upEnd && !obstacle && !decor && b.type !== 'builder' && b.level < d.maxLevel && b.level >= maxLevelFor(b.type, hq);
  return (
    <View style={[s.panel, { gap: 6 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={s.h1}>{d.name}{!obstacle && !decor && b.type !== 'builder' ? `  ·  niv. ${b.level}` : ''}</Text>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer"><Text style={{ fontSize: 20, fontWeight: '900', color: C.ink }}>✕</Text></Pressable>
      </View>
      <Txt style={{ fontWeight: '500', fontSize: 13 }}>{d.desc}</Txt>
      {b.level > 0 && infoLines(b).map((t, i) => <Txt key={i} style={{ fontSize: 13 }}>{t}</Txt>)}
      {b.upEnd ? (
        <>
          <Txt>🔨 Travaux en cours : encore {fmtTime(left)}</Txt>
          <Bar value={1 - left / ((b.upEnd - (b.upStart ?? g.now)) / 1000)} color={C.gold} />
          <Btn color={C.gem} label={`Terminer tout de suite — ${gemsForTime(left)} 💎`} onPress={() => g.finishNow(b.id)} />
        </>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          {obstacle
            ? <Btn style={{ flex: 1 }} color={C.coral} label="Retirer" sub={`${ICON[d.res]} ${costOf(b.type, 1)}`} onPress={() => { if (g.removeObstacle(b.id)) onClose(); }} />
            : <Btn style={{ flex: 1 }} color={C.blue} label="Déplacer" onPress={onMove} />}
          {b.type === 'barracks' && b.level > 0 && <Btn style={{ flex: 1 }} color={C.coral} label="Former" onPress={onTrain} />}
          {canUp && <Btn style={{ flex: 1.4 }} label={`Améliorer  ${ICON[d.res]} ${fmtNum(costOf(b.type, b.level + 1))}`} sub={`⏱ ${fmtTime(timeOf(b.type, b.level + 1))}`} onPress={() => g.upgrade(b.id)} />}
        </View>
      )}
      {capped && <Txt style={{ color: C.coral, fontSize: 12 }}>🔒 Améliore ton Phare pour aller plus loin</Txt>}
    </View>
  );
}

const st = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 10, flexDirection: 'row', justifyContent: 'space-between' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10 },
  lvl: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.blue, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  plus: { width: 20, height: 20, borderRadius: 6, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  goal: { position: 'absolute', alignSelf: 'center', backgroundColor: '#fffbe9f2', borderRadius: 14, borderWidth: 2, borderColor: C.ink, paddingHorizontal: 12, paddingVertical: 5, maxWidth: '92%' },
  goalT: { fontWeight: '800', color: C.ink, fontSize: 13, textAlign: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: '#1d2433ee', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, maxWidth: '90%' },
  toastT: { color: '#fff', fontWeight: '800', textAlign: 'center' },
});
