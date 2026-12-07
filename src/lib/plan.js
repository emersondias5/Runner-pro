// Lógica de treino do RUNNER PRO (portada do PWA). Sem dependências de React Native.

export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => {
  d = new Date(d);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};
export const today = () => iso(new Date());
export const addD = (s, n) => {
  const d = new Date(s + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const mon = (s) => addD(s, -((new Date(s + 'T12:00:00').getDay() + 6) % 7));
export const ddmm = (s) => s.slice(8) + '/' + s.slice(5, 7);
export const DN = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export const fP = (p) => {
  if (!isFinite(p) || p <= 0) return '--:--';
  const t = Math.round(p * 60);
  return Math.floor(t / 60) + ':' + pad(t % 60);
};
export const fT = (s) => {
  s = Math.round(s);
  const h = Math.floor(s / 3600);
  return (h ? h + ':' : '') + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
};

// [nome, fator de ritmo sobre o ritmo de 5 km, zona, objetivo]
export const T = {
  leve: ['Corrida leve', 1.25, 'Z2 · fácil', 'Construir base aeróbica em ritmo de conversa.'],
  cont: ['Corrida contínua', 1.12, 'Z3 · moderada', 'Ritmo constante para ganhar eficiência.'],
  int: ['Treino intervalado', 0.95, 'Z4–Z5 · forte', 'Melhorar VO2 e ritmo de prova.'],
  vel: ['Treino de velocidade', 0.92, 'Z5 · máxima', 'Tiros curtos para potência e economia de corrida.'],
  res: ['Treino de resistência', 1.15, 'Z3 · moderada', 'Sustentar o esforço por mais tempo.'],
  fart: ['Fartlek', 1.05, 'Z2–Z4 · variada', 'Alterne ritmos livres: 1 min forte, 2 min leve.'],
  reg: ['Treino regenerativo', 1.35, 'Z1 · muito leve', 'Soltar as pernas e acelerar a recuperação.'],
  long: ['Longão', 1.22, 'Z2 · fácil', 'Resistência de longa duração, sem pressa.'],
};
export const GOALS = {
  first5k: ['Primeiros 5 km', 8, 6],
  pace5k: ['Melhorar o tempo nos 5 km', 8, 10],
  run10k: ['Correr 10 km', 10, 12],
  endur: ['Melhorar resistência', 8, 16],
  loss: ['Emagrecimento e condicionamento', 8, 10],
  race: ['Preparação para provas', 12, 21],
};
const DAYS = { 2: [2, 6], 3: [1, 3, 6], 4: [1, 3, 5, 6], 5: [0, 1, 3, 4, 6], 6: [0, 1, 2, 3, 4, 6] };
const SL = {
  2: ['q', 'long'],
  3: ['leve', 'q', 'long'],
  4: ['leve', 'q', 'reg', 'long'],
  5: ['leve', 'q', 'reg', 'q2', 'long'],
  6: ['leve', 'q', 'reg', 'q2', 'leve', 'long'],
};
const QT = {
  first5k: ['leve', 'cont'], pace5k: ['int', 'vel'], run10k: ['cont', 'fart'],
  endur: ['res', 'fart'], loss: ['cont', 'leve'], race: ['int', 'res'],
};

export function genPlan(p) {
  const [, W, LM] = GOALS[p.goal];
  const d = Math.min(6, Math.max(2, +p.days || 3));
  const p5 = p.t5 > 0 ? p.t5 / 5 : { iniciante: 8, intermediario: 6.3, avancado: 5.2 }[p.level];
  const b = Math.max(1.5, +p.maxkm || 2);
  let V = Math.max(d * 2, b * 0.9 + (d - 1) * b * 0.5);
  const s = [];
  const st = mon(today());
  for (let w = 0; w < W; w++) {
    // +8% por semana, com semana leve a cada 4
    V = w % 4 === 3 ? V * 0.78 : w % 4 === 0 && w > 0 ? (V / 0.78) * 1.08 : V * 1.08;
    const long = Math.min(LM, V * 0.38);
    const reg = Math.max(1.5, V * 0.12);
    const sl = SL[d];
    const oth = sl.filter((x) => x !== 'long' && x !== 'reg').length || 1;
    const share = Math.max(1.5, (V - long - reg) / oth);
    sl.forEach((k, i) => {
      const ty = k === 'q' ? QT[p.goal][0] : k === 'q2' ? QT[p.goal][1] : k;
      const km = Math.round((k === 'long' ? long : k === 'reg' ? reg : share) * 10) / 10;
      s.push({ id: w + '-' + i, wk: w + 1, date: addD(st, w * 7 + DAYS[d][i]), ty, km, pace: p5 * T[ty][1], done: 0, light: w % 4 === 3 });
    });
  }
  return { goal: p.goal, s };
}

export const dur = (x) => x.km * x.pace * 60;

export function steps(x) {
  const p = x.pace;
  const r = Math.max(4, Math.round(x.km * (x.ty === 'vel' ? 1 : 1.5)));
  let M;
  if (x.ty === 'int') M = [[r + '×400 m forte', fP(p) + ' /km'], ['Trote de 90 s entre os tiros', 'bem leve']];
  else if (x.ty === 'vel') M = [[r + '×200 m veloz', 'esforço máximo'], ['2 min caminhando', 'recuperar']];
  else if (x.ty === 'fart') M = [['1 min forte + 2 min leve, repetir', fP(p * 0.92) + ' / ' + fP(p * 1.2) + ' /km']];
  else M = [[x.km.toFixed(1) + ' km contínuos', fP(p) + ' /km']];
  return [
    { t: 'Aquecimento', d: '10 min de caminhada e trote leve', main: false },
    ...M.map((a) => ({ t: a[0], d: a[1], main: true })),
    { t: 'Desaquecimento', d: '5 min leves + alongamento', main: false },
  ];
}

// ---------- cálculos sobre as corridas ----------
export const sumKm = (a) => a.reduce((t, r) => t + r.km, 0);
export const streak = (runs) => {
  const ds = new Set(runs.map((r) => r.date));
  let d = today();
  let n = 0;
  if (!ds.has(d)) d = addD(d, -1);
  while (ds.has(d)) { n++; d = addD(d, -1); }
  return n;
};
export const bestStreak = (runs) => {
  const ds = [...new Set(runs.map((r) => r.date))].sort();
  let b = 0, c = 0, pv = null;
  ds.forEach((d) => { c = pv && addD(pv, 1) === d ? c + 1 : 1; b = Math.max(b, c); pv = d; });
  return b;
};
export const xp = (runs) => Math.round(sumKm(runs) * 10 + runs.length * 20);
export const lvl = (runs) => Math.floor(Math.sqrt(xp(runs) / 80)) + 1;
export const LN = ['Iniciante', 'Ritmista', 'Constante', 'Veloz', 'Elite', 'Lenda'];
export const lvlName = (runs) => LN[Math.min(5, lvl(runs) - 1)];
export const best5 = (runs, p) => {
  let b = p && p.t5 > 0 ? p.t5 : 0;
  runs.filter((r) => r.km >= 5).forEach((r) => { const t = (r.sec / 60 / r.km) * 5; if (!b || t < b) b = t; });
  return b;
};
export const wkKm = (runs, m) => sumKm(runs.filter((r) => r.date >= m && r.date < addD(m, 7)));

export function coach(runsIn) {
  const r = runsIn.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const t = today();
  const m = [];
  const l7 = sumKm(r.filter((x) => x.date > addD(t, -7)));
  const p7 = sumKm(r.filter((x) => x.date <= addD(t, -7) && x.date > addD(t, -14)));
  const rp = r.filter((x) => x.rpe).slice(-3).map((x) => x.rpe);
  const avg = rp.reduce((a, b) => a + b, 0) / (rp.length || 1);
  if (!r.length) return ['Bem-vindo! Comece pelo treino de hoje em ritmo confortável: você deve conseguir conversar correndo.'];
  if (p7 > 3 && l7 > p7 * 1.3) m.push('⚠ Seu volume subiu mais de 30% em uma semana. Reduza para evitar lesões: mantenha aumentos abaixo de 10%.');
  if (rp.length >= 3 && avg >= 8) m.push('⚠ Sinais de excesso de treino: esforço alto nas últimas 3 corridas. Faça 1–2 dias de descanso e priorize sono.');
  else if (streak(r) >= 3) m.push('Descanso recomendado hoje: você treinou ' + streak(r) + ' dias seguidos.');
  if (rp.length >= 3 && avg <= 4) m.push('Seus últimos treinos pareceram fáceis. Vou aumentar a carga dos próximos em 5%.');
  if (!m.length) m.push(['Consistência vence velocidade: mais um treino no bolso.', 'Ótimo ritmo de evolução. Continue assim!', 'Cada quilômetro de hoje é a base da sua próxima marca.'][r.length % 3]);
  m.push('Se sentir dor no peito, tontura, falta de ar fora do normal ou dor aguda, pare e procure um médico.');
  return m;
}

// Ajusta os próximos treinos conforme o esforço percebido (1–10).
export function adapt(plan, rpe, id) {
  const f = rpe <= 4 ? 1.05 : rpe >= 9 ? 0.9 : 1;
  if (f === 1) return plan;
  const t = today();
  return {
    ...plan,
    s: plan.s.map((x) => (!x.done && x.date > t && x.id !== id ? { ...x, km: Math.round(x.km * f * 10) / 10 } : x)),
  };
}

// Distância entre dois pontos GPS, em metros.
export const haversine = (a, b) => {
  const q = Math.PI / 180;
  const x = (b.lat - a.lat) * q;
  const y = (b.lon - a.lon) * q;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a.lat * q) * Math.cos(b.lat * q) * Math.sin(y / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
};
