"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

/** Usuário logado (null = sem login) e se a sessão já foi lida. */
export function useUsuario() {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [carregado, setCarregado] = useState(false);
  useEffect(() => {
    const sb = supabase();
    if (!sb) {
      setCarregado(true);
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setUsuario(data.session?.user ?? null);
      setCarregado(true);
    });
    const { data } = sb.auth.onAuthStateChange((_e, sessao) => setUsuario(sessao?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return { usuario, carregado };
}
