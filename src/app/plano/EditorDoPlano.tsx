"use client";

import { useState } from "react";
import { botaoPrincipal, botaoSecundario, campo } from "@/components/Formulario";
import { ehLivre, exercises, idLivre, PREFIXO_LIVRE } from "@/data/exercises";
import type { Workout, WorkoutItem } from "@/data/types";
import { LETRAS, MAX_ITENS_POR_TREINO, MAX_TREINOS } from "@/lib/plano";

const OPCAO_LIVRE = "__livre";
const catalogo = [...exercises].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

const itemNovo = (): WorkoutItem => ({
  exerciseId: catalogo[0].id,
  series: 3,
  repsMin: 10,
  repsMax: 10,
  descansoSeg: 60,
});

const treinoNovo = (n: number): Workout => ({
  id: LETRAS[n],
  nome: "",
  foco: "",
  duracaoMin: 0,
  descansoTrocaSeg: 90,
  itens: [itemNovo()],
});

/** Junto com o anterior? (mesmo `biset` e lado a lado). */
const juntoDoAnterior = (itens: WorkoutItem[], n: number) =>
  n > 0 && itens[n].biset !== undefined && itens[n].biset === itens[n - 1].biset;

/** Refaz os números de bi-set a partir de "junto com o anterior". */
function renumerar(itens: WorkoutItem[], juntos: boolean[]): WorkoutItem[] {
  let grupo = 0;
  return itens.map((item, n) => {
    const resto = { ...item };
    delete resto.biset;
    const comProximo = juntos[n + 1] ?? false;
    if (n > 0 && juntos[n]) return { ...resto, biset: grupo };
    if (comProximo) {
      grupo++;
      return { ...resto, biset: grupo };
    }
    return resto;
  });
}

