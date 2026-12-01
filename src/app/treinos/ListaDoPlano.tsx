"use client";

import Link from "next/link";
import { temPlanoProprio, treinosDoPlano } from "@/lib/plano";
import { useAppState } from "@/lib/storage";

export function ListaDoPlano() {
  const { state, carregado } = useAppState();
  if (!carregado) return null;
  const treinos = treinosDoPlano(state);
  const proprio = temPlanoProprio(state);
  const letras = treinos.map((w) => w.id).join(", ").replace(/, ([^,]*)$/, " e $1");

  return (
    <>
      <p className="text-muted">
        {proprio
          ? `Seu plano: ${treinos.length} treinos feitos em sequência (${letras}).`
          : "Plano padrão do app: A, B e C em sequência."}{" "}
        Nos bi-sets, faça uma série de cada exercício seguida, sem pausa, e só então descanse.
      </p>
      <Link
        href="/plano"
        className="flex min-h-11 items-center justify-between rounded-2xl border border-accent/40 bg-accent/5 p-4"
      >
        <span>
          <span className="block font-semibold">{proprio ? "Editar meu plano" : "Usar o treino do meu personal"}</span>
          <span className="block text-sm text-muted">
            {proprio ? "Mudar exercícios, séries e descansos" : "Cole o texto que o personal mandou e o app monta o A, B, C"}
          </span>
        </span>
        <span className="text-accent" aria-hidden>
          →
        </span>
      </Link>
      <ul className="flex flex-col gap-3">
        {treinos.map((w) => (
          <li key={w.id}>
            <Link
              href={`/treinos/${w.id}`}
              className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-xl font-bold text-accent">
                {w.id}
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">{w.nome}</span>
                <span className="text-sm text-muted">
                  {w.foco ? `${w.foco} · ` : ""}
                  {w.itens.length} exercícios · ~{w.duracaoMin} min
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
