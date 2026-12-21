import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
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

function Gloss() {
  return (
    <View pointerEvents="none" style={st.gloss}>
      <View style={st.glossBand} />
      <View style={st.glossEdge} />
    </View>
  );
}

function Ribbon({ text, top }: { text: string; top: number }) {
  return (
    <View pointerEvents="none" style={[st.goal, { top }]}>
      <Svg width="100%" height="100%" viewBox="0 0 340 58" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff4d6" />
            <Stop offset="0.48" stopColor="#fce9bf" />
            <Stop offset="1" stopColor="#deb47b" />
          </LinearGradient>
          <LinearGradient id="tail" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#e9c48f" />
            <Stop offset="0.5" stopColor="#fff1c7" />
            <Stop offset="1" stopColor="#b77e45" />
          </LinearGradient>
        </Defs>
        <Path d="M27 21 L2 24 L12 39 L3 55 Q20 50 39 54 L45 44 Z" fill="url(#tail)" stroke="#81532f" strokeWidth={1.5} />
        <Path d="M313 21 L338 24 L328 39 L337 55 Q320 50 301 54 L295 44 Z" fill="url(#tail)" stroke="#81532f" strokeWidth={1.5} />
        <Path d="M23 41 Q20 56 40 52 L48 42 Z M317 41 Q320 56 300 52 L292 42 Z" fill="#a16c3d" stroke="#76502b" strokeWidth={1.4} />
        <Path d="M21 12 Q25 4 40 6 L54 5 L58 7 Q169 0 282 7 L287 5 L302 6 Q315 5 319 12 L315 44 Q309 40 298 41 Q170 36 42 41 Q31 40 25 44 Z" fill="#66401f55" transform="translate(0 3)" />
        <Path d="M21 12 Q25 4 40 6 L54 5 L58 7 Q169 0 282 7 L287 5 L302 6 Q315 5 319 12 L315 44 Q309 40 298 41 Q170 36 42 41 Q31 40 25 44 Z" fill="url(#paper)" stroke="#926039" strokeWidth={1.5} />
        <Path d="M25 13 Q28 8 41 9 Q170 4 299 9 Q312 8 315 13" fill="none" stroke="#fff9e2" strokeWidth={2} />
        <Path d="M26 16 L29 38 M314 16 L311 38" fill="none" stroke="#b8875266" strokeWidth={2} />
      </Svg>
      <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.76} style={st.goalT}>🎯 {text}</Text>
    </View>
  );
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
    <View style={[s.pill, st.resource]}>
      <Gloss />
      <Bar
        value={g[res] / capOf(g, res)}
        color={res === 'gold' ? C.gold : '#bc7744'}
        height={23}
        style={st.resourceBar}
      />
      <Text style={st.resourceIcon}>{ICON[res]}</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[s.pillT, st.amount]}>{fmtNum(g[res])}</Text>
    </View>
  );

  return (
    <View style={st.root}>
      <IsoMap items={items} now={g.now} selectedId={sel} marks={marks} onTap={onTap} />

      <View pointerEvents="box-none" style={[st.top, { paddingTop: ins.top + 10 }]}>
        <View pointerEvents="box-none" style={st.leftHud}>
          <View style={[s.pill, st.profile]}>
            <Gloss />
            <View style={st.lvl}>
              <View style={st.lvlInner}>
                <View style={st.lvlLight} />
                <Text adjustsFontSizeToFit numberOfLines={1} style={[s.pillT, st.levelT]}>{lvl}</Text>
              </View>
            </View>
            <View style={st.profileBody}>
              <Bar value={(g.xp - xpForLevel(lvl)) / (xpForLevel(lvl + 1) - xpForLevel(lvl))} color="#42cef5" height={10} />
              <Text style={[s.pillT, st.chef]}>Chef</Text>
            </View>
          </View>
          <View style={[s.pill, st.stat]}>
            <Gloss />
            <Text style={st.statIcon}>🏆</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[s.pillT, st.statT]}>{g.trophies}</Text>
          </View>
          <View style={[s.pill, st.stat, { minWidth: 80 }]}>
            <Gloss />
            <Text style={st.statIcon}>🔨</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[s.pillT, st.statT]}>{free}/{buildersTotal(g)}</Text>
          </View>
        </View>
        <View pointerEvents="box-none" style={st.rightHud}>
          <Res res="gold" />
          <Res res="wood" />
          <Pressable
            onPress={() => setModal('gems')}
            style={({ pressed }) => [st.gemTarget, pressed && { transform: [{ translateY: 2 }] }]}
            accessibilityRole="button"
            accessibilityLabel="Boutique de gemmes">
            <View style={[s.pill, st.resource, st.gemPill]}>
              <Gloss />
              <View style={st.gemFill} />
              <Text style={st.resourceIcon}>💎</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[s.pillT, st.amount]}>{fmtNum(g.gems)}</Text>
              <View style={st.plus}>
                <View style={st.plusLight} />
                <Text style={[s.pillT, st.plusT]}>+</Text>
              </View>
            </View>
          </Pressable>
        </View>
      </View>

      {!mode && !selB && <Ribbon text={nextGoal(g)} top={ins.top + 145} />}
      {!!toast && (
        <View pointerEvents="none" style={[s.pill, st.toast, { top: ins.top + 203 }]}>
          <Gloss />
          <Text style={[s.pillT, st.toastT]}>{toast}</Text>
        </View>
      )}

      <View pointerEvents="box-none" style={[st.bottom, { paddingBottom: ins.bottom + 14 }]}>
        {mode ? (
          <View style={[s.panel, { gap: 10 }]}>
            <Txt style={{ textAlign: 'center' }}>{'place' in mode ? `Touche une case libre pour poser : ${B[mode.place].name}` : 'Touche une case libre pour déplacer le bâtiment'}</Txt>
            <Btn color={C.grey} label="Annuler" onPress={() => setMode(null)} />
          </View>
        ) : selB ? (
          <BuildingPanel b={selB} hq={hq} onClose={() => setSel(null)} onMove={() => { setMode({ move: selB.id }); setSel(null); }} onTrain={() => setModal('train')} />
        ) : (
          <View pointerEvents="box-none" style={st.actions}>
            <Btn big icon="⚔️" color={C.coral} label="Attaquer" sub={`${armySize(g)}/${armyCap(g)} troupes`} style={st.mainAction} onPress={() => setModal('attack')} />
            <View style={st.shortcuts}>
              <View>
                <Btn small round color={C.gem} label={`🎯${qReady ? ` (${qReady})` : ''}`} style={st.shortcut} onPress={() => setModal('quests')} />
                {qReady > 0 && <View pointerEvents="none" style={st.dot} />}
              </View>
              <Btn small round color={C.gold} label={g.daily.last === today() ? '🎁' : '🎁 !'} style={st.shortcut} onPress={() => setModal('daily')} />
            </View>
            <Btn big icon="🔨" color={C.green} label="Construire" sub={`Phare niv. ${hq}`} style={st.mainAction} onPress={() => setModal('build')} />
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

function BuildingPanel({ b, hq, onClose, onMove, onTrain }: {
  b: Building;
  hq: number;
  onClose: () => void;
  onMove: () => void;
  onTrain: () => void;
}) {
  const g = useGame();
  const d = B[b.type];
  const obstacle = d.cat === 'obstacle', decor = d.cat === 'decor';
  const left = b.upEnd ? (b.upEnd - g.now) / 1000 : 0;
  const canUp = !b.upEnd && !obstacle && !decor && b.type !== 'builder' && b.level < maxLevelFor(b.type, hq);
  const capped = !b.upEnd && !obstacle && !decor && b.type !== 'builder' && b.level < d.maxLevel && b.level >= maxLevelFor(b.type, hq);
  return (
    <View style={[s.panel, st.buildingPanel]}>
      <View style={st.panelHeader}>
        <Text style={[s.h1, { flex: 1 }]}>{d.name}{!obstacle && !decor && b.type !== 'builder' ? `  ·  niv. ${b.level}` : ''}</Text>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer" style={({ pressed }) => [st.close, pressed && { transform: [{ translateY: 2 }] }]}>
          <View style={st.closeLight} />
          <Text style={[s.btnT, { fontSize: 22 }]}>✕</Text>
        </Pressable>
      </View>
      <Txt style={{ fontWeight: '500', fontSize: 13, color: '#654e37' }}>{d.desc}</Txt>
      {b.level > 0 && infoLines(b).map((t, i) => <Txt key={i} style={{ fontSize: 13 }}>{t}</Txt>)}
      {b.upEnd ? (
        <>
          <Txt>🔨 Travaux en cours : encore {fmtTime(left)}</Txt>
          <Bar value={1 - left / ((b.upEnd - (b.upStart ?? g.now)) / 1000)} color={C.gold} />
          <Btn color={C.gem} label={`Terminer tout de suite — ${gemsForTime(left)} 💎`} onPress={() => g.finishNow(b.id)} />
        </>
      ) : (
        <View style={st.panelActions}>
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
  root: {
    flex: 1,
    backgroundColor: C.sea,
    overflow: 'hidden',
  },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingHorizontal: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  leftHud: {
    width: '42%',
    maxWidth: 155,
    gap: 10,
    alignItems: 'flex-start',
    paddingLeft: 6,
  },
  rightHud: {
    width: '41%',
    maxWidth: 158,
    gap: 10,
    paddingTop: 3,
    alignItems: 'flex-end',
  },
  gloss: {
    ...StyleSheet.absoluteFill,
    borderRadius: 9,
    overflow: 'hidden',
  },
  glossBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '52%',
    backgroundColor: '#91c7ed30',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  glossEdge: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1.5,
    borderTopWidth: 2,
    borderColor: '#6b9ac055',
    borderTopColor: '#a9d4ee88',
    borderRadius: 9,
  },
  profile: {
    width: '100%',
    minHeight: 43,
    paddingLeft: 39,
    paddingRight: 6,
    paddingVertical: 3,
    backgroundColor: '#345a7d',
  },
  profileBody: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  chef: {
    fontSize: 14,
    lineHeight: 17,
  },
  lvl: {
    position: 'absolute',
    left: -10,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#245785',
    borderWidth: 2,
    borderColor: '#15314b',
    borderTopColor: '#79dcfc',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0a1c30',
    shadowOpacity: 0.45,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 2,
    elevation: 5,
  },
  lvlInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2b98d3',
    borderWidth: 2,
    borderColor: '#1c486e',
    borderTopColor: '#c4f1ff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lvlLight: {
    position: 'absolute',
    top: 0,
    width: '100%',
    height: '52%',
    backgroundColor: '#ffffff32',
    borderRadius: 14,
  },
  levelT: {
    fontSize: 21,
    letterSpacing: -0.9,
    maxWidth: '95%',
  },
  stat: {
    minWidth: 92,
    maxWidth: '100%',
    height: 32,
    paddingLeft: 34,
    paddingRight: 10,
    paddingVertical: 0,
    marginLeft: 3,
  },
  statIcon: {
    position: 'absolute',
    left: -8,
    fontSize: 29,
    lineHeight: 36,
  },
  statT: {
    flexShrink: 1,
    fontSize: 16,
  },
  resource: {
    width: '100%',
    height: 34,
    paddingVertical: 0,
    paddingLeft: 25,
    paddingRight: 8,
  },
  resourceBar: {
    position: 'absolute',
    left: 6,
    right: 4,
    top: 3,
    borderRadius: 6,
    backgroundColor: '#17334f',
  },
  resourceIcon: {
    position: 'absolute',
    left: -11,
    fontSize: 30,
    lineHeight: 38,
    textShadowColor: '#322310aa',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
  amount: {
    flex: 1,
    textAlign: 'right',
    fontSize: 16,
    letterSpacing: -0.45,
  },
  gemTarget: {
    minHeight: 44,
    width: '91%',
    justifyContent: 'center',
    marginTop: -5,
  },
  gemPill: {
    paddingRight: 3,
    gap: 5,
  },
  gemFill: {
    position: 'absolute',
    left: 4,
    top: 3,
    bottom: 3,
    width: '38%',
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#74349e',
    borderTopColor: '#e3a2ff',
    backgroundColor: '#ab50d6',
  },
  plus: {
    width: 24,
    height: 25,
    borderRadius: 7,
    backgroundColor: '#58b838',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: '#294d25',
    borderTopColor: '#b9ed71',
    overflow: 'hidden',
  },
  plusLight: {
    position: 'absolute',
    top: 0,
    width: '100%',
    height: '48%',
    backgroundColor: '#ffffff38',
  },
  plusT: {
    fontSize: 20,
    lineHeight: 21,
  },
  goal: {
    position: 'absolute',
    alignSelf: 'center',
    width: '83%',
    maxWidth: 370,
    height: 53,
    paddingHorizontal: 32,
    paddingBottom: 9,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#422710',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  goalT: {
    fontWeight: '900',
    color: '#5a351f',
    fontSize: 14,
    lineHeight: 16,
    textAlign: 'center',
    letterSpacing: -0.3,
    textShadowColor: '#fff9e5',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '90%',
    paddingHorizontal: 17,
    paddingVertical: 9,
    backgroundColor: '#172e46f5',
  },
  toastT: {
    flexShrink: 1,
    textAlign: 'center',
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
  },
  actions: {
    width: '100%',
    maxWidth: 510,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  mainAction: {
    flex: 1,
    minWidth: 0,
    minHeight: 106,
  },
  shortcuts: {
    width: 48,
    gap: 7,
    alignItems: 'center',
  },
  shortcut: {
    width: 48,
    height: 48,
  },
  dot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#ff403b',
    borderWidth: 1.5,
    borderColor: '#8e211e',
    borderTopColor: '#ffb18a',
  },
  buildingPanel: {
    gap: 7,
    width: '100%',
    maxWidth: 510,
    alignSelf: 'center',
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: '#d4b37e',
    paddingBottom: 5,
  },
  panelActions: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 5,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.coral,
    borderWidth: 2.5,
    borderColor: '#7b2d1d',
    borderTopColor: '#f8b565',
    borderBottomWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  closeLight: {
    position: 'absolute',
    top: 1,
    width: '90%',
    height: '48%',
    borderRadius: 20,
    backgroundColor: '#ffffff30',
  },
});
