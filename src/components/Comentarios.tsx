"use client";

import { useState } from "react";
import { campo, erroEmPortugues } from "@/components/Formulario";
import type { Comentario } from "@/lib/conta/personal";

const formato = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

/** Conversa sobre um treino feito, entre aluno e personal. */
export function Comentarios({
  comentarios,
  meuId,
  nomeDe,
  onEnviar,
}: {
  comentarios: Comentario[];
  meuId: string;
  /** Nome para mostrar de quem não sou eu. */
  nomeDe: (autorId: string) => string;
  onEnviar: (texto: string) => Promise<void>;
}) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setErro("");
    setEnviando(true);
    try {
      await onEnviar(texto);
      setTexto("");
    } catch (err) {
      setErro(erroEmPortugues(err instanceof Error ? err.message : String(err)));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      {comentarios.map((c) => (
        <div
          key={c.id}
          className={`rounded-xl px-3 py-2 text-sm ${c.autorId === meuId ? "ml-6 bg-accent/10" : "mr-6 bg-surface-2"}`}
        >
          <p className="text-xs text-muted">
            {c.autorId === meuId ? "Você" : nomeDe(c.autorId)} · {formato.format(new Date(c.criadoEm))}
          </p>
          <p className="whitespace-pre-line">{c.texto}</p>
        </div>
      ))}
      <form onSubmit={enviar} className="flex gap-2">
        <input
          className={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escrever um comentário"
          aria-label="Comentário"
          maxLength={1000}
        />
        <button
          type="submit"
          disabled={enviando || !texto.trim()}
          className="min-h-11 shrink-0 rounded-xl bg-accent px-4 font-semibold text-accent-ink disabled:opacity-40"
        >
          Enviar
        </button>
      </form>
      {erro && (
        <p className="text-sm text-danger" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
