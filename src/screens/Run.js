import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import Svg, { Polyline } from 'react-native-svg';
import { T, adapt, coach, dur, fP, fT, haversine, today } from '../lib/plan';
import { Health, healthName } from '../lib/health';
import { Btn, C, Card, Step, Tag, s } from '../ui';

const KA = 'runner-pro-run';

function Route({ pts }) {
  if (pts.length < 2) return null;
  const a = pts.map((p) => p.lat);
  const b = pts.map((p) => p.lon);
  const x0 = Math.min(...b), x1 = Math.max(...b), y0 = Math.min(...a), y1 = Math.max(...a);
  const k = Math.max(x1 - x0, y1 - y0) || 1e-4;
  const line = pts.map((p) => ((p.lon - x0) / k) * 280 + 10 + ',' + (150 - ((p.lat - y0) / k) * 140)).join(' ');
  return (
    <Card>
      <Svg width="100%" height={160} viewBox="0 0 300 160" accessibilityLabel="Trajeto da corrida">
        <Polyline points={line} fill="none" stroke={C.li} strokeWidth="3" />
      </Svg>
    </Card>
  );
}

const Metric = ({ v, l, color }) => (
  <Card style={s.half}>
    <Text style={[s.big, color ? { color } : null]}>{v}</Text>
    <Text style={s.mu}>{l}</Text>
  </Card>
);

