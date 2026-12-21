import React from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { BType, TroopId, T } from '../game/data';

// Tous les dessins sont faits en formes simples (vectoriel) : légers, nets à toutes les tailles.
type BoxP = { hw: number; h: number; y?: number; top: string; left: string; right: string; cx?: number };
const Box = ({ hw, h, y = 64, top, left, right, cx = 32 }: BoxP) => {
  const hh = hw / 2;
  return (
    <G>
      <Polygon points={`${cx - hw},${y} ${cx},${y + hh} ${cx},${y + hh - h} ${cx - hw},${y - h}`} fill={left} />
      <Polygon points={`${cx},${y + hh} ${cx + hw},${y} ${cx + hw},${y - h} ${cx},${y + hh - h}`} fill={right} />
      <Polygon points={`${cx - hw},${y - h} ${cx},${y + hh - h} ${cx + hw},${y - h} ${cx},${y - hh - h}`} fill={top} />
    </G>
  );
};
const Roof = ({ hw, y, h, left, right, cx = 32 }: { hw: number; y: number; h: number; left: string; right: string; cx?: number }) => (
  <G>
    <Polygon points={`${cx - hw},${y} ${cx},${y + hw / 2} ${cx},${y - h}`} fill={left} />
    <Polygon points={`${cx},${y + hw / 2} ${cx + hw},${y} ${cx},${y - h}`} fill={right} />
  </G>
);
const Shadow = ({ rx = 24 }: { rx?: number }) => <Ellipse cx={32} cy={66} rx={rx} ry={rx / 2.2} fill="#0b3b2a" opacity={0.22} />;

const STONE = { top: '#d9d2c3', left: '#b3ab9a', right: '#958d7d' };
const WOOD = { top: '#c99a5b', left: '#a87840', right: '#8a6031' };
const trim = (lvl: number) => (lvl >= 7 ? '#ffd23f' : lvl >= 4 ? '#e9eef2' : '#7a5a34');

