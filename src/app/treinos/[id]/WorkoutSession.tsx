"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ExerciseAnimation } from "@/components/ExerciseAnimation";
import { RestTimer } from "@/components/RestTimer";
import { getExercise } from "@/data/exercises";
import { SERIES_ADAPTACAO, tituloTreino } from "@/data/workouts";
import type { Exercise, Workout, WorkoutItem } from "@/data/types";
import { formatCronometro, formatDescanso, formatKg, formatReps, lerNumero } from "@/lib/format";
import {
  apagarSessao,
  chavesDosItens,
  concluirTreino,
  type DadosRelogio,
  emAdaptacao,
  lerSessao,
  salvarSessao,
  type SerieFeita,
  type SessaoAtiva,
  ultimasSeries,
  useAppState,
} from "@/lib/storage";

type Timer = {
  fimEm: number;
  rotulo?: string;
  rotuloFim?: string;
  proximo?: string;
};

/** Grupo de itens feitos juntos: um bi-set ou um exercício sozinho. */
type Bloco = { biset?: number; indices: number[] };

function montarBlocos(itens: WorkoutItem[]): Bloco[] {
  const blocos: Bloco[] = [];
  itens.forEach((item, n) => {
    const ultimo = blocos.at(-1);
    if (item.biset !== undefined && ultimo?.biset === item.biset) ultimo.indices.push(n);
    else blocos.push({ biset: item.biset, indices: [n] });
  });
  return blocos;
}

type Campo = "reps" | "kg" | "kmh";

