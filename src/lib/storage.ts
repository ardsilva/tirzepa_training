"use client";

import { useCallback, useEffect, useState } from "react";
import { PLANO_PADRAO, SEMANAS_ADAPTACAO } from "@/data/workouts";
import type { Plano, Workout, WorkoutId } from "@/data/types";
import { type MeuPlano, normalizarTreinos, sequenciaDe, tituloDoTreino } from "@/lib/plano";

// MVP sem login: tudo fica no localStorage do aparelho.
// Na fase 2 isso migra para o Supabase (ver docs/plano.md).
const KEY = "tirzepa-training:v1";

/** Uma série: repetições e carga (ou velocidade, no tiro na esteira). */
export type SerieFeita = {
  reps?: number;
  kg?: number;
  /** Velocidade do tiro na esteira. */
  kmh?: number;
};

/** Dados que o usuário copia do relógio ao fim do treino (tudo opcional). */
export type DadosRelogio = {
  /** Calorias ativas (kcal). */
  kcal?: number;
  /** Frequência cardíaca média (bpm). */
  fcMedia?: number;
  /** Frequência cardíaca máxima (bpm). */
  fcMax?: number;
};

/** O que foi feito em um exercício numa sessão. */
export type ExercicioFeito = {
  exerciseId: string;
  seriesFeitas: number;
  seriesPrevistas: number;
  /** Maior carga (kg) da sessão; ausente se o usuário não anotou. */
  cargaKg?: number;
  /** Reps e carga de cada série feita. Registros antigos não têm. */
  series?: SerieFeita[];
};

// Mesmo formato da futura tabela `treinos_feitos` no Supabase.
// Registros antigos (antes do Começar/Encerrar) só têm workoutId e data.
export type TreinoFeito = {
  /** "A" a "D" no plano ou o id de um treino de famoso. */
  workoutId: string;
  /** Fim do treino (ISO). */
  data: string;
  /** Início do treino (ISO). */
  inicio?: string;
  duracaoSeg?: number;
  exercicios?: ExercicioFeito[];
  nota?: string;
  /** Nome do treino quando ele não está no app (ex.: montado pelo assistente). */
  nome?: string;
  relogio?: DadosRelogio;
};

/** Treino em andamento, salvo para sobreviver a um reload no meio da academia. */
export type SessaoAtiva = {
  /** Início (ISO); null enquanto o usuário não tocou em Começar. */
  inicio: string | null;
  /** Séries marcadas por item (chave de `chavesDosItens`). */
  feitas: Record<string, number>;
  /** Reps e carga digitadas por item e série (inclui séries ainda não marcadas). */
  series?: Record<string, SerieFeita[]>;
  nota: string;
  relogio?: DadosRelogio;
  /** Tiros de 1 min entre os bi-sets ligados ou não; ausente = o que o treino traz. */
  tiros?: boolean;
};

/** Atividade feita fora do plano (ex.: futebol), no dia escolhido. */
export type AtividadeFeita = {
  atividadeId: string;
  /** ISO: dia escolhido com a hora do registro (única, serve de chave). */
  data: string;
};

export type AppState = {
  aceitouAviso: boolean;
  plano: Plano;
  /** Data (ISO) do primeiro treino, usada para a fase de adaptação. */
  inicio: string | null;
  proximoIndex: number;
  historico: TreinoFeito[];
  /** Última carga usada (kg) por exercício. */
  cargas: Record<string, number>;
  /** Treinos montados pelo assistente (os mais recentes primeiro). */
  treinosPersonalizados: Workout[];
  /** Ausente em estados antigos: tratar como []. */
  atividades?: AtividadeFeita[];
  /**
   * Registros apagados no aparelho que ainda precisam ser apagados na conta
   * (chaves de `chaveTreino`/`chaveAtividade`). Só usado com login.
   */
  removidos?: string[];
  /** Plano cadastrado pelo usuário; ausente = plano padrão do app. */
  meuPlano?: MeuPlano;
};

/** Chave única de um treino feito (vira `client_id` no Supabase). */
export const chaveTreino = (t: TreinoFeito) => `${t.workoutId}|${t.data}`;
/** Chave única de uma atividade avulsa. */
export const chaveAtividade = (a: AtividadeFeita) => `atividade|${a.data}`;

const MAX_REMOVIDOS = 200;
const comRemovido = (state: AppState, chave: string) =>
  [...(state.removidos ?? []), chave].slice(-MAX_REMOVIDOS);

/** Avisa a sincronização com a conta que o estado mudou. */
export const EVENTO_MUDOU = "tirzepa-training:mudou";
/** A sincronização trouxe dados da conta: as telas releem o estado. */
export const EVENTO_SINCRONIZADO = "tirzepa-training:sincronizado";

