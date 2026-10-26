import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { api, type Bank, type NewBankInput } from '@memory-bank/core';
import { supabase, WEB_URL } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { errorText, useLoad } from '@/lib/hooks';
import { C, InkProvider, useInk } from '@/lib/theme';
import { BankFields } from '@/components/BankFields';
import { Icon } from '@/components/Doodle';
import { Avatar, BackLink, Btn, Card, Loading, Note, Pill, Row, Screen, Sheet, T, Toggle } from '@/components/ui';

export default function BankSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const { data, loading, error, reload } = useLoad(async () => {
    const [bank, members] = await Promise.all([api.getBank(supabase, id), api.listMembers(supabase, id)]);
    return { bank, members };
  }, [id]);
  const [form, setForm] = useState<NewBankInput | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (data) {
      const { name, tagline, kind, ink, cover, is_personal } = data.bank;
      setForm({ name, tagline, kind, ink, cover, is_personal });
    }
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error || !data || !form)
    return (
      <Screen>
        <Note kind="error">{error ?? 'Not found'}</Note>
      </Screen>
    );

  const { bank, members } = data;
  const me = members.find((m) => m.user_id === userId);
  const isAdmin = me?.status === 'active' && (me.role === 'admin' || bank.everyone_admin);
  const canStyle = isAdmin || (!bank.admins_only_style && me?.status === 'active');
  const active = members.filter((m) => m.status === 'active');
  const invite = WEB_URL ? `${WEB_URL}/join/${bank.invite_code}` : bank.invite_code;

  const patch = async (p: Partial<Bank>) => {
    setMsg(null);
    try {
      await api.updateBank(supabase, bank.id, p);
      reload();
    } catch (e) {
      setMsg(errorText(e));
    }
  };

  return (
    <InkProvider ink={form.ink}>
      <Screen>
        <BackLink label={bank.name} />
        <T v="h1">Settings</T>
        {canStyle ? (
          <>
            <BankFields value={form} onChange={setForm} />
            <T v="muted">Switching the kind keeps every keepsake, they just get laid out differently.</T>
            <Btn title="Save changes" onPress={() => patch({ name: form.name, tagline: form.tagline, kind: form.kind, ink: form.ink, cover: form.cover })} />
          </>
        ) : (
          <Note>Only admins can change how this memory bank looks.</Note>
        )}
        {msg && <Note kind="error">{msg}</Note>}

        <T v="eyebrow">Sharing</T>
        <Card>
          <Toggle label="Just for me" hint={bank.is_personal ? 'Only you can see it. Turn this off to invite people.' : 'People with the invite can join.'} on={bank.is_personal} disabled={!isAdmin} onToggle={() => patch({ is_personal: !bank.is_personal })} />
        </Card>
        {!bank.is_personal && (
          <Row style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: C.muted, borderRadius: 10, padding: 6, paddingLeft: 12 }}>
            <T v="mono" style={{ flex: 1 }} numberOfLines={1}>
              {WEB_URL ? invite : `Invite code: ${invite}`}
            </T>
            <Btn
              title={copied ? 'Copied!' : 'Copy'}
              onPress={async () => {
                await Clipboard.setStringAsync(invite);
                setCopied(true);
              }}
              style={{ minHeight: 38 }}
            />
          </Row>
        )}

        <T v="eyebrow">People · {active.length}</T>
        {active.map((m) => {
          const admin = m.role === 'admin' || bank.everyone_admin;
          const self = m.user_id === userId;
          return (
            <MemberRow
              key={m.user_id}
              name={`${m.profile?.display_name ?? 'Someone'}${self ? ' (you)' : ''}`}
              admin={admin}
              canManage={!!isAdmin && !self}
              canPromote={!bank.everyone_admin}
              onRole={() => api.setMemberRole(supabase, bank.id, m.user_id, admin ? 'member' : 'admin').then(reload)}
              onRemove={() => api.removeMember(supabase, bank.id, m.user_id).then(reload)}
            />
          );
        })}

        <T v="eyebrow">How this bank works</T>
        <Toggle label="Make everyone admin" hint="Nice for couples and close groups" on={bank.everyone_admin} disabled={!isAdmin} onToggle={() => patch({ everyone_admin: !bank.everyone_admin })} />
        <Toggle label="Only admins change cover and ink" hint="Everyone can still add keepsakes" on={bank.admins_only_style} disabled={!isAdmin} onToggle={() => patch({ admins_only_style: !bank.admins_only_style })} />
        {me && <Toggle label="Pause this bank" hint="No On this day or nudges from it" on={me.paused} onToggle={() => api.setPaused(supabase, bank.id, !me.paused).then(reload)} />}

        <Btn title="Download this bank" icon="download" onPress={() => router.push({ pathname: '/download', params: { bank: bank.id } })} />
        {me?.status === 'active' && <Btn title="Step out of this memory bank" kind="ghost" icon="leave" onPress={() => setLeaving(true)} />}

        <LeaveSheet visible={leaving} bank={bank} others={active.filter((m) => m.user_id !== userId).map((m) => m.profile?.display_name ?? 'Someone')} onClose={() => setLeaving(false)} />
      </Screen>
    </InkProvider>
  );
}

