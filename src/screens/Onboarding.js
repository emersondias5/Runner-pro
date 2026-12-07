import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { GOALS, genPlan } from '../lib/plan';
import { Btn, C, Chip, s } from '../ui';

const num = (v) => +String(v || '').replace(',', '.');

export default function Onboarding({ st, set, done, cancel }) {
  const p = st.p || {};
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [d, setD] = useState({
    name: st.name || '',
    ag: p.age ? String(p.age) : '', wt: p.wt ? String(p.wt) : '', ht: p.ht ? String(p.ht) : '',
    mk: p.maxkm ? String(p.maxkm) : '', t5: p.t5 ? String(p.t5) : '',
    level: p.level || 'iniciante', exp: p.exp || 'nenhuma', days: p.days || 3, goal: p.goal || 'first5k',
  });
  const up = (k, v) => setD((o) => ({ ...o, [k]: v }));

  const next = () => {
    setErr('');
    if (step === 0 && (!d.name.trim() || !num(d.ag) || !num(d.wt) || !num(d.ht))) return setErr('Preencha nome, idade, peso e altura.');
    if (step === 1 && !(num(d.mk) > 0)) return setErr('Informe a maior distância que você corre (km).');
    if (step < 2) return setStep(step + 1);
    const prof = {
      age: num(d.ag), wt: num(d.wt), ht: num(d.ht), level: d.level, exp: d.exp,
      maxkm: num(d.mk), t5: num(d.t5) || 0, days: d.days, goal: d.goal,
    };
    set((o) => ({ ...o, name: d.name.trim(), p: prof, plan: genPlan(prof) }));
    done();
  };

  const field = (k, label, kb = 'numeric', ph) => (
    <View style={{ flex: 1 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={s.input} value={d[k]} onChangeText={(v) => up(k, v)}
        keyboardType={kb} placeholder={ph} placeholderTextColor={C.mu}
        accessibilityLabel={label}
      />
    </View>
  );

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, marginBottom: 18 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flex: 1, height: 5, borderRadius: 4, backgroundColor: i <= step ? C.li : C.ln }} />
        ))}
      </View>

      {step === 0 && (
        <View>
          <Text style={s.h1}>RUNNER <Text style={{ color: C.li }}>PRO</Text></Text>
          <Text style={[s.mu, { marginBottom: 14 }]}>Seu treinador pessoal digital. Vamos montar seu plano.</Text>
          <Text style={s.label}>Seu nome</Text>
          <TextInput style={s.input} value={d.name} onChangeText={(v) => up('name', v)} autoComplete="name" accessibilityLabel="Seu nome" />
          <View style={s.row}>{field('ag', 'Idade')}{field('wt', 'Peso (kg)', 'decimal-pad')}</View>
          {field('ht', 'Altura (cm)')}
        </View>
      )}

      {step === 1 && (
        <View>
          <Text style={s.h1}>Sua corrida hoje</Text>
          <Text style={[s.label, { marginTop: 14 }]}>Nível</Text>
          <View style={[s.row, { flexWrap: 'wrap', gap: 0, marginTop: 6 }]}>
            {[['iniciante', 'Iniciante'], ['intermediario', 'Intermediário'], ['avancado', 'Avançado']].map(([k, l]) => (
              <Chip key={k} label={l} on={d.level === k} onPress={() => up('level', k)} />
            ))}
          </View>
          <Text style={s.label}>Experiência</Text>
          <View style={[s.row, { flexWrap: 'wrap', gap: 0, marginTop: 6 }]}>
            {[['nenhuma', 'Nenhuma'], ['menos1', '< 1 ano'], ['1a3', '1 a 3 anos'], ['3mais', '3+ anos']].map(([k, l]) => (
              <Chip key={k} label={l} on={d.exp === k} onPress={() => up('exp', k)} />
            ))}
          </View>
          <View style={[s.row, { marginTop: 8 }]}>
            {field('mk', 'Maior distância (km)', 'decimal-pad')}
            {field('t5', 'Melhor 5 km (min)', 'decimal-pad', 'opcional')}
          </View>
        </View>
      )}

      {step === 2 && (
        <View>
          <Text style={s.h1}>Sua meta</Text>
          <Text style={[s.label, { marginTop: 14 }]}>Objetivo principal</Text>
          <View style={[s.row, { flexWrap: 'wrap', gap: 0, marginTop: 6 }]}>
            {Object.entries(GOALS).map(([k, g]) => (
              <Chip key={k} label={g[0]} on={d.goal === k} onPress={() => up('goal', k)} />
            ))}
          </View>
          <Text style={s.label}>Dias de treino por semana</Text>
          <View style={[s.row, { flexWrap: 'wrap', gap: 0, marginTop: 6 }]}>
            {[2, 3, 4, 5, 6].map((n) => (
              <Chip key={n} label={n + ' dias'} on={d.days === n} onPress={() => up('days', n)} />
            ))}
          </View>
        </View>
      )}

      {!!err && <Text style={{ color: C.or, marginTop: 6 }} accessibilityRole="alert">{err}</Text>}

      <View style={[s.row, { marginTop: 14 }]}>
        {step > 0 && <Btn kind="ghost" title="Voltar" onPress={() => setStep(step - 1)} style={{ flex: 1, alignSelf: 'auto' }} />}
        <Btn title={step === 2 ? 'Gerar meu plano' : 'Continuar'} onPress={next} style={{ flex: 2, alignSelf: 'auto' }} />
      </View>
      {cancel && step === 0 && <Btn kind="ghost" title="Cancelar" onPress={cancel} style={{ marginTop: 10 }} />}
      <Text style={[s.mu, { marginTop: 14 }]}>O RUNNER PRO não substitui avaliação médica. Consulte um profissional antes de iniciar.</Text>
    </View>
  );
}
