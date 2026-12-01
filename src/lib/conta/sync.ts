"use client";

import type { Workout } from "@/data/types";
import { sequenciaDe } from "@/lib/plano";
import {
  type AppState,
  type AtividadeFeita,
  chaveTreino,
  EVENTO_SINCRONIZADO,
  ler,
  salvar,
  type TreinoFeito,
} from "@/lib/storage";
import { supabase } from "./supabase";

// O aparelho continua sendo a fonte do dia a dia (funciona sem internet).
// Com login e sincronização ligada, cada mudança é enviada para a conta, e o
// que estiver só na conta (ex.: outro aparelho) é trazido para cá.

const chaveLigada = (userId: string) => `tirzepa-training:sincronizar:${userId}`;

export function sincronizacaoLigada(userId: string): boolean {
  try {
    return window.localStorage.getItem(chaveLigada(userId)) === "1";
  } catch {
    return false;
  }
}

export function ligarSincronizacao(userId: string, ligar: boolean) {
  try {
    if (ligar) window.localStorage.setItem(chaveLigada(userId), "1");
    else window.localStorage.removeItem(chaveLigada(userId));
  } catch {}
}

type LinhaTreino = {
  client_id: string;
  workout_id: string;
  nome: string | null;
  inicio: string | null;
  fim: string;
  duracao_seg: number | null;
  exercicios: TreinoFeito["exercicios"] | null;
  nota: string | null;
  relogio: TreinoFeito["relogio"] | null;
};

type LinhaAtividade = { atividade_id: string; data: string };

function paraLinha(t: TreinoFeito): LinhaTreino {
  return {
    client_id: chaveTreino(t),
    workout_id: t.workoutId,
    nome: t.nome ?? null,
    inicio: t.inicio ?? null,
    fim: t.data,
    duracao_seg: t.duracaoSeg ?? null,
    exercicios: t.exercicios ?? null,
    nota: t.nota ?? null,
    relogio: t.relogio ?? null,
  };
}

function deLinha(l: LinhaTreino): TreinoFeito {
  return {
    workoutId: l.workout_id,
    // Mantém a string do aparelho que criou (a chave depende dela).
    data: l.client_id.slice(l.workout_id.length + 1),
    ...(l.inicio ? { inicio: l.inicio } : {}),
    ...(l.duracao_seg != null ? { duracaoSeg: l.duracao_seg } : {}),
    ...(l.exercicios ? { exercicios: l.exercicios } : {}),
    ...(l.nota ? { nota: l.nota } : {}),
    ...(l.nome ? { nome: l.nome } : {}),
    ...(l.relogio ? { relogio: l.relogio } : {}),
  };
}

export type ResultadoSync = { enviados: number; recebidos: number };

let emAndamento: Promise<ResultadoSync> | null = null;

/** Envia o que está no aparelho e traz o que só está na conta. */
export function sincronizar(): Promise<ResultadoSync> {
  emAndamento ??= executar().finally(() => {
    emAndamento = null;
  });
  return emAndamento;
}

