"use client";

import Link from "next/link";
import { useState } from "react";
import { getExercise, nomeDoExercicio } from "@/data/exercises";
import { treinosDoPlano } from "@/lib/plano";
import {
  detalhesDoTreino,
  evolucaoDoExercicio,
  formatSeries,
  nomeDoTreino,
  type PontoEvolucao,
  resumo,
  textoParaPersonal,
  treinosDosUltimosDias,
  volumeDoTreino,
} from "@/lib/desempenho";
import { formatDuracao, formatKg, formatPace } from "@/lib/format";
import { useAppState } from "@/lib/storage";

const DIAS = 30;
const formatoDia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const formatoDiaLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function Desempenho() {
  const { state, carregado } = useAppState();
  const [aviso, setAviso] = useState<string | null>(null);
  if (!carregado) return null;

  const doPeriodo = treinosDosUltimosDias(state, DIAS);
  const r = resumo(doPeriodo);
  const recentes = [...state.historico]
    .sort((a, b) => Date.parse(b.data) - Date.parse(a.data))
    .slice(0, 6);

  async function enviar() {
    const texto = textoParaPersonal(state, DIAS);
    try {
      if (navigator.share) {
        await navigator.share({ text: texto });
        return;
      }
    } catch (e) {
      // Usuário fechou a folha de compartilhar: não faz nada.
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Resumo copiado. Cole na conversa com o personal.");
    } catch {
      setAviso("Não deu para copiar neste aparelho.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">Desempenho</h1>
        <p className="text-muted">Últimos {DIAS} dias, com o que você anotou em cada série.</p>
      </header>

      <section className="grid grid-cols-3 gap-2">
        <Stat label="Treinos" valor={String(r.treinos)} />
        <Stat label="Tempo médio" valor={r.duracaoMediaSeg ? formatDuracao(r.duracaoMediaSeg) : "–"} />
        <Stat label="kcal média" valor={r.kcalMedia ? String(Math.round(r.kcalMedia)) : "–"} />
        <Stat label="FC média" valor={r.fcMedia ? String(Math.round(r.fcMedia)) : "–"} />
        <Stat label="Repetições" valor={r.reps ? formatKg(r.reps) : "–"} />
        <Stat
          label="Volume"
          valor={r.volumeKg ? `${formatKg(Math.round(r.volumeKg))} kg` : "–"}
        />
      </section>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={enviar}
          className="rounded-2xl bg-accent py-4 text-lg font-bold text-accent-ink"
        >
          Enviar resumo para o personal
        </button>
        <p className="text-center text-xs text-muted">
          {aviso ?? "Abre o compartilhar do iPhone (WhatsApp, Mensagens...) com o texto dos treinos."}
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Treinos recentes</h2>
        {recentes.length === 0 ? (
          <p className="text-muted">
            Encerre um treino para ver aqui a duração, as cargas e as calorias.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {recentes.map((t) => {
              const volume = volumeDoTreino(t);
              return (
                <li key={t.data} className="rounded-2xl border border-border bg-surface p-4">
                  <p className="text-xs text-muted">{maiuscula(formatoDiaLongo.format(new Date(t.data)))}</p>
                  <p className="font-semibold">{nomeDoTreino(t)}</p>
                  <p className="text-sm text-muted">
                    {[detalhesDoTreino(t), volume > 0 && `${formatKg(Math.round(volume))} kg de volume`]
                      .filter(Boolean)
                      .join(" · ") || "Sem detalhes"}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/historico" className="min-h-11 text-sm font-semibold text-accent">
          Ver histórico completo →
        </Link>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-bold">Evolução por exercício</h2>
          <p className="text-sm text-muted">
            Maior carga do dia (ou velocidade, no tiro) e as séries da última vez.
          </p>
        </div>
        {treinosDoPlano(state).map((w) => {
          const ids = [...new Set(w.itens.map((i) => i.exerciseId))];
          return (
            <div key={w.id} className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-muted">
                Treino {w.id} · {w.nome}
              </h3>
              <ul className="flex flex-col gap-2">
                {ids.map((id) => (
                  <li key={id}>
                    <LinhaEvolucao exerciseId={id} pontos={evolucaoDoExercicio(state, id)} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-dashed border-border p-4">
        <p className="font-semibold">Peso e fotos</p>
        <p className="text-sm text-muted">
          Próxima etapa: peso, medidas e fotos de frente, lado e costas, para ver a
          evolução junto com os treinos.
        </p>
      </section>
    </div>
  );
}

function LinhaEvolucao({ exerciseId, pontos }: { exerciseId: string; pontos: PontoEvolucao[] }) {
  const ex = getExercise(exerciseId);
  const nome = nomeDoExercicio(exerciseId);
  if (!pontos.length) {
    return (
      <div className="flex min-h-11 items-center justify-between rounded-xl bg-surface px-4 py-3 text-sm">
        <span>{nome}</span>
        <span className="text-muted">sem registro</span>
      </div>
    );
  }

  const unidade = ex?.cardio ? "km/h" : "kg";
  const ultimo = pontos.at(-1)!;
  const primeiro = pontos[0];
  const comMelhor = pontos.filter((p) => p.melhor !== undefined);
  const base = comMelhor[0];
  // Sem carga (flexão, salto): compara o total de repetições.
  const destaque = ex?.semCarga
    ? `${ultimo.reps} reps`
    : ultimo.melhor !== undefined
      ? `${formatKg(ultimo.melhor)} ${unidade}${ex?.cardio ? ` · ${formatPace(ultimo.melhor)}/km` : ""}`
      : ultimo.reps
        ? `${ultimo.reps} reps`
        : "–";
  let variacao: string | null = null;
  if (pontos.length > 1) {
    if (ex?.semCarga) {
      const d = ultimo.reps - primeiro.reps;
      variacao = `${d > 0 ? "+" : ""}${d} reps desde ${formatoDia.format(new Date(primeiro.data))}`;
    } else if (base && ultimo.melhor !== undefined && base !== ultimo) {
      const d = ultimo.melhor - base.melhor!;
      variacao = `${d > 0 ? "+" : ""}${formatKg(d)} ${unidade} desde ${formatoDia.format(new Date(base.data))}`;
    }
  }

  return (
    <details className="group rounded-xl bg-surface">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col">
          <span>{nome}</span>
          {variacao && <span className="text-xs text-accent">{variacao}</span>}
        </span>
        <span className="shrink-0 font-semibold tabular-nums">{destaque}</span>
      </summary>
      <ul className="flex flex-col gap-1 border-t border-border px-4 py-3 text-sm">
        {[...pontos].reverse().map((p) => (
          <li key={p.data} className="flex justify-between gap-3">
            <span className="text-muted">{formatoDia.format(new Date(p.data))}</span>
            <span className="text-right tabular-nums">
              {formatSeries({
                exerciseId,
                seriesFeitas: p.series.length,
                seriesPrevistas: p.series.length,
                cargaKg: p.melhor,
                series: p.series,
              })}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Stat({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{valor}</p>
    </div>
  );
}
