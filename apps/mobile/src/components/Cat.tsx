import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, View } from 'react-native';
import Svg from 'react-native-svg';
import { router } from 'expo-router';
import { CAT, api, paper, type Keepsake } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useSignedUrls } from '../lib/hooks';
import { C, InkProvider, useInk } from '../lib/theme';
import { Icon, Shapes } from './Doodle';
import { KeepsakeCard } from './KeepsakeCard';
import { Btn, Row, T } from './ui';


/** Tap the cat: it peeks up for a second, then pops out a random memory. */
export function Cat({ banks }: { banks: Record<string, { name: string; ink: string }> }) {
  const ink = useInk();
  const head = useRef(new Animated.Value(9)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const [phase, setPhase] = useState<'idle' | 'peek' | 'pop'>('idle');
  const [mem, setMem] = useState<Keepsake | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const urls = useSignedUrls(mem?.photo_paths ?? []);
  const colors = { ink: ink.hex, tint: ink.tint, ground: paper.ground };

  useEffect(() => () => clearTimeout(timer.current), []);

  const tap = async () => {
    if (phase === 'peek') return;
    setPhase('peek');
    Animated.spring(head, { toValue: -8, useNativeDriver: true, friction: 4 }).start();
    const started = Date.now();
    const found = await api.randomMemory(supabase).catch(() => null);
    timer.current = setTimeout(() => {
      setMem(found);
      setPhase('pop');
      Animated.spring(head, { toValue: 0, useNativeDriver: true }).start();
      pop.setValue(0);
      Animated.timing(pop, { toValue: 1, duration: 520, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
    }, Math.max(0, 1000 - (Date.now() - started)));
  };

  const close = () => {
    setPhase('idle');
    Animated.spring(head, { toValue: 9, useNativeDriver: true }).start();
  };

  const bank = mem ? banks[mem.bank_id] : undefined;

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Tap the cat for a surprise memory" onPress={tap} style={{ width: 60, height: 60, alignItems: 'center', justifyContent: 'flex-end' }}>
        <View style={{ width: 52, height: 46 }}>
          {/* head on its own layer so it can slide up from behind the box */}
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateY: head }] }}>
            <Svg width={52} height={46} viewBox={CAT.viewBox}>
              <Shapes shapes={CAT.head} colors={colors} />
            </Svg>
          </Animated.View>
          <Svg width={52} height={46} viewBox={CAT.viewBox} style={{ position: 'absolute', left: 0, top: 0 }}>
            <Shapes shapes={CAT.box} colors={colors} />
            <Shapes shapes={CAT.paws} colors={colors} />
            <Shapes shapes={CAT.heart} colors={colors} />
          </Svg>
        </View>
      </Pressable>

      <Modal visible={phase === 'pop'} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={{ flex: 1, backgroundColor: C.dim, paddingTop: '22%', paddingHorizontal: 20 }} onPress={close} accessibilityLabel="Close">
          <InkProvider ink={bank?.ink}>
            <Animated.View
              style={{
                opacity: pop,
                transform: [
                  { translateX: pop.interpolate({ inputRange: [0, 1], outputRange: [140, 0] }) },
                  { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [-220, 0] }) },
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.15, 1] }) },
                  { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['25deg', '-2deg'] }) },
                ],
              }}
            >
              <PopCard mem={mem} bankName={bank?.name} urls={urls} onClose={close} onAnother={tap} />
            </Animated.View>
          </InkProvider>
        </Pressable>
      </Modal>
    </>
  );
}

function PopCard({ mem, bankName, urls, onClose, onAnother }: { mem: Keepsake | null; bankName?: string; urls: Record<string, string>; onClose: () => void; onAnother: () => void }) {
  const ink = useInk();
  return (
    <Pressable onPress={() => {}} style={{ backgroundColor: C.ground, borderWidth: 2, borderColor: ink.hex, borderRadius: 18, padding: 16, gap: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="hand">{mem ? 'look what the cat found!' : 'the box is empty… for now'}</T>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 }}>
          <Icon name="close" size={20} />
        </Pressable>
      </Row>
      {mem ? (
        <>
          <View style={{ alignItems: 'center' }}>
            <KeepsakeCard k={mem} urls={urls} style={{ transform: [{ rotate: '-1.5deg' }] }} />
          </View>
          <T v="muted">
            From {bankName ?? 'a memory bank'} · {mem.happened_on}
          </T>
          <Row>
            <Btn
              title="Open it"
              style={{ flex: 1 }}
              onPress={() => {
                onClose();
                router.push(`/keepsake/${mem.id}`);
              }}
            />
            <Btn title="Another one" kind="ghost" onPress={onAnother} />
          </Row>
        </>
      ) : (
        <Btn
          title="Make your first memory bank"
          onPress={() => {
            onClose();
            router.push('/new');
          }}
        />
      )}
    </Pressable>
  );
}
