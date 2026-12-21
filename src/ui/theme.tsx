import React from 'react';
import { Platform, Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

export const C = {
  sea: '#218fb5', seaDeep: '#14557c', ink: '#203348', paper: '#fff0cf', paperDark: '#ebd3a5',
  coral: '#e64330', green: '#55bb32', blue: '#339de0', gold: '#ffc53d', gem: '#ae54df', grey: '#999da1', white: '#fff',
  navy: '#203e5e', navyLight: '#416b91', wood: '#59331f', woodLight: '#94603a',
  rim: '#f9cc70', rimDark: '#9b652e', cream: '#fff8e7',
};

export const buzz = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

const shadow: TextStyle = {
  textShadowColor: '#14202eee',
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 2,
};

const raised: ViewStyle = {
  shadowColor: '#27180e',
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.38,
  shadowRadius: 3,
  elevation: 4,
};

function shade(color: string, factor: number) {
  const hex = color.replace('#', '');
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
  if (!/^[\da-f]{6}$/i.test(full)) return '#26354a';
  return '#' + [0, 2, 4].map(i =>
    Math.round(parseInt(full.slice(i, i + 2), 16) * factor).toString(16).padStart(2, '0')
  ).join('');
}

export function Btn({
  label, sub, color = C.green, onPress, disabled, style, small, icon, big, round,
}: {
  label: string;
  sub?: string;
  color?: string;
  onPress?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  small?: boolean;
  icon?: string;
  big?: boolean;
  round?: boolean;
}) {
  const face = disabled ? C.grey : color;
  const dark = shade(face, 0.48);
  const radius = round ? 60 : big ? 18 : small ? 12 : 14;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={() => { if (!disabled) { buzz(); onPress?.(); } }}
      style={({ pressed }) => [
        s.btn,
        {
          backgroundColor: big || round ? C.rimDark : dark,
          borderColor: big || round ? '#54301d' : shade(face, 0.36),
          borderRadius: radius,
          transform: [{ translateY: pressed ? 3 : 0 }],
          borderBottomWidth: pressed ? 2 : big ? 5 : 4,
        },
        small && { minHeight: 44 },
        big && { minHeight: 100 },
        round && { minWidth: 46, minHeight: 46 },
        style,
      ]}>
      {({ pressed }) => (
        <View style={[
          s.btnRim,
          {
            borderRadius: radius - 2,
            backgroundColor: big || round ? C.rim : dark,
            padding: big ? 3 : round ? 2 : 0,
          },
        ]}>
          <View style={[
            s.btnFace,
            {
              backgroundColor: face,
              borderColor: dark,
              borderRadius: radius - (big ? 5 : 3),
              borderBottomWidth: pressed ? 2 : big ? 6 : 3,
              paddingHorizontal: big ? 3 : small ? 6 : 9,
              paddingVertical: big ? 5 : small ? 4 : 7,
            },
          ]}>
            <View pointerEvents="none" style={[s.faceEdge, { borderRadius: radius - (big ? 7 : 5) }]} />
            <View pointerEvents="none" style={s.faceLight} />
            <View pointerEvents="none" style={s.faceShade} />
            <View pointerEvents="none" style={s.faceGlint} />
            {!!icon && <Text style={[s.btnIcon, big && { fontSize: 38, lineHeight: 44 }]}>{icon}</Text>}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[
                s.btnT,
                small && { fontSize: 13 },
                big && { fontSize: 21, lineHeight: 26 },
                round && { fontSize: 21, lineHeight: 26 },
              ]}>
              {label}
            </Text>
            {!!sub && (
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.btnS, big && { fontSize: 12 }]}>
                {sub}
              </Text>
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function Bar({ value, color = C.green, height = 10, style }: {
  value: number;
  color?: string;
  height?: number;
  style?: ViewStyle;
}) {
  return (
    <View style={[s.track, { height, borderRadius: height / 2, borderWidth: height >= 7 ? 1 : 0 }, style]}>
      <View style={{
        width: `${Math.max(0, Math.min(1, value)) * 100}%`,
        height: '100%',
        backgroundColor: color,
        borderRadius: height / 2,
        overflow: 'hidden',
      }}>
        <View style={s.barLight} />
        <View style={s.barShade} />
      </View>
    </View>
  );
}

export const Txt = ({ children, style, ...p }: {
  children: React.ReactNode;
  style?: TextStyle | TextStyle[];
  numberOfLines?: number;
}) => <Text style={[s.txt, style]} {...p}>{children}</Text>;

export const s = StyleSheet.create({
  btn: {
    ...raised,
    minHeight: 48,
    minWidth: 44,
    borderWidth: 2,
    borderRadius: 14,
    borderBottomWidth: 4,
    justifyContent: 'center',
  },
  btnRim: {
    flexGrow: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  btnFace: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  faceEdge: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderWidth: 1.5,
    borderTopWidth: 2,
    borderColor: '#ffffff42',
    borderTopColor: '#fffac69c',
  },
  faceLight: {
    position: 'absolute',
    top: 0,
    left: '-8%',
    width: '116%',
    height: '52%',
    backgroundColor: '#ffffff22',
    borderBottomLeftRadius: 100,
    borderBottomRightRadius: 100,
  },
  faceShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '14%',
    backgroundColor: '#35170013',
  },
  faceGlint: {
    position: 'absolute',
    left: 7,
    top: 5,
    width: 9,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#fffbdc99',
    transform: [{ rotate: '-25deg' }],
  },
  btnIcon: {
    fontSize: 25,
    lineHeight: 30,
    textAlign: 'center',
    ...shadow,
  },
  btnT: {
    ...shadow,
    color: C.white,
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center',
    maxWidth: '100%',
    letterSpacing: -0.35,
  },
  btnS: {
    ...shadow,
    color: '#fff8dc',
    fontWeight: '800',
    fontSize: 11,
    textAlign: 'center',
    maxWidth: '100%',
  },
  track: {
    backgroundColor: '#102c46',
    borderColor: '#102438',
    overflow: 'hidden',
  },
  barLight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: '#ffffff40',
  },
  barShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '20%',
    backgroundColor: '#190e182b',
  },
  txt: {
    color: C.ink,
    fontWeight: '700',
    fontSize: 14,
  },
  panel: {
    ...raised,
    backgroundColor: C.paper,
    borderRadius: 21,
    borderWidth: 5,
    borderBottomWidth: 8,
    borderTopColor: '#986038',
    borderLeftColor: '#794529',
    borderRightColor: '#67391f',
    borderBottomColor: '#492817',
    borderColor: C.wood,
    padding: 13,
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 10,
  },
  pill: {
    ...raised,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.navy,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 2,
    borderTopColor: '#f7d88e',
    borderLeftColor: '#c8964f',
    borderRightColor: '#a6753b',
    borderBottomColor: '#81512a',
    borderBottomWidth: 3,
    borderColor: C.rimDark,
  },
  pillT: {
    ...shadow,
    color: C.white,
    fontWeight: '900',
    fontSize: 15,
    letterSpacing: -0.25,
  },
  h1: {
    fontSize: 21,
    fontWeight: '900',
    color: C.ink,
    letterSpacing: -0.5,
    textShadowColor: '#ffffffba',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  card: {
    backgroundColor: C.cream,
    borderRadius: 13,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: '#c4a273',
    borderTopColor: '#d6bc8e',
    borderBottomColor: '#b48d5e',
    padding: 10,
    shadowColor: '#613b1b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 2,
    elevation: 2,
  },
});
