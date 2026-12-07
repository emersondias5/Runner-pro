import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { load, save } from './lib/store';
import { C } from './ui';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import PlanScreen from './screens/Plan';
import Run from './screens/Run';
import Stats from './screens/Stats';
import More from './screens/More';

const TABS = [
  ['home', 'Início'],
  ['plan', 'Plano'],
  ['run', 'Correr'],
  ['stats', 'Evolução'],
  ['more', 'Mais'],
];

export default function App() {
  const [st, setSt] = useState(null);
  const [tab, setTab] = useState('home');
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState('');
  const scroll = useRef(null);
  const toastT = useRef(null);

  useEffect(() => { load().then(setSt); }, []);

  // Atualiza o estado e salva no aparelho.
  const set = useCallback((fn) => {
    setSt((prev) => {
      const next = typeof fn === 'function' ? fn(prev) : { ...prev, ...fn };
      save(next);
      return next;
    });
  }, []);

  const go = useCallback((t) => {
    setTab(t);
    if (scroll.current) scroll.current.scrollTo({ y: 0, animated: false });
  }, []);

  const notify = useCallback((m) => {
    clearTimeout(toastT.current);
    setToast(m);
    toastT.current = setTimeout(() => setToast(''), 6000);
  }, []);

  if (!st) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
        <ActivityIndicator color={C.li} />
      </View>
    );
  }

  const needsOnboarding = !st.p || !st.plan || editing;
  const props = { st, set, go, notify, editProfile: () => setEditing(true) };
  const Screen = { home: Home, plan: PlanScreen, run: Run, stats: Stats, more: More }[tab];

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          {needsOnboarding ? (
            <Onboarding
              {...props}
              done={() => { setEditing(false); go('home'); }}
              cancel={st.plan ? () => setEditing(false) : null}
            />
          ) : (
            <Screen {...props} />
          )}
        </ScrollView>
        {!needsOnboarding && (
          <SafeAreaView edges={['bottom']} style={{ backgroundColor: '#121315', borderTopWidth: 1, borderTopColor: C.ln }}>
            <View style={{ flexDirection: 'row' }}>
              {TABS.map(([k, l], i) => {
                const on = tab === k;
                const mid = i === 2;
                return (
                  <Pressable
                    key={k}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    onPress={() => go(k)}
                    style={{
                      flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 50,
                      margin: mid ? 6 : 0, borderRadius: 24, backgroundColor: mid ? C.li : 'transparent',
                    }}
                  >
                    <Text style={{ color: mid ? C.bg : on ? C.li : C.mu, fontWeight: mid || on ? '700' : '400', fontSize: 13 }}>{l}</Text>
                  </Pressable>
                );
              })}
            </View>
          </SafeAreaView>
        )}
        {!!toast && (
          <Pressable
            onPress={() => setToast('')}
            accessibilityRole="alert"
            style={{ position: 'absolute', left: 16, right: 16, bottom: 90, backgroundColor: C.li, padding: 14, borderRadius: 12 }}
          >
            <Text style={{ color: C.bg, fontWeight: '600' }}>{toast}</Text>
          </Pressable>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
