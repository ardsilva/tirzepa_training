"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Disclaimer } from "@/components/Disclaimer";
import { useAppState } from "@/lib/storage";

export default function BoasVindas() {
  const router = useRouter();
  const { update } = useAppState();
  const [aceitou, setAceitou] = useState(false);

  function comecar() {
    update((s) => ({ ...s, aceitouAviso: true, plano: 3 }));
    router.replace("/");
  }

  return (
    <div className="flex flex-col gap-6 py-4">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">
          Tirzepa Training
        </p>
        <h1 className="text-3xl font-bold leading-tight">
          Perca gordura. Mantenha o músculo.
        </h1>
        <p className="text-muted">
          Treinos de academia para quem quer perder gordura sem perder massa
          magra, usando ou não Mounjaro. Animação de cada exercício, cargas de
          cada série e um resumo do desempenho para mandar ao personal.
        </p>
      </header>

      <section className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-4">
        <h2 className="font-semibold">Seu plano</h2>
        <p className="text-sm text-muted">
          Comece pelo plano padrão (A, B e C, três vezes por semana) ou cole o
          treino que seu personal passou em Treinos, Meu plano. Os treinos são
          feitos em sequência, com um dia de descanso entre eles.
        </p>
      </section>

      <Disclaimer />

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={aceitou}
          onChange={(e) => setAceitou(e.target.checked)}
          className="mt-0.5 size-5 accent-[var(--accent)]"
        />
        Li e entendi o aviso.
      </label>

      <button
        type="button"
        disabled={!aceitou}
        onClick={comecar}
        className="rounded-2xl bg-accent py-4 text-lg font-bold text-accent-ink disabled:opacity-40"
      >
        Começar
      </button>
    </div>
  );
}
