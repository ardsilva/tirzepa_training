// Plano de treino do usuário: os treinos que ele cadastrou (colando o texto do
// personal ou montando à mão) ou, se não cadastrou, o plano padrão do app.

import { getExercise } from "@/data/exercises";
import { treinosFamosos, workouts } from "@/data/workouts";
import type { GrupoMuscular, Workout, WorkoutItem } from "@/data/types";
import type { AppState } from "@/lib/storage";

/** Plano cadastrado pelo usuário. `treinos` vazio = voltar ao plano padrão. */
export type MeuPlano = {
  treinos: Workout[];
  /** ISO; na sincronização vale o mais recente entre aparelho e conta. */
  atualizadoEm: string;
};

export const MAX_TREINOS = 8;
export const MAX_ITENS_POR_TREINO = 20;
/** Ids dos treinos do plano, na ordem: A, B, C... */
export const LETRAS = "ABCDEFGH".split("").slice(0, MAX_TREINOS);

export function temPlanoProprio(state: AppState): boolean {
  return (state.meuPlano?.treinos.length ?? 0) > 0;
}

/** Treinos da sequência: os do usuário ou os do plano padrão. */
export function treinosDoPlano(state: AppState): Workout[] {
  return temPlanoProprio(state) ? state.meuPlano!.treinos : workouts;
}

export function sequenciaDe(state: AppState): string[] {
  return treinosDoPlano(state).map((w) => w.id);
}

export function treinoDoPlano(state: AppState, id: string): Workout | undefined {
  return treinosDoPlano(state).find((w) => w.id === id);
}

export function ehDoPlanoDe(state: AppState, id: string): boolean {
  return treinoDoPlano(state, id) !== undefined;
}

/** Treino do plano, de famoso ou do assistente. */
export function treinoPorId(state: AppState, id: string): Workout | undefined {
  return (
    treinoDoPlano(state, id) ??
    treinosFamosos.find((w) => w.id === id) ??
    state.treinosPersonalizados.find((w) => w.id === id)
  );
}

/** "A · Bi-sets" no plano; só o nome nos outros. */
export function tituloDoTreino(state: AppState, w: Workout): string {
  return ehDoPlanoDe(state, w.id) ? `${w.id} · ${w.nome}` : w.nome;
}

/** Grupos dos exercícios do catálogo no treino (livres não contam). */
export function gruposDoTreinoPlanejado(itens: WorkoutItem[]): GrupoMuscular[] {
  const grupos = new Set<GrupoMuscular>();
  for (const i of itens) {
    const ex = getExercise(i.exerciseId);
    if (ex && !ex.cardio) for (const g of ex.grupos) grupos.add(g);
  }
  return [...grupos];
}

/** Estimativa: ~45 s por série + descanso + 5 min de aquecimento, de 5 em 5 min. */
export function duracaoEstimada(itens: WorkoutItem[]): number {
  const seg = itens.reduce(
    (acc, i) => acc + i.series * ((i.isometrico ? i.repsMax : 45) + i.descansoSeg),
    0,
  );
  return Math.max(10, Math.round(seg / 60 / 5) * 5 + 5);
}

/** Completa ids (A, B, C...), grupos principais e duração antes de salvar. */
export function normalizarTreinos(treinos: Workout[]): Workout[] {
  return treinos
    .filter((w) => w.itens.length > 0)
    .slice(0, MAX_TREINOS)
    .map((w, n) => ({
      ...w,
      id: LETRAS[n],
      nome: w.nome.trim() || `Treino ${LETRAS[n]}`,
      foco: w.foco.trim(),
      principais: gruposDoTreinoPlanejado(w.itens),
      duracaoMin: duracaoEstimada(w.itens),
      itens: w.itens.slice(0, MAX_ITENS_POR_TREINO),
    }));
}
