export type GrupoMuscular =
  | "peito"
  | "ombro"
  | "triceps"
  | "costas"
  | "biceps"
  | "quadriceps"
  | "posterior"
  | "gluteo"
  | "panturrilha"
  | "core";

export type Exercise = {
  id: string;
  nome: string;
  grupos: GrupoMuscular[];
  /**
   * Composto (várias articulações: 6-12 reps, 2-3 min de descanso) ou
   * isolado (uma articulação: 10-15 reps, 60-90 s). Usado pelo assistente.
   */
  tipo: "composto" | "isolado";
  /**
   * Animação de execução: dois quadros (início e fim) em
   * `public/animacoes/<id>/0.jpg` e `1.jpg`, alternados na tela como um GIF.
   */
  animacao: {
    /** Pasta de origem no Free Exercise DB, para conferir ou trocar a imagem. */
    origem: string;
    /** Mostra só o quadro final (exercícios parados, como a prancha). */
    estatica?: boolean;
  };
  dicas: string[];
  erroComum: string;
  /** Exercício para usar quando o aparelho estiver ocupado. */
  alternativaId?: string;
  /** Peso do corpo (flexão, salto): a sessão não pede kg. */
  semCarga?: boolean;
  /** Tiro de corrida: a sessão pede km/h em vez de kg e fica fora do assistente. */
  cardio?: boolean;
};

/** "A", "B", "C"... no plano (do app ou do usuário); slug nos famosos. */
export type WorkoutId = string;

export type Esforco = "leve" | "moderado" | "pesado";

/** Atividade feita fora do plano (ex.: futebol, treino por conta). */
export type Atividade = {
  id: string;
  nome: string;
  grupos: GrupoMuscular[];
  esforco: Esforco;
};

export type WorkoutItem = {
  exerciseId: string;
  series: number;
  repsMin: number;
  repsMax: number;
  /** Quando true, reps são segundos (ex.: prancha). */
  isometrico?: boolean;
  /** Indica que a contagem é por lado (ex.: serrote). */
  porLado?: boolean;
  /** Descanso entre as séries (no bi-set, depois do segundo exercício). */
  descansoSeg: number;
  /**
   * Itens com o mesmo número fazem um bi-set: uma série de cada, em sequência,
   * sem descanso entre eles; o descanso vem depois do último do par.
   */
  biset?: number;
  /** Observação do personal (ex.: "pegada supinada"). */
  obs?: string;
};

export type Workout = {
  /** "A" a "D" no plano do app; slug nos treinos de famosos. */
  id: string;
  nome: string;
  foco: string;
  duracaoMin: number;
  /** Grupos que o treino mais cansa, usados na sugestão do dia. */
  principais?: GrupoMuscular[];
  /** Descanso ao trocar de exercício (ou de bi-set). Sem ele, vale o `descansoSeg`. */
  descansoTrocaSeg?: number;
  itens: WorkoutItem[];
};

export type Plano = 3 | 4;

export type GuideArticle = {
  slug: string;
  titulo: string;
  resumo: string;
  paragrafos: string[];
};

export type ProgramaFamoso = {
  slug: string;
  nome: string;
  famoso: string;
  resumo: string;
  frequencia: string;
  /** De onde veio o treino original, em 1 ou 2 frases. */
  origem: string;
  /** O que mudamos no original e por quê. */
  adaptacoes: string[];
  fonte: { titulo: string; url: string };
  treinos: Workout[];
};

export type Cardio = {
  id: string;
  nome: string;
  duracao: string;
  intensidade: string;
  quando: string;
  comoFazer: string[];
  erroComum: string;
};
