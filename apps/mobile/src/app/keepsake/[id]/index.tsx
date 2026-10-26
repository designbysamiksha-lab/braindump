import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { STAMPS, api, backPhotos, editWindow, isSealedCapsule, songSearchUrl, timeAgo, type Layer } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { errorText, extOf, readLocalFile, useLoad, useSignedUrls } from '@/lib/hooks';
import { C, InkProvider, useInk } from '@/lib/theme';
import { Icon, Stamp } from '@/components/Doodle';
import { KeepsakeCard } from '@/components/KeepsakeCard';
import { AudioButton, VoiceRecorder } from '@/components/Audio';
import { StampChoice } from '@/components/KeepsakeEditor';
import { BackLink, Btn, Card, Field, ListRow, Loading, NameTag, Note, Row, Screen, Sheet, T } from '@/components/ui';

export default function KeepsakeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const [sheet, setSheet] = useState<'add' | 'remove' | null>(null);
  const { data, loading, error, reload } = useLoad(async () => {
    const k = await api.getKeepsake(supabase, id);
    const [bank, layers, members] = await Promise.all([api.getBank(supabase, k.bank_id), api.listLayers(supabase, id), api.listMembers(supabase, k.bank_id)]);
    return { k, bank, layers, members };
  }, [id]);
  const urls = useSignedUrls(data ? api.mediaPathsOf(data.k, data.layers) : []);

  if (loading && !data) return <Loading />;
  if (error || !data)
    return (
      <Screen>
        <BackLink label="Back" />
        <Note kind="error">{error ?? 'Not found'}</Note>
      </Screen>
    );

  const { k, bank, layers, members } = data;
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Someone']));
  const canAdd = members.find((m) => m.user_id === userId)?.status === 'active';
  const mine = k.author_id === userId;
  const win = editWindow(k.created_at);
  const sealedCapsule = isSealedCapsule(k);

  return (
    <InkProvider ink={bank.ink}>
      <Screen>
        <BackLink label={bank.name} />
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <KeepsakeCard k={k} urls={urls} width={320} style={{ transform: [{ rotate: '-1.5deg' }] }} />
        </View>
        <View>
          <T v="h1" style={{ fontSize: 26 }}>
            {k.title}
          </T>
          <T v="muted">{k.faded ? 'The person who made this stepped out, so only the back is left' : `Made by ${mine ? 'you' : names[k.author_id ?? ''] ?? 'someone'} · ${timeAgo(k.created_at)}`}</T>
        </View>

        {sealedCapsule ? (
          <Note>This time capsule stays sealed until {k.opens_on}. Come back then!</Note>
        ) : (
          <Card>
            {k.song_title ? (
              <Row>
                <Icon name="disc" size={44} />
                <View style={{ flex: 1 }}>
                  <T v="eyebrow">The song of this memory</T>
                  <T v="bold">
                    {k.song_title}
                    {k.song_artist ? ` · ${k.song_artist}` : ''}
                  </T>
                </View>
                <Pressable accessibilityRole="link" accessibilityLabel="Play it in your music app" onPress={() => Linking.openURL(k.song_url || songSearchUrl(k.song_title!, k.song_artist))} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: C.muted, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="play" size={16} />
                </Pressable>
              </Row>
            ) : null}
            {k.voice_path ? (
              <Row>
                {k.author_id ? <NameTag name={names[k.author_id] ?? 'Someone'} /> : null}
                <AudioButton src={urls[k.voice_path]} seed={k.id} />
              </Row>
            ) : null}
            {backPhotos(k).length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {backPhotos(k).map((p) => (urls[p] ? <Image key={p} source={{ uri: urls[p] }} style={{ width: 96, height: 96, borderRadius: 8 }} /> : null))}
              </View>
            ) : null}
            {k.note ? (
              <T v="hand" style={{ fontSize: 21 }}>
                {k.note}
              </T>
            ) : null}
            {layers.map((l) => (
              <LayerRow key={l.id} layer={l} name={names[l.author_id ?? ''] ?? 'Someone'} url={l.media_path ? urls[l.media_path] : undefined} />
            ))}
            {!k.song_title && !k.voice_path && !k.note && !layers.length ? (
              <T v="hand" color={C.muted}>
                the back is blank… add the first line
              </T>
            ) : null}
          </Card>
        )}

        {mine && !k.faded && (
          <Card tinted={win.editable}>
            <Row>
              <Icon name="clock" size={22} />
              <T v="bold">{win.label}</T>
            </Row>
            <Progress fraction={win.editable ? win.fractionLeft : 1} />
            <T v="muted">
              {win.editable
                ? 'Fix a typo or swap a photo for 5 hours after you make it. After that it is sealed, so everyone remembers the same thing.'
                : 'The 5 hour edit window has passed, so it stays as it was. You can still add to the back or remove it.'}
            </T>
          </Card>
        )}

        <View>
          {canAdd && !sealedCapsule && <ListRow icon="note" title="Add your side" hint="always open" onPress={() => setSheet('add')} />}
          {mine && win.editable && !k.faded && <ListRow icon="pen" title="Edit it" hint="words, photos, voice" onPress={() => router.push(`/keepsake/${k.id}/edit`)} />}
          <ListRow icon={mine ? 'trash' : 'hide'} title={mine ? 'Remove it' : 'Hide from my side'} hint={mine ? 'my side or everyone' : 'nobody is told'} onPress={() => setSheet('remove')} />
        </View>

        <AddLayerSheet visible={sheet === 'add'} bankId={bank.id} keepsakeId={k.id} onClose={() => setSheet(null)} onAdded={() => { setSheet(null); reload(); }} />
        <Sheet visible={sheet === 'remove'} onClose={() => setSheet(null)}>
          <T v="h2" style={{ fontSize: 22 }}>
            {mine ? 'Remove this keepsake?' : 'Hide it from your side?'}
          </T>
          <Btn
            title="Hide from my side only"
            kind="ghost"
            onPress={async () => {
              await api.hideKeepsake(supabase, k.id);
              setSheet(null);
              router.back();
            }}
          />
          {mine && (
            <Btn
              title="Remove it for everyone"
              onPress={async () => {
                const r = await api.removeMyKeepsake(supabase, k.id);
                setSheet(null);
                if (r === 'deleted') router.back();
                else reload();
              }}
            />
          )}
          <T v="muted">{mine ? 'If others added to the back, they keep a faded copy with their own layers.' : 'Everyone else still sees it. You can bring it back from Me.'}</T>
        </Sheet>
      </Screen>
    </InkProvider>
  );
}

