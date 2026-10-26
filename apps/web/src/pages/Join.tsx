import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { errorText } from '../lib/hooks';
import { BackLink, Loading } from '../components/Layout';

export function Join() {
  const { code = '' } = useParams();
  const nav = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .joinBank(supabase, code)
      .then((bankId) => nav(`/b/${bankId}`, { replace: true }))
      .catch((e) => setError(errorText(e)));
  }, [code, nav]);

  if (!error) return <Loading />;
  return (
    <div className="page narrow stack">
      <BackLink to="/" label="Shelf" />
      <h1>Hmm, that didn't open</h1>
      <div className="error">{error}</div>
      <p className="muted">Ask the person who sent it for a fresh link. The memory bank might have been made private.</p>
    </div>
  );
}