export default function Run({ st, set, go, notify }) {
  const td = st.plan.s.find((x) => x.date === today() && !x.done);
  const [phase, setPhase] = useState('idle'); // idle | run | end
  const [, tick] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gpsMsg, setGpsMsg] = useState('');
  const [km, setKm] = useState('');
  const [rpe, setRpe] = useState('6');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const R = useRef(null);

  const elapsed = () => {
    const r = R.current;
    if (!r) return 0;
    return r.acc + (!r.paused ? (Date.now() - r.t0) / 1000 : 0);
  };

  const stopAll = () => {
    const r = R.current;
    if (!r) return;
    clearInterval(r.iv);
    clearInterval(r.simIv);
    if (r.sub) { try { r.sub.remove(); } catch (e) {} r.sub = null; }
    try { deactivateKeepAwake(KA); } catch (e) {}
    try { Speech.stop(); } catch (e) {}
  };

  useEffect(() => () => stopAll(), []);

  const onTick = () => {
    const r = R.current;
    if (!r || r.paused) return;
    const k = Math.floor(r.dist / 1000);
    if (k > r.lastKm) {
      r.lastKm = k;
      if (st.voice) {
        const pace = fP(elapsed() / 60 / k).replace(':', ' e ');
        Speech.speak(k + (k > 1 ? ' quilômetros' : ' quilômetro') + '. Ritmo médio ' + pace + ' por quilômetro.', { language: 'pt-BR' });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    tick((n) => n + 1);
  };

  const start = async (sim) => {
    R.current = {
      t0: Date.now(), acc: 0, paused: false, dist: 0, pts: [], rec: [], lastKm: 0,
      sid: td ? td.id : '', startedAt: new Date().toISOString(), gpsOk: false, sim,
    };
    setPaused(false);
    setGpsMsg('');
    setPhase('run');
    activateKeepAwakeAsync(KA).catch(() => {});
    R.current.iv = setInterval(onTick, 500);

    if (sim) {
      // Simulação: anda 10× mais rápido que o relógio, só para testar telas e salvamento.
      R.current.simIv = setInterval(() => {
        const r = R.current;
        if (!r || r.paused) return;
        r.dist += 14;
        r.t0 -= 4500;
        r.gpsOk = true;
        const a = r.dist / 300;
        r.pts.push({ lat: -23.55 + Math.sin(a) * 0.003, lon: -46.63 + Math.cos(a) * 0.003 });
        r.rec.push([Date.now(), r.dist]);
      }, 500);
      return;
    }

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsMsg('Sem permissão de localização. Informe a distância ao finalizar.');
        return;
      }
      R.current.sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 3 },
        (p) => {
          const r = R.current;
          if (!r || r.paused || (p.coords.accuracy && p.coords.accuracy > 35)) return;
          const n = { lat: p.coords.latitude, lon: p.coords.longitude, t: p.timestamp || Date.now() };
          const l = r.pts[r.pts.length - 1];
          r.gpsOk = true;
          if (l) {
            const d = haversine(l, n);
            if (d < 3 || d > 80) return;
            r.dist += d;
            r.rec.push([n.t, r.dist]);
          }
          r.pts.push(n);
        }
      );
      setGpsMsg('Mantenha o app aberto durante a corrida: a tela fica ligada sozinha.');
    } catch (e) {
      setGpsMsg('GPS indisponível (' + e.message + '). Informe a distância ao finalizar.');
    }
  };

  const togglePause = () => {
    const r = R.current;
    if (r.paused) { r.t0 = Date.now(); r.paused = false; }
    else { r.acc = elapsed(); r.paused = true; }
    setPaused(r.paused);
  };

  const finish = () => {
    const r = R.current;
    r.acc = elapsed();
    r.paused = true;
    r.endedAt = new Date().toISOString();
    stopAll();
    setKm((r.dist / 1000).toFixed(2));
    setRpe('6');
    setErr('');
    setPhase('end');
  };

  const discard = () => { R.current = null; setPhase('idle'); };

  const saveRun = async () => {
    const r = R.current;
    const k = +String(km).replace(',', '.');
    const e = Math.min(10, Math.max(1, Math.round(+rpe) || 5));
    if (!(k > 0)) return setErr('Informe uma distância maior que zero.');
    setSaving(true);
    const s0 = st.plan.s.find((x) => x.id === r.sid);
    const kcal = Math.round(k * (st.p.wt || 70) * 1.036);
    const run = {
      date: today(), km: k, sec: r.acc, rpe: e, ty: s0 ? s0.ty : 'leve', sid: r.sid,
      start: r.startedAt, end: r.endedAt, kcal,
    };

    let healthNote = '';
    if (st.health.connected && !r.sim) {
      try {
        const hr = await Health.heartRate(r.startedAt, r.endedAt);
        if (hr) { run.hr = hr.avg; run.hrMax = hr.max; }
      } catch (x) {}
      if (st.health.autoSave) {
        try {
          run.extId = await Health.saveRun({ start: r.startedAt, end: r.endedAt, meters: k * 1000, kcal, title: s0 ? T[s0.ty][0] : 'Corrida livre' });
          healthNote = ' Salva no ' + healthName + '.';
        } catch (x) {
          healthNote = ' Não consegui salvar no ' + healthName + '.';
        }
      }
    }

    set((o) => {
      let plan = o.plan;
      if (s0) plan = { ...plan, s: plan.s.map((x) => (x.id === s0.id ? { ...x, done: 1 } : x)) };
      plan = adapt(plan, e, s0 ? s0.id : '');
      return { ...o, plan, runs: o.runs.concat(run) };
    });
    const msg = coach(st.runs.concat(run))[0];
    R.current = null;
    setSaving(false);
    setPhase('idle');
    go('home');
    notify('Corrida salva! +' + Math.round(k * 10 + 20) + ' XP.' + healthNote + ' ' + msg);
  };

  if (phase === 'idle') {
    return (
      <View>
        <Text style={s.h1}>Correr</Text>
        {td ? (
          <Card>
            <Text style={s.h3}>{T[td.ty][0]}</Text>
            <View style={[s.row, { flexWrap: 'wrap', gap: 0, marginTop: 6 }]}>
              <Tag>{td.km.toFixed(1)} km</Tag><Tag>~{Math.round(dur(td) / 60)} min</Tag><Tag>{fP(td.pace)} /km</Tag>
            </View>
            <Step t="Antes de sair" d="5 min de caminhada e mobilidade." />
          </Card>
        ) : (
          <Card><Text style={s.mu}>Sem treino planejado para hoje. Você pode fazer uma corrida livre.</Text></Card>
        )}
        <Btn title="INICIAR" onPress={() => start(false)} style={{ marginTop: 8 }} />
        <Btn kind="ghost" title="Simular corrida (sem GPS)" onPress={() => start(true)} style={{ marginTop: 10 }} />
        <Text style={[s.mu, { marginTop: 8 }]}>A simulação corre 10× mais rápido que o relógio, só para testar a tela e o salvamento. Ela não vai para o {healthName}.</Text>
      </View>
    );
  }

  const r = R.current;

  if (phase === 'end') {
    return (
      <View>
        <Text style={s.h1}>Corrida finalizada</Text>
        <Card>
          <Text style={s.label}>Distância (km)</Text>
          <TextInput style={s.input} value={km} onChangeText={setKm} keyboardType="decimal-pad" accessibilityLabel="Distância em km" />
          <Text style={s.label}>Esforço (1 leve – 10 máximo)</Text>
          <TextInput style={s.input} value={rpe} onChangeText={setRpe} keyboardType="number-pad" accessibilityLabel="Esforço de 1 a 10" />
          <Text style={s.mu}>Tempo: {fT(r.acc)}{r.gpsOk ? '' : ' · sem GPS: informe a distância'}</Text>
          {!!err && <Text style={{ color: C.or, marginTop: 6 }}>{err}</Text>}
          <Btn title={saving ? 'Salvando…' : 'Salvar corrida'} onPress={saveRun} disabled={saving} style={{ marginTop: 12 }} />
          <Btn kind="ghost" title="Descartar" onPress={discard} disabled={saving} style={{ marginTop: 8 }} />
        </Card>
      </View>
    );
  }

  const sec = elapsed();
  const dkm = r.dist / 1000;
  const w = r.rec.filter((x) => x[0] > Date.now() - 30000);
  let cur = '--:--';
  if (w.length > 1) {
    const d = (w[w.length - 1][1] - w[0][1]) / 1000;
    const tm = (w[w.length - 1][0] - w[0][0]) / 60000;
    if (d > 0.01) cur = fP(tm / d);
  }

  return (
    <View>
      <Text style={{ color: C.tx, fontSize: 84, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityRole="timer">
        {fT(sec)}
      </Text>
      <View style={[s.grid, { marginVertical: 10 }]}>
        <Metric v={dkm.toFixed(2)} l="km" />
        <Metric v={cur} l="ritmo atual /km" color={C.or} />
        <Metric v={dkm > 0.02 ? fP(sec / 60 / dkm) : '--:--'} l="ritmo médio /km" />
        <Metric v={sec > 0 ? (dkm / (sec / 3600)).toFixed(1) : '0.0'} l="km/h" />
      </View>
      {!!gpsMsg && <Card><Text style={s.mu}>{gpsMsg}</Text></Card>}
      <Route pts={r.pts} />
      <View style={[s.row, { marginTop: 8 }]}>
        <Btn kind={paused ? 'main' : 'orange'} title={paused ? 'Retomar' : 'Pausar'} onPress={togglePause} style={{ flex: 1, alignSelf: 'auto' }} />
        <Btn kind="ghost" title="Finalizar" onPress={finish} style={{ flex: 1, alignSelf: 'auto' }} />
      </View>
    </View>
  );
}
