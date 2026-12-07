import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

export const C = {
  bg: '#0e0f10',
  cd: '#1a1c1e',
  ln: '#2b2e31',
  tx: '#f2f4f0',
  mu: '#8f9692',
  li: '#c6f432',
  or: '#ff7a1a',
  in: '#121315',
};

export const s = StyleSheet.create({
  h1: { color: C.tx, fontSize: 32, fontWeight: '800', lineHeight: 36, letterSpacing: 0.2 },
  h2: { color: C.tx, fontSize: 22, fontWeight: '800', marginTop: 22, marginBottom: 8 },
  h3: { color: C.tx, fontSize: 18, fontWeight: '800' },
  tx: { color: C.tx, fontSize: 16, lineHeight: 22 },
  mu: { color: C.mu, fontSize: 14, lineHeight: 20 },
  big: { color: C.tx, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sp: { justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexBasis: '47%', flexGrow: 1 },
  input: {
    backgroundColor: C.in, borderWidth: 1, borderColor: C.ln, borderRadius: 10,
    padding: 12, color: C.tx, fontSize: 16, marginTop: 4, marginBottom: 12,
  },
  label: { color: C.mu, fontSize: 14 },
});

export const Card = ({ children, style, accent }) => (
  <View style={[{ backgroundColor: C.cd, borderWidth: 1, borderColor: accent ? C.li : C.ln, borderRadius: 14, padding: 14, marginVertical: 6 }, style]}>
    {children}
  </View>
);

export const Btn = ({ title, onPress, kind = 'main', small, style, disabled }) => {
  const bg = kind === 'main' ? C.li : kind === 'orange' ? C.or : 'transparent';
  const fg = kind === 'ghost' ? C.tx : C.bg;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          backgroundColor: bg, borderRadius: 12, minHeight: 48, justifyContent: 'center', alignItems: 'center',
          paddingVertical: small ? 8 : 14, paddingHorizontal: small ? 12 : 18,
          borderWidth: kind === 'ghost' ? 1 : 0, borderColor: C.ln,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        small ? null : { alignSelf: 'stretch' },
        style,
      ]}
    >
      <Text style={{ color: fg, fontWeight: '800', fontSize: small ? 16 : 20, letterSpacing: 0.3 }}>{title}</Text>
    </Pressable>
  );
};

export const Tag = ({ children, on }) => (
  <View style={{ borderWidth: 1, borderColor: on ? C.li : C.ln, borderRadius: 20, paddingVertical: 3, paddingHorizontal: 10, marginRight: 6, marginBottom: 6 }}>
    <Text style={{ color: on ? C.li : C.mu, fontSize: 13 }}>{children}</Text>
  </View>
);

export const Chip = ({ label, on, onPress }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: on }}
    onPress={onPress}
    style={{ borderWidth: 1, borderColor: on ? C.li : C.ln, backgroundColor: on ? C.li : C.cd, borderRadius: 22, paddingVertical: 10, paddingHorizontal: 16, marginRight: 8, marginBottom: 8 }}
  >
    <Text style={{ color: on ? C.bg : C.tx, fontWeight: '600' }}>{label}</Text>
  </Pressable>
);

export const Bar = ({ p }) => (
  <View style={{ height: 8, backgroundColor: '#2a2d30', borderRadius: 6, overflow: 'hidden', marginVertical: 8 }}>
    <View style={{ height: '100%', width: Math.min(100, Math.max(0, p * 100)) + '%', backgroundColor: C.li }} />
  </View>
);

export const Ring = ({ p, size = 96 }) => {
  const v = Math.min(1, Math.max(0, p || 0));
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel={'Progresso ' + Math.round(v * 100) + '%'}>
      <Circle cx="50" cy="50" r="42" fill="none" stroke={C.ln} strokeWidth="9" />
      <Circle
        cx="50" cy="50" r="42" fill="none" stroke={C.li} strokeWidth="9" strokeLinecap="round"
        strokeDasharray={v * 264 + ' 264'} transform="rotate(-90 50 50)"
      />
      <SvgText x="50" y="57" textAnchor="middle" fill={C.tx} fontSize="20" fontWeight="800">
        {Math.round(v * 100) + '%'}
      </SvgText>
    </Svg>
  );
};

export const Step = ({ t, d, main }) => (
  <View style={{ borderLeftWidth: 4, borderLeftColor: main ? C.or : C.li, paddingVertical: 6, paddingHorizontal: 12, marginVertical: 4, backgroundColor: C.in, borderTopRightRadius: 10, borderBottomRightRadius: 10 }}>
    <Text style={[s.tx, { fontWeight: '700' }]}>{t}</Text>
    <Text style={s.mu}>{d}</Text>
  </View>
);
