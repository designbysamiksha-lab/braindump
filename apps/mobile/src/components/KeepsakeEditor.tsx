import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import {
  ERAS,
  eraInfo,
  FORMATS,
  KIND_LABEL,
  MEMORY_PROMPTS,
  STAMPS,
  api,
  blankDraft,
  editWindow,
  formatInfo,
  type Bank,
  type KeepsakeDraft,
  type Paper,
} from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { errorText, extOf, readLocalFile, useSignedUrls } from '@/lib/hooks';
import { C, F, InkProvider, useInk } from '@/lib/theme';
import { BankArt, Icon, Stamp } from './Doodle';
import { KeepsakeCard } from './KeepsakeCard';
import { VoiceRecorder } from './Audio';
import { Btn, Field, Loading, Note, Pill, Row, Screen, T } from './ui';

interface Picked {
  uri: string;
  type: string;
}

/** The 3 step keepsake maker. Pass a bankId to create, or a keepsakeId to edit. */
export function KeepsakeEditor({ bankId, keepsakeId }: { bankId?: string; keepsakeId?: string }) {
  const editing = Boolean(keepsakeId);
  const [bank, setBank] = useState<Bank | null>(null);
  const [draft, setDraft] = useState<KeepsakeDraft | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [step, setStep] = useState(editing ? 2 : 1);
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [voice, setVoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prompt] = useState(() => MEMORY_PROMPTS[new Date().getDate() % MEMORY_PROMPTS.length]);
  const urls = useSignedUrls(draft?.photo_paths ?? []);

  useEffect(() => {
    (async () => {
      try {
        if (keepsakeId) {
          const k = await api.getKeepsake(supabase, keepsakeId);
          setBank(await api.getBank(supabase, k.bank_id));
          setCreatedAt(k.created_at);
          const { id: _i, author_id: _a, created_at: _c, updated_at: _u, faded: _f, ...rest } = k;
          setDraft(rest);
        } else if (bankId) {
          setBank(await api.getBank(supabase, bankId));
          setDraft(blankDraft(bankId));
        }
      } catch (e) {
        setError(errorText(e));
      }
    })();
  }, [bankId, keepsakeId]);

  if (!bank || !draft)
    return error ? (
      <Screen>
        <Note kind="error">{error}</Note>
      </Screen>
    ) : (
      <Loading />
    );

  const sealed = editing && createdAt ? !editWindow(createdAt).editable : false;
  const set = (p: Partial<KeepsakeDraft>) => setDraft({ ...draft, ...p });
  const preview = { ...draft, id: keepsakeId ?? 'new0', faded: false, title: draft.title || 'Your memory', photo_paths: photos.length ? ['local'] : draft.photo_paths };
  const previewUrls = photos.length ? { local: photos[0].uri } : urls;

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: 6, quality: 0.8 });
    if (!res.canceled) setPhotos([...photos, ...res.assets.map((a) => ({ uri: a.uri, type: a.mimeType ?? (a.type === 'video' ? 'video/mp4' : 'image/jpeg') }))].slice(0, 6));
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const uploaded = await Promise.all(
        photos.map(async (p) => api.uploadMedia(supabase, bank.id, await readLocalFile(p.uri), extOf(p.uri, p.type.startsWith('video') ? 'mp4' : 'jpg'), p.type)),
      );
      const voicePath = voice ? await api.uploadMedia(supabase, bank.id, await readLocalFile(voice), extOf(voice, 'm4a'), 'audio/mp4') : draft.voice_path;
      const body: KeepsakeDraft = { ...draft, title: draft.title.trim() || 'A little moment', photo_paths: [...draft.photo_paths, ...uploaded], voice_path: voicePath };
      const saved = editing && keepsakeId ? await api.updateKeepsake(supabase, keepsakeId, body) : await api.createKeepsake(supabase, body);
      router.replace(`/keepsake/${saved.id}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <InkProvider ink={bank.ink}>
      <Screen>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 44, height: 44, justifyContent: 'center' }}>
            <Icon name="close" />
          </Pressable>
          <T v="mono">{editing ? 'EDITING' : `STEP ${step} OF 3`}</T>
          <View style={{ width: 44 }} />
        </Row>
        {!editing && (
          <Row gap={6}>
            {[1, 2, 3].map((n) => (
              <Bar key={n} on={n <= step} />
            ))}
          </Row>
        )}
        <Row gap={6} style={{ alignSelf: 'flex-start' }}>
          <BankArt kind={bank.kind} cover={bank.cover} width={30} height={20} />
          <T v="small" style={{ fontFamily: F.bold }}>
            {editing ? 'In' : 'Adding to'} {bank.name} · {KIND_LABEL[bank.kind]}
          </T>
        </Row>
        {sealed && <Note>This keepsake is sealed now (5 hours have passed), so it can't be changed. You can still add to its back.</Note>}

        {step === 1 && (
          <>
            <T v="hand">what are we keeping today?</T>
            <T v="h1">Pick a format</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {FORMATS.map((f) => (
                <Choice key={f.key} on={draft.format === f.key} title={f.label} sub={f.blurb} onPress={() => set({ format: f.key, big_text: formatInfo(f.key).defaultBig })} />
              ))}
            </View>
            <T v="label">Era</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {ERAS.map((e) => (
                <Pill key={e.key} label={e.label} on={draft.era === e.key} onPress={() => set({ era: e.key })} />
              ))}
            </View>
            <EraPreview draft={draft} preview={preview} urls={previewUrls} />
            <Btn title="Design it" onPress={() => setStep(2)} />
          </>
        )}

        {step >= 2 && (
          <View style={{ alignItems: 'center', paddingVertical: 6 }}>
            <KeepsakeCard k={preview} urls={previewUrls} style={{ transform: [{ rotate: '-1.5deg' }] }} />
          </View>
        )}

        {step === 2 && (
          <>
            <Field label="What was it?" value={draft.title} onChangeText={(t) => set({ title: t })} maxLength={80} placeholder="Rainy Sunday film night" editable={!sealed} />
            <Row>
              <Field label="Big words" value={draft.big_text} onChangeText={(t) => set({ big_text: t.toUpperCase() })} maxLength={24} editable={!sealed} />
              <Field label="When (YYYY-MM-DD)" value={draft.happened_on} onChangeText={(t) => set({ happened_on: t })} maxLength={10} editable={!sealed} />
            </Row>
            <Row>
              <Field label="Top line" value={draft.kicker} onChangeText={(t) => set({ kicker: t })} maxLength={40} placeholder="The couch cinema" editable={!sealed} />
              <Field label="Small print" value={draft.detail} onChangeText={(t) => set({ detail: t })} maxLength={40} placeholder="Seat: our couch" editable={!sealed} />
            </Row>
            {draft.format === 'time_capsule' && <Field label="Keep it sealed until (YYYY-MM-DD)" value={draft.opens_on ?? ''} onChangeText={(t) => set({ opens_on: t || null })} maxLength={10} />}
            <T v="label">Paper</T>
            <Row gap={6}>
              {(['cream', 'tinted', 'white'] as Paper[]).map((p) => (
                <Pill key={p} label={p === 'cream' ? 'Cream' : p === 'tinted' ? 'Tinted' : 'Bright white'} on={draft.paper === p} onPress={() => set({ paper: p })} />
              ))}
            </Row>
            <T v="muted">Ink follows {bank.name}, so the whole bank feels like one set.</T>
            <T v="label">Stamp</T>
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              <Pill label="None" on={!draft.stamp} onPress={() => set({ stamp: null })} />
              {STAMPS.map((s) => (
                <StampChoice key={s} name={s} on={draft.stamp === s} onPress={() => set({ stamp: s })} />
              ))}
            </Row>
            <T v="label">How well loved?</T>
            <Row gap={6}>
              {[0, 30, 60, 90].map((w, i) => (
                <Pill key={w} label={['Crisp', 'Kept', 'Loved', 'Pocket worn'][i]} on={Math.abs(draft.wear - w) < 15} onPress={() => set({ wear: w })} />
              ))}
            </Row>
            <Row>
              {!editing && <Btn title="Back" kind="ghost" onPress={() => setStep(1)} />}
              <Btn title="Add the story" onPress={() => setStep(3)} style={{ flex: 1 }} />
            </Row>
          </>
        )}

        {step === 3 && (
          <>
            <T v="h1" style={{ fontSize: 26 }}>
              The back of the ticket
            </T>
            <VoiceRecorder onDone={setVoice} />
            <Row>
              <Field label="Song title" value={draft.song_title ?? ''} onChangeText={(t) => set({ song_title: t || null })} />
              <Field label="Artist" value={draft.song_artist ?? ''} onChangeText={(t) => set({ song_artist: t || null })} />
            </Row>
            <Field label="Song link (optional)" value={draft.song_url ?? ''} onChangeText={(t) => set({ song_url: t || null })} autoCapitalize="none" placeholder="Spotify or Apple Music link" />
            <T v="label">Photos and videos</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {photos.map((p) => (
                <Image key={p.uri} source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: 8, borderWidth: 2, borderColor: C.muted }} />
              ))}
              {photos.length < 6 && (
                <Pressable accessibilityRole="button" accessibilityLabel="Add photos or videos" onPress={pick}>
                  <AddTile />
                </Pressable>
              )}
            </View>
            <Field label={`A little prompt: ${prompt}`} hand multiline value={draft.note} onChangeText={(t) => set({ note: t })} placeholder="the rain, the blanket fort, the burnt popcorn" />
            {error && <Note kind="error">{error}</Note>}
            <Row>
              <Btn title="Back" kind="ghost" onPress={() => setStep(2)} />
              <Btn title={busy ? 'Stamping…' : editing ? 'Save changes' : 'Stamp it and save'} onPress={save} disabled={busy || sealed} style={{ flex: 1 }} />
            </Row>
          </>
        )}
      </Screen>
    </InkProvider>
  );
}

/** Shows what the chosen era looks like, with sample words until they type their own. */
function EraPreview({ draft, preview, urls }: { draft: KeepsakeDraft; preview: React.ComponentProps<typeof KeepsakeCard>['k']; urls: Record<string, string> }) {
  const ink = useInk();
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [draft.era, draft.format, fade]);
  const info = eraInfo(draft.era);
  const sample = {
    ...preview,
    title: draft.title || 'Rainy Sunday film night',
    kicker: draft.kicker || 'The couch cinema',
    detail: draft.detail || 'Seat: our couch',
    note: draft.note || 'you fell asleep before the twist',
  };
  return (
    <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: ink.hex, borderRadius: 14, padding: 14, alignItems: 'center', gap: 10, backgroundColor: C.card }} accessibilityLiveRegion="polite">
      <Animated.View style={{ opacity: fade, transform: [{ rotate: '-1.5deg' }] }}>
        <KeepsakeCard k={sample} urls={urls} />
      </Animated.View>
      <T v="small" style={{ textAlign: 'center' }}>
        <Text style={{ fontFamily: F.bold }}>{info.label}: </Text>
        {info.blurb.split(': ')[1] ?? info.blurb}
      </T>
    </View>
  );
}

function Bar({ on }: { on: boolean }) {
  const ink = useInk();
  return <View style={{ flex: 1, height: 6, borderRadius: 3, borderWidth: 2, borderColor: ink.hex, backgroundColor: on ? ink.hex : 'transparent' }} />;
}

function Choice({ on, title, sub, onPress }: { on: boolean; title: string; sub: string; onPress: () => void }) {
  const ink = useInk();
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={onPress} style={{ width: '48%', borderWidth: 2, borderColor: ink.hex, borderRadius: 14, padding: 12, gap: 4, backgroundColor: on ? ink.hex : C.card }}>
      <Text style={{ fontFamily: F.bold, fontSize: 15, color: on ? C.ground : ink.hex }}>{title}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 12, color: on ? C.ground : ink.hex }}>{sub}</Text>
    </Pressable>
  );
}

export function StampChoice({ name, on, onPress }: { name: string; on: boolean; onPress: () => void }) {
  const ink = useInk();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name} stamp`} accessibilityState={{ selected: on }} onPress={onPress} style={{ width: 52, height: 52, borderRadius: 10, borderWidth: 2, borderStyle: on ? 'solid' : 'dashed', borderColor: ink.hex, backgroundColor: on ? ink.tint : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      <Stamp name={name} size={34} />
    </Pressable>
  );
}

function AddTile() {
  const ink = useInk();
  return (
    <View style={{ width: 96, height: 96, borderRadius: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="plus" size={26} />
    </View>
  );
}

