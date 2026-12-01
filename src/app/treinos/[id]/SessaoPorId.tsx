"use client";

import Link from "next/link";
import { treinoPorId } from "@/lib/plano";
import { useAppState } from "@/lib/storage";
import { WorkoutSession } from "./WorkoutSession";

// Os treinos A, B, C... podem ser do plano do usuário (só no aparelho/conta),
// então a sessão escolhe o treino no cliente (plano do usuário, padrão ou famoso).
export function SessaoPorId({ id }: { id: string }) {
  const { state, carregado } = useAppState();
  if (!carregado) return null;
  const workout = treinoPorId(state, id);
  if (!workout) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Treino não encontrado</h1>
        <p className="text-muted">Seu plano não tem o treino {id}.</p>
        <Link href="/treinos" className="text-accent">
          Ver meus treinos →
        </Link>
      </div>
    );
  }
  return <WorkoutSession workout={workout} />;
}
