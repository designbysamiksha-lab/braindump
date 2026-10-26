import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View, type LayoutRectangle } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Svg from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { CAT, KIND_LABEL, api, ink as inkOf, monthYear, paper, scatterPosition, tiltFor, toScrapbookPages, type Bank, type Keepsake, type Sticker } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { errorText, extOf, readLocalFile, useLoad, useSignedUrls } from '@/lib/hooks';
import { C, F, InkProvider, useInk } from '@/lib/theme';
import { Icon, Shapes } from '@/components/Doodle';
import { FlipCard } from '@/components/Flip';
import { StickerArt, StickerLayer, StickerSheetBody } from '@/components/Sticker';
import { Avatar, BackLink, Btn, Card, Loading, NameTag, Note, Row, Screen, Sheet, T } from '@/components/ui';

export default function BankScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const { data, loading, error } = useLoad(async () => {
    const [bank, members, keepsakes] = await Promise.all([api.getBank(supabase, id), api.listMembers(supabase, id), api.listKeepsakes(supabase, id)]);
    return { bank, members, keepsakes };
  }, [id]);
  const urls = useSignedUrls((data?.keepsakes ?? []).flatMap((k) => (k.format === 'polaroid' ? k.photo_paths.slice(0, 1) : [])));
  const [flipped, setFlipped] = useState<Set<string>>(() => new Set());
  const toggle = (kid: string) =>
    setFlipped((prev) => {
      const next = new Set(prev);
      if (next.has(kid)) next.delete(kid);
      else next.add(kid);
      return next;
    });
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stickerError, setStickerError] = useState<string | null>(null);
  const placer = useRef<Placer>(() => ({ x: 160, y: 140, page_key: null }));
  const loadStickers = useCallback(() => api.listStickers(supabase, id).then(setStickers).catch(() => setStickers([])), [id]);
  useEffect(() => {
    loadStickers();
  }, [loadStickers]);
  const stickerUrls = useSignedUrls(stickers.flatMap((st) => (st.media_path ? [st.media_path] : [])));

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
  const isAdmin = canAdd && (me?.role === 'admin' || bank.everyone_admin);
  const tools: Tools = {
    stickers,
    urls: stickerUrls,
    selected,
    onSelect: setSelected,
    canEdit: (st) => !!canAdd && (st.author_id === userId || !!isAdmin),
    onChange: (sid, patch) => {
      setStickers((all) => all.map((st) => (st.id === sid ? { ...st, ...patch } : st)));
      api.updateSticker(supabase, sid, patch).catch(loadStickers);
    },
    onRemove: (sid) => {
      setStickers((all) => all.filter((st) => st.id !== sid));
      setSelected(null);
      api.removeSticker(supabase, sid).catch(loadStickers);
    },
    placer,
  };
  const stick = async (kind: Sticker['kind'], name: string, color: string, media_path: string | null = null) => {
    setBusy(true);
    setStickerError(null);
    try {
      const spot = placer.current();
      const made = await api.addSticker(supabase, { bank_id: bank.id, kind, name, color, media_path, page_key: spot.page_key, x: spot.x, y: spot.y, rotation: Math.round(Math.random() * 20 - 10), scale: 1 });
      setStickers((all) => [...all, made]);
      setSelected(made.id);
      setSheet(false);
    } catch (e) {
      setStickerError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const uploadSticker = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    if (res.canceled) return;
    const a = res.assets[0];
    setBusy(true);
    try {
      const path = await api.uploadMedia(supabase, bank.id, await readLocalFile(a.uri), extOf(a.uri, 'jpg'), a.mimeType ?? 'image/jpeg');
      await stick('image', '', bank.ink, path);
    } catch (e) {
      setStickerError(errorText(e));
      setBusy(false);
    }
  };
  const addLabel = bank.kind === 'corkboard' ? '+ Pin something' : bank.kind === 'scrapbook' ? '+ Add a page' : `+ Add to ${bank.name}`;

  return (
    <InkProvider ink={bank.ink}>
      <View style={{ flex: 1, backgroundColor: C.ground }}>
        <Screen>
          <Row style={{ justifyContent: 'space-between' }}>
            <BackLink label="Shelf" onPress={() => router.replace('/')} />
            <View style={{ flex: 1 }} />
            {canAdd && keepsakes.length > 0 && (
              <Pressable accessibilityRole="button" onPress={() => setSheet(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderColor: inkOf(bank.ink).hex, borderRadius: 18, paddingHorizontal: 12, minHeight: 36 }}>
                <StickerArt name="sparkle" color={bank.ink} size={20} />
                <Text style={{ fontFamily: F.bold, fontSize: 13, color: inkOf(bank.ink).hex }}>Stickers</Text>
              </Pressable>
            )}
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
            <Book keepsakes={keepsakes} urls={urls} names={names} flipped={flipped} onFlip={toggle} tools={tools} />
          ) : (
            <Board bank={bank} keepsakes={keepsakes} urls={urls} names={names} flipped={flipped} onFlip={toggle} tools={tools} />
          )}
          {canAdd && keepsakes.length > 0 && <Btn title={addLabel} ticket onPress={() => router.push(`/bank/${bank.id}/add`)} style={{ alignSelf: 'center' }} />}
        </Screen>
        <Sheet visible={sheet} onClose={() => setSheet(false)}>
          <T v="h2" style={{ fontSize: 22 }}>
            Stick something on it
          </T>
          <T v="muted">Everyone in {bank.name} sees your stickers. Drag them anywhere, and tap one to tilt, resize or peel it off.</T>
          {stickerError && <Note kind="error">{stickerError}</Note>}
          <StickerSheetBody bankInk={bank.ink} busy={busy} onPick={(name, color) => stick('doodle', name, color)} onUpload={uploadSticker} />
        </Sheet>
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