function art(type: BType, lvl: number) {
  const tr = trim(lvl);
  switch (type) {
    case 'hq':
      return (
        <G>
          <Shadow rx={27} />
          <Box hw={25} h={12} {...STONE} />
          <Polygon points="25,52 39,52 37,18 27,18" fill="#f6f1e7" />
          <Polygon points="32,52 39,52 37,18 32,18" fill="#dcd5c6" />
          <Polygon points="25.6,42 38.4,42 38,34 26,34" fill="#e8553d" />
          <Polygon points="26.6,26 37.4,26 37,20 27,20" fill="#e8553d" />
          <Rect x={24} y={14} width={16} height={4} rx={1} fill="#3b4252" />
          <Rect x={27} y={6} width={10} height={8} fill="#ffe27a" />
          <Circle cx={32} cy={10} r={lvl >= 4 ? 9 : 6} fill="#fff3b0" opacity={0.45} />
          <Polygon points="25,6 39,6 32,-1" fill={lvl >= 7 ? '#ffd23f' : '#c2402c'} />
          <Rect x={29} y={44} width={6} height={8} rx={3} fill="#5b4630" />
          {lvl >= 4 && <Rect x={8} y={50} width={48} height={2} fill={tr} opacity={0.9} />}
        </G>
      );
    case 'goldmine':
      return (
        <G>
          <Shadow />
          <Path d="M10,64 Q14,40 30,36 Q50,34 54,64 L32,74 Z" fill="#6b6f7a" />
          <Path d="M32,74 L54,64 Q50,34 34,36 Z" fill="#555964" />
          <Path d="M22,66 Q22,50 31,50 Q40,50 40,68 L31,72 Z" fill="#23252b" />
          <Circle cx={18} cy={56} r={3} fill="#ffd23f" /><Circle cx={46} cy={50} r={3.5} fill="#ffd23f" /><Circle cx={36} cy={42} r={2.5} fill="#ffe27a" />
          {lvl >= 3 && <Circle cx={26} cy={44} r={2.5} fill="#ffd23f" />}
          <Rect x={25} y={63} width={12} height={6} fill={tr} /><Circle cx={31} cy={62} r={4} fill="#ffd23f" />
        </G>
      );
    case 'sawmill':
      return (
        <G>
          <Shadow />
          <Box hw={22} h={16} {...WOOD} />
          <Roof hw={25} y={48} h={16} left="#3f8f5f" right="#2f7049" />
          <Circle cx={44} cy={58} r={8} fill="#d5dbe0" /><Circle cx={44} cy={58} r={2} fill="#59626b" />
          <Path d="M44,49 l2,3 M53,58 l-3,2 M44,67 l-2,-3 M35,58 l3,-2" stroke="#59626b" strokeWidth={2} />
          <Ellipse cx={17} cy={68} rx={5} ry={3} fill="#d9a865" /><Ellipse cx={22} cy={71} rx={5} ry={3} fill="#c48f4c" />
          <Rect x={8} y={46} width={48} height={2} fill={tr} opacity={lvl >= 4 ? 1 : 0} />
        </G>
      );
    case 'goldstore':
      return (
        <G>
          <Shadow />
          <Box hw={22} h={18} top="#ffd23f" left="#8a5a2b" right="#6e4520" />
          <Rect x={10} y={52} width={22} height={3} fill={tr} transform="skewY(27) translate(0,-6)" opacity={0.0} />
          <Polygon points="10,54 32,65 32,61 10,50" fill="#f2b632" /><Polygon points="32,65 54,54 54,50 32,61" fill="#d99a1c" />
          <Rect x={29} y={60} width={6} height={8} rx={1} fill="#3b4252" /><Circle cx={32} cy={63} r={1.5} fill="#ffd23f" />
          <Circle cx={26} cy={43} r={3} fill="#fff0a8" /><Circle cx={36} cy={45} r={3} fill="#ffe27a" /><Circle cx={31} cy={40} r={3} fill="#fff0a8" />
          {lvl >= 4 && <Circle cx={40} cy={41} r={3} fill="#ffe27a" />}
        </G>
      );
    case 'woodstore':
      return (
        <G>
          <Shadow />
          <Box hw={23} h={6} {...WOOD} />
          {[0, 1, 2].map(i => <G key={i}><Ellipse cx={20 + i * 9} cy={58 + i * 4} rx={6} ry={4.5} fill="#b07c42" /><Ellipse cx={20 + i * 9} cy={58 + i * 4} rx={3} ry={2.2} fill="#e3bd82" /></G>)}
          {[0, 1].map(i => <G key={i}><Ellipse cx={25 + i * 9} cy={52 + i * 4} rx={6} ry={4.5} fill="#9c6c36" /><Ellipse cx={25 + i * 9} cy={52 + i * 4} rx={3} ry={2.2} fill="#e3bd82" /></G>)}
          {lvl >= 3 && <G><Ellipse cx={30} cy={47} rx={6} ry={4.5} fill="#b07c42" /><Ellipse cx={30} cy={47} rx={3} ry={2.2} fill="#e3bd82" /></G>}
          <Line x1={10} y1={62} x2={10} y2={38} stroke="#6e4520" strokeWidth={3} /><Line x1={54} y1={62} x2={54} y2={38} stroke="#6e4520" strokeWidth={3} />
          <Polygon points="6,40 32,28 58,40 32,50" fill={lvl >= 4 ? '#3d9be8' : '#4bb37a'} opacity={0.95} />
        </G>
      );
    case 'barracks':
      return (
        <G>
          <Shadow />
          <Box hw={23} h={16} top="#e9e2d2" left="#c9c0ad" right="#a89f8c" />
          <Roof hw={26} y={48} h={20} left="#e8553d" right="#c2402c" />
          <Rect x={18} y={56} width={8} height={11} rx={4} fill="#4a3a28" transform="skewY(27) translate(0,-10)" />
          <Circle cx={43} cy={58} r={6} fill="#3b4252" /><Path d="M40,55 l6,6 M46,55 l-6,6" stroke="#e9eef2" strokeWidth={1.8} />
          <Line x1={32} y1={28} x2={32} y2={18} stroke="#5b4630" strokeWidth={1.5} /><Polygon points="32,18 41,21 32,24" fill={lvl >= 3 ? '#ffd23f' : '#3d9be8'} />
        </G>
      );
    case 'camp':
      return (
        <G>
          <Shadow rx={26} />
          <Polygon points="6,64 32,51 58,64 32,77" fill="#d9c08a" />
          <Polygon points="12,64 22,44 32,64" fill="#f1ece0" /><Polygon points="22,44 32,64 26,66" fill="#cfc7b5" />
          <Polygon points="34,60 44,42 54,60" fill="#3d9be8" /><Polygon points="44,42 54,60 48,62" fill="#2c78b8" />
          <Circle cx={32} cy={68} r={3.5} fill="#f0a81e" /><Circle cx={32} cy={67} r={2} fill="#ffe27a" />
          {lvl >= 3 && <Polygon points="25,72 32,60 39,72" fill="#e8553d" />}
        </G>
      );
    case 'cannon':
      return (
        <G>
          <Shadow rx={20} />
          <Box hw={18} h={8} {...STONE} />
          <Ellipse cx={32} cy={54} rx={10} ry={5} fill="#7a5a34" />
          <Path d="M28,54 L48,40 L53,46 L34,60 Z" fill="#2b2f38" /><Ellipse cx={50.5} cy={43} rx={4} ry={4.6} fill="#14161b" />
          <Circle cx={30} cy={56} r={6} fill="#3b4252" /><Circle cx={30} cy={56} r={2} fill={tr} />
          {lvl >= 4 && <Path d="M38,47 l5,5" stroke={tr} strokeWidth={2.5} />}
        </G>
      );
    case 'tower':
      return (
        <G>
          <Shadow rx={18} />
          <Box hw={12} h={34} {...WOOD} />
          <Box hw={18} h={6} y={30} top="#e3bd82" left="#a87840" right="#8a6031" />
          <Roof hw={20} y={20} h={16} left="#3d9be8" right="#2c78b8" />
          <Line x1={32} y1={4} x2={32} y2={-2} stroke="#5b4630" strokeWidth={1.5} />
          <Rect x={28} y={44} width={4} height={7} fill="#3b2a18" /><Rect x={35} y={50} width={4} height={7} fill="#3b2a18" opacity={lvl >= 3 ? 1 : 0} />
          <Rect x={20} y={28} width={24} height={2} fill={tr} opacity={lvl >= 4 ? 1 : 0} />
        </G>
      );
    case 'mortar':
      return (
        <G>
          <Shadow rx={22} />
          <Box hw={21} h={9} {...STONE} />
          <Ellipse cx={32} cy={55} rx={15} ry={7.5} fill="#6b6f7a" />
          <Ellipse cx={32} cy={50} rx={11} ry={6} fill="#2b2f38" /><Rect x={21} y={42} width={22} height={9} fill="#2b2f38" />
          <Ellipse cx={32} cy={42} rx={11} ry={6} fill="#454a57" /><Ellipse cx={32} cy={42} rx={7.5} ry={4} fill="#101216" />
          <Ellipse cx={32} cy={50} rx={11.5} ry={2} fill={tr} opacity={lvl >= 4 ? 0.9 : 0} />
        </G>
      );
    case 'builder':
      return (
        <G>
          <Shadow rx={18} />
          <Box hw={15} h={12} {...WOOD} />
          <Roof hw={18} y={52} h={14} left="#f0a81e" right="#cf8a0c" />
          <Rect x={34} y={58} width={5} height={8} fill="#3b2a18" />
          <Line x1={16} y1={66} x2={24} y2={56} stroke="#5b4630" strokeWidth={2} /><Rect x={21} y={52} width={8} height={4.5} rx={1} fill="#8f98a3" transform="rotate(-40 25 54)" />
        </G>
      );
    case 'palm':
      return (
        <G>
          <Shadow rx={12} />
          <Path d="M31,66 Q28,50 34,34" stroke="#8a6031" strokeWidth={4} fill="none" />
          {[[-16, 4], [16, 4], [-11, -10], [12, -10], [0, -15]].map(([dx, dy], i) => <Path key={i} d={`M34,34 Q${34 + dx / 2},${26 + dy / 2} ${34 + dx},${36 + dy}`} stroke={i % 2 ? '#2f9a5c' : '#3fb872'} strokeWidth={5} strokeLinecap="round" fill="none" />)}
          <Circle cx={33} cy={36} r={2.2} fill="#6e4520" />
        </G>
      );
    case 'fire':
      return (
        <G>
          <Shadow rx={12} />
          <Line x1={24} y1={68} x2={40} y2={62} stroke="#6e4520" strokeWidth={4} strokeLinecap="round" /><Line x1={24} y1={62} x2={40} y2={68} stroke="#8a6031" strokeWidth={4} strokeLinecap="round" />
          <Path d="M32,64 Q23,56 30,48 Q31,54 34,44 Q42,54 32,64 Z" fill="#f0621e" /><Path d="M32,63 Q28,58 32,53 Q36,58 32,63 Z" fill="#ffe27a" />
        </G>
      );
    case 'flag':
      return (
        <G>
          <Shadow rx={8} />
          <Line x1={32} y1={66} x2={32} y2={26} stroke="#5b4630" strokeWidth={2.5} />
          <Path d="M32,27 Q40,23 48,28 L48,40 Q40,35 32,39 Z" fill="#e8553d" /><Circle cx={40} cy={32} r={3} fill="#ffe27a" />
          <Circle cx={32} cy={25} r={2} fill="#ffd23f" />
        </G>
      );
    case 'statue':
      return (
        <G>
          <Shadow rx={12} />
          <Box hw={11} h={8} {...STONE} />
          <Path d="M27,56 L27,42 Q27,36 32,36 Q37,36 37,42 L37,56 Z" fill="#ffd23f" /><Circle cx={32} cy={32} r={5} fill="#ffe27a" />
          <Line x1={37} y1={44} x2={44} y2={34} stroke="#ffd23f" strokeWidth={3} strokeLinecap="round" /><Path d="M44,36 L44,24" stroke="#f2b632" strokeWidth={2} />
        </G>
      );
    case 'rock':
      return (
        <G>
          <Shadow rx={16} />
          <Polygon points="16,66 20,52 30,46 44,50 50,62 40,70 24,71" fill="#8f95a1" />
          <Polygon points="30,46 44,50 50,62 40,70 34,56" fill="#727783" /><Polygon points="20,52 30,46 34,56 24,60" fill="#aab0bb" />
        </G>
      );
    case 'bush':
      return (
        <G>
          <Shadow rx={15} />
          <Circle cx={24} cy={60} r={9} fill="#2f8a52" /><Circle cx={38} cy={60} r={10} fill="#27784a" /><Circle cx={31} cy={53} r={9} fill="#3fa868" />
          <Circle cx={27} cy={55} r={1.6} fill="#e8553d" /><Circle cx={38} cy={57} r={1.6} fill="#e8553d" /><Circle cx={33} cy={63} r={1.6} fill="#e8553d" />
        </G>
      );
  }
}

