// Integração com Apple Health (iOS) e Health Connect (Android).
// As bibliotecas nativas são carregadas só na plataforma certa, para o app não quebrar na outra.
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// No Expo Go (e no Snack) as bibliotecas de saúde não existem: o app roda sem elas.
export const inExpoGo = Constants.executionEnvironment === 'storeClient' || Platform.OS === 'web';

const RUNNING_HK = 37; // HKWorkoutActivityType.running
const RUNNING_HC = 56; // ExerciseType.RUNNING no Health Connect
const DAY = 86400000;

const isoDate = (d) => {
  d = new Date(d);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
};
const toMeters = (q) => {
  if (!q || !isFinite(q.quantity)) return 0;
  const u = String(q.unit || 'm').toLowerCase();
  if (u === 'km') return q.quantity * 1000;
  if (u === 'mi') return q.quantity * 1609.344;
  return q.quantity;
};

export const healthName = Platform.OS === 'ios' ? 'Apple Saúde' : 'Health Connect';

// ---------------- iOS ----------------
const HK_READ = [
  'HKWorkoutTypeIdentifier',
  'HKQuantityTypeIdentifierHeartRate',
  'HKQuantityTypeIdentifierDistanceWalkingRunning',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
];
const HK_SHARE = [
  'HKWorkoutTypeIdentifier',
  'HKQuantityTypeIdentifierDistanceWalkingRunning',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
];
const hk = () => require('@kingstinct/react-native-healthkit');

const ios = {
  async available() {
    try { return hk().isHealthDataAvailable(); } catch (e) { return false; }
  },
  async connect() {
    await hk().requestAuthorization({ toRead: HK_READ, toShare: HK_SHARE });
    return true;
  },
  async importRuns(days) {
    const ws = await hk().queryWorkoutSamples({
      limit: 0,
      ascending: false,
      filter: { workoutActivityType: RUNNING_HK, date: { startDate: new Date(Date.now() - days * DAY) } },
    });
    return ws
      .map((w) => {
        const start = new Date(w.startDate);
        const end = new Date(w.endDate);
        return {
          extId: 'hk:' + w.uuid,
          date: isoDate(start),
          km: Math.round(toMeters(w.totalDistance) / 10) / 100,
          sec: Math.max(1, Math.round((end - start) / 1000)),
          start: start.toISOString(),
          source: 'Apple Saúde',
        };
      })
      .filter((r) => r.km > 0.05);
  },
  async heartRate(start, end) {
    const s = await hk().queryQuantitySamples('HKQuantityTypeIdentifierHeartRate', {
      limit: 0,
      unit: 'count/min',
      filter: { date: { startDate: new Date(start), endDate: new Date(end) } },
    });
    if (!s.length) return null;
    const v = s.map((x) => x.quantity);
    return { avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length), max: Math.round(Math.max(...v)) };
  },
  async saveRun({ start, end, meters, kcal }) {
    const s = new Date(start);
    const e = new Date(end);
    const q = [
      { quantityType: 'HKQuantityTypeIdentifierDistanceWalkingRunning', quantity: meters, unit: 'm', startDate: s, endDate: e },
    ];
    if (kcal > 0) q.push({ quantityType: 'HKQuantityTypeIdentifierActiveEnergyBurned', quantity: kcal, unit: 'kcal', startDate: s, endDate: e });
    const w = await hk().saveWorkoutSample(RUNNING_HK, q, s, e, { distance: meters, energyBurned: kcal }, {});
    return w && w.uuid ? 'hk:' + w.uuid : null;
  },
};

// ---------------- Android ----------------
const HC_PERMS = [
  { accessType: 'read', recordType: 'ExerciseSession' },
  { accessType: 'write', recordType: 'ExerciseSession' },
  { accessType: 'read', recordType: 'Distance' },
  { accessType: 'write', recordType: 'Distance' },
  { accessType: 'read', recordType: 'HeartRate' },
  { accessType: 'read', recordType: 'TotalCaloriesBurned' },
  { accessType: 'write', recordType: 'TotalCaloriesBurned' },
];
const hc = () => require('react-native-health-connect');
let hcReady = false;
const hcInit = async () => {
  if (!hcReady) hcReady = await hc().initialize();
  return hcReady;
};

