"use client";

import { useCallback, useEffect, useState } from "react";
import { botaoPrincipal, botaoSecundario, erroEmPortugues } from "@/components/Formulario";
import { criarConvite, desfazerVinculo, meuVinculo, type MeuVinculo } from "@/lib/conta/personal";

/** Aluno convida o personal (código pelo WhatsApp), vê quem é e pode desfazer. */
export function MeuPersonal() {
  const [vinculo, setVinculo] = useState<MeuVinculo | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    meuVinculo()
      .then(setVinculo)
      .catch((e) => setErro(erroEmPortugues(e instanceof Error ? e.message : String(e))));
  }, []);
  useEffect(carregar, [carregar]);

  async function acao(fn: () => Promise<unknown>) {
    setErro("");
    setOcupado(true);
    try {
      await fn();
      carregar();
    } catch (e) {
      setErro(erroEmPortugues(e instanceof Error ? e.message : String(e)));
    } finally {
      setOcupado(false);
    }
  }

  const link = (codigo: string) => `${window.location.origin}/personal?codigo=${codigo}`;
  const whatsapp = (codigo: string) =>
    `https://wa.me/?text=${encodeURIComponent(
      `Quero que você acompanhe meus treinos no Tirzepa Training. Crie sua conta e use o código ${codigo}: ${link(codigo)}`,
    )}`;

  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-5">
      <h2 className="font-semibold">Meu personal</h2>
      {erro && (
        <p className="text-sm text-danger" role="alert">
          {erro}
        </p>
      )}
      {!vinculo ? null : vinculo.tipo === "ativo" ? (
        <>
          <p className="text-sm text-muted">
            <span className="font-semibold text-foreground">{vinculo.personalNome}</span> acompanha seus
            treinos: vê o histórico, pode ajustar seu plano e comentar.
          </p>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              if (window.confirm(`Desfazer o vínculo com ${vinculo.personalNome}?`)) {
                acao(() => desfazerVinculo(vinculo.id));
              }
            }}
            className="min-h-11 text-sm text-muted"
          >
            Desfazer vínculo
          </button>
        </>
      ) : vinculo.tipo === "pendente" ? (
        <>
          <p className="text-sm text-muted">
            Mande este código para o seu personal. Ele cria a conta no app e digita o código. Vale por 7 dias.
          </p>
          <p className="rounded-2xl bg-surface-2 py-3 text-center font-mono text-3xl font-bold tracking-[0.3em] text-accent">
            {vinculo.codigo}
          </p>
          <a href={whatsapp(vinculo.codigo)} target="_blank" rel="noreferrer" className={botaoPrincipal}>
            Enviar pelo WhatsApp
          </a>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => acao(() => desfazerVinculo(vinculo.id))}
            className="min-h-11 text-sm text-muted"
          >
            Cancelar convite
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">
            Convide seu personal para ver seus treinos, ajustar seu plano e comentar. Ele só vê o que você
            registra no app, e você pode desfazer quando quiser.
          </p>
          <button type="button" disabled={ocupado} onClick={() => acao(criarConvite)} className={botaoSecundario}>
            {ocupado ? "Gerando..." : "Gerar código de convite"}
          </button>
        </>
      )}
    </section>
  );
}