function Progress({ fraction }: { fraction: number }) {
  const ink = useInk();
  return (
    <View style={{ height: 10, borderRadius: 5, borderWidth: 2, borderColor: ink.hex, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(fraction * 100)}%`, height: '100%', backgroundColor: ink.hex }} />
    </View>
  );
}

function LayerRow({ layer, name, url }: { layer: Layer; name: string; url?: string }) {
  const ink = useInk();
  return (
    <View style={{ gap: 6, borderTopWidth: 2, borderStyle: 'dashed', borderColor: ink.hex, paddingTop: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <NameTag name={name} filled />
        <T v="muted">{timeAgo(layer.created_at)}</T>
      </Row>
      {layer.kind === 'note' && (
        <T v="hand" style={{ fontSize: 20 }}>
          {layer.body}
        </T>
      )}
      {layer.kind === 'voice' && <AudioButton src={url} seed={layer.id} />}
      {layer.kind === 'photo' && url && <Image source={{ uri: url }} style={{ width: 200, height: 200, borderRadius: 8 }} />}
      {layer.kind === 'stamp' && <Stamp name={layer.body} size={44} />}
    </View>
  );
}

function AddLayerSheet({ visible, bankId, keepsakeId, onClose, onAdded }: { visible: boolean; bankId: string; keepsakeId: string; onClose: () => void; onAdded: () => void }) {
  const [note, setNote] = useState('');
  const [voice, setVoice] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ uri: string; type: string } | null>(null);
  const [stamp, setStamp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8 });
    if (!res.canceled) setPhoto({ uri: res.assets[0].uri, type: res.assets[0].mimeType ?? 'image/jpeg' });
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      if (note.trim()) await api.addLayer(supabase, keepsakeId, 'note', note.trim());
      if (voice) await api.addLayer(supabase, keepsakeId, 'voice', '', await api.uploadMedia(supabase, bankId, await readLocalFile(voice), extOf(voice, 'm4a'), 'audio/mp4'));
      if (photo) await api.addLayer(supabase, keepsakeId, 'photo', '', await api.uploadMedia(supabase, bankId, await readLocalFile(photo.uri), extOf(photo.uri, 'jpg'), photo.type));
      if (stamp) await api.addLayer(supabase, keepsakeId, 'stamp', stamp);
      setNote('');
      setVoice(null);
      setPhoto(null);
      setStamp(null);
      setBusy(false);
      onAdded();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <T v="h2" style={{ fontSize: 22 }}>
        Add your side
      </T>
      <Field label="Your note" hand multiline value={note} onChangeText={setNote} placeholder="what you remember about it…" />
      <VoiceRecorder onDone={setVoice} />
      <Btn title={photo ? 'Photo added' : 'Add a photo or video'} kind="dashed" icon="photo" onPress={pick} />
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {STAMPS.map((s) => (
          <StampChoice key={s} name={s} on={stamp === s} onPress={() => setStamp(stamp === s ? null : s)} />
        ))}
      </Row>
      {error && <Note kind="error">{error}</Note>}
      <Btn title={busy ? 'Adding…' : 'Add to the back'} onPress={save} disabled={busy || (!note.trim() && !voice && !photo && !stamp)} />
    </Sheet>
  );
}
