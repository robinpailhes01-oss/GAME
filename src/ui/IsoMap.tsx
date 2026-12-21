import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Ellipse, Path, Polygon, Rect } from 'react-native-svg';
import { BType, N, fmtTime } from '../game/data';
import { BuildingSprite } from './Sprites';
import { Bar, C } from './theme';

export const TW = 64, TH = 32, PADX = 110, PADY = 150;
export const MAP_W = N * TW + PADX * 2, MAP_H = N * TH + PADY * 2;
const X0 = MAP_W / 2, Y0 = PADY;
/** Coordonnées de case (à virgule) -> pixels sur la carte. */
export const toScreen = (fx: number, fy: number) => ({ x: X0 + ((fx - fy) * TW) / 2, y: Y0 + ((fx + fy) * TH) / 2 });
const toTile = (px: number, py: number) => {
  const a = (px - X0) / (TW / 2), b = (py - Y0) / (TH / 2);
  return { fx: (a + b) / 2, fy: (b - a) / 2 };
};

const Ground = React.memo(function Ground({ enemy }: { enemy?: boolean }) {
  const dia = (g: number) => { const t = toScreen(-g, -g), r = toScreen(N + g, -g), b = toScreen(N + g, N + g), l = toScreen(-g, N + g); return `${t.x},${t.y} ${r.x},${r.y} ${b.x},${b.y} ${l.x},${l.y}`; };
  const tiles = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2 === 0) {
    const t = toScreen(x, y), r = toScreen(x + 1, y), b = toScreen(x + 1, y + 1), l = toScreen(x, y + 1);
    tiles.push(<Polygon key={`${x}-${y}`} points={`${t.x},${t.y} ${r.x},${r.y} ${b.x},${b.y} ${l.x},${l.y}`} fill={enemy ? '#b99a52' : '#58bd6c'} />);
  }
  return (
    <Svg width={MAP_W} height={MAP_H} style={StyleSheet.absoluteFill}>
      <Rect width={MAP_W} height={MAP_H} fill={C.sea} />
      {[[80, 90], [560, 60], [660, 330], [60, 420], [330, 590], [600, 560], [150, 560]].map(([x, y], i) => <Path key={i} d={`M${x},${y} q10,-8 20,0 q10,8 20,0`} stroke="#ffffff66" strokeWidth={3} fill="none" strokeLinecap="round" />)}
      <Polygon points={dia(1.9)} fill="#4fc3dc" opacity={0.55} />
      <Polygon points={dia(1.25)} fill="#f3dfa6" />
      <Polygon points={dia(1.25)} fill="#d9bf7c" transform="translate(0,10)" opacity={0.6} />
      <Polygon points={dia(1.2)} fill="#f6e6b6" />
      <Polygon points={dia(0.25)} fill={enemy ? '#a88945' : '#3f9e57'} transform="translate(0,5)" />
      <Polygon points={dia(0.2)} fill={enemy ? '#c9aa5e' : '#63c877'} />
      {tiles}
      <Ellipse cx={toScreen(N + 1.1, N / 2).x + 6} cy={toScreen(N + 1.1, N / 2).y + 4} rx={26} ry={9} fill="#0b3b2a" opacity={0.18} />
      <Path d={`M${toScreen(N + 0.5, N / 2 - 0.3).x},${toScreen(N + 0.5, N / 2 - 0.3).y} l44,22 l-12,6 l-44,-22 z`} fill="#a87840" stroke="#6e4520" strokeWidth={1.5} />
    </Svg>
  );
});

export interface MapItem { id: string; type: BType; level: number; x: number; y: number; upStart?: number; upEnd?: number; hp?: number; maxHp?: number; bubble?: string; rubble?: boolean }

const Item = React.memo(function Item({ it, selected, now }: { it: MapItem; selected: boolean; now: number }) {
  const p = toScreen(it.x + 0.5, it.y + 0.5);
  const building = !!it.upEnd;
  const left = building ? (it.upEnd! - now) / 1000 : 0;
  const total = building ? (it.upEnd! - (it.upStart ?? now)) / 1000 : 1;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: p.x - 32, top: p.y - 68, width: 64, alignItems: 'center', zIndex: it.x + it.y }}>
      {selected && <View style={st.sel} />}
      <BuildingSprite type={it.type} level={it.level} site={building && it.level === 0} rubble={it.rubble} />
      {building && (
        <View style={st.timer}>
          <Text style={st.timerT}>🔨 {fmtTime(left)}</Text>
          <Bar value={1 - left / total} color={C.gold} height={5} style={{ width: 50 }} />
        </View>
      )}
      {!!it.bubble && !building && <View style={st.bubble}><Text style={{ fontSize: 15 }}>{it.bubble}</Text></View>}
      {it.hp != null && it.maxHp != null && it.hp > 0 && it.hp < it.maxHp && <Bar value={it.hp / it.maxHp} color={C.coral} height={5} style={{ position: 'absolute', top: 6, width: 40 }} />}
    </View>
  );
});

