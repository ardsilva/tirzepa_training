// Números de desempenho a partir do histórico: volume, reps, evolução de carga
// por exercício e o resumo em texto para mandar ao personal.

import { getExercise, nomeDoExercicio } from "@/data/exercises";
import { getTreino, tituloTreino } from "@/data/workouts";
import { formatDuracao, formatKg, formatPace } from "@/lib/format";
import type { AppState, ExercicioFeito, SerieFeita, TreinoFeito } from "@/lib/storage";

/** Repetições somadas de todas as séries anotadas. */
export function repsDoTreino(t: TreinoFeito): number {
  return (t.exercicios ?? []).reduce(
    (acc, e) => acc + (e.series ?? []).reduce((a, s) => a + (s.reps ?? 0), 0),
    0,
  );
}

/** Volume (kg x reps) somado de todas as séries com carga. */
export function volumeDoTreino(t: TreinoFeito): number {
  return (t.exercicios ?? []).reduce(
    (acc, e) => acc + (e.series ?? []).reduce((a, s) => a + (s.reps ?? 0) * (s.kg ?? 0), 0),
    0,
  );
}

/** Nome salvo no registro (desde o plano do usuário) ou, em registros antigos, o do app. */
export function nomeDoTreino(t: TreinoFeito): string {
  if (t.nome) return t.nome;
  const w = getTreino(t.workoutId);
  return w ? tituloTreino(w) : t.workoutId;
}

/** "10x20 · 10x22,5 · 8x22,5 kg", "10 · 10 · 9 reps" ou "12 · 12,5 km/h". */
export function formatSeries(e: ExercicioFeito): string {
  const series = e.series ?? [];
  if (!series.length) {
    return `${e.seriesFeitas}/${e.seriesPrevistas} séries${e.cargaKg ? ` · ${formatKg(e.cargaKg)} kg` : ""}`;
  }
  if (series.some((s) => s.kmh !== undefined)) {
    return series
      .map((s) => (s.kmh !== undefined ? `${formatKg(s.kmh)} km/h (${formatPace(s.kmh)}/km)` : "–"))
      .join(" · ");
  }
  const comKg = series.some((s) => s.kg);
  if (!comKg) return `${series.map((s) => s.reps ?? "–").join(" · ")} reps`;
  return `${series.map((s) => `${s.reps ?? "–"}x${s.kg ? formatKg(s.kg) : "0"}`).join(" · ")} kg`;
}

export type PontoEvolucao = {
  data: string;
  series: SerieFeita[];
  /** Maior carga do dia (kg) ou maior velocidade (km/h) no tiro. */
  melhor?: number;
  reps: number;
};

/** Sessões de um exercício, da mais antiga para a mais recente. */
export function evolucaoDoExercicio(state: AppState, exerciseId: string): PontoEvolucao[] {
  const pontos: PontoEvolucao[] = [];
  const cardio = getExercise(exerciseId)?.cardio;
  for (const t of state.historico) {
    // No treino C o tiro aparece 3 vezes: junta as séries do dia.
    const doDia = (t.exercicios ?? []).filter((e) => e.exerciseId === exerciseId && e.seriesFeitas > 0);
    if (!doDia.length) continue;
    const series = doDia.flatMap((e) => e.series ?? []);
    const valores = series
      .map((s) => (cardio ? s.kmh : s.kg))
      .filter((v): v is number => typeof v === "number" && v > 0);
    const legado = doDia.map((e) => e.cargaKg ?? 0).filter((v) => v > 0);
    const todos = valores.length ? valores : cardio ? [] : legado;
    pontos.push({
      data: t.data,
      series,
      melhor: todos.length ? Math.max(...todos) : undefined,
      reps: series.reduce((a, s) => a + (s.reps ?? 0), 0),
    });
  }
  return pontos.sort((a, b) => Date.parse(a.data) - Date.parse(b.data));
}

const formatoDia = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

