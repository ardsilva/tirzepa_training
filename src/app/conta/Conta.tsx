"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/conta/supabase";
import {
  ligarSincronizacao,
  sincronizacaoLigada,
  sincronizar,
} from "@/lib/conta/sync";
import { useAppState } from "@/lib/storage";
import Link from "next/link";
import { botaoPrincipal, botaoSecundario, campo, erroEmPortugues, Rotulo } from "@/components/Formulario";
import { MeuPersonal } from "./MeuPersonal";

type Modo = "entrar" | "criar" | "esqueci";

export function Conta() {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [carregado, setCarregado] = useState(false);
  const sb = supabase();

  useEffect(() => {
    if (!sb) {
      setCarregado(true);
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setUsuario(data.session?.user ?? null);
      setCarregado(true);
    });
    const { data } = sb.auth.onAuthStateChange((_evento, sessao) => {
      setUsuario(sessao?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  if (!carregado) return null;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">Conta</h1>
        <p className="text-muted">
          {usuario
            ? "Seus treinos ficam guardados na conta e aparecem em qualquer aparelho."
            : "Entre para guardar seus treinos na nuvem. Sem conta, tudo continua salvo só neste aparelho."}
        </p>
      </header>
      {!sb ? (
        <p className="rounded-2xl border border-border bg-surface p-4 text-sm text-muted">
          O login ainda não está configurado nesta versão do app.
        </p>
      ) : usuario ? (
        <Logado usuario={usuario} />
      ) : (
        <Deslogado />
      )}
    </div>
  );
}

function Deslogado() {
  const sb = supabase()!;
  const [modo, setModo] = useState<Modo>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setAviso("");
    setEnviando(true);
    try {
      const destino = (caminho: string) => `${window.location.origin}${caminho}`;
      if (modo === "entrar") {
        const { error } = await sb.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      } else if (modo === "criar") {
        const { data, error } = await sb.auth.signUp({
          email,
          password: senha,
          options: { data: { nome: nome.trim() }, emailRedirectTo: destino("/conta") },
        });
        if (error) throw error;
        // Sem sessão: o Supabase pede confirmação por e-mail.
        if (!data.session) {
          setAviso(`Enviamos um link para ${email}. Abra o e-mail, confirme e depois entre aqui.`);
          setModo("entrar");
          setSenha("");
        }
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, {
          redirectTo: destino("/conta/nova-senha"),
        });
        if (error) throw error;
        setAviso(`Se existir uma conta com ${email}, você vai receber um link para criar uma nova senha.`);
      }
    } catch (err) {
      setErro(erroEmPortugues(err instanceof Error ? err.message : String(err)));
    } finally {
      setEnviando(false);
    }
  }

  const titulos: Record<Modo, string> = {
    entrar: "Entrar",
    criar: "Criar conta",
    esqueci: "Enviar link",
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5">
      {modo !== "esqueci" && (
        <div className="grid grid-cols-2 gap-2" role="tablist">
          {(["entrar", "criar"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={modo === m}
              onClick={() => {
                setModo(m);
                setErro("");
              }}
              className={`min-h-11 rounded-xl font-semibold ${
                modo === m ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"
              }`}
            >
              {m === "entrar" ? "Entrar" : "Criar conta"}
            </button>
          ))}
        </div>
      )}
      {modo === "esqueci" && (
        <p className="text-sm text-muted">
          Digite seu e-mail. Mandamos um link para você criar uma nova senha.
        </p>
      )}

      {modo === "criar" && (
        <Rotulo texto="Seu nome">
          <input
            className={campo}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="given-name"
            required
          />
        </Rotulo>
      )}
      <Rotulo texto="E-mail">
        <input
          className={campo}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          value={email}
          onChange={(e) => setEmail(e.target.value.trim())}
          required
        />
      </Rotulo>
      {modo !== "esqueci" && (
        <Rotulo texto={modo === "criar" ? "Senha (mínimo 6 caracteres)" : "Senha"}>
          <input
            className={campo}
            type="password"
            autoComplete={modo === "criar" ? "new-password" : "current-password"}
            minLength={6}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </Rotulo>
      )}

      {erro && <p className="text-sm text-danger" role="alert">{erro}</p>}
      {aviso && <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent" role="status">{aviso}</p>}

      <button type="submit" disabled={enviando} className={botaoPrincipal}>
        {enviando ? "Aguarde..." : titulos[modo]}
      </button>

      <button
        type="button"
        onClick={() => {
          setModo(modo === "esqueci" ? "entrar" : "esqueci");
          setErro("");
          setAviso("");
        }}
        className="min-h-11 text-sm text-muted"
      >
        {modo === "esqueci" ? "← Voltar para entrar" : "Esqueci a senha"}
      </button>
    </form>
  );
}

type Perfil = { nome: string; usa_mounjaro: boolean | null };

function Logado({ usuario }: { usuario: User }) {
  const sb = supabase()!;
  const { state, carregado } = useAppState();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [perfilSalvo, setPerfilSalvo] = useState(false);
  const [ligada, setLigada] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [resultado, setResultado] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    setLigada(sincronizacaoLigada(usuario.id));
    sb.from("profiles")
      .select("nome, usa_mounjaro")
      .eq("id", usuario.id)
      .maybeSingle()
      .then(({ data }) => setPerfil(data ?? { nome: "", usa_mounjaro: null }));
  }, [sb, usuario.id]);

  async function sincronizarAgora() {
    setErro("");
    setResultado("");
    setSincronizando(true);
    try {
      ligarSincronizacao(usuario.id, true);
      setLigada(true);
      const r = await sincronizar();
      setResultado(
        r.recebidos
          ? `Pronto. ${r.recebidos} ${r.recebidos === 1 ? "registro veio" : "registros vieram"} da conta para este aparelho.`
          : "Pronto. Tudo deste aparelho está na sua conta.",
      );
    } catch (err) {
      setErro(erroEmPortugues(err instanceof Error ? err.message : String(err)));
    } finally {
      setSincronizando(false);
    }
  }

  async function salvarPerfil(e: React.FormEvent) {
    e.preventDefault();
    if (!perfil) return;
    setSalvandoPerfil(true);
    setPerfilSalvo(false);
    const { error } = await sb
      .from("profiles")
      .update({ nome: perfil.nome.trim(), usa_mounjaro: perfil.usa_mounjaro })
      .eq("id", usuario.id);
    setSalvandoPerfil(false);
    if (error) setErro(erroEmPortugues(error.message));
    else setPerfilSalvo(true);
  }

  async function sair() {
    await sb.auth.signOut();
  }

  const nLocal = carregado ? state.historico.length + (state.atividades?.length ?? 0) : 0;

  return (
    <>
      <section className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-5">
        <h2 className="font-semibold">Seus treinos na conta</h2>
        {ligada ? (
          <p className="text-sm text-muted">
            Sincronização ligada. Cada treino encerrado vai para a conta assim que houver
            internet; sem sinal na academia, ele fica guardado aqui e é enviado depois.
          </p>
        ) : (
          <p className="text-sm text-muted">
            {nLocal
              ? `Este aparelho tem ${nLocal} ${nLocal === 1 ? "registro" : "registros"} no histórico. Envie para a sua conta para não perder nada se trocar de celular.`
              : "Ligue a sincronização para guardar os próximos treinos na conta e trazer os que já estão nela."}
          </p>
        )}
        {erro && <p className="text-sm text-danger" role="alert">{erro}</p>}
        {resultado && <p className="text-sm text-accent" role="status">{resultado}</p>}
        <button type="button" onClick={sincronizarAgora} disabled={sincronizando} className={ligada ? botaoSecundario : botaoPrincipal}>
          {sincronizando
            ? "Sincronizando..."
            : ligada
              ? "Sincronizar agora"
              : nLocal
                ? "Enviar meu histórico para a conta"
                : "Ligar sincronização"}
        </button>
      </section>

      {ligada && <MeuPersonal />}
      {!ligada && (
        <p className="-mt-3 text-sm text-muted">
          Depois de enviar o histórico, você pode convidar seu personal para acompanhar.
        </p>
      )}

      <Link
        href="/personal"
        className="flex min-h-11 items-center justify-between rounded-2xl border border-border bg-surface p-4"
      >
        <span>
          <span className="block font-semibold">Sou personal</span>
          <span className="block text-sm text-muted">Aceitar convite e acompanhar meus alunos</span>
        </span>
        <span className="text-accent" aria-hidden>
          →
        </span>
      </Link>

      <form onSubmit={salvarPerfil} className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5">
        <h2 className="font-semibold">Perfil</h2>
        <p className="text-sm text-muted">{usuario.email}</p>
        {perfil && (
          <>
            <Rotulo texto="Nome">
              <input
                className={campo}
                value={perfil.nome}
                onChange={(e) => setPerfil({ ...perfil, nome: e.target.value })}
                autoComplete="given-name"
              />
            </Rotulo>
            <Rotulo texto="Usa ou já usou Mounjaro (tirzepatida)?">
              <select
                className={campo}
                value={perfil.usa_mounjaro === null ? "" : perfil.usa_mounjaro ? "sim" : "nao"}
                onChange={(e) =>
                  setPerfil({
                    ...perfil,
                    usa_mounjaro: e.target.value === "" ? null : e.target.value === "sim",
                  })
                }
              >
                <option value="">Prefiro não dizer</option>
                <option value="sim">Sim</option>
                <option value="nao">Não</option>
              </select>
            </Rotulo>
            {perfilSalvo && <p className="text-sm text-accent" role="status">Perfil salvo.</p>}
            <button type="submit" disabled={salvandoPerfil} className={botaoSecundario}>
              {salvandoPerfil ? "Salvando..." : "Salvar perfil"}
            </button>
          </>
        )}
      </form>

      <button type="button" onClick={sair} className="min-h-11 text-sm text-muted">
        Sair da conta
      </button>
      <p className="-mt-4 text-center text-xs text-muted">
        Ao sair, o histórico continua neste aparelho.
      </p>
    </>
  );
}