const android = {
  async available() {
    try {
      const st = await hc().getSdkStatus();
      return st === hc().SdkAvailabilityStatus.SDK_AVAILABLE;
    } catch (e) { return false; }
  },
  async connect() {
    if (!(await hcInit())) throw new Error('Não foi possível iniciar o Health Connect.');
    const granted = await hc().requestPermission(HC_PERMS);
    return granted.some((p) => p.recordType === 'ExerciseSession' && p.accessType === 'read');
  },
  async importRuns(days) {
    await hcInit();
    const { records } = await hc().readRecords('ExerciseSession', {
      timeRangeFilter: { operator: 'after', startTime: new Date(Date.now() - days * DAY).toISOString() },
      ascendingOrder: false,
    });
    const runs = [];
    for (const r of records.filter((x) => x.exerciseType === RUNNING_HC)) {
      let meters = 0;
      try {
        const ag = await hc().aggregateRecord({
          recordType: 'Distance',
          timeRangeFilter: { operator: 'between', startTime: r.startTime, endTime: r.endTime },
        });
        meters = ag.DISTANCE ? ag.DISTANCE.inMeters : 0;
      } catch (e) {}
      const start = new Date(r.startTime);
      runs.push({
        extId: 'hc:' + r.metadata.id,
        date: isoDate(start),
        km: Math.round(meters / 10) / 100,
        sec: Math.max(1, Math.round((new Date(r.endTime) - start) / 1000)),
        start: start.toISOString(),
        source: 'Health Connect',
      });
    }
    return runs.filter((r) => r.km > 0.05);
  },
  async heartRate(start, end) {
    await hcInit();
    const ag = await hc().aggregateRecord({
      recordType: 'HeartRate',
      timeRangeFilter: { operator: 'between', startTime: new Date(start).toISOString(), endTime: new Date(end).toISOString() },
    });
    if (!ag || !ag.BPM_AVG) return null;
    return { avg: Math.round(ag.BPM_AVG), max: Math.round(ag.BPM_MAX) };
  },
  async saveRun({ start, end, meters, kcal, title }) {
    await hcInit();
    const startTime = new Date(start).toISOString();
    const endTime = new Date(end).toISOString();
    const ids = await hc().insertRecords([
      { recordType: 'ExerciseSession', exerciseType: RUNNING_HC, title: title || 'Corrida RUNNER PRO', startTime, endTime },
    ]);
    await hc().insertRecords([{ recordType: 'Distance', distance: { value: meters, unit: 'meters' }, startTime, endTime }]);
    if (kcal > 0) await hc().insertRecords([{ recordType: 'TotalCaloriesBurned', energy: { value: kcal, unit: 'kilocalories' }, startTime, endTime }]);
    return ids && ids[0] ? 'hc:' + ids[0] : null;
  },
};

const none = {
  async available() { return false; },
  async connect() { return false; },
  async importRuns() { return []; },
  async heartRate() { return null; },
  async saveRun() { return null; },
};

export const Health = inExpoGo ? none : Platform.OS === 'ios' ? ios : Platform.OS === 'android' ? android : none;

// Junta corridas importadas com as do app, sem duplicar.
// Uma corrida do app que já foi salva no Saúde guarda o mesmo extId, então não volta como cópia.
export function mergeImported(runs, imported) {
  const known = new Set(runs.map((r) => r.extId).filter(Boolean));
  const fresh = imported.filter((r) => !known.has(r.extId));
  return { runs: runs.concat(fresh.map((r) => ({ ...r, ty: 'leve', imported: true }))), added: fresh.length };
}