type Placer = () => { x: number; y: number; page_key: string | null };

interface Tools {
  stickers: Sticker[];
  urls: Record<string, string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
  canEdit: (s: Sticker) => boolean;
  onChange: (id: string, patch: Partial<Pick<Sticker, 'x' | 'y' | 'rotation' | 'scale'>>) => void;
  onRemove: (id: string) => void;
  placer: React.MutableRefObject<Placer>;
}

interface ViewProps {
  keepsakes: Keepsake[];
  urls: Record<string, string>;
  names: Record<string, string>;
  flipped: Set<string>;
  onFlip: (id: string) => void;
  tools: Tools;
}

/** Tap a keepsake to turn it over; open it from the back. */
function Tagged({ k, names, urls, flipped }: { k: Keepsake; names: Record<string, string>; urls: Record<string, string>; flipped: boolean }) {
  const ink = useInk();
  return (
    <View style={{ gap: 8 }}>
      <FlipCard
        k={k}
        urls={urls}
        flipped={flipped}
        author={k.author_id ? names[k.author_id] : undefined}
        footer={
          <Pressable accessibilityRole="link" accessibilityLabel={`Open ${k.title}`} onPress={() => router.push(`/keepsake/${k.id}`)} hitSlop={10}>
            <Text style={{ fontFamily: F.bold, fontSize: 12, color: ink.hex }}>open it ›</Text>
          </Pressable>
        }
      />
      <NameTag name={k.author_id ? names[k.author_id] ?? 'Someone' : 'Faded'} />
    </View>
  );
}

/** Shoebox and corkboard: a big surface that scrolls both ways. */
function Board({ bank, keepsakes, urls, names, flipped, onFlip, tools }: ViewProps & { bank: Bank }) {
  const ink = useInk();
  const scroll = useRef({ x: 0, y: 0 });
  useEffect(() => {
    tools.placer.current = () => ({ x: scroll.current.x + 170, y: scroll.current.y + 200, page_key: null });
  }, [tools.placer]);
  const placed = keepsakes.map((k, i) => {
    const f = scatterPosition(i, 700);
    return { k, x: k.pos_x ?? f.x, y: k.pos_y ?? f.y, rot: k.rotation || tiltFor(k.id) };
  });
  const width = Math.max(700, ...placed.map((p) => p.x + 300), ...tools.stickers.map((st) => st.x + 120));
  const height = Math.max(520, ...placed.map((p) => p.y + 230), ...tools.stickers.map((st) => st.y + 120));
  const cork = bank.kind === 'corkboard';
  return (
    <View>
      <View style={{ height: 500, borderWidth: cork ? 6 : 2, borderTopWidth: 6, borderColor: ink.hex, borderRadius: cork ? 10 : 14, backgroundColor: cork ? ink.tint : C.card, overflow: 'hidden' }}>
        <ScrollView nestedScrollEnabled scrollEventThrottle={64} onScroll={(e) => (scroll.current.y = e.nativeEvent.contentOffset.y)}>
          <ScrollView horizontal nestedScrollEnabled scrollEventThrottle={64} onScroll={(e) => (scroll.current.x = e.nativeEvent.contentOffset.x)}>
            <Pressable style={{ width, height }} onPress={() => tools.selected && tools.onSelect(null)} accessible={false}>
              {placed.map((p) => (
                <Pressable key={p.k.id} accessibilityRole="button" accessibilityLabel={`${p.k.title}, turn it over`} onPress={() => onFlip(p.k.id)} style={{ position: 'absolute', left: p.x, top: p.y, transform: [{ rotate: `${p.rot}deg` }] }}>
                  {cork && <View style={{ position: 'absolute', top: -10, alignSelf: 'center', zIndex: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: ink.hex }} />}
                  <Tagged k={p.k} names={names} urls={urls} flipped={flipped.has(p.k.id)} />
                </Pressable>
              ))}
              <StickerLayer {...tools} unit="px" />
            </Pressable>
          </ScrollView>
        </ScrollView>
      </View>
      <T v="hand" style={{ fontSize: 16, marginTop: 6 }}>
        tap one to turn it over · the {cork ? 'board' : 'box'} is bigger than it looks
      </T>
    </View>
  );
}

/** Scrapbook: pages that flip. */
function Book({ keepsakes, urls, names, flipped, onFlip, tools }: ViewProps) {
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
  const pageKey = current?.items[0]?.id ?? null;
  const [box, setBox] = useState<LayoutRectangle | null>(null);
  useEffect(() => {
    tools.placer.current = () => ({ x: 0.5, y: 0.45, page_key: pageKey });
  }, [tools.placer, pageKey]);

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
              <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={`${k.title}, turn it over`} onPress={() => onFlip(k.id)} style={{ alignSelf: i % 2 ? 'flex-end' : 'flex-start', transform: [{ rotate: `${tiltFor(k.id, 4)}deg` }] }}>
                <Tagged k={k} names={names} urls={urls} flipped={flipped.has(k.id)} />
              </Pressable>
            ))}
          </ScrollView>
          <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onLayout={(e) => setBox(e.nativeEvent.layout)}>
            <StickerLayer {...tools} stickers={tools.stickers.filter((st) => st.page_key === pageKey)} unit="frac" box={box} />
          </View>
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
