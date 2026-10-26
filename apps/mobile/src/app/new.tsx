import { useState } from 'react';
import { router } from 'expo-router';
import { api, type NewBankInput } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { errorText } from '@/lib/hooks';
import { InkProvider } from '@/lib/theme';
import { BankFields } from '@/components/BankFields';
import { BackLink, Btn, Card, Note, Screen, T, Toggle } from '@/components/ui';

export default function NewBank() {
  const [value, setValue] = useState<NewBankInput>({ name: '', tagline: '', kind: 'scrapbook', ink: 'sea', cover: 'heart', is_personal: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const bank = await api.createBank(supabase, { ...value, name: value.name.trim() });
      router.replace(`/bank/${bank.id}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <InkProvider ink={value.ink}>
      <Screen>
        <BackLink label="Shelf" />
        <T v="h1">New memory bank</T>
        <BankFields value={value} onChange={setValue} />
        <Card>
          <Toggle
            label="Just for me"
            hint={value.is_personal ? 'Only you can see it. Turn this off anytime to invite people.' : 'You will get an invite link once it is made.'}
            on={value.is_personal}
            onToggle={() => setValue({ ...value, is_personal: !value.is_personal })}
          />
        </Card>
        {error && <Note kind="error">{error}</Note>}
        <Btn title={busy ? 'Putting it on the shelf…' : 'Put it on the shelf'} onPress={create} disabled={busy || !value.name.trim()} />
      </Screen>
    </InkProvider>
  );
}
