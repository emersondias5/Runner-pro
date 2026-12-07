import React from 'react';
import { Text, View } from 'react-native';
import { DN, T, addD, coach, ddmm, dur, fP, fT, lvl, mon, steps, streak, today, wkKm } from '../lib/plan';
import { Btn, C, Card, Ring, Step, Tag, s } from '../ui';

export default function Home({ st, go }) {
  const t = today();
  const ss = st.plan.s;
  const runs = st.runs;
  const td = ss.find((x) => x.date === t && !x.done) || ss.find((x) => x.date === t);
  const m = mon(t);
  const wp = ss.filter((x) => x.date >= m && x.date < addD(m, 7));
  const pk = wp.reduce((a, x) => a + x.km, 0);
  const dk = wkKm(runs, m);
  const nx = ss.find((x) => !x.done && x.date > t);
  const last = runs.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3);
  const dateLabel = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <View>
      <Text style={s.mu}>{dateLabel}</Text>
      <Text style={s.h1}>Olá, {st.name}! Vamos correr?</Text>

      <View style={[s.row, s.sp, { marginVertical: 14 }]} accessibilityLabel="Semana">
        {DN.map((n, i) => {
          const d = addD(m, i);
          const x = wp.find((y) => y.date === d);
          const done = x && x.done;
          return (
            <View key={i} style={{ alignItems: 'center' }}>
              <Text style={{ color: C.mu, fontSize: 12 }}>{n}</Text>
              <View
                style={{
                  width: 38, height: 38, borderRadius: 19, marginTop: 4, alignItems: 'center', justifyContent: 'center',
                  borderWidth: 2, borderColor: done ? C.li : x ? C.or : C.ln, backgroundColor: done ? C.li : 'transparent',
                  shadowColor: C.li, shadowOpacity: d === t ? 0.7 : 0, shadowRadius: 5,
                }}
              >
                <Text style={{ color: done ? C.bg : C.tx, fontWeight: '600' }}>{x ? (done ? '✓' : x.km.toFixed(0)) : ''}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={{ borderWidth: 1, borderColor: C.li, backgroundColor: '#171b10', borderRadius: 20, padding: 18 }}>
        {td ? (
          <View>
            <View style={[s.row, s.sp]}>
              <Tag on>Treino de hoje</Tag>
              {!!td.done && <Tag on>Concluído</Tag>}
            </View>
            <Text style={[s.h2, { marginTop: 10 }]}>{T[td.ty][0]}</Text>
            <View style={[s.row, { flexWrap: 'wrap', gap: 0 }]}>
              <Tag>{td.km.toFixed(1)} km</Tag>
              <Tag>~{Math.round(dur(td) / 60)} min</Tag>
              <Tag>{fP(td.pace)} /km</Tag>
              <Tag>{T[td.ty][2]}</Tag>
            </View>
            <Text style={[s.mu, { marginVertical: 8 }]}>{T[td.ty][3]}</Text>
            {steps(td).map((x, i) => <Step key={i} {...x} />)}
            <Btn title="INICIAR CORRIDA" onPress={() => go('run')} style={{ marginTop: 12 }} />
          </View>
        ) : (
          <View>
            <Text style={[s.h2, { marginTop: 0 }]}>Hoje é dia de descanso</Text>
            <Text style={s.mu}>
              {nx ? 'Próximo: ' + T[nx.ty][0] + ', ' + nx.km.toFixed(1) + ' km em ' + ddmm(nx.date) + '.' : 'Plano concluído! Gere um novo em Mais.'}
            </Text>
            <Btn kind="ghost" title="Corrida livre" onPress={() => go('run')} style={{ marginTop: 12 }} />
          </View>
        )}
      </View>

      <Card style={[s.row, { marginTop: 12 }]}>
        <Ring p={pk ? dk / pk : 0} />
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>Meta da semana</Text>
          <Text style={s.mu}>{dk.toFixed(1)} de {pk.toFixed(1)} km</Text>
          <Text style={s.mu}>🔥 {streak(runs)} dias seguidos · Nível {lvl(runs)}</Text>
        </View>
      </Card>

      <Text style={s.h2}>Seu treinador</Text>
      {coach(runs).map((c, i) => <Card key={i}><Text style={s.tx}>{c}</Text></Card>)}

      <Text style={s.h2}>Últimas corridas</Text>
      {last.length ? last.map((r, i) => (
        <Card key={i} style={[s.row, s.sp]}>
          <Text style={s.tx}><Text style={{ fontWeight: '700' }}>{ddmm(r.date)}</Text> <Text style={s.mu}>{r.km.toFixed(2)} km</Text></Text>
          <Text style={s.mu}>{fT(r.sec)} · {fP(r.sec / 60 / r.km)} /km{r.hr ? ' · ♥ ' + r.hr : ''}</Text>
        </Card>
      )) : <Card><Text style={s.mu}>Sem corridas ainda.</Text></Card>}
    </View>
  );
}