async function executar(): Promise<ResultadoSync> {
  const sb = supabase();
  if (!sb) throw new Error("Login não configurado.");
  const { data: sessao } = await sb.auth.getSession();
  const userId = sessao.session?.user.id;
  if (!userId) throw new Error("Faça login para sincronizar.");

  const estado = ler();

  // 1. Apagados no aparelho: apaga na conta.
  const removidos = estado.removidos ?? [];
  const treinosRemovidos = removidos.filter((c) => !c.startsWith("atividade|"));
  const datasAtividadesRemovidas = removidos
    .filter((c) => c.startsWith("atividade|"))
    .map((c) => c.slice("atividade|".length));
  if (treinosRemovidos.length) {
    const { error } = await sb.from("treinos_feitos").delete().in("client_id", treinosRemovidos);
    if (error) throw error;
  }
  if (datasAtividadesRemovidas.length) {
    const { error } = await sb.from("atividades_feitas").delete().in("data", datasAtividadesRemovidas);
    if (error) throw error;
  }

  // 2. Envia tudo do aparelho (upsert: reenviar não duplica).
  const atividadesLocais = estado.atividades ?? [];
  if (estado.historico.length) {
    const { error } = await sb
      .from("treinos_feitos")
      .upsert(estado.historico.map(paraLinha), { onConflict: "aluno_id,client_id" });
    if (error) throw error;
  }
  if (atividadesLocais.length) {
    const { error } = await sb.from("atividades_feitas").upsert(
      atividadesLocais.map((a) => ({ atividade_id: a.atividadeId, data: a.data })),
      { onConflict: "aluno_id,data" },
    );
    if (error) throw error;
  }

  // 3. Traz o que só está na conta.
  const [treinos, atividades, planoRemoto] = await Promise.all([
    sb.from("treinos_feitos").select("client_id, workout_id, nome, inicio, fim, duracao_seg, exercicios, nota, relogio"),
    sb.from("atividades_feitas").select("atividade_id, data"),
    sb.from("planos").select("treinos, atualizado_em").eq("aluno_id", userId).maybeSingle(),
  ]);
  if (treinos.error) throw treinos.error;
  if (atividades.error) throw atividades.error;
  if (planoRemoto.error) throw planoRemoto.error;

  // 4. Plano: vale o mais recente entre o aparelho e a conta.
  const local = estado.meuPlano;
  const remoto = planoRemoto.data as { treinos: Workout[]; atualizado_em: string } | null;
  const tLocal = local ? Date.parse(local.atualizadoEm) : 0;
  const tRemoto = remoto ? Date.parse(remoto.atualizado_em) : 0;
  let planoDaConta: AppState["meuPlano"];
  if (local && tLocal > tRemoto) {
    const { error } = await sb.from("planos").upsert(
      { aluno_id: userId, treinos: local.treinos, atualizado_em: local.atualizadoEm },
      { onConflict: "aluno_id" },
    );
    if (error) throw error;
  } else if (remoto && tRemoto > tLocal) {
    planoDaConta = { treinos: remoto.treinos ?? [], atualizadoEm: remoto.atualizado_em };
  }

  // Relê: o usuário pode ter mexido em algo enquanto a rede respondia.
  const atual = ler();
  const temTreino = new Set(atual.historico.map(chaveTreino));
  const novosTreinos = (treinos.data as LinhaTreino[])
    .filter((l) => !temTreino.has(l.client_id))
    .map(deLinha);
  const datasAtividades = new Set((atual.atividades ?? []).map((a) => Date.parse(a.data)));
  const novasAtividades: AtividadeFeita[] = (atividades.data as LinhaAtividade[])
    .filter((l) => !datasAtividades.has(Date.parse(l.data)))
    .map((l) => ({ atividadeId: l.atividade_id, data: l.data }));

  // Só limpa os removidos que já foram tratados nesta rodada.
  const tratados = new Set(removidos);
  const proximo: AppState = {
    ...atual,
    removidos: (atual.removidos ?? []).filter((c) => !tratados.has(c)),
  };
  // Só aplica o plano da conta se ninguém salvou outro no aparelho enquanto a rede respondia.
  const planoMudou =
    planoDaConta !== undefined &&
    (!atual.meuPlano ||
      Date.parse(planoDaConta.atualizadoEm) > Date.parse(atual.meuPlano.atualizadoEm));
  if (planoMudou) {
    proximo.meuPlano = planoDaConta;
    proximo.proximoIndex = 0;
  }
  if (novosTreinos.length || novasAtividades.length) {
    const historico = [...atual.historico, ...novosTreinos].sort(
      (a, b) => (Date.parse(a.data) || 0) - (Date.parse(b.data) || 0),
    );
    proximo.historico = historico;
    proximo.atividades = [...(atual.atividades ?? []), ...novasAtividades];
    if (!atual.historico.length) {
      // Aparelho novo: a sequência continua depois do último treino do plano.
      proximo.proximoIndex = proximoDepoisDe(historico, proximo);
      proximo.inicio = atual.inicio ?? historico[0]?.inicio ?? historico[0]?.data ?? null;
    }
  }
  salvar(proximo);
  if (novosTreinos.length || novasAtividades.length || planoMudou) {
    window.dispatchEvent(new Event(EVENTO_SINCRONIZADO));
  }
  return { enviados: estado.historico.length + atividadesLocais.length, recebidos: novosTreinos.length + novasAtividades.length };
}

function proximoDepoisDe(historico: TreinoFeito[], estado: AppState): number {
  const seq = sequenciaDe(estado);
  for (let i = historico.length - 1; i >= 0; i--) {
    const idx = seq.indexOf(historico[i].workoutId);
    if (idx >= 0) return idx + 1;
  }
  return estado.proximoIndex;
}
