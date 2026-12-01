import { programasFamosos } from "./famosos";
import type { Plano, Workout, WorkoutId, WorkoutItem } from "./types";

// Treinos A, B e C passados pelo personal do Alexandre (dezembro/2026).
// Eles substituem o plano padrão do app: séries, reps e descansos seguem o
// personal, não as faixas de docs/plano.md (que continuam valendo para o
// assistente e os treinos de famosos).
// Itens com o mesmo `biset` são feitos em sequência, uma série de cada.
export const workouts: Workout[] = [
  {
    id: "A",
    nome: "Bi-sets",
    foco: "Corpo inteiro em 4 bi-sets · 30-40 s entre séries, 90 s na troca",
    principais: ["peito", "costas", "ombro", "quadriceps", "posterior", "gluteo"],
    duracaoMin: 40,
    descansoTrocaSeg: 90,
    itens: [
      { exerciseId: "flexao-de-braco", series: 3, repsMin: 10, repsMax: 10, descansoSeg: 40, biset: 1 },
      { exerciseId: "passada", series: 3, repsMin: 10, repsMax: 10, porLado: true, descansoSeg: 40, biset: 1 },
      { exerciseId: "puxada-frontal", series: 3, repsMin: 10, repsMax: 10, descansoSeg: 40, biset: 2, obs: "Pegada aberta, puxando pela frente" },
      { exerciseId: "flexao-pernas-bola", series: 3, repsMin: 10, repsMax: 10, descansoSeg: 40, biset: 2 },
      { exerciseId: "supino-maquina-sentado", series: 3, repsMin: 10, repsMax: 10, descansoSeg: 40, biset: 3 },
      { exerciseId: "salto-na-caixa", series: 3, repsMin: 10, repsMax: 10, descansoSeg: 40, biset: 3, obs: "10 saltos" },
      { exerciseId: "crucifixo-inverso-halteres", series: 3, repsMin: 10, repsMax: 10, descansoSeg: 40, biset: 4 },
      { exerciseId: "cadeira-abdutora", series: 3, repsMin: 10, repsMax: 10, descansoSeg: 40, biset: 4, obs: "Corpo inclinado à frente" },
    ],
  },
  {
    id: "B",
    nome: "Tradicional",
    foco: "6 exercícios, 4x10 · 30 s entre séries, 90 s na troca",
    principais: ["peito", "costas", "quadriceps", "posterior"],
    duracaoMin: 40,
    descansoTrocaSeg: 90,
    itens: [
      { exerciseId: "supino-reto-halteres", series: 4, repsMin: 10, repsMax: 10, descansoSeg: 30 },
      { exerciseId: "agachamento-hack", series: 4, repsMin: 10, repsMax: 10, descansoSeg: 30 },
      { exerciseId: "pulldown", series: 4, repsMin: 10, repsMax: 10, descansoSeg: 30 },
      { exerciseId: "mesa-flexora", series: 4, repsMin: 10, repsMax: 10, descansoSeg: 30 },
      { exerciseId: "remada-baixa-supinada", series: 4, repsMin: 10, repsMax: 10, descansoSeg: 30 },
      { exerciseId: "panturrilha-sentado", series: 4, repsMin: 10, repsMax: 10, descansoSeg: 30 },
    ],
  },
  {
    id: "C",
    nome: "Bi-sets + tiros",
    foco: "4 bi-sets com tiro de 1 min na esteira entre eles · 30 s entre séries, 90 s na troca",
    principais: ["peito", "costas", "quadriceps", "posterior", "gluteo"],
    duracaoMin: 45,
    descansoTrocaSeg: 90,
    itens: [
      { exerciseId: "supino-inclinado-halteres", series: 3, repsMin: 12, repsMax: 12, descansoSeg: 30, biset: 1 },
      { exerciseId: "agachamento-halteres", series: 3, repsMin: 12, repsMax: 12, descansoSeg: 30, biset: 1 },
      { exerciseId: "tiro-esteira", series: 1, repsMin: 60, repsMax: 60, isometrico: true, descansoSeg: 90 },
      { exerciseId: "remada-unilateral", series: 3, repsMin: 12, repsMax: 12, porLado: true, descansoSeg: 30, biset: 2 },
      { exerciseId: "stiff-halteres", series: 3, repsMin: 12, repsMax: 12, descansoSeg: 30, biset: 2 },
      { exerciseId: "tiro-esteira", series: 1, repsMin: 60, repsMax: 60, isometrico: true, descansoSeg: 90 },
      { exerciseId: "rosca-direta-halteres", series: 3, repsMin: 12, repsMax: 12, descansoSeg: 30, biset: 3, obs: "Simultânea: os dois braços juntos" },
      { exerciseId: "elevacao-pelvica", series: 3, repsMin: 12, repsMax: 12, descansoSeg: 30, biset: 3 },
      { exerciseId: "tiro-esteira", series: 1, repsMin: 60, repsMax: 60, isometrico: true, descansoSeg: 90 },
      { exerciseId: "triceps-pulley", series: 3, repsMin: 12, repsMax: 12, descansoSeg: 30, biset: 4 },
      { exerciseId: "afundo-halteres", series: 3, repsMin: 12, repsMax: 12, porLado: true, descansoSeg: 30, biset: 4 },
    ],
  },
];

