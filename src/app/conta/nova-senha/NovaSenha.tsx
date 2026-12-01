"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/conta/supabase";
import { botaoPrincipal, campo, erroEmPortugues, Rotulo } from "@/components/Formulario";

// Aberta pelo link do e-mail "esqueci a senha": o Supabase cria a sessão a
// partir do link, e aqui o usuário escolhe a nova senha.
export function NovaSenha() {
  const sb = supabase();
  const [pronto, setPronto] = useState(false);
  const [temSessao, setTemSessao] = useState(false);
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState(false);

  useEffect(() => {
    if (!sb) {
      setPronto(true);
      return;
    }
    const { data } = sb.auth.onAuthStateChange((_evento, sessao) => {
      if (sessao) setTemSessao(true);
    });
    sb.auth.getSession().then(({ data: d }) => {
      setTemSessao(Boolean(d.session));
      setPronto(true);
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!sb) return;
    setErro("");
    setEnviando(true);
    const { error } = await sb.auth.updateUser({ password: senha });
    setEnviando(false);
    if (error) setErro(erroEmPortugues(error.message));
    else setFeito(true);
  }

  if (!pronto) return null;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">Nova senha</h1>
      </header>
      {feito ? (
        <div className="flex flex-col gap-4">
          <p className="rounded-xl bg-accent/10 px-3 py-2 text-accent" role="status">Senha trocada.</p>
          <Link href="/conta" className={botaoPrincipal}>Ir para a conta</Link>
        </div>
      ) : !temSessao ? (
        <div className="flex flex-col gap-4">
          <p className="text-muted">
            Este link expirou ou já foi usado. Peça um novo em Conta, &quot;Esqueci a senha&quot;.
          </p>
          <Link href="/conta" className={botaoPrincipal}>Ir para a conta</Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5">
          <Rotulo texto="Nova senha (mínimo 6 caracteres)">
            <input
              className={campo}
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </Rotulo>
          {erro && <p className="text-sm text-danger" role="alert">{erro}</p>}
          <button type="submit" disabled={enviando} className={botaoPrincipal}>
            {enviando ? "Salvando..." : "Salvar nova senha"}
          </button>
        </form>
      )}
    </div>
  );
}
