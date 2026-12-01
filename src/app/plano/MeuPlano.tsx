"use client";

import Link from "next/link";
import { useState } from "react";
import { botaoPrincipal, botaoSecundario, campo, Rotulo } from "@/components/Formulario";
import type { Workout } from "@/data/types";
import { formatDescanso, formatReps } from "@/lib/format";
import { nomeDoExercicio } from "@/data/exercises";
import { LETRAS, MAX_TREINOS, temPlanoProprio, treinosDoPlano } from "@/lib/plano";
import { salvarMeuPlano, useAppState } from "@/lib/storage";
import { EditorDoPlano } from "./EditorDoPlano";

type Modo = "ver" | "colar" | "editar";

const EXEMPLO = `Treino A
Supino reto 4x10
Puxada frente 4x10
Bi-set: agachamento 3x12 + stiff 3x12
Descanso 60s

Treino B
...`;

export function MeuPlano() {
  const { state, update, carregado } = useAppState();
  const [modo, setModo] = useState<Modo>("ver");
  const [texto, setTexto] = useState("");
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState("");
  const [rascunho, setRascunho] = useState<Workout[]>([]);
  const [veioDaIA, setVeioDaIA] = useState(false);
  const [salvo, setSalvo] = useState(false);

  if (!carregado) return null;
  const proprio = temPlanoProprio(state);
  const treinos = treinosDoPlano(state);

  async function lerTexto() {
    setErro("");
    setLendo(true);
    try {
      const res = await fetch("/api/plano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const dados = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(dados.treinos)) {
        throw new Error(dados.erro ?? "Não consegui ler esse treino. Tente de novo.");
      }
      setRascunho(dados.treinos);
      setVeioDaIA(true);
      setModo("editar");
    } catch (err) {
      setErro(
        err instanceof Error && err.message !== "Failed to fetch"
          ? err.message
          : "Sem conexão. Tente de novo quando tiver internet.",
      );
    } finally {
      setLendo(false);
    }
  }

  function editarAtual() {
    setRascunho(structuredClone(treinos));
    setVeioDaIA(false);
    setModo("editar");
  }

  function salvar(novos: Workout[]) {
    update((s) => salvarMeuPlano(s, novos));
    setModo("ver");
    setSalvo(true);
    window.scrollTo({ top: 0 });
  }

  function voltarAoPadrao() {
    if (!window.confirm("Voltar ao plano padrão do app? O histórico continua salvo.")) return;
    update((s) => salvarMeuPlano(s, []));
    setSalvo(false);
  }

  if (modo === "editar") {
    return (
      <EditorDoPlano
        inicial={rascunho}
        aviso={
          veioDaIA
            ? "Confira com a ficha do personal antes de salvar: nomes, séries, repetições, descansos e bi-sets. Exercícios marcados como livres não estão no app e aparecem sem animação."
            : undefined
        }
        onSalvar={salvar}
        onCancelar={() => setModo("ver")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link href="/treinos" className="text-sm text-muted">
          ← Treinos
        </Link>
        <h1 className="text-3xl font-bold">Meu plano</h1>
        <p className="text-muted">
          {proprio
            ? `${treinos.length} treinos em sequência. O app sugere o próximo na tela Hoje.`
            : "Você está no plano padrão do app. Cole o treino que seu personal passou para usar o seu."}
        </p>
      </header>

      {salvo && (
        <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent" role="status">
          Plano salvo. A sequência recomeça pelo treino A.
        </p>
      )}

      {modo === "colar" ? (
        <section className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5">
          <h2 className="font-semibold">Colar o treino do personal</h2>
          <p className="text-sm text-muted">
            Copie a ficha do WhatsApp, PDF ou app do personal e cole aqui. O app separa os treinos,
            encontra os exercícios e você confere tudo antes de salvar.
          </p>
          <Rotulo texto="Treino do personal">
            <textarea
              className={`${campo} min-h-60 py-2.5`}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder={EXEMPLO}
              maxLength={6000}
            />
          </Rotulo>
          {erro && (
            <p className="text-sm text-danger" role="alert">
              {erro}
            </p>
          )}
          <button
            type="button"
            onClick={lerTexto}
            disabled={lendo || texto.trim().length < 10}
            className={botaoPrincipal}
          >
            {lendo ? "Lendo o treino..." : "Montar meu plano"}
          </button>
          <button type="button" onClick={() => setModo("ver")} className="min-h-11 text-sm text-muted">
            Cancelar
          </button>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <button type="button" onClick={() => setModo("colar")} className={botaoPrincipal}>
            Colar treino do personal
          </button>
          <button type="button" onClick={editarAtual} className={botaoSecundario}>
            {proprio ? "Editar à mão" : "Montar à mão a partir do padrão"}
          </button>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-muted">
          {proprio ? "Seus treinos" : "Plano padrão (A, B e C)"}
        </h2>
        {treinos.map((w) => (
          <details key={w.id} className="group rounded-2xl border border-border bg-surface">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 font-bold text-accent">
                {w.id}
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{w.nome}</span>
                <span className="block text-sm text-muted">
                  {w.itens.length} exercícios · ~{w.duracaoMin} min
                </span>
              </span>
              <span className="text-muted transition group-open:rotate-90" aria-hidden>
                ›
              </span>
            </summary>
            <ol className="flex flex-col gap-1.5 px-4 pb-4 text-sm">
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
          </details>
        ))}
      </section>

      {proprio && (
        <button type="button" onClick={voltarAoPadrao} className="min-h-11 text-sm text-muted">
          Voltar ao plano padrão do app
        </button>
      )}
      <p className="-mt-3 text-center text-xs text-muted">
        Até {MAX_TREINOS} treinos ({LETRAS[0]} a {LETRAS.at(-1)}). Com login, o plano vai para a sua conta.
      </p>
    </div>
  );
}
