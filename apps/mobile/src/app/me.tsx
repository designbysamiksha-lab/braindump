import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg from 'react-native-svg';
import { router } from 'expo-router';
import { APP_INK, CAT, KIND_LABEL, api, paper } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { useLoad } from '@/lib/hooks';
import { C, InkProvider } from '@/lib/theme';
import { BankArt, Shapes } from '@/components/Doodle';
import { BottomBar } from '@/components/BottomBar';
import { Btn, Card, Field, ListRow, Loading, Pill, Row, Screen, T } from '@/components/ui';

export default function Me() {
  const { data, loading, reload } = useLoad(async () => {
    const [me, shelf, hidden] = await Promise.all([api.getMyProfile(supabase), api.listShelf(supabase), api.listHidden(supabase)]);
    return { me, shelf, hidden };
  }, []);
  const [name, setName] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const colors = { ink: APP_INK.hex, tint: APP_INK.tint, ground: paper.ground };

  if (loading && !data) return <Loading />;
  if (!data) return null;
  const active = data.shelf.filter((b) => b.me.status === 'active');
  const left = data.shelf.filter((b) => b.me.status === 'left');
  const keepsakes = active.reduce((n, b) => n + b.keepsake_count, 0);

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <Screen>
        <Row style={{ gap: 14, paddingTop: 12 }}>
          <Svg width={76} height={66} viewBox={CAT.viewBox}>
            <Shapes shapes={[...CAT.head, ...CAT.box, ...CAT.paws, ...CAT.heart]} colors={colors} />
          </Svg>
          <View>
            <T v="h1">{data.me.display_name}</T>
            <T v="hand">collector of small moments</T>
          </View>
        </Row>
        <Row gap={8}>
          {[
            [active.length, 'memory banks'],
            [keepsakes, 'keepsakes'],
            [active.filter((b) => !b.is_personal && b.member_count > 1).length, 'shared'],
          ].map(([n, label]) => (
            <Card key={label} style={{ flex: 1, gap: 0 }}>
              <T v="h2" style={{ fontSize: 22 }}>
                {n}
              </T>
              <T v="muted">{label}</T>
            </Card>
          ))}
        </Row>

        <Row style={{ alignItems: 'flex-end' }}>
          <Field label="Your name on name tags" value={name ?? data.me.display_name} onChangeText={setName} maxLength={40} />
          {name !== null && (
            <Btn
              title="Save"
              onPress={async () => {
                if (name.trim()) await api.updateMyName(supabase, name.trim());
                setName(null);
                reload();
              }}
            />
          )}
        </Row>

        <Row style={{ alignItems: 'flex-end' }}>
          <Field label="Got an invite code?" value={code} onChangeText={setCode} autoCapitalize="none" placeholder="e.g. a1b2c3d4e5f6" />
          <Btn title="Join" disabled={!code.trim()} onPress={() => router.push(`/join/${code.trim()}`)} />
        </Row>

        <T v="eyebrow">Your memories</T>
        <ListRow icon="download" title="Download memories" hint="Scrapbook PDF" onPress={() => router.push('/download')} />
        <ListRow icon="mail" title="On this day and time capsules" onPress={() => router.replace('/on-this-day')} />

        {left.length > 0 && <T v="eyebrow">Banks you stepped out of</T>}
        {left.map((b) => (
          <InkProvider key={b.id} ink={b.ink}>
            <Pressable accessibilityRole="button" onPress={() => router.push(`/bank/${b.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 }}>
              <BankArt kind={b.kind} cover={b.cover} width={52} height={36} />
              <View style={{ flex: 1 }}>
                <T v="bold">{b.name}</T>
                <T v="muted">{KIND_LABEL[b.kind]} · read-only copy</T>
              </View>
            </Pressable>
          </InkProvider>
        ))}

        {data.hidden.length > 0 && <T v="eyebrow">Hidden from your side</T>}
        {data.hidden.map((k) => (
          <Row key={k.id} style={{ minHeight: 52 }}>
            <T v="bold" style={{ flex: 1 }}>
              {k.title}
            </T>
            <Pill label="Bring back" onPress={() => api.unhideKeepsake(supabase, k.id).then(reload)} />
          </Row>
        ))}

        <Btn title="Sign out" kind="ghost" onPress={() => supabase.auth.signOut()} />
      </Screen>
      <BottomBar />
    </View>
  );
}