/**
 * Ordem dos treinos. O plano do personal tem só A, B e C; o 4x antigo
 * (com o D) foi retirado e estados salvos com plano 4 seguem a mesma ordem.
 */
export const sequenciaPorPlano: Record<Plano, WorkoutId[]> = {
  3: ["A", "B", "C"],
  4: ["A", "B", "C"],
};

export const PLANO_PADRAO: Plano = 3;

/**
 * Fase de adaptação desligada: o personal já definiu as séries.
 * Era 2 semanas com 2 séries por exercício.
 */
export const SEMANAS_ADAPTACAO = 0;
export const SERIES_ADAPTACAO = 2;

export const workoutsById: Record<WorkoutId, Workout> = Object.fromEntries(
  workouts.map((w) => [w.id, w]),
) as Record<WorkoutId, Workout>;

export function getWorkout(id: string): Workout | undefined {
  return workoutsById[id as WorkoutId];
}

/** Treinos de famosos ficam fora da sequência do plano. */
export const treinosFamosos: Workout[] = programasFamosos.flatMap((p) => p.treinos);

/** Busca um treino do plano (A-D) ou de famoso. */
export function getTreino(id: string): Workout | undefined {
  return getWorkout(id) ?? treinosFamosos.find((w) => w.id === id);
}

export function ehDoPlano(id: string): boolean {
  return id in workoutsById;
}

/** "A · Bi-sets" no plano; só o nome nos treinos de famosos. */
export function tituloTreino(workout: Workout): string {
  return ehDoPlano(workout.id) ? `${workout.id} · ${workout.nome}` : workout.nome;
}

// --- Tiros na esteira entre os bi-sets ---

export const TIRO_ID = "tiro-esteira";

/** Tiro de 1 min; depois dele vale o descanso da troca. */
const TIRO: WorkoutItem = {
  exerciseId: TIRO_ID,
  series: 1,
  repsMin: 60,
  repsMax: 60,
  isometrico: true,
  descansoSeg: 90,
};

export function temBisets(w: Workout): boolean {
  return w.itens.some((i) => i.biset !== undefined);
}

export function temTiros(w: Workout): boolean {
  return w.itens.some((i) => i.exerciseId === TIRO_ID);
}

/**
 * O treino com (ou sem) um tiro de 1 min entre cada bi-set. No C, que já vem
 * com os tiros do personal, ligar devolve o mesmo treino.
 */
export function ajustarTiros(w: Workout, ligado: boolean): Workout {
  const sem = w.itens.filter((i) => i.exerciseId !== TIRO_ID);
  if (!ligado) return { ...w, itens: sem };
  const itens: WorkoutItem[] = [];
  sem.forEach((item, n) => {
    itens.push(item);
    const prox = sem[n + 1];
    if (prox && item.biset !== undefined && prox.biset !== item.biset) itens.push({ ...TIRO });
  });
  return { ...w, itens };
}
