import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '@memory-bank/core';
import { supabase } from './supabase';

/** Load data and reload whenever the screen comes back into focus. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fnRef.current());
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps),
  );

  return { data, error, loading, reload };
}

export function useSignedUrls(paths: string[]) {
  const key = paths.join('|');
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    if (!paths.length) return;
    api.signedUrls(supabase, paths).then((u) => alive && setUrls(u)).catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return urls;
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Read a local file (photo, recording) so it can be uploaded. */
export async function readLocalFile(uri: string): Promise<ArrayBuffer> {
  const res = await fetch(uri);
  return res.arrayBuffer();
}

export function extOf(uri: string, fallback: string) {
  const m = /\.([a-z0-9]+)(?:\?|$)/i.exec(uri);
  return (m?.[1] || fallback).toLowerCase();
}
