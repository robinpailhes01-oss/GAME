import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { B, N, T, TROOPS, TroopId, fmtNum } from '../game/data';
import { Battle, EnemyBase, canDeploy, deploy, newBattle, step } from '../game/battle';
import { useGame } from '../game/store';
import { IsoMap, MAP_H, MAP_W, MapItem, toScreen } from './IsoMap';
import { TroopSprite } from './Sprites';
import { Bar, Btn, C, Txt, buzz, s } from './theme';

export function BattleScreen({ base, campaign, onExit }: { base: EnemyBase; campaign?: number; onExit: () => void }) {
  const ins = useSafeAreaInsets();
  const army = useGame(g => g.army);
  const endBattle = useGame(g => g.endBattle);
  const battle = useRef<Battle>(null as any);
  if (!battle.current) battle.current = newBattle(base, army);
  const b = battle.current;
  const [, force] = useState(0);
  const [pick, setPick] = useState<TroopId>(() => TROOPS.find(t => army[t] > 0) || 'mousse');
  const [result, setResult] = useState<null | { trophies: number; bonusGems: number }>(null);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const id = setInterval(() => { step(b, 0.1); force(n => n + 1); }, 100);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (b.over && !result) setResult(endBattle({ stars: b.stars, gold: b.gold, wood: b.wood, used: b.used, campaign, pct: b.pct }));
  }, [b.over]);

  const items: MapItem[] = b.buildings.map(k => ({ id: String(k.id), type: k.type, level: k.level, x: k.x, y: k.y, hp: k.hp, maxHp: k.maxHp, rubble: k.hp <= 0 && B[k.type].cat !== 'decor' && B[k.type].cat !== 'obstacle' }));
  const aliveKey = b.buildings.map(k => (k.hp > 0 ? 1 : 0)).join('');
  const marks = useMemo(() => {
    if (!hint) return undefined;
    const out = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (!canDeploy(b, x, y)) out.push({ x, y, color: '#e8553d55' });
    return out;
  }, [hint, aliveKey]);

  const onTap = (_tx: number, _ty: number, fx: number, fy: number) => {
    if (b.over) return;
    let k = pick;
    if (b.left[k] <= 0) { const o = TROOPS.find(t => b.left[t] > 0); if (!o) return; k = o; setPick(o); }
    if (deploy(b, k, fx, fy)) { buzz(); setHint(false); }
    else { setHint(true); setTimeout(() => setHint(false), 1500); }
  };
  const mm = Math.floor(b.time / 60), ss = Math.floor(b.time % 60);

  return (
    <View style={{ flex: 1 }}>
      <IsoMap items={items} now={0} enemy marks={marks} onTap={onTap}>
        <Svg width={MAP_W} height={MAP_H} style={[StyleSheet.absoluteFill, { zIndex: 500 }]} pointerEvents="none">
          {b.shots.map((sh, i) => {
            const a = toScreen(sh.x1, sh.y1), z = toScreen(sh.x2, sh.y2);
            return sh.big
              ? <Circle key={i} cx={z.x} cy={z.y - 6} r={26 * (1 - sh.ttl / 0.35) + 6} fill="#f0621e" opacity={0.5} />
              : <Line key={i} x1={a.x} y1={a.y - 24} x2={z.x} y2={z.y - 12} stroke="#fff3b0" strokeWidth={2.5} strokeLinecap="round" />;
          })}
        </Svg>
        {b.troops.map(t => {
          const p = toScreen(t.x, t.y);
          return (
            <View key={t.id} pointerEvents="none" style={{ position: 'absolute', left: p.x - 11, top: p.y - 24, zIndex: 400, alignItems: 'center' }}>
              {t.hp < t.maxHp && <Bar value={t.hp / t.maxHp} color={C.green} height={3} style={{ width: 18, position: 'absolute', top: -4 }} />}
              <TroopSprite kind={t.kind} size={t.kind === 'brute' ? 28 : 22} />
            </View>
          );
        })}
      </IsoMap>

      <View pointerEvents="box-none" style={[st.top, { paddingTop: ins.top + 6 }]}>
        <View style={{ gap: 5 }}>
          <View style={s.pill}><Text style={s.pillT}>{base.name}</Text></View>
          <View style={s.pill}><Text style={s.pillT}>🪙 {fmtNum(Math.max(0, b.availGold - b.gold))}   🪵 {fmtNum(Math.max(0, b.availWood - b.wood))}</Text></View>
        </View>
        <View style={{ gap: 5, alignItems: 'flex-end' }}>
          <View style={s.pill}><Text style={[s.pillT, { fontSize: 16 }]}>⏱ {mm}:{String(ss).padStart(2, '0')}</Text></View>
          <View style={s.pill}><Text style={[s.pillT, { fontSize: 15 }]}>{b.pct} %  <Text style={{ color: C.gold }}>{'★'.repeat(b.stars)}</Text><Text style={{ color: '#ffffff55' }}>{'★'.repeat(3 - b.stars)}</Text></Text></View>
        </View>
      </View>
      {!b.started && <View pointerEvents="none" style={[st.tip, { top: ins.top + 90 }]}><Text style={st.tipT}>Touche le bord de l'île pour débarquer tes troupes</Text></View>}
      {hint && <View pointerEvents="none" style={[st.tip, { top: ins.top + 90, backgroundColor: '#e8553dee' }]}><Text style={[st.tipT, { color: '#fff' }]}>Trop près des bâtiments : débarque plus loin</Text></View>}

      <View pointerEvents="box-none" style={[st.bottom, { paddingBottom: ins.bottom + 10 }]}>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end' }}>
          {TROOPS.filter(t => army[t] > 0).map(t => (
            <Pressable key={t} onPress={() => { buzz(); setPick(t); }} style={[st.slot, pick === t && { borderColor: C.gold, backgroundColor: '#fff8dc', transform: [{ translateY: -6 }] }, b.left[t] <= 0 && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel={`Choisir ${T[t].name}`}>
              <TroopSprite kind={t} size={30} />
              <Text style={{ fontWeight: '900', color: C.ink }}>×{b.left[t]}</Text>
            </Pressable>
          ))}
          <View style={{ flex: 1 }} />
          <Btn small color={C.coral} label={b.started ? 'Arrêter' : 'Repartir'} onPress={() => { if (!b.started) onExit(); else b.over = true; }} />
        </View>
      </View>

      {result && (
        <View style={st.resBack}>
          <View style={[s.panel, { width: '86%', maxWidth: 420, alignItems: 'center', gap: 8 }]}>
            <Text style={[s.h1, { fontSize: 26 }]}>{b.stars > 0 ? 'Victoire !' : 'Défaite…'}</Text>
            <Text style={{ fontSize: 44, color: C.gold, textShadowColor: C.ink, textShadowRadius: 2 }}>{'★'.repeat(b.stars)}<Text style={{ color: '#d8d0bd' }}>{'★'.repeat(3 - b.stars)}</Text></Text>
            <Txt>Destruction : {b.pct} %</Txt>
            <Txt style={{ fontSize: 17 }}>🪙 +{fmtNum(b.gold)}    🪵 +{fmtNum(b.wood)}</Txt>
            {result.trophies !== 0 && <Txt style={{ color: result.trophies > 0 ? C.green : C.coral }}>🏆 {result.trophies > 0 ? '+' : ''}{result.trophies}</Txt>}
            {result.bonusGems > 0 && <Txt style={{ color: C.gem }}>💎 +{result.bonusGems} (nouvelles étoiles)</Txt>}
            <Btn label="Retour à mon île" style={{ alignSelf: 'stretch' }} onPress={onExit} />
          </View>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 10, flexDirection: 'row', justifyContent: 'space-between' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10 },
  slot: { width: 58, alignItems: 'center', backgroundColor: C.paper, borderRadius: 12, borderWidth: 3, borderColor: C.ink, paddingVertical: 4 },
  tip: { position: 'absolute', alignSelf: 'center', backgroundColor: '#fffbe9f2', borderRadius: 14, borderWidth: 2, borderColor: C.ink, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '92%' },
  tipT: { fontWeight: '800', color: C.ink, textAlign: 'center' },
  resBack: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#0b1c26b0', alignItems: 'center', justifyContent: 'center' },
});