const Site = () => (
  <G>
    <Shadow />
    <Polygon points="8,64 32,52 56,64 32,76" fill="#c9a36a" />
    <Path d="M12,62 V38 M52,62 V38 M32,72 V46 M12,44 L32,54 L52,44 M12,54 L32,64 L52,54" stroke="#8a6031" strokeWidth={2.5} fill="none" />
    <Polygon points="24,60 32,50 40,60 32,64" fill="#f0a81e" />
  </G>
);
const Rubble = () => (
  <G>
    <Polygon points="12,64 32,54 52,64 32,74" fill="#5b5148" opacity={0.7} />
    <Polygon points="20,64 26,58 31,65 25,69" fill="#8d8473" /><Polygon points="34,62 41,58 44,65 37,68" fill="#6f675b" /><Polygon points="27,60 33,56 36,60 31,63" fill="#a89f8c" />
  </G>
);

// Illustrations peintes (fond transparent, 320x360, socle centré en bas). Les types absents gardent le dessin vectoriel.
const ART: Partial<Record<BType, any>> = {
  hq: require('../../assets/art/hq.png'), goldmine: require('../../assets/art/goldmine.png'), sawmill: require('../../assets/art/sawmill.png'),
  goldstore: require('../../assets/art/goldstore.png'), woodstore: require('../../assets/art/woodstore.png'), barracks: require('../../assets/art/barracks.png'),
  camp: require('../../assets/art/camp.png'), cannon: require('../../assets/art/cannon.png'), tower: require('../../assets/art/tower.png'),
};

