"use client";

// Vínculo aluno-personal, comentários e o que o personal vê do aluno.
// As regras de acesso ficam no banco (RLS e as funções criar_convite,
// aceitar_convite e eh_personal_de); aqui só chamamos o Supabase.

import type { Workout } from "@/data/types";
import type { TreinoFeito } from "@/lib/storage";
import { supabase } from "./supabase";

function sb() {
  const cliente = supabase();
  if (!cliente) throw new Error("Login não configurado.");
  return cliente;
}

async function eu(): Promise<string> {
  const { data } = await sb().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Faça login primeiro.");
  return id;
}

export type MeuVinculo =
  | { tipo: "nenhum" }
  | { tipo: "pendente"; id: string; codigo: string; criadoEm: string }
  | { tipo: "ativo"; id: string; personalNome: string };

/** Situação do aluno logado: sem personal, convite pendente ou personal ativo. */
export async function meuVinculo(): Promise<MeuVinculo> {
  const alunoId = await eu();
  const { data, error } = await sb()
    .from("vinculos")
    .select("id, personal_id, codigo, status, criado_em")
    .eq("aluno_id", alunoId);
  if (error) throw error;
  const ativo = data.find((v) => v.status === "ativo");
  if (ativo) {
    const { data: p } = await sb().from("profiles").select("nome").eq("id", ativo.personal_id).maybeSingle();
    return { tipo: "ativo", id: ativo.id, personalNome: p?.nome || "Seu personal" };
  }
  const pendente = data.find((v) => v.status === "pendente");
  if (pendente) return { tipo: "pendente", id: pendente.id, codigo: pendente.codigo, criadoEm: pendente.criado_em };
  return { tipo: "nenhum" };
}

export async function criarConvite(): Promise<string> {
  const { data, error } = await sb().rpc("criar_convite");
  if (error) throw error;
  return data as string;
}

/** Personal aceita o código. Devolve o nome do aluno. */
export async function aceitarConvite(codigo: string): Promise<string> {
  const { data, error } = await sb().rpc("aceitar_convite", { p_codigo: codigo });
  if (error) throw error;
  return data as string;
}

export async function desfazerVinculo(id: string) {
  const { error } = await sb().from("vinculos").delete().eq("id", id);
  if (error) throw error;
}

export type Aluno = { vinculoId: string; id: string; nome: string; desde: string };

export async function meusAlunos(): Promise<Aluno[]> {
  const personalId = await eu();
  const { data, error } = await sb()
    .from("vinculos")
    .select("id, aluno_id, aceito_em")
    .eq("personal_id", personalId)
    .eq("status", "ativo");
  if (error) throw error;
  if (!data.length) return [];
  const { data: perfis } = await sb()
    .from("profiles")
    .select("id, nome")
    .in(
      "id",
      data.map((v) => v.aluno_id),
    );
  const nomes = new Map((perfis ?? []).map((p) => [p.id, p.nome as string]));
  return data
    .map((v) => ({ vinculoId: v.id, id: v.aluno_id, nome: nomes.get(v.aluno_id) || "Aluno", desde: v.aceito_em }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export type Comentario = {
  id: string;
  treinoClientId: string;
  autorId: string;
  texto: string;
  criadoEm: string;
};

export type TreinoDoAluno = TreinoFeito & { clientId: string };

export type DadosDoAluno = {
  nome: string;
  treinos: TreinoDoAluno[];
  plano: { treinos: Workout[]; atualizadoEm: string } | null;
  comentarios: Comentario[];
};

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

export async function dadosDoAluno(alunoId: string): Promise<DadosDoAluno> {
  const [perfil, treinos, plano, comentarios] = await Promise.all([
    sb().from("profiles").select("nome").eq("id", alunoId).maybeSingle(),
    sb()
      .from("treinos_feitos")
      .select("client_id, workout_id, nome, inicio, fim, duracao_seg, exercicios, nota, relogio")
      .eq("aluno_id", alunoId)
      .order("fim", { ascending: false })
      .limit(60),
    sb().from("planos").select("treinos, atualizado_em").eq("aluno_id", alunoId).maybeSingle(),
    comentariosDoAluno(alunoId),
  ]);
  if (treinos.error) throw treinos.error;
  if (plano.error) throw plano.error;
  return {
    nome: perfil.data?.nome || "Aluno",
    treinos: (treinos.data as LinhaTreino[]).map((l) => ({
      clientId: l.client_id,
      workoutId: l.workout_id,
      data: l.fim,
      ...(l.inicio ? { inicio: l.inicio } : {}),
      ...(l.duracao_seg != null ? { duracaoSeg: l.duracao_seg } : {}),
      ...(l.exercicios ? { exercicios: l.exercicios } : {}),
      ...(l.nota ? { nota: l.nota } : {}),
      ...(l.nome ? { nome: l.nome } : {}),
      ...(l.relogio ? { relogio: l.relogio } : {}),
    })),
    plano: plano.data ? { treinos: plano.data.treinos ?? [], atualizadoEm: plano.data.atualizado_em } : null,
    comentarios,
  };
}

export async function comentariosDoAluno(alunoId: string): Promise<Comentario[]> {
  const { data, error } = await sb()
    .from("comentarios")
    .select("id, treino_client_id, autor_id, texto, criado_em")
    .eq("aluno_id", alunoId)
    .order("criado_em", { ascending: true });
  if (error) throw error;
  return data.map((c) => ({
    id: c.id,
    treinoClientId: c.treino_client_id,
    autorId: c.autor_id,
    texto: c.texto,
    criadoEm: c.criado_em,
  }));
}

export async function comentar(alunoId: string, treinoClientId: string, texto: string): Promise<Comentario> {
  const { data, error } = await sb()
    .from("comentarios")
    .insert({ aluno_id: alunoId, treino_client_id: treinoClientId, texto: texto.trim().slice(0, 1000) })
    .select("id, treino_client_id, autor_id, texto, criado_em")
    .single();
  if (error) throw error;
  return {
    id: data.id,
    treinoClientId: data.treino_client_id,
    autorId: data.autor_id,
    texto: data.texto,
    criadoEm: data.criado_em,
  };
}

/** O personal salva o plano do aluno. O aparelho do aluno recebe na próxima sincronização. */
export async function salvarPlanoDoAluno(alunoId: string, treinos: Workout[]) {
  const { error } = await sb()
    .from("planos")
    .upsert(
      { aluno_id: alunoId, treinos, atualizado_em: new Date().toISOString(), atualizado_por: await eu() },
      { onConflict: "aluno_id" },
    );
  if (error) throw error;
}