const estadoInicial: AppState = {
  aceitouAviso: false,
  plano: PLANO_PADRAO,
  inicio: null,
  proximoIndex: 0,
  historico: [],
  cargas: {},
  treinosPersonalizados: [],
};

export function ler(): AppState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return estadoInicial;
    return { ...estadoInicial, ...JSON.parse(raw) };
  } catch {
    return estadoInicial;
  }
}

export function salvar(state: AppState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Modo privado do Safari pode bloquear o storage; o app segue sem salvar.
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(estadoInicial);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    setState(ler());
    setCarregado(true);
    const recarregar = () => setState(ler());
    window.addEventListener(EVENTO_SINCRONIZADO, recarregar);
    return () => window.removeEventListener(EVENTO_SINCRONIZADO, recarregar);
  }, []);

  // Salva de forma síncrona: a página pode navegar logo depois do update
  // (ex.: onboarding), e um updater do setState nunca chegaria a rodar.
  const update = useCallback((fn: (s: AppState) => AppState) => {
    const novo = fn(ler());
    salvar(novo);
    setState(novo);
    window.dispatchEvent(new Event(EVENTO_MUDOU));
  }, []);

  return { state, update, carregado };
}

export function proximoTreino(state: AppState): WorkoutId {
  const seq = sequenciaDe(state);
  return seq[state.proximoIndex % seq.length];
}

export function emAdaptacao(state: AppState, hoje = new Date()): boolean {
  if (SEMANAS_ADAPTACAO <= 0) return false;
  if (!state.inicio) return true;
  const dias = (hoje.getTime() - new Date(state.inicio).getTime()) / 86_400_000;
  return dias < SEMANAS_ADAPTACAO * 7;
}

/**
 * Chave de cada item na sessão: o id do exercício ou, quando ele se repete no
 * treino (ex.: tiro na esteira no C), "id#2", "id#3"...
 */
export function chavesDosItens(workout: Workout): string[] {
  const vistos = new Map<string, number>();
  return workout.itens.map((item) => {
    const n = (vistos.get(item.exerciseId) ?? 0) + 1;
    vistos.set(item.exerciseId, n);
    return n === 1 ? item.exerciseId : `${item.exerciseId}#${n}`;
  });
}

function relogioLimpo(r?: DadosRelogio): DadosRelogio | undefined {
  if (!r) return undefined;
  const limpo: DadosRelogio = {};
  for (const k of ["kcal", "fcMedia", "fcMax"] as const) {
    const v = r[k];
    if (typeof v === "number" && Number.isFinite(v) && v > 0) limpo[k] = Math.round(v);
  }
  return Object.keys(limpo).length ? limpo : undefined;
}

export function concluirTreino(
  state: AppState,
  workout: Workout,
  sessao: SessaoAtiva,
  seriesDe: (n: number) => number,
): AppState {
  const seq = sequenciaDe(state);
  const idx = seq.indexOf(workout.id);
  const fim = new Date();
  const inicio = sessao.inicio ?? fim.toISOString();
  const chaves = chavesDosItens(workout);
  const cargas = { ...state.cargas };
  const exercicios: ExercicioFeito[] = workout.itens.map((item, n) => {
    const chave = chaves[n];
    const seriesPrevistas = seriesDe(item.series);
    const seriesFeitas = Math.min(sessao.feitas[chave] ?? 0, seriesPrevistas);
    const series = (sessao.series?.[chave] ?? []).slice(0, seriesFeitas).map((s) => ({ ...s }));
    const kgs = series.map((s) => s.kg ?? 0).filter((kg) => kg > 0);
    const cargaKg = kgs.length
      ? Math.max(...kgs)
      : seriesFeitas > 0
        ? state.cargas[item.exerciseId]
        : undefined;
    if (kgs.length) cargas[item.exerciseId] = kgs[kgs.length - 1];
    return {
      exerciseId: item.exerciseId,
      seriesFeitas,
      seriesPrevistas,
      ...(cargaKg ? { cargaKg } : {}),
      ...(series.length ? { series } : {}),
    };
  });
  const relogio = relogioLimpo(sessao.relogio);
  const nota = sessao.nota.trim();
  const registro: TreinoFeito = {
    workoutId: workout.id,
    data: fim.toISOString(),
    inicio,
    duracaoSeg: Math.max(0, Math.round((fim.getTime() - new Date(inicio).getTime()) / 1000)),
    exercicios,
    ...(nota ? { nota } : {}),
    // O nome fica salvo: o plano pode mudar e o "A" de hoje não ser o de amanhã.
    nome: tituloDoTreino(state, workout),
    ...(relogio ? { relogio } : {}),
  };
  return {
    ...state,
    cargas,
    inicio: state.inicio ?? inicio,
    // Se o treino feito não era o próximo, a sequência continua a partir dele.
    // Treino de famoso (fora do plano) não mexe na sequência.
    proximoIndex: idx >= 0 ? idx + 1 : state.proximoIndex,
    historico: [...state.historico, registro],
  };
}

