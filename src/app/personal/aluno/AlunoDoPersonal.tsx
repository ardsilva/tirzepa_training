"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Comentarios } from "@/components/Comentarios";
import { botaoPrincipal, botaoSecundario, campo, erroEmPortugues } from "@/components/Formulario";
import { nomeDoExercicio } from "@/data/exercises";
import { workouts } from "@/data/workouts";
import type { Workout } from "@/data/types";
import {
  comentar,
  type DadosDoAluno,
  dadosDoAluno,
  salvarPlanoDoAluno,
} from "@/lib/conta/personal";
import { useUsuario } from "@/lib/conta/useUsuario";
import { detalhesDoTreino, formatSeries, nomeDoTreino } from "@/lib/desempenho";
import { formatDescanso, formatReps } from "@/lib/format";
import { normalizarTreinos } from "@/lib/plano";
import { EditorDoPlano } from "../../plano/EditorDoPlano";

const formatoData = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short" });

export function AlunoDoPersonal() {
  const alunoId = useSearchParams().get("id") ?? "";
  const { usuario, carregado } = useUsuario();
  const [dados, setDados] = useState<DadosDoAluno | null>(null);
  const [erro, setErro] = useState("");
  const [aba, setAba] = useState<"treinos" | "plano">("treinos");
  const [editando, setEditando] = useState<Workout[] | null>(null);
  const [colando, setColando] = useState(false);
  const [texto, setTexto] = useState("");
  const [lendo, setLendo] = useState(false);
  const [aviso, setAviso] = useState("");

  const carregar = useCallback(() => {
    if (!alunoId) return;
    dadosDoAluno(alunoId)
      .then(setDados)
      .catch((e) => setErro(erroEmPortugues(e instanceof Error ? e.message : String(e))));
  }, [alunoId]);
  useEffect(() => {
    if (usuario) carregar();
  }, [usuario, carregar]);

  if (!carregado) return null;
  if (!usuario) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Entre na sua conta</h1>
        <Link href="/conta" className={botaoPrincipal}>
          Ir para a conta
        </Link>
      </div>
    );
  }

  async function salvarPlano(treinos: Workout[]) {
    setErro("");
    try {
      await salvarPlanoDoAluno(alunoId, normalizarTreinos(treinos));
      setEditando(null);
      setAviso("Plano salvo. O aluno recebe na próxima vez que abrir o app com internet.");
      carregar();
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErro(erroEmPortugues(e instanceof Error ? e.message : String(e)));
    }
  }

  async function lerFicha() {
    setErro("");
    setLendo(true);
    try {
      const res = await fetch("/api/plano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(r.treinos)) throw new Error(r.erro ?? "Não consegui ler esse treino.");
      setColando(false);
      setEditando(r.treinos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setLendo(false);
    }
  }

  if (editando) {
    return (
      <EditorDoPlano
        inicial={editando}
        aviso={`Plano de ${dados?.nome ?? "aluno"}. Ao salvar, ele substitui o plano atual do aluno.`}
        onSalvar={salvarPlano}
        onCancelar={() => setEditando(null)}
      />
    );
  }

  const planoAtual = dados?.plano?.treinos.length ? dados.plano.treinos : null;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link href="/personal" className="text-sm text-muted">
          ← Meus alunos
        </Link>
        <h1 className="text-3xl font-bold">{dados?.nome ?? "Aluno"}</h1>
        {dados && (
          <p className="text-muted">
            {dados.treinos.length} {dados.treinos.length === 1 ? "treino registrado" : "treinos registrados"} ·{" "}
            {planoAtual ? `plano com ${planoAtual.length} treinos` : "plano padrão do app"}
          </p>
        )}
      </header>

      {erro && (
        <p className="text-sm text-danger" role="alert">
          {erro}
        </p>
      )}
      {aviso && (
        <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent" role="status">
          {aviso}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2" role="tablist">
        {(["treinos", "plano"] as const).map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className={`min-h-11 rounded-xl font-semibold ${aba === a ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"}`}
          >
            {a === "treinos" ? "Treinos" : "Plano"}
          </button>
        ))}
      </div>

      {!dados ? (
        <p className="text-sm text-muted">Carregando...</p>
      ) : aba === "treinos" ? (
        dados.treinos.length === 0 ? (
          <p className="text-sm text-muted">
            Nenhum treino ainda. Os treinos aparecem aqui quando o aluno encerra com a sincronização ligada.
          </p>
        ) : (
          <ol className="flex flex-col gap-3">
            {dados.treinos.map((t) => {
              const doTreino = dados.comentarios.filter((c) => c.treinoClientId === t.clientId);
              return (
                <li key={t.clientId}>
                  <details className="group rounded-2xl border border-border bg-surface">
                    <summary className="flex cursor-pointer list-none flex-col gap-0.5 p-4 [&::-webkit-details-marker]:hidden">
                      <span className="text-xs text-muted">{formatoData.format(new Date(t.data))}</span>
                      <span className="font-semibold">{nomeDoTreino(t)}</span>
                      <span className="text-sm text-muted">
                        {detalhesDoTreino(t)}
                        {doTreino.length > 0 &&
                          ` · ${doTreino.length} ${doTreino.length === 1 ? "comentário" : "comentários"}`}
                      </span>
                    </summary>
                    <div className="flex flex-col gap-3 px-4 pb-4">
                      <ul className="flex flex-col gap-1.5 text-sm">
                        {(t.exercicios ?? [])
                          .filter((e) => e.seriesFeitas > 0)
                          .map((e, i) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span>{nomeDoExercicio(e.exerciseId)}</span>
                              <span className="text-right text-muted">{formatSeries(e)}</span>
                            </li>
                          ))}
                      </ul>
                      {t.nota && <p className="text-sm italic text-muted">&ldquo;{t.nota}&rdquo;</p>}
                      <Comentarios
                        comentarios={doTreino}
                        meuId={usuario.id}
                        nomeDe={(id) => (id === alunoId ? dados.nome : "Personal")}
                        onEnviar={async (txt) => {
                          const novo = await comentar(alunoId, t.clientId, txt);
                          setDados((d) => (d ? { ...d, comentarios: [...d.comentarios, novo] } : d));
                        }}
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>
        )
      ) : (
        <section className="flex flex-col gap-3">
          {colando ? (
            <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-5">
              <textarea
                className={`${campo} min-h-60 py-2.5`}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Cole a ficha do aluno"
                aria-label="Ficha do aluno"
                maxLength={6000}
              />
              <button
                type="button"
                onClick={lerFicha}
                disabled={lendo || texto.trim().length < 10}
                className={botaoPrincipal}
              >
                {lendo ? "Lendo..." : "Montar plano"}
              </button>
              <button type="button" onClick={() => setColando(false)} className="min-h-11 text-sm text-muted">
                Cancelar
              </button>
            </div>
          ) : (
            <>
              <button type="button" onClick={() => setColando(true)} className={botaoPrincipal}>
                Colar ficha do aluno
              </button>
              <button
                type="button"
                onClick={() => setEditando(structuredClone(planoAtual ?? workouts))}
                className={botaoSecundario}
              >
                {planoAtual ? "Editar plano" : "Montar à mão a partir do padrão"}
              </button>
            </>
          )}
          {(planoAtual ?? workouts).map((w) => (
            <div key={w.id} className="rounded-2xl border border-border bg-surface p-4">
              <p className="font-semibold">
                {w.id} · {w.nome}
              </p>
              <ol className="mt-2 flex flex-col gap-1 text-sm">
                {w.itens.map((item, n) => (
                  <li key={n} className="flex justify-between gap-3">
                    <span>
                      {item.biset !== undefined && <span className="text-accent">B{item.biset} · </span>}
                      {nomeDoExercicio(item.exerciseId)}
                    </span>
                    <span className="shrink-0 text-muted">
                      {item.series}x{formatReps(item)} · {formatDescanso(item.descansoSeg)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          {!planoAtual && <p className="text-xs text-muted">O aluno ainda usa o plano padrão do app (acima).</p>}
        </section>
      )}
    </div>
  );
}
