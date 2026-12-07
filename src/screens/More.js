import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, Text, View } from 'react-native';
import { bestStreak, best5, fP, fT, lvl, lvlName, sumKm, today, xp } from '../lib/plan';
import { Health, healthName, inExpoGo, mergeImported } from '../lib/health';
import { wipe, emptyState } from '../lib/store';
import { Bar, Btn, C, Card, s } from '../ui';

const EX = [
  ['Agachamentos', '3×15', '45 s'],
  ['Afundos', '3×10 por perna', '45 s'],
  ['Elevação de panturrilha', '3×20', '30 s'],
  ['Prancha', '3×30–45 s', '30 s'],
  ['Abdominais', '3×15', '30 s'],
  ['Flexões', '3×10', '45 s'],
  ['Mobilidade de quadril e tornozelo', '2×10 por lado', '20 s'],
];

const Toggle = ({ label, hint, value, onChange }) => (
  <View style={[s.row, s.sp, { minHeight: 48 }]}>
    <View style={{ flex: 1 }}>
      <Text style={s.tx}>{label}</Text>
      {!!hint && <Text style={s.mu}>{hint}</Text>}
    </View>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: C.li, false: C.ln }} thumbColor="#fff" accessibilityLabel={label} />
  </View>
);

function HealthCard({ st, set, notify }) {
  const [avail, setAvail] = useState(null);
  const [busy, setBusy] = useState(false);
  const h = st.health;

  useEffect(() => { Health.available().then(setAvail).catch(() => setAvail(false)); }, []);

  const doImport = async (days, quiet) => {
    const got = await Health.importRuns(days);
    const { added } = mergeImported(st.runs, got);
    set((o) => ({ ...o, runs: mergeImported(o.runs, got).runs, health: { ...o.health, lastSync: new Date().toISOString() } }));
    if (!quiet || added) notify(added ? added + ' corrida(s) importada(s) do ' + healthName + '.' : 'Nenhuma corrida nova no ' + healthName + '.');
  };

  const connect = async () => {
    setBusy(true);
    try {
      const ok = await Health.connect();
      if (!ok) {
        notify('Permissão não concedida. Você pode liberar depois nos ajustes do ' + healthName + '.');
      } else {
        set((o) => ({ ...o, health: { ...o.health, connected: true } }));
        await doImport(90, true);
        notify('Conectado ao ' + healthName + '!');
      }
    } catch (e) {
      notify('Não foi possível conectar: ' + e.message);
    }
    setBusy(false);
  };

  const sync = async () => {
    setBusy(true);
    try { await doImport(90); } catch (e) { notify('Falha ao importar: ' + e.message); }
    setBusy(false);
  };

  const openSettings = () => {
    if (Platform.OS === 'ios') Linking.openURL('x-apple-health://').catch(() => Linking.openSettings());
    else {
      try { require('react-native-health-connect').openHealthConnectSettings(); } catch (e) { Linking.openSettings(); }
    }
  };

  if (inExpoGo) {
    return (
      <Card>
        <Text style={s.h3}>{healthName}</Text>
        <Text style={[s.mu, { marginTop: 6 }]}>
          Você está usando a versão de teste (Expo Go). A conexão com o {healthName} só funciona no app instalado pelo TestFlight.
        </Text>
      </Card>
    );
  }

  return (
    <Card accent={h.connected}>
      <View style={[s.row, s.sp]}>
        <Text style={s.h3}>{healthName}</Text>
        <Text style={{ color: h.connected ? C.li : C.mu }}>{h.connected ? 'Conectado' : 'Desconectado'}</Text>
      </View>
      <Text style={[s.mu, { marginVertical: 6 }]}>
        Importa corridas e frequência cardíaca (de um relógio, por exemplo) e salva as corridas feitas no RUNNER PRO.
      </Text>
      {avail === false && (
        <Text style={{ color: C.or, marginBottom: 6 }}>
          {Platform.OS === 'ios' ? 'O app Saúde não está disponível neste aparelho.' : 'Instale ou atualize o Health Connect pela Play Store.'}
        </Text>
      )}
      {!h.connected ? (
        <Btn title={busy ? 'Conectando…' : 'Conectar'} onPress={connect} disabled={busy || avail === false} />
      ) : (
        <View>
          <Toggle
            label="Salvar corridas automaticamente"
            value={h.autoSave}
            onChange={(v) => set((o) => ({ ...o, health: { ...o.health, autoSave: v } }))}
          />
          <Text style={[s.mu, { marginBottom: 8 }]}>
            Última importação: {h.lastSync ? new Date(h.lastSync).toLocaleString('pt-BR') : 'nunca'}
          </Text>
          <Btn kind="ghost" title={busy ? 'Importando…' : 'Importar corridas (90 dias)'} onPress={sync} disabled={busy} />
          <Btn kind="ghost" title="Gerenciar permissões" onPress={openSettings} style={{ marginTop: 8 }} />
          <Pressable
            accessibilityRole="button"
            onPress={() => set((o) => ({ ...o, health: { ...o.health, connected: false } }))}
            style={{ minHeight: 44, justifyContent: 'center', marginTop: 4 }}
          >
            <Text style={{ color: C.or }}>Desconectar (para de sincronizar)</Text>
          </Pressable>
        </View>
      )}
    </Card>
  );
}