const MAX_PERSONALIZADOS = 5;

/** Guarda um treino do assistente; mantém só os mais recentes. */
export function salvarTreinoPersonalizado(state: AppState, workout: Workout): AppState {
  const outros = state.treinosPersonalizados.filter((w) => w.id !== workout.id);
  return {
    ...state,
    treinosPersonalizados: [workout, ...outros].slice(0, MAX_PERSONALIZADOS),
  };
}

/** Atualiza os dados do relógio de um treino já salvo (chave: `data`). */
export function atualizarRelogio(state: AppState, data: string, relogio: DadosRelogio): AppState {
  const limpo = relogioLimpo(relogio);
  return {
    ...state,
    historico: state.historico.map((t) => {
      if (t.data !== data) return t;
      const resto = { ...t };
      delete resto.relogio;
      return limpo ? { ...resto, relogio: limpo } : resto;
    }),
  };
}

/** Séries da última vez que o exercício foi feito (para sugerir reps e carga). */
export function ultimasSeries(state: AppState, exerciseId: string): SerieFeita[] {
  for (let i = state.historico.length - 1; i >= 0; i--) {
    const ex = state.historico[i].exercicios?.find(
      (e) => e.exerciseId === exerciseId && (e.series?.length ?? 0) > 0,
    );
    if (ex?.series) return ex.series;
  }
  return [];
}

export function removerDoHistorico(state: AppState, data: string): AppState {
  const alvo = state.historico.find((t) => t.data === data);
  return {
    ...state,
    historico: state.historico.filter((t) => t.data !== data),
    ...(alvo ? { removidos: comRemovido(state, chaveTreino(alvo)) } : {}),
  };
}

/**
 * Salva o plano do usuário (lista vazia = volta ao plano padrão). A sequência
 * recomeça do primeiro treino.
 */
export function salvarMeuPlano(state: AppState, treinos: Workout[]): AppState {
  return {
    ...state,
    meuPlano: { treinos: normalizarTreinos(treinos), atualizadoEm: new Date().toISOString() },
    proximoIndex: 0,
  };
}

/** Registra uma atividade avulsa. Não mexe na sequência de treinos. */
export function registrarAtividade(state: AppState, atividadeId: string, dia: Date): AppState {
  // Dia escolhido (hoje ou ontem) com a hora atual: a data fica única e serve de chave.
  const agora = new Date();
  const quando = new Date(dia);
  quando.setHours(agora.getHours(), agora.getMinutes(), agora.getSeconds(), agora.getMilliseconds());
  const registro: AtividadeFeita = { atividadeId, data: quando.toISOString() };
  return { ...state, atividades: [...(state.atividades ?? []), registro] };
}

/** Remove a atividade com essa data (ISO). Não mexe na sequência de treinos. */
export function removerAtividade(state: AppState, data: string): AppState {
  const alvo = (state.atividades ?? []).find((a) => a.data === data);
  return {
    ...state,
    atividades: (state.atividades ?? []).filter((a) => a.data !== data),
    ...(alvo ? { removidos: comRemovido(state, chaveAtividade(alvo)) } : {}),
  };
}

// --- Sessão em andamento (uma chave por treino) ---

const sessaoKey = (id: string) => `tirzepa-training:sessao:${id}`;
const sessaoVazia: SessaoAtiva = { inicio: null, feitas: {}, nota: "" };

export function lerSessao(id: string): SessaoAtiva {
  try {
    const raw = window.localStorage.getItem(sessaoKey(id));
    if (!raw) return sessaoVazia;
    const dados = JSON.parse(raw);
    // Formato antigo: só o mapa de séries feitas.
    if (!("feitas" in dados)) return { ...sessaoVazia, feitas: dados };
    return { ...sessaoVazia, ...dados };
  } catch {
    return sessaoVazia;
  }
}

export function salvarSessao(id: string, sessao: SessaoAtiva) {
  try {
    window.localStorage.setItem(sessaoKey(id), JSON.stringify(sessao));
  } catch {}
}

export function apagarSessao(id: string) {
  try {
    window.localStorage.removeItem(sessaoKey(id));
  } catch {}
}

/** Treino já começado e ainda não encerrado, se houver. */
export function treinoEmAndamento(ids: string[]): string | null {
  return ids.find((id) => lerSessao(id).inicio !== null) ?? null;
}