interface Props {
  items: MapItem[]; now: number; selectedId?: string | null; enemy?: boolean;
  /** cases à surligner (placement / zone interdite) */
  marks?: { x: number; y: number; color: string }[];
  onTap: (tx: number, ty: number, fx: number, fy: number, item?: MapItem) => void;
  children?: React.ReactNode;
}

export function IsoMap({ items, now, selectedId, enemy, marks, onTap, children }: Props) {
  const { width, height } = useWindowDimensions();
  const fit = Math.min(1.15, Math.max(0.6, width / (N * TW - 20)));
  const cur = useRef({ x: (width - MAP_W * fit) / 2, y: (height - MAP_H * fit) / 2 - 10, s: fit });
  const pan = useRef(new Animated.ValueXY({ x: cur.current.x, y: cur.current.y })).current;
  const scale = useRef(new Animated.Value(fit)).current;
  const cb = useRef({ onTap, items });
  cb.current = { onTap, items };
  const dims = useRef({ width, height });
  dims.current = { width, height };
  useEffect(() => { // recentrer si l'écran change de taille
    cur.current = { x: (width - MAP_W * fit) / 2, y: (height - MAP_H * fit) / 2 - 10, s: fit };
    pan.setValue({ x: cur.current.x, y: cur.current.y }); scale.setValue(fit);
  }, [width, height]);

  const responder = useMemo(() => {
    let start = { x: 0, y: 0, s: 1 }, pinch = 0, moved = false, wasPinch = false;
    const apply = (x: number, y: number, sc: number) => {
      const { width: w, height: h } = dims.current;
      x = Math.min(w * 0.6, Math.max(w * 0.4 - MAP_W * sc, x));
      y = Math.min(h * 0.6, Math.max(h * 0.4 - MAP_H * sc, y));
      cur.current = { x, y, s: sc }; pan.setValue({ x, y }); scale.setValue(sc);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => { start = { ...cur.current }; pinch = 0; moved = false; wasPinch = false; },
      onPanResponderMove: (e, g) => {
        const t = e.nativeEvent.touches;
        if (t && t.length >= 2) {
          const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
          const mx = (t[0].pageX + t[1].pageX) / 2, my = (t[0].pageY + t[1].pageY) / 2;
          if (!pinch) { pinch = d; start = { ...cur.current }; wasPinch = true; return; }
          const sc = Math.min(1.8, Math.max(0.45, (start.s * d) / pinch));
          apply(mx - ((mx - start.x) / start.s) * sc, my - ((my - start.y) / start.s) * sc, sc);
          return;
        }
        if (wasPinch) return;
        if (Math.abs(g.dx) + Math.abs(g.dy) > 8) moved = true;
        if (moved) apply(start.x + g.dx, start.y + g.dy, start.s);
      },
      onPanResponderRelease: (e, g) => {
        if (moved || wasPinch) return;
        const px = (g.x0 - cur.current.x) / cur.current.s, py = (g.y0 - cur.current.y) / cur.current.s;
        const { items, onTap } = cb.current;
        // on essaie d'abord la case touchée, puis un peu plus bas (le haut d'un bâtiment dépasse de sa case)
        let { fx, fy } = toTile(px, py);
        let hit = items.find(i => i.x === Math.floor(fx) && i.y === Math.floor(fy));
        if (!hit) {
          const lower = toTile(px, py + 22);
          hit = items.find(i => i.x === Math.floor(lower.fx) && i.y === Math.floor(lower.fy));
        }
        onTap(Math.floor(fx), Math.floor(fy), fx, fy, hit);
      },
    });
  }, []);

  const sorted = useMemo(() => [...items].sort((a, b) => a.x + a.y - (b.x + b.y)), [items]);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.sea, overflow: 'hidden' }]} {...responder.panHandlers}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: MAP_W, height: MAP_H, transformOrigin: 'top left', transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale }] } as any}>
        <Ground enemy={enemy} />
        {!!marks?.length && (
          <Svg width={MAP_W} height={MAP_H} style={StyleSheet.absoluteFill}>
            {marks.map(m => { const t = toScreen(m.x, m.y), r = toScreen(m.x + 1, m.y), b = toScreen(m.x + 1, m.y + 1), l = toScreen(m.x, m.y + 1); return <Polygon key={`${m.x}-${m.y}`} points={`${t.x},${t.y} ${r.x},${r.y} ${b.x},${b.y} ${l.x},${l.y}`} fill={m.color} />; })}
          </Svg>
        )}
        {sorted.map(it => <Item key={it.id} it={it} selected={it.id === selectedId} now={it.upEnd ? now : 0} />)}
        {children}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  sel: { position: 'absolute', bottom: 0, width: 58, height: 29, borderRadius: 30, borderWidth: 3, borderColor: '#fff', backgroundColor: '#ffffff55' },
  timer: { position: 'absolute', top: -6, alignItems: 'center', backgroundColor: '#1d2433dd', borderRadius: 8, paddingHorizontal: 5, paddingVertical: 2, minWidth: 62 },
  timerT: { color: '#fff', fontSize: 10, fontWeight: '900' },
  bubble: { position: 'absolute', top: -8, backgroundColor: '#fff', borderRadius: 14, borderWidth: 2, borderColor: C.ink, paddingHorizontal: 5, paddingVertical: 1 },
});
