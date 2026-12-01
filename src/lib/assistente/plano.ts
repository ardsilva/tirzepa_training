// Converte o texto que o personal mandou (copiado do WhatsApp, PDF, app...)
// em treinos do app. A IA só organiza o texto; quem decide séries, reps e
// descanso é o personal, então os números dele são mantidos (só checamos
// limites absurdos). Exercício que não está no catálogo vira "exercício livre".

import { exercises, getExercise, idLivre } from "@/data/exercises";
import type { Workout, WorkoutItem } from "@/data/types";
import { LETRAS, MAX_ITENS_POR_TREINO, MAX_TREINOS, normalizarTreinos } from "@/lib/plano";

export const LIMITE_TEXTO_PLANO = 6000;

const limitar = (n: unknown, min: number, max: number, padrao: number) => {
  const v = typeof n === "number" && Number.isFinite(n) ? Math.round(n) : padrao;
  return Math.min(max, Math.max(min, v));
};
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function promptDoPlano(): string {
  const catalogo = exercises
    .map((e) => `- ${e.id}: ${e.nome}${e.cardio ? " (tiro na esteira, em segundos)" : ""}${e.animacao.estatica ? " (isométrico, em segundos)" : ""}`)
    .join("\n");
  return `Você organiza fichas de treino de academia escritas por personal trainers brasileiros.
Recebe o texto colado pelo aluno e devolve SÓ um JSON no formato:
{"treinos":[{"nome":"...","foco":"...","itens":[{"exerciseId":"id do catálogo ou null","nomeLivre":"nome do exercício se não houver id","series":3,"repsMin":10,"repsMax":12,"isometrico":false,"porLado":false,"descansoSeg":60,"biset":null,"obs":"..."}]}]}

Regras:
- Um item de "treinos" para cada treino da ficha (A, B, C, ou dias da semana), na ordem do texto. No máximo ${MAX_TREINOS}.
- "nome": curto, o que o personal chamou (ex.: "Superiores", "Pernas", "Bi-sets"). Sem a letra.
- "foco": uma linha resumindo (ex.: "Peito, ombro e tríceps · 4x10").
- Use "exerciseId" do catálogo abaixo quando o exercício for o mesmo ou equivalente direto (mesmo movimento e equipamento parecido). Se não houver, deixe "exerciseId": null e escreva "nomeLivre" com o nome que o personal usou.
- Mantenha os números do personal: séries, repetições e descanso. "4x10" = series 4, repsMin 10, repsMax 10. "3x8-12" = repsMin 8, repsMax 12. Se o descanso não estiver escrito, use 60.
- Exercício por tempo (prancha, "30s", "1 min"): isometrico true e repsMin/repsMax em segundos.
- "porLado" true quando for unilateral ou "cada perna/braço/lado".
- Bi-set, superset, conjugado ou "+" entre dois exercícios: dê o mesmo número "biset" (1, 2, 3...) aos itens do grupo. Tri-set também usa o mesmo número. Os demais ficam com "biset": null.
- "obs": detalhes do personal que não cabem nos números (pegada, cadência, drop-set, carga), curto. Senão "".
- Não invente exercícios nem treinos que não estão no texto. Não dê conselhos.

Catálogo (id: nome):
${catalogo}`;
}

function validarItem(bruto: unknown): WorkoutItem | undefined {
  if (!bruto || typeof bruto !== "object") return undefined;
  const b = bruto as Record<string, unknown>;
  const ex = typeof b.exerciseId === "string" ? getExercise(b.exerciseId) : undefined;
  const nomeLivre = texto(b.nomeLivre, 60);
  if (!ex && !nomeLivre) return undefined;
  const isometrico = b.isometrico === true || !!ex?.animacao.estatica || !!ex?.cardio;
  const [min, max, padrao] = isometrico ? [5, 1800, 30] : [1, 100, 10];
  let repsMin = limitar(b.repsMin, min, max, padrao);
  let repsMax = limitar(b.repsMax, min, max, repsMin);
  if (repsMin > repsMax) [repsMin, repsMax] = [repsMax, repsMin];
  const biset = typeof b.biset === "number" && Number.isFinite(b.biset) ? limitar(b.biset, 1, 20, 1) : undefined;
  const obs = texto(b.obs, 80);
  return {
    exerciseId: ex ? ex.id : idLivre(nomeLivre),
    series: limitar(b.series, 1, 10, 3),
    repsMin,
    repsMax,
    ...(isometrico ? { isometrico: true } : {}),
    ...(b.porLado === true ? { porLado: true } : {}),
    descansoSeg: limitar(b.descansoSeg, 0, 600, 60),
    ...(biset !== undefined ? { biset } : {}),
    ...(obs ? { obs } : {}),
  };
}

/** Bi-set com um item só não é bi-set: tira o número. Renumera na ordem. */
export function arrumarBisets(itens: WorkoutItem[]): WorkoutItem[] {
  const contagem = new Map<number, number>();
  itens.forEach((i, n) => {
    // Só conta como grupo quando os itens estão lado a lado.
    if (i.biset !== undefined && (itens[n - 1]?.biset === i.biset || itens[n + 1]?.biset === i.biset)) {
      contagem.set(i.biset, (contagem.get(i.biset) ?? 0) + 1);
    }
  });
  const novos = new Map<number, number>();
  return itens.map((i, n) => {
    const juntoDoPar = i.biset !== undefined && (itens[n - 1]?.biset === i.biset || itens[n + 1]?.biset === i.biset);
    if (i.biset === undefined || !juntoDoPar || (contagem.get(i.biset) ?? 0) < 2) {
      const resto = { ...i };
      delete resto.biset;
      return resto;
    }
    if (!novos.has(i.biset)) novos.set(i.biset, novos.size + 1);
    return { ...i, biset: novos.get(i.biset) };
  });
}

/** Resposta crua do modelo → treinos seguros para a tela conferir. */
export function validarPlano(bruto: unknown): Workout[] {
  const b = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const lista = Array.isArray(b.treinos) ? b.treinos.slice(0, MAX_TREINOS) : [];
  const treinos: Workout[] = lista.flatMap((t, n) => {
    if (!t || typeof t !== "object") return [];
    const w = t as Record<string, unknown>;
    const itens = arrumarBisets(
      (Array.isArray(w.itens) ? w.itens : [])
        .map(validarItem)
        .filter((i): i is WorkoutItem => !!i)
        .slice(0, MAX_ITENS_POR_TREINO),
    );
    if (!itens.length) return [];
    return [
      {
        id: LETRAS[n],
        nome: texto(w.nome, 40),
        foco: texto(w.foco, 90),
        duracaoMin: 0,
        // Na troca de exercício, o maior descanso entre séries do treino.
        descansoTrocaSeg: Math.min(180, Math.max(60, ...itens.map((i) => i.descansoSeg))),
        itens,
      },
    ];
  });
  return normalizarTreinos(treinos);
}
