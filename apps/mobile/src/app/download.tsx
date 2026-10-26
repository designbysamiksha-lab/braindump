import { useState } from 'react';
import { Linking, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams } from 'expo-router';
import { api, ink as inkOf } from '@memory-bank/core';
import { supabase, WEB_URL } from '@/lib/supabase';
import { errorText, useLoad } from '@/lib/hooks';
import { PAGE_PT, scrapbookHtml, type PageSize } from '@/lib/scrapbookHtml';
import { BackLink, Btn, Loading, Note, Pill, Row, Screen, T } from '@/components/ui';

export default function Download() {
  const params = useLocalSearchParams<{ bank?: string }>();
  const { data: shelf, loading } = useLoad(() => api.listShelf(supabase), []);
  const [bankId, setBankId] = useState<string | undefined>(params.bank);
  const [size, setSize] = useState<PageSize>('a5');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (loading && !shelf) return <Loading />;
  const chosen = shelf?.find((b) => b.id === (bankId ?? shelf[0]?.id));

  const make = async () => {
    if (!chosen) return;
    setError(null);
    setStatus('Laying out the pages…');
    try {
      const [keepsakes, members] = await Promise.all([api.listKeepsakes(supabase, chosen.id), api.listMembers(supabase, chosen.id)]);
      const urls = await api.signedUrls(supabase, keepsakes.flatMap((k) => k.photo_paths.slice(0, 1)));
      const names = Object.fromEntries(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Someone']));
      const html = scrapbookHtml(chosen, keepsakes, names, urls, size);
      const { uri } = await Print.printToFileAsync({ html, width: PAGE_PT[size].w, height: PAGE_PT[size].h });
      setStatus(null);
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `${chosen.name} scrapbook` });
    } catch (e) {
      setError(errorText(e));
      setStatus(null);
    }
  };

  return (
    <Screen>
      <BackLink label="Back" />
      <T v="h1">Take your memories home</T>
      <T v="label">Which memory bank?</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {shelf?.map((b) => (
          <Pill key={b.id} label={b.name} color={inkOf(b.ink).hex} on={chosen?.id === b.id} onPress={() => setBankId(b.id)} />
        ))}
      </View>
      <T v="label">Page size</T>
      <Row>
        <Pill label="A4 · big and roomy" on={size === 'a4'} onPress={() => setSize('a4')} />
        <Pill label="A5 · journal size" on={size === 'a5'} onPress={() => setSize('a5')} />
      </Row>
      <Note>Shoeboxes and corkboards become a scrapbook too, laid out page by page in date order, with everyone's name tags.</Note>
      {status && <Note>{status}</Note>}
      {error && <Note kind="error">{error}</Note>}
      <Btn title="Make the scrapbook PDF" icon="download" onPress={make} disabled={!chosen || !!status} />
      <T v="muted">Want every file too (keepsake images, original photos and videos, voice notes)? That zip lives on the website for now.</T>
      {WEB_URL ? <Btn title="Open downloads on the web" kind="ghost" onPress={() => Linking.openURL(`${WEB_URL}/download`)} /> : null}
    </Screen>
  );
}
