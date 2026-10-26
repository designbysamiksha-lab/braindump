import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { QUOTE_MAX, api, editWindow, isSealedCapsule, isVideoPath, legacyPhotos, songSearchUrl, timeAgo, type Keepsake, type Layer } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { errorText, useLoad, useSignedUrls } from '@/lib/hooks';
import { C, InkProvider, useInk } from '@/lib/theme';
import { Icon, Stamp } from '@/components/Doodle';
import { FlipCard } from '@/components/Flip';
import { AudioButton } from '@/components/Audio';
import { BackLink, Btn, Card, Field, ListRow, Loading, NameTag, Note, Row, Screen, Sheet, T } from '@/components/ui';

export default function KeepsakeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const [sheet, setSheet] = useState<'add' | 'remove' | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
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
        <View style={{ alignItems: 'center', paddingVertical: 8, gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={flipped ? 'Turn it back to the front' : 'Turn it over to read the back'} onPress={() => setFlipped(!flipped)}>
            <FlipCard
              k={k}
              urls={urls}
              flipped={flipped}
              photoIndex={photoIndex}
              author={k.author_id ? (mine ? 'you' : names[k.author_id]) : undefined}
              width={k.format === 'polaroid' ? 240 : 320}
              style={{ transform: [{ rotate: '-1.5deg' }] }}
            />
          </Pressable>
          <Row gap={8}>
            {k.format === 'polaroid' && k.photo_paths.length > 1 && !flipped ? <RoundBtn icon="back" label="Previous photo" onPress={() => setPhotoIndex(photoIndex - 1)} /> : null}
            <Btn title={flipped ? 'Turn to the front' : 'Turn it over'} kind="ghost" onPress={() => setFlipped(!flipped)} />
            {k.format === 'polaroid' && k.photo_paths.length > 1 && !flipped ? <RoundBtn icon="forward" label="Next photo" onPress={() => setPhotoIndex(photoIndex + 1)} /> : null}
          </Row>
          {k.format === 'polaroid' && k.photo_paths.some(isVideoPath) && urls[k.photo_paths[0]] ? (
            <Btn title="Play the video" icon="play" kind="dashed" onPress={() => Linking.openURL(urls[k.photo_paths[0]])} />
          ) : null}
        </View>
        <View>
          <T v="h1" style={{ fontSize: 26 }}>
            {k.format === 'song' && k.song_title ? k.song_title : k.title}
          </T>
          <T v="muted">{k.faded ? 'The person who made this stepped out, so only the notes are left' : `Made by ${mine ? 'you' : names[k.author_id ?? ''] ?? 'someone'} · ${timeAgo(k.created_at)}`}</T>
        </View>

        {sealedCapsule ? (
          <Note>This time capsule stays sealed until {k.opens_on}. Come back then!</Note>
        ) : (
          <>
            {k.format === 'song' && k.song_title ? <SongRow k={k} /> : null}
            {k.format === 'voice' && k.voice_path ? (
              <Card>
                <Row>
                  <AudioButton src={urls[k.voice_path]} seed={k.id} label="Play the tape" />
                  <T v="hand">press play</T>
                </Row>
              </Card>
            ) : null}
            <Legacy k={k} urls={urls} names={names} />
            <Card>
              <T v="eyebrow">Lines from friends</T>
              {layers.map((l) => (
                <LayerRow key={l.id} layer={l} name={names[l.author_id ?? ''] ?? 'Someone'} url={l.media_path ? urls[l.media_path] : undefined} />
              ))}
              {!layers.length ? (
                <T v="hand" color={C.muted}>
                  no lines yet… add the first one
                </T>
              ) : null}
            </Card>
          </>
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
                ? 'Fix a typo or change the quote for 5 hours after you make it. After that it is sealed, so everyone remembers the same thing.'
                : 'The 5 hour edit window has passed, so it stays as it was. Friends can still add lines, and you can remove it.'}
            </T>
          </Card>
        )}

        <View>
          {canAdd && !sealedCapsule && <ListRow icon="note" title="Add a line" hint="always open" onPress={() => setSheet('add')} />}
          {mine && win.editable && !k.faded && <ListRow icon="pen" title="Edit it" hint="front and back" onPress={() => router.push(`/keepsake/${k.id}/edit`)} />}
          <ListRow icon={mine ? 'trash' : 'hide'} title={mine ? 'Remove it' : 'Hide from my side'} hint={mine ? 'my side or everyone' : 'nobody is told'} onPress={() => setSheet('remove')} />
        </View>

        <AddLayerSheet visible={sheet === 'add'} keepsakeId={k.id} onClose={() => setSheet(null)} onAdded={() => { setSheet(null); reload(); }} />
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
          <T v="muted">{mine ? 'If friends added lines, they keep a faded copy with their lines.' : 'Everyone else still sees it. You can bring it back from Me.'}</T>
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

function RoundBtn({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  const ink = useInk();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={18} />
    </Pressable>
  );
}

function SongRow({ k }: { k: Keepsake }) {
  const ink = useInk();
  return (
    <Card>
      <Row>
        <Icon name="disc" size={44} />
        <View style={{ flex: 1 }}>
          <T v="eyebrow">{k.format === 'song' ? 'Play it' : 'The song of this memory'}</T>
          <T v="bold">
            {k.song_title}
            {k.song_artist ? ` · ${k.song_artist}` : ''}
          </T>
        </View>
        <Pressable accessibilityRole="link" accessibilityLabel="Play it in your music app" onPress={() => Linking.openURL(k.song_url || songSearchUrl(k.song_title ?? '', k.song_artist))} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="play" size={16} />
        </Pressable>
      </Row>
    </Card>
  );
}

/** Keepsakes made before songs, voice notes and photos got their own formats still show what they held. */
function Legacy({ k, urls, names }: { k: Keepsake; urls: Record<string, string>; names: Record<string, string> }) {
  const photos = legacyPhotos(k);
  const song = k.format !== 'song' && k.song_title;
  const voice = k.format !== 'voice' ? k.voice_path : null;
  if (!photos.length && !song && !voice) return null;
  return (
    <View style={{ gap: 10 }}>
      <T v="eyebrow">Also kept with this</T>
      {song ? <SongRow k={k} /> : null}
      {voice ? (
        <Row>
          {k.author_id ? <NameTag name={names[k.author_id] ?? 'Someone'} /> : null}
          <AudioButton src={urls[voice]} seed={k.id} />
        </Row>
      ) : null}
      {photos.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {photos.map((p) => (urls[p] ? <Image key={p} source={{ uri: urls[p] }} style={{ width: 96, height: 96, borderRadius: 8 }} /> : null))}
        </View>
      ) : null}
    </View>
  );
}

function AddLayerSheet({ visible, keepsakeId, onClose, onAdded }: { visible: boolean; keepsakeId: string; onClose: () => void; onAdded: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.addLayer(supabase, keepsakeId, 'note', note.trim().slice(0, QUOTE_MAX));
      setNote('');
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
        Add a line
      </T>
      <T v="muted">What do you remember about it? Everyone in the bank will see it under the keepsake.</T>
      <Field label="Your line" hand multiline value={note} onChangeText={setNote} maxLength={QUOTE_MAX} placeholder="the popcorn was burnt and it was perfect" />
      {error && <Note kind="error">{error}</Note>}
      <Btn title={busy ? 'Adding…' : 'Add my line'} onPress={save} disabled={busy || !note.trim()} />
    </Sheet>
  );
}
