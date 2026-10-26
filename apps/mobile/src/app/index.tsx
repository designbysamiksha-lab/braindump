import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { KIND_LABEL, api, type ShelfBank } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { useLoad } from '@/lib/hooks';
import { C, InkProvider } from '@/lib/theme';
import { BankArt, Icon } from '@/components/Doodle';
import { Cat } from '@/components/Cat';
import { BottomBar } from '@/components/BottomBar';
import { Btn, Card, Loading, Note, Pill, Row, Screen, Sheet, T } from '@/components/ui';

type Filter = 'all' | 'me' | 'shared';
const justMe = (b: ShelfBank) => b.is_personal || b.member_count <= 1;
const TILT = ['-1deg', '0.8deg', '0.6deg', '-0.7deg', '1deg'];

export default function Shelf() {
  const [filter, setFilter] = useState<Filter>('all');
  const [picking, setPicking] = useState(false);
  const { data, loading, error } = useLoad(async () => {
    const [banks, me, today] = await Promise.all([api.listShelf(supabase), api.getMyProfile(supabase), api.onThisDay(supabase).catch(() => [])]);
    return { banks, me, today };
  }, []);

  if (loading && !data) return <Loading />;
  const banks = (data?.banks ?? []).filter((b) => b.me.status === 'active');
  const shown = banks.filter((b) => (filter === 'all' ? true : filter === 'me' ? justMe(b) : !justMe(b)));
  const info = Object.fromEntries((data?.banks ?? []).map((b) => [b.id, { name: b.name, ink: b.ink }]));
  const memory = data?.today[0];

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <Screen>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 12 }}>
          <View style={{ flex: 1 }}>
            <T v="hand">hi {data?.me.display_name?.toLowerCase() ?? 'there'}, what never expires?</T>
            <T v="h1">Your memory banks</T>
          </View>
          <Cat banks={info} />
        </Row>
        {error && <Note kind="error">{error}</Note>}

        {memory && (
          <InkProvider ink={info[memory.bank_id]?.ink}>
            <Pressable accessibilityRole="button" onPress={() => router.push(`/keepsake/${memory.id}`)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="calendar" size={32} />
                <View style={{ flex: 1 }}>
                  <T v="eyebrow">On this day, {memory.happened_on.slice(0, 4)}</T>
                  <T v="bold">
                    {memory.title} in “{info[memory.bank_id]?.name}”
                  </T>
                </View>
                <T v="hand">open</T>
              </Card>
            </Pressable>
          </InkProvider>
        )}

        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <T v="h2">The shelf</T>
          <Row gap={6}>
            <Pill label="All" on={filter === 'all'} onPress={() => setFilter('all')} />
            <Pill label="Just me" on={filter === 'me'} onPress={() => setFilter('me')} />
            <Pill label="Shared" on={filter === 'shared'} onPress={() => setFilter('shared')} />
          </Row>
        </Row>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {shown.map((b, i) => (
            <InkProvider key={b.id} ink={b.ink}>
              <BankTile bank={b} tilt={TILT[i % TILT.length]} />
            </InkProvider>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel="New memory bank" onPress={() => router.push('/new')} style={{ width: '47.5%', minHeight: 150, borderWidth: 2, borderStyle: 'dashed', borderColor: '#2340A8', borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10 }}>
            <Icon name="plus" size={34} />
            <T v="bold">New memory bank</T>
            <T v="hand" style={{ fontSize: 16 }}>
              box, board or book
            </T>
          </Pressable>
        </View>
        {!banks.length && <Note>Your shelf is empty. Start a shoebox, a corkboard or a scrapbook and fill it with the moments that never came with a ticket.</Note>}
      </Screen>

      <View style={{ position: 'absolute', right: 20, bottom: 100 }}>
        <Btn title="+ Make a keepsake" ticket onPress={() => (banks.length ? setPicking(true) : router.push('/new'))} />
      </View>
      <BottomBar />

      <Sheet visible={picking} onClose={() => setPicking(false)}>
        <T v="h2">Which memory bank is it for?</T>
        {banks.map((b) => (
          <InkProvider key={b.id} ink={b.ink}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setPicking(false);
                router.push(`/bank/${b.id}/add`);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 2, borderStyle: 'dashed', borderColor: '#2340A8' }}
            >
              <BankArt kind={b.kind} cover={b.cover} width={56} height={38} />
              <T v="bold" style={{ flex: 1 }}>
                {b.name}
              </T>
              <Icon name="forward" />
            </Pressable>
          </InkProvider>
        ))}
      </Sheet>
    </View>
  );
}

function BankTile({ bank, tilt }: { bank: ShelfBank; tilt: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${bank.name}`} onPress={() => router.push(`/bank/${bank.id}`)} style={{ width: '47.5%', transform: [{ rotate: tilt }] }}>
      <Card style={{ gap: 4, padding: 10 }}>
        <BankArt kind={bank.kind} cover={bank.cover} width={140} height={72} />
        <T v="bold" style={{ fontSize: 17 }} numberOfLines={1}>
          {bank.name}
        </T>
        <T v="muted">
          {KIND_LABEL[bank.kind]} · {justMe(bank) ? 'just me' : `${bank.member_count} people`}
        </T>
      </Card>
    </Pressable>
  );
}
