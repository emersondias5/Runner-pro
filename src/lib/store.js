import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'runnerpro:v1';

export const emptyState = () => ({
  name: '',
  p: null, // perfil do onboarding
  plan: null,
  runs: [],
  str: {}, // fortalecimento feito por dia
  health: { connected: false, autoSave: true, lastSync: null },
  voice: true,
});

export async function load() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return emptyState();
    return { ...emptyState(), ...JSON.parse(raw) };
  } catch (e) {
    return emptyState();
  }
}

export async function save(state) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {}
}

export async function wipe() {
  try { await AsyncStorage.removeItem(KEY); } catch (e) {}
}
