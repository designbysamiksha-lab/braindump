import { useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import Svg from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { CAT, KIND_LABEL, api, monthYear, paper, scatterPosition, tiltFor, toScrapbookPages, type Bank, type Keepsake } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useLoad, useSignedUrls } from '@/lib/hooks';
import { C, InkProvider, useInk } from '@/lib/theme';
import { Icon, Shapes } from '@/components/Doodle';
import { KeepsakeCard } from '@/components/KeepsakeCard';
import { Avatar, BackLink, Btn, Card, Loading, NameTag, Note, Row, Screen, T } from '@/components/ui';

export default function BankScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const { data, loading, error } = useLoad(async () => {
    const [bank, members, keepsakes] = await Promise.all([api.getBank(supabase, id), api.listMembers(supabase, id), api.listKeepsakes(supabase, id)]);
    return { bank, members, keepsakes };
  }, [id]);
  const urls = useSignedUrls((data?.keepsakes ?? []).flatMap((k) => k.photo_paths.slice(0, 1)));

  if (loading && !data) return <Loading />;
  if (error || !data)
    return (
      <Screen>
        <BackLink label="Shelf" />
        <Note kind="error">{error ?? 'Not found'}</Note>
      </Screen>
    );

  const { bank, members, keepsakes } = data;
  const me = members.find((m) => m.user_id === userId);
  const canAdd = me?.status === 'active';
  const active = members.filter((m) => m.status === 'active');
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Someone']));
  const addLabel = bank.kind === 'corkboard' ? '+ Pin something' : bank.kind === 'scrapbook' ? '+ Add a page' : `+ Add to ${bank.name}`;

  return (
    <InkProvider ink={bank.ink}>
      <View style={{ flex: 1, backgroundColor: C.ground }}>
        <Screen>
          <Row style={{ justifyContent: 'space-between' }}>
            <BackLink label="Shelf" onPress={() => router.replace('/')} />
            <Pressable accessibilityRole="button" accessibilityLabel="Memory bank settings" onPress={() => router.push(`/bank/${bank.id}/settings`)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="more" />
            </Pressable>
          </Row>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <T v="h1">{bank.name}</T>
              {bank.tagline ? <T v="hand">{bank.tagline}</T> : null}
              <T v="muted">
                {KIND_LABEL[bank.kind]} · {keepsakes.length} keepsake{keepsakes.length === 1 ? '' : 's'} · {active.length <= 1 ? 'just you' : `${active.length} people`}
              </T>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {active.slice(0, 3).map((m, i) => (
                <View key={m.user_id} style={{ marginLeft: i ? -8 : 0 }}>
                  <Avatar name={m.profile?.display_name ?? '?'} filled={i % 2 === 1} />
                </View>
              ))}
            </View>
          </Row>
          {me?.status === 'left' && <Note>You stepped out of this memory bank. This is your read-only copy.</Note>}

          {keepsakes.length === 0 ? (
            <Empty bank={bank} canAdd={canAdd} />
          ) : bank.kind === 'scrapbook' ? (
            <Book keepsakes={keepsakes} urls={urls} names={names} />
          ) : (
            <Board bank={bank} keepsakes={keepsakes} urls={urls} names={names} />
          )}
          {canAdd && keepsakes.length > 0 && <Btn title={addLabel} ticket onPress={() => router.push(`/bank/${bank.id}/add`)} style={{ alignSelf: 'center' }} />}
        </Screen>
      </View>
    </InkProvider>
  );
}

function Empty({ bank, canAdd }: { bank: Bank; canAdd: boolean }) {
  const ink = useInk();
  const colors = { ink: ink.hex, tint: ink.tint, ground: paper.ground };
  return (
    <Card dashed style={{ alignItems: 'center', paddingVertical: 40 }}>
      <Svg width={120} height={104} viewBox={CAT.viewBox}>
        <Shapes shapes={CAT.head} colors={colors} />
        <Shapes shapes={CAT.box} colors={colors} />
        <Shapes shapes={CAT.paws} colors={colors} />
        <Shapes shapes={CAT.heart} colors={colors} />
      </Svg>
      <T v="h2" style={{ fontSize: 22 }}>
        {bank.kind === 'scrapbook' ? 'A blank first page' : bank.kind === 'corkboard' ? 'A bare board' : 'An empty box'}
      </T>
      <T v="hand" style={{ textAlign: 'center' }}>
        what's the first thing you want to remember?
      </T>
      {canAdd && <Btn title="+ Add the first keepsake" onPress={() => router.push(`/bank/${bank.id}/add`)} />}
      {bank.is_personal && (
        <Pressable onPress={() => router.push(`/bank/${bank.id}/settings`)}>
          <T v="small" style={{ textDecorationLine: 'underline' }}>
            Want company in here? Invite people from settings
          </T>
        </Pressable>
      )}
    </Card>
  );
}

interface ViewProps {
  keepsakes: Keepsake[];
  urls: Record<string, string>;
  names: Record<string, string>;
}

function Tagged({ k, names, urls }: { k: Keepsake; names: Record<string, string>; urls: Record<string, string> }) {
  return (
    <View style={{ gap: 8 }}>
      <KeepsakeCard k={k} urls={urls} />
      <NameTag name={k.author_id ? names[k.author_id] ?? 'Someone' : 'Faded'} />
    </View>
  );
}

