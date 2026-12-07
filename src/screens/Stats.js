import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { T, addD, best5, ddmm, fP, fT, mon, sumKm, today, wkKm } from '../lib/plan';
import { C, Card, s } from '../ui';

const Box = ({ v, l, color }) => (
  <Card style={s.half}>
    <Text style={[s.big, { fontSize: 36 }, color ? { color } : null]}>{v}</Text>
    <Text style={s.mu}>{l}</Text>
  </Card>
);

export default function Stats({ st }) {
  const r = st.runs.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const km = sumKm(r);
  const sec = r.reduce((t, x) => t + x.sec, 0);
  const cal = r.reduce((t, x) => t + (x.kcal || Math.round(x.km * (st.p.wt || 70) * 1.036)), 0);
  const b5 = best5(r, st.p);
  const hrRuns = r.filter((x) => x.hr);
  const W = [...Array(8)].map((_, i) => wkKm(r, addD(mon(today()), -(7 - i) * 7)));
  const mxw = Math.max(1, ...W);
  const L = r.slice(-10).map((x) => x.sec / 60 / x.km);
  const lo = Math.min(...L);
  const hi = Math.max(...L);
  const pts = L.map((v, i) => i * (290 / Math.max(1, L.length - 1)) + 5 + ',' + (hi === lo ? 50 : 10 + ((v - lo) / (hi - lo)) * 80)).join(' ');

  return (
    <View>
      <Text style={s.h1}>Evolução</Text>
      <View style={[s.grid, { marginTop: 8 }]}>
        <Box v={km.toFixed(1)} l="km totais" color={C.li} />
        <Box v={fT(sec)} l="tempo total" />
        <Box v={fP(km ? sec / 60 / km : 0)} l="ritmo médio /km" />
        <Box v={b5 ? fT(b5 * 60) : '—'} l="melhor 5 km" color={C.or} />
        <Box v={String(cal)} l="kcal estimadas" />
        <Box v={hrRuns.length ? String(Math.round(hrRuns.reduce((a, x) => a + x.hr, 0) / hrRuns.length)) : '—'} l="FC média (bpm)" />
      </View>

      <Text style={s.h2}>Km por semana</Text>
      <Card>
        <Svg width="100%" height={140} viewBox="0 0 310 132" accessibilityLabel="Quilômetros por semana">
          {W.map((v, i) => (
            <React.Fragment key={i}>
              <Rect x={i * 38 + 8} y={110 - (v / mxw) * 100} width="26" height={(v / mxw) * 100} rx="4" fill={i === 7 ? C.li : '#4a5a1c'} />
              <SvgText x={i * 38 + 21} y="126" fill={C.mu} fontSize="10" textAnchor="middle">{i === 7 ? 'atual' : '-' + (7 - i) + 's'}</SvgText>
            </React.Fragment>
          ))}
        </Svg>
      </Card>

      <Text style={s.h2}>Ritmo nas últimas corridas</Text>
      <Card>
        {L.length > 1 ? (
          <View>
            <Svg width="100%" height={110} viewBox="0 0 300 100" accessibilityLabel="Ritmo">
              <Polyline points={pts} fill="none" stroke={C.or} strokeWidth="3" />
            </Svg>
            <Text style={s.mu}>Mais baixo é mais rápido: de {fP(hi)} a {fP(lo)} /km</Text>
          </View>
        ) : <Text style={s.mu}>Faça 2 corridas para ver a curva.</Text>}
      </Card>

      <Text style={s.h2}>Histórico</Text>
      {r.length ? r.slice().reverse().map((x, i) => (
        <Card key={i} style={[s.row, s.sp]}>
          <View style={{ flexShrink: 1 }}>
            <Text style={[s.tx, { fontWeight: '700' }]}>{ddmm(x.date)}</Text>
            <Text style={s.mu}>{x.imported ? x.source : T[x.ty || 'leve'][0]}</Text>
          </View>
          <Text style={s.mu}>{x.km.toFixed(2)} km · {fT(x.sec)} · {fP(x.sec / 60 / x.km)}{x.hr ? ' · ♥ ' + x.hr : ''}</Text>
        </Card>
      )) : <Card><Text style={s.mu}>Nenhuma atividade registrada.</Text></Card>}
    </View>
  );
}