export const BuildingSprite = React.memo(function BuildingSprite({ type, level, site, rubble, size = 64 }: { type: BType; level: number; site?: boolean; rubble?: boolean; size?: number }) {
  const img = !rubble && !site ? ART[type] : null;
  if (img) {
    const k = size / 64, w = 94 * k, h = 105.75 * k; // socle ≈ largeur d'une case
    return (
      <View style={{ width: size, height: (size * 84) / 64 }}>
        <Image source={img} style={{ position: 'absolute', left: (size - w) / 2, bottom: -7 * k, width: w, height: h }} resizeMode="contain" />
      </View>
    );
  }
  return (
    <Svg width={size} height={(size * 84) / 64} viewBox="0 -4 64 84">
      {rubble ? <Rubble /> : site ? <Site /> : art(type, level)}
    </Svg>
  );
});

export const TroopSprite = React.memo(function TroopSprite({ kind, size = 22 }: { kind: TroopId; size?: number }) {
  const c = T[kind].color;
  const big = kind === 'brute';
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 20 24">
      <Ellipse cx={10} cy={22} rx={big ? 7 : 5} ry={2} fill="#000" opacity={0.25} />
      <Rect x={big ? 3 : 5.5} y={10} width={big ? 14 : 9} height={big ? 11 : 10} rx={3.5} fill={c} stroke="#1d2433" strokeWidth={1} />
      <Circle cx={10} cy={7} r={big ? 5 : 4.2} fill="#f6d2ad" stroke="#1d2433" strokeWidth={1} />
      {kind === 'mousse' && <Path d="M6,5 Q10,0 14,5 Z" fill="#e8553d" stroke="#1d2433" strokeWidth={0.8} />}
      {kind === 'archer' && <Path d="M16,9 Q20,14 16,20" stroke="#6e4520" strokeWidth={1.6} fill="none" />}
      {kind === 'brute' && <Rect x={4.5} y={1.5} width={11} height={3} rx={1} fill="#5b4630" />}
      {kind === 'sapeur' && <G><Circle cx={17} cy={15} r={3} fill="#1d2433" /><Path d="M17,12 l1.5,-3" stroke="#f0621e" strokeWidth={1.2} /></G>}
    </Svg>
  );
});