export function WorkoutSession({
  workout,
  voltar = { href: "/treinos", texto: "← Treinos" },
}: {
  workout: Workout;
  /** Para onde o link do topo leva (o assistente usa o próprio). */
  voltar?: { href: string; texto: string };
}) {
  const router = useRouter();
  const { state, update, carregado } = useAppState();
  const [sessao, setSessao] = useState<SessaoAtiva | null>(null);
  const [timer, setTimer] = useState<Timer | null>(null);
  // Texto digitado nos campos (ex.: "22," no meio da digitação), por campo.
  const [rascunho, setRascunho] = useState<Record<string, string>>({});

  useEffect(() => {
    setSessao(lerSessao(workout.id));
  }, [workout.id]);

  function mudarSessao(novo: SessaoAtiva) {
    setSessao(novo);
    salvarSessao(workout.id, novo);
  }

  if (!carregado || !sessao) return null;

  const { feitas } = sessao;
  const comecou = sessao.inicio !== null;
  const chaves = chavesDosItens(workout);
  const blocos = montarBlocos(workout.itens);

  function comecar() {
    mudarSessao({ ...sessao!, inicio: new Date().toISOString() });
  }

  const adaptacao = emAdaptacao(state);
  const seriesDe = (n: number) => (adaptacao ? Math.min(n, SERIES_ADAPTACAO) : n);
  const total = workout.itens.reduce((acc, i) => acc + seriesDe(i.series), 0);
  const concluidas = workout.itens.reduce(
    (acc, i, n) => acc + Math.min(feitas[chaves[n]] ?? 0, seriesDe(i.series)),
    0,
  );

  const nomeDo = (n: number) => getExercise(workout.itens[n]?.exerciseId)?.nome ?? "";

  /** Valor sugerido para o campo: o da última vez (carga) ou o alvo do treino (reps). */
  function sugestao(n: number, i: number, campo: Campo): number | undefined {
    const item = workout.itens[n];
    if (campo === "reps") return item.isometrico ? undefined : item.repsMax;
    const ultimas = ultimasSeries(state, item.exerciseId);
    const ref = ultimas[i] ?? ultimas.at(-1);
    if (campo === "kg") return ref?.kg ?? state.cargas[item.exerciseId];
    return ref?.kmh;
  }

  function valorSalvo(chave: string, i: number, campo: Campo): number | undefined {
    return sessao!.series?.[chave]?.[i]?.[campo];
  }

  function textoCampo(chave: string, i: number, campo: Campo): string {
    const k = `${chave}|${i}|${campo}`;
    if (k in rascunho) return rascunho[k];
    const v = valorSalvo(chave, i, campo);
    return v === undefined ? "" : formatKg(v);
  }

  function seriesComValor(chave: string, i: number, valor: SerieFeita): Record<string, SerieFeita[]> {
    const lista = [...(sessao!.series?.[chave] ?? [])];
    while (lista.length <= i) lista.push({});
    lista[i] = valor;
    return { ...sessao!.series, [chave]: lista };
  }

  function digitar(chave: string, i: number, campo: Campo, texto: string) {
    setRascunho((r) => ({ ...r, [`${chave}|${i}|${campo}`]: texto }));
    const atual = sessao!.series?.[chave]?.[i] ?? {};
    const v = lerNumero(texto);
    const novo: SerieFeita = { ...atual };
    if (v === undefined) delete novo[campo];
    else novo[campo] = v;
    mudarSessao({ ...sessao!, series: seriesComValor(chave, i, novo) });
  }

  /** Depois de marcar uma série: sem descanso no meio do bi-set; senão, entre séries ou na troca. */
  function proximoPasso(n: number, novasFeitas: Record<string, number>): Timer | null {
    const bloco = blocos.find((b) => b.indices.includes(n))!;
    const pos = bloco.indices.indexOf(n);
    const completo = (idx: number) => (novasFeitas[chaves[idx]] ?? 0) >= seriesDe(workout.itens[idx].series);
    const agora = Date.now();

    if (pos < bloco.indices.length - 1) {
      const seguinte = bloco.indices[pos + 1];
      if (!completo(seguinte)) {
        return { fimEm: agora, rotuloFim: "Bi-set: sem descanso", proximo: `Agora: ${nomeDo(seguinte)}` };
      }
    }

    const pendente = bloco.indices.find((idx) => !completo(idx));
    if (pendente !== undefined) {
      return {
        fimEm: agora + workout.itens[n].descansoSeg * 1000,
        proximo: `Próxima série: ${nomeDo(pendente)}`,
      };
    }

    const indiceBloco = blocos.indexOf(bloco);
    const proximoBloco = blocos.slice(indiceBloco + 1).find((b) => b.indices.some((idx) => !completo(idx)))
      ?? blocos.find((b) => b.indices.some((idx) => !completo(idx)));
    if (!proximoBloco) return null;
    const troca = workout.descansoTrocaSeg ?? workout.itens[n].descansoSeg;
    return {
      fimEm: agora + troca * 1000,
      rotulo: "Troca de exercício",
      rotuloFim: "Próximo exercício",
      proximo: `Depois: ${nomeDo(proximoBloco.indices[0])}`,
    };
  }

  function marcarSerie(n: number, i: number) {
    const chave = chaves[n];
    const item = workout.itens[n];
    const ex = getExercise(item.exerciseId);
    const atual = feitas[chave] ?? 0;
    // Tocar numa série já feita desmarca a partir dela.
    const novo = i < atual ? i : i + 1;
    const novasFeitas = { ...feitas, [chave]: novo };
    let series = sessao!.series;
    if (novo > atual) {
      // Campos vazios ficam com o valor sugerido (o alvo ou a carga da última vez).
      for (let s = atual; s < novo; s++) {
        const valor: SerieFeita = { ...(series?.[chave]?.[s] ?? {}) };
        const campos: Campo[] = ex?.cardio ? ["kmh"] : ex?.semCarga ? ["reps"] : ["reps", "kg"];
        for (const campo of campos) {
          if (valor[campo] === undefined) {
            const sug = sugestao(n, s, campo);
            if (sug !== undefined) valor[campo] = sug;
          }
        }
        const lista = [...(series?.[chave] ?? [])];
        while (lista.length <= s) lista.push({});
        lista[s] = valor;
        series = { ...series, [chave]: lista };
      }
    }
    mudarSessao({
      ...sessao!,
      // Marcar uma série antes de tocar em Começar já inicia o treino.
      inicio: sessao!.inicio ?? new Date().toISOString(),
      feitas: novasFeitas,
      series,
    });
    if (novo > atual) setTimer(proximoPasso(n, novasFeitas));
  }

  function mudarRelogio(campo: keyof DadosRelogio, texto: string) {
    const v = lerNumero(texto);
    const relogio = { ...sessao!.relogio };
    if (v === undefined) delete relogio[campo];
    else relogio[campo] = v;
    mudarSessao({ ...sessao!, relogio });
  }

  function descartar() {
    apagarSessao(workout.id);
    setSessao(lerSessao(workout.id));
    setRascunho({});
    setTimer(null);
  }

  function encerrar() {
    if (concluidas === 0) {
      if (window.confirm("Nenhuma série marcada. Descartar este treino sem salvar?")) {
        descartar();
      }
      return;
    }
    update((s) => concluirTreino(s, workout, sessao!, seriesDe));
    apagarSessao(workout.id);
    router.push("/historico");
  }

  function renderItem(n: number, numero: string) {
    const item = workout.itens[n];
    const ex = getExercise(item.exerciseId);
    if (!ex) return null;
    const chave = chaves[n];
    const series = seriesDe(item.series);
    const feitasEx = feitas[chave] ?? 0;
    return (
      <div key={chave} className="flex flex-col gap-3">
        <Link href={`/exercicios/${ex.id}`} className="flex items-center gap-3">
          <ExerciseAnimation exercicio={ex} miniatura />
          <div className="flex-1">
            <p className="text-xs text-muted">{numero}</p>
            <p className="font-semibold leading-snug">{ex.nome}</p>
            <p className="text-sm text-muted">
              {series > 1 ? `${series} x ` : ""}
              {ex.cardio ? "1 min" : formatReps(item)}
              {item.biset === undefined && !ex.cardio && ` · descanso ${formatDescanso(item.descansoSeg)}`}
            </p>
            {item.obs && <p className="text-sm text-accent">{item.obs}</p>}
          </div>
          <span className="shrink-0 text-muted" aria-hidden>
            ›
          </span>
        </Link>

        <ol className="flex flex-col gap-2">
          {Array.from({ length: series }, (_, i) => (
            <LinhaSerie
              key={i}
              indice={i}
              feita={i < feitasEx}
              exercicio={ex}
              texto={(campo) => textoCampo(chave, i, campo)}
              sugestao={(campo) => sugestao(n, i, campo)}
              onDigitar={(campo, t) => digitar(chave, i, campo, t)}
              onMarcar={() => marcarSerie(n, i)}
              onTiro={() =>
                setTimer({
                  fimEm: Date.now() + (item.repsMax || 60) * 1000,
                  rotulo: "Tiro na esteira",
                  rotuloFim: "Fim do tiro",
                  proximo: "Marque ✓ quando terminar",
                })
              }
            />
          ))}
        </ol>
      </div>
    );
  }

  let contador = 0;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link href={voltar.href} className="text-sm text-muted">
          {voltar.texto}
        </Link>
        <h1 className="text-3xl font-bold">{tituloTreino(workout)}</h1>
        <p className="text-muted">{workout.foco}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${(concluidas / total) * 100}%` }}
          />
        </div>
        <p className="text-xs text-muted">
          {concluidas} de {total} séries
          {adaptacao && " · fase de adaptação (2 séries, carga leve)"}
        </p>
        {comecou ? (
          <div className="mt-2 flex items-center justify-between rounded-2xl bg-accent/10 px-4 py-3">
            <span className="text-sm text-accent">Treino em andamento</span>
            <Cronometro inicio={sessao.inicio!} />
          </div>
        ) : (
          <button
            type="button"
            onClick={comecar}
            className="mt-2 rounded-2xl bg-accent py-4 text-lg font-bold text-accent-ink"
          >
            Começar treino
          </button>
        )}
      </header>

      <ol className="flex flex-col gap-3">
        {blocos.map((bloco) => {
          const completo = bloco.indices.every(
            (n) => (feitas[chaves[n]] ?? 0) >= seriesDe(workout.itens[n].series),
          );
          const ehBiset = bloco.indices.length > 1;
          const primeiro = workout.itens[bloco.indices[0]];
          const ehCardio = getExercise(primeiro.exerciseId)?.cardio;
          if (!ehCardio) contador++;
          const numero = ehCardio ? "Cardio" : String(contador);
          return (
            <li
              key={chaves[bloco.indices[0]]}
              className={`flex flex-col gap-4 rounded-2xl border p-4 ${
                completo ? "border-accent/40 bg-accent/5" : "border-border bg-surface"
              }`}
            >
              {ehBiset && (
                <div className="-mb-1 flex items-baseline justify-between gap-2">
                  <p className="text-sm font-bold text-accent">Bi-set {numero}</p>
                  <p className="text-xs text-muted">
                    sem pausa entre os dois · descanso {formatDescanso(primeiro.descansoSeg)}
                  </p>
                </div>
              )}
              {bloco.indices.map((n, k) =>
                renderItem(n, ehBiset ? `${numero}${String.fromCharCode(65 + k)}` : numero),
              )}
            </li>
          );
        })}
      </ol>

      {workout.descansoTrocaSeg && (
        <p className="-mt-2 text-xs text-muted">
          Ao trocar de exercício, o cronômetro conta {formatDescanso(workout.descansoTrocaSeg)}.
        </p>
      )}

      {comecou && (
        <>
          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-4">
            <h2 className="font-semibold">Dados do relógio</h2>
            <p className="text-sm text-muted">
              Opcional. Copie do resumo do treino no relógio; dá para preencher depois no histórico.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <CampoNumero
                rotulo="kcal ativas"
                valor={sessao.relogio?.kcal}
                onMudar={(t) => mudarRelogio("kcal", t)}
              />
              <CampoNumero
                rotulo="FC média"
                valor={sessao.relogio?.fcMedia}
                onMudar={(t) => mudarRelogio("fcMedia", t)}
              />
              <CampoNumero
                rotulo="FC máx"
                valor={sessao.relogio?.fcMax}
                onMudar={(t) => mudarRelogio("fcMax", t)}
              />
            </div>
          </section>

          <label className="flex flex-col gap-2 text-sm text-muted">
            Anotação (opcional)
            <textarea
              rows={2}
              value={sessao.nota}
              onChange={(e) => mudarSessao({ ...sessao, nota: e.target.value })}
              placeholder="Ex.: ombro incomodou no desenvolvimento"
              className="rounded-xl bg-surface-2 px-3 py-2 text-base text-foreground"
            />
          </label>

          <button
            type="button"
            onClick={encerrar}
            className={`rounded-2xl py-4 text-lg font-bold ${
              concluidas >= total ? "bg-accent text-accent-ink" : "bg-surface-2 text-foreground"
            }`}
          >
            Encerrar e salvar treino
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Descartar este treino? Nada será salvo no histórico.")) descartar();
            }}
            className="-mt-2 min-h-11 text-sm text-muted"
          >
            Descartar treino
          </button>
        </>
      )}

      {/* Espaço para o cronômetro fixo não cobrir o fim da página. */}
      {timer && <div aria-hidden className="h-24" />}

      <RestTimer
        fimEm={timer?.fimEm ?? null}
        rotulo={timer?.rotulo}
        rotuloFim={timer?.rotuloFim}
        proximo={timer?.proximo}
        onFechar={() => setTimer(null)}
      />
    </div>
  );
}

function LinhaSerie({
  indice,
  feita,
  exercicio,
  texto,
  sugestao,
  onDigitar,
  onMarcar,
  onTiro,
}: {
  indice: number;
  feita: boolean;
  exercicio: Exercise;
  texto: (campo: Campo) => string;
  sugestao: (campo: Campo) => number | undefined;
  onDigitar: (campo: Campo, texto: string) => void;
  onMarcar: () => void;
  onTiro: () => void;
}) {
  const campos: { campo: Campo; unidade: string }[] = exercicio.cardio
    ? [{ campo: "kmh", unidade: "km/h" }]
    : exercicio.semCarga
      ? [{ campo: "reps", unidade: "reps" }]
      : [
          { campo: "reps", unidade: "reps" },
          { campo: "kg", unidade: "kg" },
        ];

  return (
    <li className="flex items-center gap-2">
      <span className="w-5 text-center text-sm text-muted tabular-nums">{indice + 1}</span>
      {campos.map(({ campo, unidade }) => {
        const sug = sugestao(campo);
        return (
          <label key={campo} className="flex items-center gap-1 text-sm text-muted">
            <input
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              aria-label={`Série ${indice + 1}: ${unidade}`}
              placeholder={sug === undefined ? "–" : formatKg(sug)}
              value={texto(campo)}
              onChange={(e) => onDigitar(campo, e.target.value)}
              className={`h-11 rounded-lg bg-surface-2 px-2 text-right text-base text-foreground ${
                campo === "reps" ? "w-14" : "w-16"
              }`}
            />
            {unidade}
          </label>
        );
      })}
      {exercicio.cardio && !feita && (
        <button
          type="button"
          onClick={onTiro}
          className="h-11 rounded-xl bg-surface-2 px-3 text-sm font-semibold text-accent"
        >
          ▶ 1:00
        </button>
      )}
      <button
        type="button"
        aria-label={feita ? `Desmarcar série ${indice + 1}` : `Marcar série ${indice + 1} como feita`}
        onClick={onMarcar}
        className={`ml-auto flex size-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${
          feita ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"
        }`}
      >
        ✓
      </button>
    </li>
  );
}

function CampoNumero({
  rotulo,
  valor,
  onMudar,
}: {
  rotulo: string;
  valor: number | undefined;
  onMudar: (texto: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {rotulo}
      <input
        type="text"
        inputMode="numeric"
        enterKeyHint="done"
        placeholder="–"
        value={valor ?? ""}
        onChange={(e) => onMudar(e.target.value)}
        className="h-11 rounded-lg bg-surface-2 px-2 text-right text-base text-foreground"
      />
    </label>
  );
}

function Cronometro({ inicio }: { inicio: string }) {
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const seg = Math.max(0, Math.floor((agora - new Date(inicio).getTime()) / 1000));
  return <span className="text-xl font-semibold tabular-nums text-accent">{formatCronometro(seg)}</span>;
}