export default function More({ st, set, notify, editProfile }) {
  const r = st.runs;
  const tot = sumKm(r);
  const mx = Math.max(0, ...r.map((x) => x.km));
  const n = r.length;
  const L = lvl(r);
  const M = [
    ['Primeira corrida', n >= 1], ['5 km numa corrida', mx >= 5], ['10 km numa corrida', mx >= 10],
    ['3 dias seguidos', bestStreak(r) >= 3], ['7 dias seguidos', bestStreak(r) >= 7],
    ['50 km no total', tot >= 50], ['10 corridas', n >= 10], ['Nível 3', L >= 3],
  ];
  const mk = sumKm(r.filter((x) => x.date.startsWith(today().slice(0, 7))));
  const goal = st.p.level === 'iniciante' ? 30 : st.p.level === 'intermediario' ? 60 : 100;
  const b5 = best5(r, st.p);
  const doneToday = st.str[today()] || [];

  const toggleEx = (k) =>
    set((o) => {
      const a = o.str[today()] || [];
      return { ...o, str: { ...o.str, [today()]: a.includes(k) ? a.filter((x) => x !== k) : [...a, k] } };
    });

  const reset = () =>
    Alert.alert('Apagar todos os dados?', 'Perfil, plano e corridas deste aparelho serão apagados. Isso não apaga nada do ' + healthName + '.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: async () => { await wipe(); set(emptyState()); } },
    ]);

  return (
    <View>
      <Text style={s.h1}>Mais</Text>

      <Text style={s.h2}>Saúde e relógio</Text>
      <HealthCard st={st} set={set} notify={notify} />

      <Text style={s.h2}>Conquistas</Text>
      <Card style={[s.row, s.sp]}>
        <Text style={s.h3}>Nível {L} · {lvlName(r)}</Text>
        <Text style={s.mu}>{xp(r)} XP</Text>
      </Card>
      <Card>
        <Text style={s.h3}>Desafio do mês: {goal} km</Text>
        <Bar p={mk / goal} />
        <Text style={s.mu}>{mk.toFixed(1)} km percorridos</Text>
      </Card>
      <View style={s.grid}>
        {M.map(([l, o]) => (
          <Card key={l} style={[s.half, { opacity: o ? 1 : 0.4, borderColor: o ? C.li : C.ln }]}>
            <Text style={[s.tx, { fontWeight: '700' }]}>{o ? '🏅' : '🔒'} {l}</Text>
          </Card>
        ))}
      </View>
      {n > 0 && (
        <View>
          <Text style={[s.h3, { marginTop: 14 }]}>Recordes pessoais</Text>
          {[
            ['Corrida mais longa', mx.toFixed(2) + ' km'],
            ['Melhor ritmo', fP(Math.min(...r.map((x) => x.sec / 60 / x.km))) + ' /km'],
            ['Melhor 5 km', b5 ? fT(b5 * 60) : '—'],
          ].map(([a, b]) => (
            <Card key={a} style={[s.row, s.sp]}><Text style={s.tx}>{a}</Text><Text style={{ color: C.li, fontWeight: '700' }}>{b}</Text></Card>
          ))}
        </View>
      )}

      <Text style={s.h2}>Fortalecimento</Text>
      {EX.map(([name, sets, rest], k) => {
        const on = doneToday.includes(k);
        return (
          <Pressable key={k} onPress={() => toggleEx(k)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
            <Card accent={on} style={[s.row, s.sp]}>
              <Text style={[s.tx, { flex: 1 }]}>{on ? '✓ ' : '○ '}{name}</Text>
              <Text style={s.mu}>{sets} · {rest}</Text>
            </Card>
          </Pressable>
        );
      })}

      <Text style={s.h2}>Durante a corrida</Text>
      <Card>
        <Toggle label="Avisos por voz a cada km" value={st.voice} onChange={(v) => set((o) => ({ ...o, voice: v }))} />
      </Card>

      <Text style={s.h2}>Segurança e saúde</Text>
      <Card>
        <Text style={s.mu}>
          Aqueça sempre antes e desacelere ao final. Aumente o volume aos poucos (máx. ~10% por semana). Pare ao sentir dor no peito,
          tontura, falta de ar incomum ou dor aguda. Este app não substitui avaliação médica ou orientação profissional.
        </Text>
      </Card>

      <Text style={s.h2}>Conta</Text>
      <Btn kind="ghost" title="Atualizar perfil e gerar novo plano" onPress={editProfile} />
      <Btn kind="ghost" title="Apagar dados do aparelho" onPress={reset} style={{ marginTop: 10 }} />
    </View>
  );
}
