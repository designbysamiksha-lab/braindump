import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, usePathname } from 'expo-router';
import { APP_INK, paper } from '@memory-bank/core';
import { F } from '../lib/theme';
import { Icon } from './Doodle';

const TABS = [
  { href: '/', label: 'Shelf', icon: 'shelf' },
  { href: '/on-this-day', label: 'On this day', icon: 'clock' },
  { href: '/me', label: 'Me', icon: 'person' },
] as const;

/** The three main places, always in the app's own ink. */
export function BottomBar() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 2, borderColor: APP_INK.hex, backgroundColor: paper.ground, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 10 + insets.bottom }}>
      {TABS.map((t) => {
        const on = path === t.href;
        const color = on ? APP_INK.hex : paper.muted;
        return (
          <Pressable key={t.href} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label} onPress={() => router.replace(t.href)} style={{ alignItems: 'center', gap: 3, minWidth: 64, minHeight: 44 }}>
            <Icon name={t.icon} color={color} />
            <Text style={{ fontFamily: on ? F.bold : F.semi, fontSize: 12, color }}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