function MemberRow({ name, admin, canManage, canPromote, onRole, onRemove }: { name: string; admin: boolean; canManage: boolean; canPromote: boolean; onRole: () => void; onRemove: () => void }) {
  const ink = useInk();
  return (
    <Row style={{ minHeight: 54, borderBottomWidth: 2, borderStyle: 'dashed', borderColor: ink.hex }}>
      <Avatar name={name} filled={admin} />
      <T v="bold" style={{ flex: 1 }}>
        {name}
      </T>
      {admin && (
        <View style={{ backgroundColor: ink.hex, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 }}>
          <T v="small" color={C.ground}>
            Admin
          </T>
        </View>
      )}
      {canManage && canPromote && <Pill label={admin ? 'Make member' : 'Make admin'} onPress={onRole} />}
      {canManage && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} onPress={onRemove} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={20} />
        </Pressable>
      )}
    </Row>
  );
}

function LeaveSheet({ visible, bank, others, onClose }: { visible: boolean; bank: Bank; others: string[]; onClose: () => void }) {
  const ink = useInk();
  const [keep, setKeep] = useState(true);
  const [removeMine, setRemoveMine] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const option = (on: boolean, title: string, sub: string, onPress: () => void) => (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={onPress} style={{ borderWidth: 2, borderColor: ink.hex, borderRadius: 12, padding: 12, backgroundColor: on ? ink.tint : 'transparent' }}>
      <T v="bold">{title}</T>
      <T v="muted">{sub}</T>
    </Pressable>
  );

  return (
    <Sheet visible={visible} onClose={onClose}>
      <T v="h2" style={{ fontSize: 22 }}>
        Step out of {bank.name}?
      </T>
      <T v="muted">{others.length ? others.join(', ') : 'Nobody else'} will see that you stepped out. Nothing else.</T>
      {option(keep, 'Keep my copy', 'Stays in Me as a read-only archive. Come back anytime.', () => setKeep(true))}
      {option(!keep, 'Delete from my side', 'Gone from your shelf. Everyone else keeps everything.', () => setKeep(false))}
      <Card style={{ padding: 0, borderWidth: 0 }}>
        <Toggle label="Also remove what I added" hint="Others see those keepsakes softly faded, with their own layers still there." on={removeMine} onToggle={() => setRemoveMine(!removeMine)} />
      </Card>
      {error && <Note kind="error">{error}</Note>}
      <Btn
        title={busy ? 'Stepping out…' : 'Step out'}
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await api.leaveBank(supabase, bank.id, keep, removeMine);
            onClose();
            router.replace('/');
          } catch (e) {
            setError(errorText(e));
            setBusy(false);
          }
        }}
      />
      <Btn
        title="Stay, just pause it instead"
        kind="ghost"
        onPress={async () => {
          await api.setPaused(supabase, bank.id, true);
          onClose();
        }}
      />
    </Sheet>
  );
}
