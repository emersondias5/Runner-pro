import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DN, GOALS, T, addD, ddmm, dur, fP, mon, today } from '../lib/plan';
import { Btn, C, Card, Tag, s } from '../ui';

function Session({ x, onMove }) {
  const [moving, setMoving] = useState(false);
  const t = T[x.ty];
  const m = mon(x.date);
  return (
    <Card accent={!!x.done}>
      <View style={[s.row, s.sp]}>
        <Text style={s.h3}>{t[0]}</Text>
        {x.done ? <Tag on>Concluído</Tag> : x.light ? <Tag>Semana leve</Tag> : null}
      </View>
      <View style={[s.row, { flexWrap: 'wrap', gap: 0, marginTop: 6 }]}>
        <Tag>{x.km.toFixed(1)} km</Tag>
        <Tag>~{Math.round(dur(x) / 60)} min</Tag>
        <Tag>{fP(x.pace)} /km</Tag>
      </View>
      <Text style={s.mu}>{t[2]}. {t[3]}</Text>
      {!x.done && (
        <Pressable onPress={() => setMoving(!moving)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: C.or }}>{moving ? 'Fechar' : 'Mover para outro dia'}</Text>
        </Pressable>
      )}
      {moving && (
        <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
          {DN.map((n, i) => {
            const d = addD(m, i);
            const on = d === x.date;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                onPress={() => { onMove(d); setMoving(false); }}
                style={{ borderWidth: 1, borderColor: on ? C.li : C.ln, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, minHeight: 44 }}
              >
                <Text style={{ color: on ? C.li : C.tx, fontSize: 13 }}>{n} {ddmm(d)}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Card>
  );
}

export default function PlanScreen({ st, set, go }) {
  const [wo, setWo] = useState(0);
  const m = addD(mon(today()), wo * 7);
  const ss = st.plan.s;
  const wsess = ss.filter((x) => x.date >= m && x.date < addD(m, 7));
  const used = new Set(wsess.map((x) => x.date));
  const free = [0, 1, 2, 3, 4, 5, 6].map((i) => addD(m, i)).filter((d) => !used.has(d));
  const strDays = free.filter((d, i) => i % 2 === 0).slice(0, 2);

  const move = (id, d) =>
    set((o) => ({ ...o, plan: { ...o.plan, s: o.plan.s.map((x) => (x.id === id ? { ...x, date: d } : x)) } }));

  return (
    <View>
      <Text style={s.h1}>Plano</Text>
      <Text style={s.mu}>
        {GOALS[st.plan.goal][0]} · {ss.filter((x) => x.done).length}/{ss.length} treinos concluídos
      </Text>
      <View style={[s.row, s.sp, { marginVertical: 12 }]}>
        <Btn kind="ghost" small title="‹ Anterior" onPress={() => setWo(wo - 1)} />
        <Text style={[s.tx, { fontWeight: '700' }]}>Semana de {ddmm(m)}</Text>
        <Btn kind="ghost" small title="Próxima ›" onPress={() => setWo(wo + 1)} />
      </View>
      {DN.map((n, i) => {
        const d = addD(m, i);
        const xs = wsess.filter((x) => x.date === d);
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 }}>
            <View style={{ width: 48, paddingTop: 10 }}>
              <Text style={{ color: d === today() ? C.li : C.tx, fontWeight: '800', fontSize: 20 }}>{n}</Text>
              <Text style={s.mu}>{d.slice(8)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              {xs.length ? (
                xs.map((x) => <Session key={x.id} x={x} onMove={(nd) => move(x.id, nd)} />)
              ) : strDays.includes(d) ? (
                <Card>
                  <Pressable onPress={() => go('more')} accessibilityRole="button">
                    <Text style={s.tx}>Fortalecimento <Text style={{ color: C.or }}>ver exercícios</Text></Text>
                  </Pressable>
                </Card>
              ) : (
                <Card><Text style={s.mu}>Descanso</Text></Card>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}
