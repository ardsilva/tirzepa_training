"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { botaoPrincipal, campo, erroEmPortugues, Rotulo } from "@/components/Formulario";
import { aceitarConvite, type Aluno, meusAlunos } from "@/lib/conta/personal";
import { useUsuario } from "@/lib/conta/useUsuario";

export function PainelDoPersonal() {
  const { usuario, carregado } = useUsuario();
  const codigoDoLink = useSearchParams().get("codigo") ?? "";
  const [codigo, setCodigo] = useState(codigoDoLink.toUpperCase());
  const [alunos, setAlunos] = useState<Aluno[] | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const carregar = useCallback(() => {
    meusAlunos()
      .then(setAlunos)
      .catch((e) => setErro(erroEmPortugues(e instanceof Error ? e.message : String(e))));
  }, []);
  useEffect(() => {
    if (usuario) carregar();
  }, [usuario, carregar]);

  async function aceitar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setAviso("");
    setOcupado(true);
    try {
      const nome = await aceitarConvite(codigo);
      setAviso(`Pronto: agora você acompanha ${nome}.`);
      setCodigo("");
      carregar();
    } catch (err) {
      setErro(erroEmPortugues(err instanceof Error ? err.message : String(err)));
    } finally {
      setOcupado(false);
    }
  }

  if (!carregado) return null;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link href="/conta" className="text-sm text-muted">
          ← Conta
        </Link>
        <h1 className="text-3xl font-bold">Meus alunos</h1>
        <p className="text-muted">
          Veja os treinos dos seus alunos, ajuste o plano deles e comente. Cada aluno convida você com um código.
        </p>
      </header>

      {!usuario ? (
        <section className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-5">
          <p>Para acompanhar alunos, entre ou crie sua conta primeiro.</p>
          <Link href="/conta" className={botaoPrincipal}>
            Entrar ou criar conta
          </Link>
          {codigoDoLink && (
            <p className="text-sm text-muted">
              Depois, volte pelo link que o aluno mandou ou digite o código {codigoDoLink.toUpperCase()} aqui.
            </p>
          )}
        </section>
      ) : (
        <>
          <form onSubmit={aceitar} className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-5">
            <Rotulo texto="Código de convite do aluno">
              <input
                className={`${campo} text-center font-mono text-2xl tracking-[0.3em] uppercase`}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
                autoCapitalize="characters"
                autoComplete="off"
                placeholder="ABC123"
              />
            </Rotulo>
            {erro && (
              <p className="text-sm text-danger" role="alert">
                {erro}
              </p>
            )}
            {aviso && (
              <p className="text-sm text-accent" role="status">
                {aviso}
              </p>
            )}
            <button type="submit" disabled={ocupado || codigo.length !== 6} className={botaoPrincipal}>
              {ocupado ? "Aceitando..." : "Aceitar convite"}
            </button>
          </form>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-muted">Alunos</h2>
            {alunos === null ? (
              <p className="text-sm text-muted">Carregando...</p>
            ) : alunos.length === 0 ? (
              <p className="text-sm text-muted">Nenhum aluno ainda. Peça para o aluno gerar o código em Conta.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {alunos.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/personal/aluno?id=${a.id}`}
                      className="flex min-h-11 items-center justify-between rounded-2xl border border-border bg-surface p-4"
                    >
                      <span>
                        <span className="block font-semibold">{a.nome}</span>
                        {a.desde && (
                          <span className="block text-sm text-muted">
                            desde {new Date(a.desde).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                      </span>
                      <span className="text-accent" aria-hidden>
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
