import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { B, BType, BUILD_ORDER, Cat, DAILY, GEM_PACKS, ICON, T, TROOPS, costOf, fmtNum, fmtTime, gemsForRes, gemsForTime, maxCount, timeOf } from '../game/data';
import { armyCap, armySize, barracksLevel, capOf, countOf, hqLevel, queueSize, quests, today, useGame } from '../game/store';
import { genBase, EnemyBase } from '../game/battle';
import { BuildingSprite, TroopSprite } from './Sprites';
import { Bar, Btn, C, Txt, buzz, s } from './theme';

export function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: React.ReactNode; tall?: boolean }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={m.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fermer" />
        <View style={[s.panel, m.sheet, tall && { height: '82%' }]}>
          <View style={m.head}>
            <Text style={s.h1}>{title}</Text>
            <Pressable onPress={onClose} style={m.x} accessibilityRole="button" accessibilityLabel="Fermer"><Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>✕</Text></Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const Tabs = <K extends string>({ tabs, value, onChange }: { tabs: [K, string][]; value: K; onChange: (k: K) => void }) => (
  <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
    {tabs.map(([k, label]) => (
      <Pressable key={k} onPress={() => onChange(k)} style={[m.tab, value === k && { backgroundColor: C.ink }]}>
        <Text numberOfLines={1} style={{ fontWeight: '900', fontSize: 11.5, color: value === k ? '#fff' : C.ink }}>{label}</Text>
      </Pressable>
    ))}
  </View>
);

// ---------- Construire ----------
export function BuildModal({ onClose, onPick }: { onClose: () => void; onPick: (t: BType) => void }) {
  const g = useGame();
  const [tab, setTab] = useState<Cat>('resource');
  const hq = hqLevel(g);
  return (
    <Sheet title="Construire" onClose={onClose} tall>
      <Tabs tabs={[['resource', 'Ressources'], ['army', 'Armée'], ['defense', 'Défense'], ['decor', 'Décor']]} value={tab} onChange={setTab} />
      <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
        {BUILD_ORDER.filter(t => B[t].cat === tab).map(t => {
          const d = B[t], n = countOf(g, t), max = maxCount(t, hq);
          const cost = t === 'builder' ? costOf(t, n - 1) : costOf(t, 1);
          const need = d.counts.findIndex(c => c > n) + 1;
          const locked = n >= max;
          return (
            <Pressable key={t} disabled={locked} onPress={() => { buzz(); onPick(t); }} style={[s.card, m.row, locked && { opacity: 0.55 }]} accessibilityRole="button" accessibilityLabel={`Construire ${d.name}`}>
              <BuildingSprite type={t} level={1} size={56} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 16, fontWeight: '900' }}>{d.name} <Text style={{ color: C.grey, fontSize: 12 }}>{d.cat === 'decor' ? '' : `${n}/${max}`}</Text></Txt>
                <Txt style={{ fontSize: 12, fontWeight: '500' }}>{d.desc}</Txt>
                {locked
                  ? <Txt style={{ color: C.coral, fontSize: 12 }}>{need > 0 && need <= 8 ? `🔒 Phare niveau ${need}` : 'Maximum atteint'}</Txt>
                  : <Txt style={{ fontSize: 13 }}>{ICON[d.res]} {fmtNum(cost)}{timeOf(t, 1) > 0 ? `   ⏱ ${fmtTime(timeOf(t, 1))}` : ''}</Txt>}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}

// ---------- Boutique de gemmes ----------
export function GemShop({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const [confirm, setConfirm] = useState<null | { label: string; price: string; go: () => void }>(null);
  const starterLeft = (g.starterEnds - g.now) / 1000;
  return (
    <Sheet title="Trésor 💎" onClose={onClose} tall>
      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 10 }}>
        <View style={m.demo}><Txt style={{ fontSize: 12, color: '#7a4b00' }}>Mode démo : aucun vrai paiement. Les prix affichés sont indicatifs.</Txt></View>
        {!g.starterBought && starterLeft > 0 && (
          <Pressable onPress={() => setConfirm({ label: 'Pack de départ', price: '2,99 €', go: g.buyStarter })} style={[s.card, { backgroundColor: '#fff4d1', borderColor: '#b9770e' }]}>
            <Txt style={{ fontSize: 17, fontWeight: '900' }}>🎁 Pack de départ</Txt>
            <Txt>600 💎 + 5 000 🪙 + 5 000 🪵</Txt>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
              <Txt style={{ color: C.coral, fontSize: 12 }}>Expire dans {fmtTime(starterLeft)}</Txt>
              <View style={m.price}><Text style={m.priceT}>2,99 €</Text></View>
            </View>
          </Pressable>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GEM_PACKS.map(p => (
            <Pressable key={p.id} onPress={() => setConfirm({ label: `${p.name} (${fmtNum(p.gems)} 💎)`, price: p.price, go: () => g.buyPack(p.gems) })} style={[s.card, { width: '48.5%', alignItems: 'center' }]}>
              {!!p.tag && <View style={m.tag}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{p.tag}</Text></View>}
              <Text style={{ fontSize: 30 }}>💎</Text>
              <Txt style={{ fontSize: 18, fontWeight: '900' }}>{fmtNum(p.gems)}</Txt>
              <Txt style={{ fontSize: 11, fontWeight: '500' }}>{p.name}</Txt>
              <View style={[m.price, { marginTop: 6 }]}><Text style={m.priceT}>{p.price}</Text></View>
            </Pressable>
          ))}
        </View>
        <Txt style={{ fontSize: 16, fontWeight: '900', marginTop: 4 }}>Remplir mes stocks</Txt>
        {(['gold', 'wood'] as const).map(res => (
          <View key={res} style={{ flexDirection: 'row', gap: 8 }}>
            {[0.1, 0.5, 1].map(f => {
              const cap = capOf(g, res), n = Math.min(cap - g[res], Math.round(cap * f));
              return <Btn key={f} small style={{ flex: 1 }} color={C.blue} disabled={n <= 0} label={`${ICON[res]} +${f === 1 ? 'plein' : fmtNum(Math.max(0, n))}`} sub={n > 0 ? `${gemsForRes(n)} 💎` : 'plein'} onPress={() => g.buyRes(res, f)} />;
            })}
          </View>
        ))}
      </ScrollView>
      {confirm && (
        <Modal transparent animationType="fade" onRequestClose={() => setConfirm(null)}>
          <View style={m.back}>
            <View style={[s.panel, { width: '84%', gap: 10 }]}>
              <Text style={s.h1}>Confirmer l'achat</Text>
              <Txt>{confirm.label} — {confirm.price}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '500' }}>Version de démonstration : rien ne sera débité. Le vrai paiement Apple / Google sera branché plus tard.</Txt>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Btn style={{ flex: 1 }} color={C.grey} label="Annuler" onPress={() => setConfirm(null)} />
                <Btn style={{ flex: 1 }} label="Acheter (démo)" onPress={() => { confirm.go(); setConfirm(null); }} />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </Sheet>
  );
}

// ---------- Caserne ----------
export function TrainModal({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const cap = armyCap(g), size = armySize(g), q = queueSize(g), bl = barracksLevel(g);
  const totalLeft = g.queue.reduce((a, t) => a + T[t].time, 0) - (g.queue.length ? (g.now - g.queueStart) / 1000 : 0);
  return (
    <Sheet title="Caserne" onClose={onClose}>
      <Txt>Armée : {size}{q ? ` (+${q} en formation)` : ''} / {cap} places</Txt>
      <Bar value={(size + q) / Math.max(1, cap)} color={C.blue} style={{ marginVertical: 6 }} />
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {TROOPS.map(t => {
          const d = T[t], locked = bl < d.unlock;
          return (
            <Pressable key={t} onPress={() => { buzz(); g.train(t); }} style={[s.card, { flex: 1, alignItems: 'center', padding: 6 }, locked && { opacity: 0.5 }]} accessibilityRole="button" accessibilityLabel={`Former ${d.name}`}>
              <TroopSprite kind={t} size={34} />
              <Txt style={{ fontSize: 11, fontWeight: '900' }} numberOfLines={1}>{d.name}</Txt>
              {locked ? <Txt style={{ fontSize: 10, color: C.coral }}>🔒 niv. {d.unlock}</Txt> : <Txt style={{ fontSize: 11 }}>🪙 {d.cost}</Txt>}
              <Txt style={{ fontSize: 10, fontWeight: '500' }}>{d.housing} place{d.housing > 1 ? 's' : ''} · {d.time}s</Txt>
              <View style={m.count}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>{g.army[t]}</Text></View>
            </Pressable>
          );
        })}
      </View>
      <Txt style={{ marginTop: 10, fontSize: 12 }}>{g.queue.length ? `En formation — prêt dans ${fmtTime(totalLeft)} (touche pour annuler)` : 'Touche une unité pour la former.'}</Txt>
      <ScrollView horizontal style={{ minHeight: 48, marginVertical: 6 }} contentContainerStyle={{ gap: 4, alignItems: 'center' }}>
        {g.queue.slice(0, 40).map((t, i) => (
          <Pressable key={i} onPress={() => g.untrain(i)} style={[m.q, i === 0 && { borderColor: C.green, borderWidth: 3 }]}><TroopSprite kind={t} size={24} /></Pressable>
        ))}
      </ScrollView>
      {g.queue.length > 0 && <Btn color={C.gem} label={`Terminer tout de suite — ${gemsForTime(totalLeft)} 💎`} onPress={g.finishTraining} />}
    </Sheet>
  );
}

// ---------- Objectifs ----------
export function QuestModal({ onClose }: { onClose: () => void }) {
  const g = useGame();
  return (
    <Sheet title="Objectifs" onClose={onClose} tall>
      <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
        {quests(g).map(q => {
          const ready = !q.done && q.cur >= q.goal;
          return (
            <View key={q.id} style={[s.card, ready && { backgroundColor: '#e6f9ec' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: '900' }}>{q.title}</Txt>
                  <Bar value={q.cur / q.goal} color={ready || q.done ? C.green : C.gold} style={{ marginTop: 6 }} />
                  <Txt style={{ fontSize: 11, fontWeight: '500', marginTop: 2 }}>{fmtNum(q.cur)} / {fmtNum(q.goal)}</Txt>
                </View>
                {q.done ? <Txt style={{ color: C.green }}>✔ Terminé</Txt> : <Btn small disabled={!ready} color={C.gem} label={`+${q.gems} 💎`} onPress={() => g.claimQuest(q.id, q.gems)} />}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}

// ---------- Cadeau du jour ----------
export function DailyModal({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const claimed = g.daily.last === today();
  const cont = g.daily.last === today(Date.now() - 86400000);
  const next = claimed ? g.daily.streak : cont ? (g.daily.streak % 7) + 1 : 1;
  return (
    <Sheet title="Cadeau du jour 🎁" onClose={onClose}>
      <Txt style={{ fontWeight: '500', marginBottom: 8 }}>Reviens chaque jour : le cadeau grossit jusqu'au 7ᵉ jour. Un jour manqué et on repart du début.</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {DAILY.map((d, i) => {
          const day = i + 1, got = day < next || (claimed && day === next);
          return (
            <View key={i} style={[s.card, { width: i === 6 ? '100%' : '23%', alignItems: 'center', padding: 6 }, day === next && !claimed && { backgroundColor: '#fff4d1', borderColor: '#b9770e' }, got && { opacity: 0.5 }]}>
              <Txt style={{ fontSize: 10 }}>Jour {day}</Txt>
              <Text style={{ fontSize: 22 }}>{got ? '✔' : ICON[d.res]}</Text>
              <Txt style={{ fontSize: 12, fontWeight: '900' }}>{fmtNum(d.n)}</Txt>
            </View>
          );
        })}
      </View>
      <Btn style={{ marginTop: 10 }} disabled={claimed} label={claimed ? 'Reviens demain !' : 'Récupérer'} onPress={() => { g.claimDaily(); onClose(); }} />
    </Sheet>
  );
}

// ---------- Attaquer ----------
export const CAMPAIGN = 24;
export const campaignBase = (i: number): EnemyBase => genBase(1000 + i, 1 + i * 0.45);
export function AttackModal({ onClose, onFight }: { onClose: () => void; onFight: (base: EnemyBase, campaign?: number) => void }) {
  const g = useGame();
  const [tab, setTab] = useState<'camp' | 'pvp'>('camp');
  const [opp, setOpp] = useState<EnemyBase | null>(null);
  const size = armySize(g);
  const searchCost = 20 * hqLevel(g);
  const search = () => {
    if (!g.spend('gold', searchCost)) return;
    const power = Math.max(1, hqLevel(g) * 1.2 + g.trophies / 250 + (Math.random() - 0.5));
    setOpp(genBase(Math.floor(Math.random() * 1e9), power, true));
  };
  const go = (base: EnemyBase, c?: number) => { if (size <= 0) { g.say("Tu n'as pas de troupes : forme-les dans la Caserne"); return; } onFight(base, c); };
  const unlocked = (i: number) => i === 0 || (g.campaign[i - 1] || 0) > 0;
  return (
    <Sheet title="À l'abordage ⚔️" onClose={onClose} tall>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 }}>
        {TROOPS.filter(t => g.army[t] > 0).map(t => <View key={t} style={{ flexDirection: 'row', alignItems: 'center' }}><TroopSprite kind={t} size={20} /><Txt> ×{g.army[t]}</Txt></View>)}
        {size <= 0 && <Txt style={{ color: C.coral }}>Aucune troupe prête</Txt>}
      </View>
      <Tabs tabs={[['camp', 'Îles pirates'], ['pvp', 'Chefs rivaux']]} value={tab} onChange={setTab} />
      {tab === 'camp' ? (
        <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
          {Array.from({ length: CAMPAIGN }, (_, i) => {
            const base = campaignBase(i), stars = g.campaign[i] || 0, open = unlocked(i);
            return (
              <View key={i} style={[s.card, m.row, !open && { opacity: 0.5 }]}>
                <View style={m.num}><Text style={{ color: '#fff', fontWeight: '900' }}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: '900' }}>{base.name}</Txt>
                  <Txt style={{ fontSize: 12 }}>🪙 {fmtNum(base.gold)}  🪵 {fmtNum(base.wood)}</Txt>
                  <Txt style={{ fontSize: 14 }}>{'★'.repeat(stars)}<Text style={{ color: '#c9c2b0' }}>{'★'.repeat(3 - stars)}</Text></Txt>
                </View>
                {open ? <Btn small color={C.coral} label={stars ? 'Rejouer' : 'Attaquer'} onPress={() => go(base, i)} /> : <Txt>🔒</Txt>}
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <View style={{ gap: 10 }}>
          <Txt style={{ fontWeight: '500' }}>Affronte un chef de ton niveau. Une victoire rapporte des trophées 🏆, une défaite en coûte. (Adversaires simulés pour l'instant.)</Txt>
          {opp && (
            <View style={[s.card, { gap: 4 }]}>
              <Txt style={{ fontSize: 17, fontWeight: '900' }}>{opp.name}</Txt>
              <Txt>Butin : 🪙 {fmtNum(opp.gold)}  🪵 {fmtNum(opp.wood)}</Txt>
              <Txt style={{ fontSize: 12, fontWeight: '500' }}>{opp.buildings.filter(b => B[b.type].cat === 'defense').length} défenses · Phare niv. {opp.buildings[0].level}</Txt>
              <Btn color={C.coral} label="Attaquer !" onPress={() => go(opp)} />
            </View>
          )}
          <Btn color={C.blue} label={opp ? 'Chercher un autre' : 'Chercher un adversaire'} sub={`🪙 ${searchCost}`} onPress={search} />
        </View>
      )}
    </Sheet>
  );
}

const m = StyleSheet.create({
  back: { flex: 1, backgroundColor: '#0b1c26b0', alignItems: 'center', justifyContent: 'center' },
  sheet: { width: '94%', maxWidth: 460, maxHeight: '88%' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  x: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.coral, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 2, borderColor: C.ink, alignItems: 'center', backgroundColor: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  demo: { backgroundColor: '#ffe9b0', borderRadius: 10, padding: 8 },
  price: { backgroundColor: C.green, borderRadius: 10, borderWidth: 2, borderColor: C.ink, paddingHorizontal: 12, paddingVertical: 4 },
  priceT: { color: '#fff', fontWeight: '900' },
  tag: { position: 'absolute', top: -8, right: -4, backgroundColor: C.coral, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1.5, borderColor: C.ink },
  count: { position: 'absolute', top: -8, right: -4, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  q: { width: 38, height: 42, borderRadius: 8, backgroundColor: '#fff', borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  num: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.seaDeep, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.ink },
});
