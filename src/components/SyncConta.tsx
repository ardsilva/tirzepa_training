"use client";

import { useEffect } from "react";
import { sincronizacaoLigada, sincronizar } from "@/lib/conta/sync";
import { supabase } from "@/lib/conta/supabase";
import { EVENTO_MUDOU } from "@/lib/storage";

const ESPERA_MS = 1500;

/**
 * Sincroniza o histórico com a conta em segundo plano: ao abrir o app, ao
 * voltar a internet, ao voltar para o app e logo depois de cada mudança.
 * Sem login (ou sem a sincronização ligada), não faz nada.
 */
export function SyncConta() {
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tentar = async () => {
      if (!navigator.onLine) return;
      const { data } = await sb.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId || !sincronizacaoLigada(userId)) return;
      // Sem internet boa na academia: tenta de novo no próximo gatilho.
      sincronizar().catch(() => {});
    };
    const depois = () => {
      clearTimeout(timer);
      timer = setTimeout(tentar, ESPERA_MS);
    };
    const aoVoltar = () => {
      if (document.visibilityState === "visible") depois();
    };

    depois();
    window.addEventListener(EVENTO_MUDOU, depois);
    window.addEventListener("online", depois);
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(EVENTO_MUDOU, depois);
      window.removeEventListener("online", depois);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, []);

  return null;
}