const numero = (v: string, min: number, max: number) => {
  const n = Math.round(Number(v.replace(",", ".")));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

export function EditorDoPlano({
  inicial,
  aviso,
  onSalvar,
  onCancelar,
}: {
  inicial: Workout[];
  aviso?: string;
  onSalvar: (treinos: Workout[]) => void;
  onCancelar: () => void;
}) {
  const [treinos, setTreinos] = useState<Workout[]>(inicial.length ? inicial : [treinoNovo(0)]);

  function mudarTreino(t: number, mudanca: Partial<Workout>) {
    setTreinos((ts) => ts.map((w, i) => (i === t ? { ...w, ...mudanca } : w)));
  }

  function mudarItens(t: number, fn: (itens: WorkoutItem[]) => WorkoutItem[]) {
    setTreinos((ts) => ts.map((w, i) => (i === t ? { ...w, itens: fn(w.itens) } : w)));
  }

  function mudarItem(t: number, n: number, mudanca: Partial<WorkoutItem>) {
    mudarItens(t, (itens) => itens.map((it, i) => (i === n ? { ...it, ...mudanca } : it)));
  }

  function moverItem(t: number, n: number, delta: -1 | 1) {
    mudarItens(t, (itens) => {
      const alvo = n + delta;
      if (alvo < 0 || alvo >= itens.length) return itens;
      const juntos = itens.map((_, i) => juntoDoAnterior(itens, i));
      const novos = [...itens];
      [novos[n], novos[alvo]] = [novos[alvo], novos[n]];
      // Ao mover, os dois exercícios trocados saem dos bi-sets em que estavam.
      const a = Math.min(n, alvo);
      for (const i of [a, a + 1, a + 2]) if (i < juntos.length) juntos[i] = false;
      return renumerar(novos, juntos);
    });
  }

  function removerItem(t: number, n: number) {
    mudarItens(t, (itens) => {
      const juntos = itens.map((_, i) => juntoDoAnterior(itens, i));
      juntos.splice(n, 1);
      if (juntos.length) juntos[0] = false;
      return renumerar(
        itens.filter((_, i) => i !== n),
        juntos,
      );
    });
  }

  function alternarJunto(t: number, n: number, junto: boolean) {
    mudarItens(t, (itens) => {
      const juntos = itens.map((_, i) => juntoDoAnterior(itens, i));
      juntos[n] = junto;
      return renumerar(itens, juntos);
    });
  }

  function trocarExercicio(t: number, n: number, valor: string) {
    if (valor === OPCAO_LIVRE) {
      mudarItem(t, n, { exerciseId: idLivre("") });
      return;
    }
    const ex = exercises.find((e) => e.id === valor);
    mudarItem(t, n, {
      exerciseId: valor,
      ...(ex?.animacao.estatica || ex?.cardio ? { isometrico: true } : {}),
    });
  }

  const vazios = treinos.flatMap((w) =>
    w.itens.filter((i) => ehLivre(i.exerciseId) && i.exerciseId.length <= PREFIXO_LIVRE.length),
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <button type="button" onClick={onCancelar} className="self-start text-sm text-muted">
          ← Cancelar
        </button>
        <h1 className="text-3xl font-bold">Conferir plano</h1>
        {aviso && <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent">{aviso}</p>}
      </header>

      {treinos.map((w, t) => (
        <section key={t} className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-lg font-bold text-accent">
              {LETRAS[t]}
            </span>
            <input
              className={campo}
              value={w.nome}
              onChange={(e) => mudarTreino(t, { nome: e.target.value })}
              placeholder="Nome (ex.: Superiores)"
              aria-label={`Nome do treino ${LETRAS[t]}`}
              maxLength={40}
            />
          </div>
          <input
            className={campo}
            value={w.foco}
            onChange={(e) => mudarTreino(t, { foco: e.target.value })}
            placeholder="Resumo (opcional, ex.: Peito, ombro e tríceps)"
            aria-label={`Resumo do treino ${LETRAS[t]}`}
            maxLength={90}
          />

          <ol className="flex flex-col gap-3">
            {w.itens.map((item, n) => {
              const livre = ehLivre(item.exerciseId);
              const junto = juntoDoAnterior(w.itens, n);
              return (
                <li
                  key={n}
                  className={`flex flex-col gap-2.5 rounded-2xl bg-surface-2 p-3 ${
                    junto ? "border-l-4 border-accent" : ""
                  }`}
                >
                  {n > 0 && (
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={junto}
                        onChange={(e) => alternarJunto(t, n, e.target.checked)}
                        className="size-5 accent-[var(--accent)]"
                      />
                      Bi-set com o exercício de cima
                    </label>
                  )}
                  <select
                    className={campo}
                    value={livre ? OPCAO_LIVRE : item.exerciseId}
                    onChange={(e) => trocarExercicio(t, n, e.target.value)}
                    aria-label="Exercício"
                  >
                    {catalogo.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.nome}
                      </option>
                    ))}
                    <option value={OPCAO_LIVRE}>Outro (não está no app)</option>
                  </select>
                  {livre && (
                    <input
                      className={campo}
                      value={item.exerciseId.slice(PREFIXO_LIVRE.length)}
                      onChange={(e) => mudarItem(t, n, { exerciseId: idLivre(e.target.value) })}
                      placeholder="Nome do exercício"
                      aria-label="Nome do exercício livre"
                      maxLength={60}
                    />
                  )}
                  <div className="grid grid-cols-4 gap-2">
                    <CampoNumero
                      rotulo="Séries"
                      valor={item.series}
                      onChange={(v) => mudarItem(t, n, { series: numero(v, 1, 10) })}
                    />
                    <CampoNumero
                      rotulo={item.isometrico ? "Seg mín" : "Reps mín"}
                      valor={item.repsMin}
                      onChange={(v) => {
                        const repsMin = numero(v, 1, 1800);
                        mudarItem(t, n, { repsMin, repsMax: Math.max(repsMin, item.repsMax) });
                      }}
                    />
                    <CampoNumero
                      rotulo={item.isometrico ? "Seg máx" : "Reps máx"}
                      valor={item.repsMax}
                      onChange={(v) => mudarItem(t, n, { repsMax: numero(v, item.repsMin, 1800) })}
                    />
                    <CampoNumero
                      rotulo="Desc. (s)"
                      valor={item.descansoSeg}
                      onChange={(v) => mudarItem(t, n, { descansoSeg: numero(v, 0, 600) })}
                    />
                  </div>
                  <div className="flex flex-wrap gap-x-4">
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!!item.porLado}
                        onChange={(e) => mudarItem(t, n, { porLado: e.target.checked || undefined })}
                        className="size-5 accent-[var(--accent)]"
                      />
                      Cada lado
                    </label>
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!!item.isometrico}
                        onChange={(e) => mudarItem(t, n, { isometrico: e.target.checked || undefined })}
                        className="size-5 accent-[var(--accent)]"
                      />
                      Por tempo (segundos)
                    </label>
                  </div>
                  <input
                    className={campo}
                    value={item.obs ?? ""}
                    onChange={(e) => mudarItem(t, n, { obs: e.target.value || undefined })}
                    placeholder="Observação do personal (opcional)"
                    aria-label="Observação"
                    maxLength={80}
                  />
                  <div className="flex gap-2">
                    <BotaoPequeno onClick={() => moverItem(t, n, -1)} disabled={n === 0} rotulo="Subir">
                      ↑
                    </BotaoPequeno>
                    <BotaoPequeno onClick={() => moverItem(t, n, 1)} disabled={n === w.itens.length - 1} rotulo="Descer">
                      ↓
                    </BotaoPequeno>
                    <button
                      type="button"
                      onClick={() => removerItem(t, n)}
                      className="ml-auto min-h-11 px-3 text-sm text-danger"
                    >
                      Remover
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          {w.itens.length < MAX_ITENS_POR_TREINO && (
            <button
              type="button"
              onClick={() => mudarItens(t, (itens) => [...itens, itemNovo()])}
              className={botaoSecundario}
            >
              + Exercício
            </button>
          )}
          {treinos.length > 1 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Apagar o treino ${LETRAS[t]}?`)) {
                  setTreinos((ts) => ts.filter((_, i) => i !== t));
                }
              }}
              className="min-h-11 text-sm text-danger"
            >
              Apagar treino {LETRAS[t]}
            </button>
          )}
        </section>
      ))}

      {treinos.length < MAX_TREINOS && (
        <button
          type="button"
          onClick={() => setTreinos((ts) => [...ts, treinoNovo(ts.length)])}
          className={botaoSecundario}
        >
          + Treino {LETRAS[treinos.length]}
        </button>
      )}

      {vazios.length > 0 && (
        <p className="text-sm text-danger" role="alert">
          Dê um nome aos exercícios marcados como &quot;Outro&quot;.
        </p>
      )}
      <button
        type="button"
        disabled={vazios.length > 0}
        onClick={() => onSalvar(treinos)}
        className={botaoPrincipal}
      >
        Salvar plano
      </button>
    </div>
  );
}

function CampoNumero({
  rotulo,
  valor,
  onChange,
}: {
  rotulo: string;
  valor: number;
  onChange: (v: string) => void;
}) {
  // Texto local: deixa apagar e digitar de novo sem o número "pular".
  const [texto, setTexto] = useState(String(valor));
  const [editando, setEditando] = useState(false);
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {rotulo}
      <input
        className={`${campo} px-2 text-center`}
        inputMode="numeric"
        value={editando ? texto : String(valor)}
        onFocus={() => {
          setTexto(String(valor));
          setEditando(true);
        }}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => {
          setEditando(false);
          if (texto.trim()) onChange(texto);
        }}
      />
    </label>
  );
}

function BotaoPequeno({
  onClick,
  disabled,
  rotulo,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  rotulo: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={rotulo}
      className="flex size-11 items-center justify-center rounded-xl border border-border text-lg disabled:opacity-30"
    >
      {children}
    </button>
  );
}