/** Shoebox and corkboard: a big surface that scrolls both ways. */
function Board({ bank, keepsakes, urls, names }: ViewProps & { bank: Bank }) {
  const ink = useInk();
  const placed = keepsakes.map((k, i) => {
    const f = scatterPosition(i, 700);
    return { k, x: k.pos_x ?? f.x, y: k.pos_y ?? f.y, rot: k.rotation || tiltFor(k.id) };
  });
  const width = Math.max(700, ...placed.map((p) => p.x + 300));
  const height = Math.max(520, ...placed.map((p) => p.y + 230));
  const cork = bank.kind === 'corkboard';
  return (
    <View>
      <View style={{ height: 500, borderWidth: cork ? 6 : 2, borderTopWidth: 6, borderColor: ink.hex, borderRadius: cork ? 10 : 14, backgroundColor: cork ? ink.tint : C.card, overflow: 'hidden' }}>
        <ScrollView nestedScrollEnabled>
          <ScrollView horizontal nestedScrollEnabled>
            <View style={{ width, height }}>
              {placed.map((p) => (
                <Pressable key={p.k.id} accessibilityRole="button" accessibilityLabel={`Open ${p.k.title}`} onPress={() => router.push(`/keepsake/${p.k.id}`)} style={{ position: 'absolute', left: p.x, top: p.y, transform: [{ rotate: `${p.rot}deg` }] }}>
                  {cork && <View style={{ position: 'absolute', top: -10, alignSelf: 'center', zIndex: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: ink.hex }} />}
                  <Tagged k={p.k} names={names} urls={urls} />
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </ScrollView>
      </View>
      <T v="hand" style={{ fontSize: 16, marginTop: 6 }}>
        drag around, the {cork ? 'board' : 'box'} is bigger than it looks
      </T>
    </View>
  );
}

/** Scrapbook: pages that flip. */
function Book({ keepsakes, urls, names }: ViewProps) {
  const ink = useInk();
  const pages = useMemo(() => toScrapbookPages(keepsakes, 2), [keepsakes]);
  const [page, setPage] = useState(0);
  const flip = useRef(new Animated.Value(0)).current;
  const turning = useRef(false);

  const turn = (dir: 1 | -1) => {
    const target = page + dir;
    if (turning.current || target < 0 || target >= pages.length) return;
    turning.current = true;
    Animated.timing(flip, { toValue: dir, duration: 300, useNativeDriver: true }).start(() => {
      setPage(target);
      flip.setValue(0);
      turning.current = false;
    });
  };
  const current = pages[page];

  return (
    <View style={{ gap: 12 }}>
      <View style={{ height: 520 }}>
        <View style={{ position: 'absolute', left: 10, top: 10, right: -6, bottom: -6, borderWidth: 2, borderColor: ink.hex, borderRadius: 14, borderTopLeftRadius: 4, borderBottomLeftRadius: 4, backgroundColor: ink.tint }} />
        <Animated.View
          style={{
            flex: 1,
            borderWidth: 2,
            borderColor: ink.hex,
            borderRadius: 14,
            borderTopLeftRadius: 4,
            borderBottomLeftRadius: 4,
            backgroundColor: C.card,
            overflow: 'hidden',
            opacity: flip.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.4, 1, 0.4] }),
            transform: [{ perspective: 1400 }, { rotateY: flip.interpolate({ inputRange: [-1, 0, 1], outputRange: ['25deg', '0deg', '-85deg'] }) }],
          }}
        >
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 18, backgroundColor: ink.tint, borderRightWidth: 2, borderStyle: 'dashed', borderColor: ink.hex }} />
          <ScrollView contentContainerStyle={{ paddingLeft: 36, paddingRight: 16, paddingVertical: 18, gap: 18 }} nestedScrollEnabled>
            <T v="mono" color={C.muted}>
              {current ? monthYear(current.items[0].happened_on) : ''}
            </T>
            <T v="h2" style={{ fontSize: 24 }}>
              {current?.items[0].title}
            </T>
            {current?.items.map((k, i) => (
              <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={`Open ${k.title}`} onPress={() => router.push(`/keepsake/${k.id}`)} style={{ alignSelf: i % 2 ? 'flex-end' : 'flex-start', transform: [{ rotate: `${tiltFor(k.id, 4)}deg` }] }}>
                <Tagged k={k} names={names} urls={urls} />
              </Pressable>
            ))}
          </ScrollView>
          <Pressable accessibilityRole="button" accessibilityLabel="Turn the page" onPress={() => turn(1)} style={{ position: 'absolute', right: 0, bottom: 0, width: 60, height: 60, backgroundColor: ink.tint, borderTopLeftRadius: 14, borderTopWidth: 2, borderLeftWidth: 2, borderColor: ink.hex }} />
        </Animated.View>
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous page" onPress={() => turn(-1)} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="back" />
        </Pressable>
        <T v="bold">
          {page + 1} / {pages.length}
        </T>
        <Pressable accessibilityRole="button" accessibilityLabel="Next page" onPress={() => turn(1)} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="forward" color={C.ground} />
        </Pressable>
      </Row>
    </View>
  );
}
