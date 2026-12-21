import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useGame } from './src/game/store';
import { EnemyBase } from './src/game/battle';
import { Home } from './src/ui/Home';
import { BattleScreen } from './src/ui/Battle';
import { C } from './src/ui/theme';

export default function App() {
  const [ready, setReady] = useState(useGame.persist.hasHydrated());
  const [fight, setFight] = useState<null | { base: EnemyBase; campaign?: number; key: number }>(null);

  useEffect(() => {
    const un = useGame.persist.onFinishHydration(() => setReady(true));
    if (useGame.persist.hasHydrated()) setReady(true);
    return un;
  }, []);
  useEffect(() => {
    if (!ready) return;
    useGame.getState().tick();
    const id = setInterval(() => useGame.getState().tick(), 1000);
    return () => clearInterval(id);
  }, [ready]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!ready ? (
        <View style={{ flex: 1, backgroundColor: C.sea, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: 2 }}>ARKIPEL</Text>
          <Text style={{ color: '#ffffffcc', fontWeight: '700', marginTop: 6 }}>Bâtis ton île. Prends la mer.</Text>
        </View>
      ) : fight ? (
        <BattleScreen key={fight.key} base={fight.base} campaign={fight.campaign} onExit={() => setFight(null)} />
      ) : (
        <Home onFight={(base, campaign) => setFight({ base, campaign, key: Date.now() })} />
      )}
    </SafeAreaProvider>
  );
}