export function treinosDosUltimosDias(state: AppState, dias: number, agora = new Date()): TreinoFeito[] {
  const limite = agora.getTime() - dias * 86_400_000;
  return state.historico
    .filter((t) => Date.parse(t.data) >= limite)
    .sort((a, b) => Date.parse(a.data) - Date.parse(b.data));
}

export type Resumo = {
  treinos: number;
  duracaoMediaSeg?: number;
  kcalMedia?: number;
  fcMedia?: number;
  reps: number;
  volumeKg: number;
};

const media = (vs: number[]) => (vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : undefined);

export function resumo(treinos: TreinoFeito[]): Resumo {
  return {
    treinos: treinos.length,
    duracaoMediaSeg: media(treinos.flatMap((t) => (t.duracaoSeg ? [t.duracaoSeg] : []))),
    kcalMedia: media(treinos.flatMap((t) => (t.relogio?.kcal ? [t.relogio.kcal] : []))),
    fcMedia: media(treinos.flatMap((t) => (t.relogio?.fcMedia ? [t.relogio.fcMedia] : []))),
    reps: treinos.reduce((a, t) => a + repsDoTreino(t), 0),
    volumeKg: treinos.reduce((a, t) => a + volumeDoTreino(t), 0),
  };
}

/** Linha curta do treino: "41 min · 350 kcal · FC 128". */
export function detalhesDoTreino(t: TreinoFeito): string {
  return [
    t.duracaoSeg !== undefined && formatDuracao(t.duracaoSeg),
    t.relogio?.kcal && `${t.relogio.kcal} kcal`,
    t.relogio?.fcMedia && `FC média ${t.relogio.fcMedia}`,
    t.relogio?.fcMax && `máx ${t.relogio.fcMax}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function linhasDoTreino(t: TreinoFeito): string[] {
  const linhas: string[] = [];
  const dia = formatoDia.format(new Date(t.data));
  const det = detalhesDoTreino(t);
  linhas.push(`*${dia} · ${nomeDoTreino(t)}*${det ? ` · ${det}` : ""}`);
  for (const e of t.exercicios ?? []) {
    if (e.seriesFeitas === 0) continue;
    linhas.push(`- ${nomeDoExercicio(e.exerciseId)}: ${formatSeries(e)}`);
  }
  const volume = volumeDoTreino(t);
  if (volume > 0) linhas.push(`Volume: ${formatKg(Math.round(volume))} kg`);
  if (t.nota) linhas.push(`Obs.: ${t.nota}`);
  return linhas;
}

/** Texto de um treino feito, para mandar pelo WhatsApp. */
export function textoDoTreino(t: TreinoFeito): string {
  return ["Treino feito ✅", ...linhasDoTreino(t)].join("\n");
}

/** Abre o WhatsApp com o texto pronto; a pessoa escolhe a conversa. */
export function linkWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

/** Texto para mandar ao personal pelo WhatsApp (sem nome nem dados pessoais). */
export function textoParaPersonal(state: AppState, dias = 30, agora = new Date()): string {
  const treinos = treinosDosUltimosDias(state, dias, agora);
  const r = resumo(treinos);
  const linhas: string[] = [`Meus treinos, últimos ${dias} dias`];
  const cabecalho = [
    `${r.treinos} ${r.treinos === 1 ? "treino" : "treinos"}`,
    r.duracaoMediaSeg && `média de ${formatDuracao(r.duracaoMediaSeg)}`,
    r.kcalMedia && `${Math.round(r.kcalMedia)} kcal por treino`,
    r.fcMedia && `FC média ${Math.round(r.fcMedia)}`,
  ].filter(Boolean);
  linhas.push(cabecalho.join(" · "));

  for (const t of [...treinos].reverse()) {
    linhas.push("", ...linhasDoTreino(t));
  }
  if (!treinos.length) linhas.push("", "Nenhum treino salvo nesse período.");
  return linhas.join("\n");
}
