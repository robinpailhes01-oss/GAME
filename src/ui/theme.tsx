import React from 'react';
import { Platform, Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

export const C = {
  sea: '#1b8fb3', seaDeep: '#12708f', ink: '#1d2433', paper: '#fbf3e0', paperDark: '#efe2c4',
  coral: '#e8553d', green: '#35b56a', blue: '#3d9be8', gold: '#ffc93c', gem: '#b06cf5', grey: '#9aa3ad', white: '#fff',
};

export const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };

export function Btn({ label, sub, color = C.green, onPress, disabled, style, small }: { label: string; sub?: string; color?: string; onPress?: () => void; disabled?: boolean; style?: ViewStyle; small?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label}
      onPress={() => { if (!disabled) { buzz(); onPress?.(); } }}
      style={({ pressed }) => [s.btn, { backgroundColor: disabled ? C.grey : color, transform: [{ translateY: pressed ? 3 : 0 }], borderBottomWidth: pressed ? 2 : 5 }, small && { paddingVertical: 6, paddingHorizontal: 10, minHeight: 36 }, style]}>
      <Text style={[s.btnT, small && { fontSize: 13 }]} numberOfLines={1}>{label}</Text>
      {!!sub && <Text style={s.btnS} numberOfLines={1}>{sub}</Text>}
    </Pressable>
  );
}

export function Bar({ value, color = C.green, height = 10, style }: { value: number; color?: string; height?: number; style?: ViewStyle }) {
  return (
    <View style={[{ height, backgroundColor: '#00000033', borderRadius: height / 2, overflow: 'hidden' }, style]}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: '100%', backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

export const Txt = ({ children, style, ...p }: { children: React.ReactNode; style?: TextStyle | TextStyle[]; numberOfLines?: number }) => <Text style={[s.txt, style as any]} {...p}>{children}</Text>;

export const s = StyleSheet.create({
  btn: { minHeight: 46, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, borderColor: C.ink, borderBottomWidth: 5, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: '#fff', fontWeight: '900', fontSize: 15, textShadowColor: '#0006', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  btnS: { color: '#fff', fontWeight: '700', fontSize: 12, opacity: 0.95 },
  txt: { color: C.ink, fontWeight: '700', fontSize: 14 },
  panel: { backgroundColor: C.paper, borderRadius: 20, borderWidth: 3, borderColor: C.ink, padding: 14 },
  pill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0d2f3dcc', borderRadius: 14, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1.5, borderColor: '#ffffff40' },
  pillT: { color: '#fff', fontWeight: '900', fontSize: 13 },
  h1: { fontSize: 20, fontWeight: '900', color: C.ink },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 2, borderColor: C.ink, padding: 10 },
});
