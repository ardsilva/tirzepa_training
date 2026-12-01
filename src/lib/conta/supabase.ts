"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Sem as variáveis (ex.: rodando local sem .env.local), o app segue sem login.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let cliente: SupabaseClient | null | undefined;

/** Cliente do Supabase no navegador, ou null se o login não estiver configurado. */
export function supabase(): SupabaseClient | null {
  if (cliente !== undefined) return cliente;
  if (typeof window === "undefined" || !url || !chave) return null;
  cliente = createClient(url, chave, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return cliente;
}
