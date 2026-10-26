import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { errorText } from '@/lib/hooks';
import { BackLink, Loading, Note, Screen, T } from '@/components/ui';

/** Opens from memorybank://join/CODE or from the code box in Me. */
export default function Join() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .joinBank(supabase, code)
      .then((bankId) => router.replace(`/bank/${bankId}`))
      .catch((e) => setError(errorText(e)));
  }, [code]);

  if (!error) return <Loading />;
  return (
    <Screen>
      <BackLink label="Shelf" onPress={() => router.replace('/')} />
      <T v="h1">Hmm, that didn't open</T>
      <Note kind="error">{error}</Note>
      <T v="muted">Ask the person who sent it for a fresh invite. The memory bank might have been made private.</T>
    </Screen>
  );
}
