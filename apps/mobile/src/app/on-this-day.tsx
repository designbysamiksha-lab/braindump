import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { api, yearsAgo } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { useLoad, useSignedUrls } from '@/lib/hooks';
import { C, InkProvider } from '@/lib/theme';
import { KeepsakeCard } from '@/components/KeepsakeCard';
import { BottomBar } from '@/components/BottomBar';
import { Card, Loading, Note, Screen, T } from '@/components/ui';

export default function OnThisDay() {
  const { data, loading, error } = useLoad(async () => {
    const [items, shelf] = await Promise.all([api.onThisDay(supabase), api.listShelf(supabase)]);
    return { items, banks: Object.fromEntries(shelf.map((b) => [b.id, b])) };
  }, []);
  const urls = useSignedUrls((data?.items ?? []).flatMap((k) => k.photo_paths.slice(0, 1)));
  const [today] = useState(() => new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase());

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      {loading && !data ? (
        <Loading />
      ) : (
        <Screen>
          <T v="hand" style={{ paddingTop: 12 }}>
            look who's back
          </T>
          <T v="h1">On this day</T>
          <T v="mono" color={C.muted}>
            {today}
          </T>
          {error && <Note kind="error">{error}</Note>}
          {data && !data.items.length && (
            <Card dashed style={{ alignItems: 'center', padding: 28 }}>
              <T v="hand">nothing from this date yet</T>
              <T v="muted" style={{ textAlign: 'center' }}>
                Keepsakes you make today will come back to you here next year.
              </T>
            </Card>
          )}
          {data?.items.map((k) => {
            const bank = data.banks[k.bank_id];
            const n = yearsAgo(k.happened_on);
            return (
              <InkProvider key={k.id} ink={bank?.ink}>
                <Pressable accessibilityRole="button" onPress={() => router.push(`/keepsake/${k.id}`)}>
                  <Card>
                    <T v="eyebrow">
                      {n} year{n === 1 ? '' : 's'} ago · in {bank?.name}
                    </T>
                    <KeepsakeCard k={k} urls={urls} style={{ transform: [{ rotate: '-1.5deg' }] }} />
                    <T v="muted">tap to replay</T>
                  </Card>
                </Pressable>
              </InkProvider>
            );
          })}
        </Screen>
      )}
      <BottomBar />
    </View>
  );
}
