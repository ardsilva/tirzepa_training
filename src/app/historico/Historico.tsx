"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAtividade } from "@/data/atividades";
import { nomeDoExercicio } from "@/data/exercises";
import {
  detalhesDoTreino,
  formatSeries,
  linkWhatsApp,
  nomeDoTreino,
  textoDoTreino,
  volumeDoTreino,
} from "@/lib/desempenho";
import { formatKg, lerNumero } from "@/lib/format";
import { Comentarios } from "@/components/Comentarios";
import { type Comentario, comentar, comentariosDoAluno } from "@/lib/conta/personal";
import { sincronizacaoLigada } from "@/lib/conta/sync";
import { useUsuario } from "@/lib/conta/useUsuario";
import {
  atualizarRelogio,
  chaveTreino,
  type AtividadeFeita,
  type DadosRelogio,
  removerAtividade,
  removerDoHistorico,
  type TreinoFeito,
  useAppState,
} from "@/lib/storage";

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const formatoHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

type Item =
  | { tipo: "treino"; data: string; treino: TreinoFeito }
  | { tipo: "atividade"; data: string; atividade: AtividadeFeita };

export function Historico() {
  const { state, update, carregado } = useAppState();
  // Vindo do "Encerrar e salvar": mostra o treino recém-salvo com o botão do WhatsApp.
  const [acabouDeSalvar, setAcabouDeSalvar] = useState(false);
  // Com login e sincronização ligada, mostra a conversa com o personal em cada treino.
  const { usuario } = useUsuario();
  const [comentarios, setComentarios] = useState<Comentario[] | null>(null);

  useEffect(() => {
    if (!usuario || !sincronizacaoLigada(usuario.id)) return;
    comentariosDoAluno(usuario.id)
      .then(setComentarios)
      .catch(() => {});
  }, [usuario]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("salvo") !== "1") return;
    setAcabouDeSalvar(true);
    window.history.replaceState(null, "", "/historico");
  }, []);

  if (!carregado) return null;
  const ultimoSalvo = acabouDeSalvar ? state.historico.at(-1) : undefined;

  const atividades = state.atividades ?? [];
  const itens: Item[] = [
    ...state.historico.map((t): Item => ({ tipo: "treino", data: t.data, treino: t })),
    ...atividades.map((a): Item => ({ tipo: "atividade", data: a.data, atividade: a })),
  ].sort((a, b) => (Date.parse(b.data) || 0) - (Date.parse(a.data) || 0));

  const nTreinos = state.historico.length;
  const nAtividades = atividades.length;
  const partes = [
    nTreinos && `${nTreinos} ${nTreinos === 1 ? "treino" : "treinos"}`,
    nAtividades && `${nAtividades} ${nAtividades === 1 ? "atividade" : "atividades"}`,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-3xl font-bold">Histórico</h1>
        <p className="text-muted">
          {partes.length
            ? `${partes.join(" e ")} ${nTreinos + nAtividades === 1 ? "salvo" : "salvos"} neste aparelho`
            : "Os treinos que você encerrar aparecem aqui."}
        </p>
      </header>

      {ultimoSalvo && (
        <section className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4">
          <p className="font-semibold text-accent">Treino salvo!</p>
          <p className="text-sm">{detalhesDoTreino(ultimoSalvo) || "Confira os detalhes abaixo."}</p>
          <a
            href={linkWhatsApp(textoDoTreino(ultimoSalvo))}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl bg-accent py-3 text-center font-bold text-accent-ink"
          >
            Enviar pelo WhatsApp
          </a>
        </section>
      )}

      {itens.length === 0 && (
        <Link
          href="/"
          className="rounded-2xl bg-accent py-4 text-center text-lg font-bold text-accent-ink"
        >
          Ir para o treino de hoje
        </Link>
      )}

      <ol className="flex flex-col gap-3">
        {itens.map((item) =>
          item.tipo === "treino" ? (
            <li key={`treino-${item.data}`}>
              <Registro
                treino={item.treino}
                conversa={
                  usuario && comentarios
                    ? {
                        meuId: usuario.id,
                        comentarios: comentarios.filter((c) => c.treinoClientId === chaveTreino(item.treino)),
                        onEnviar: async (txt) => {
                          const novo = await comentar(usuario.id, chaveTreino(item.treino), txt);
                          setComentarios((cs) => [...(cs ?? []), novo]);
                        },
                      }
                    : undefined
                }
                onRelogio={(r) => update((s) => atualizarRelogio(s, item.data, r))}
                onApagar={() => {
                  if (window.confirm("Apagar este treino do histórico?")) {
                    update((s) => removerDoHistorico(s, item.data));
                  }
                }}
              />
            </li>
          ) : (
            <li key={`atividade-${item.data}-${item.atividade.atividadeId}`}>
              <RegistroAtividade
                atividade={item.atividade}
                onApagar={() => {
                  if (window.confirm("Apagar esta atividade do histórico?")) {
                    update((s) => removerAtividade(s, item.data));
                  }
                }}
              />
            </li>
          ),
        )}
      </ol>
    </div>
  );
}

function RegistroAtividade({
  atividade,
  onApagar,
}: {
  atividade: AtividadeFeita;
  onApagar: () => void;
}) {
  const atividadeCatalogo = getAtividade(atividade.atividadeId);
  const dia = new Date(atividade.data);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-col gap-0.5">
        <p className="text-xs text-muted">{maiuscula(formatoData.format(dia))}</p>
        <p className="font-semibold">{atividadeCatalogo?.nome ?? atividade.atividadeId}</p>
        <p className="text-sm text-muted">Atividade fora do plano</p>
      </div>
      <button type="button" onClick={onApagar} className="min-h-11 self-start text-sm text-danger">
        Apagar do histórico
      </button>
    </div>
  );
}

type Conversa = {
  meuId: string;
  comentarios: Comentario[];
  onEnviar: (texto: string) => Promise<void>;
};

function Registro({
  treino,
  conversa,
  onApagar,
  onRelogio,
}: {
  treino: TreinoFeito;
  conversa?: Conversa;
  onApagar: () => void;
  onRelogio: (r: DadosRelogio) => void;
}) {
  const fim = new Date(treino.data);
  const inicio = treino.inicio ? new Date(treino.inicio) : null;
  const exercicios = treino.exercicios ?? [];
  const feitas = exercicios.reduce((acc, e) => acc + e.seriesFeitas, 0);
  const previstas = exercicios.reduce((acc, e) => acc + e.seriesPrevistas, 0);
  const detalhes = detalhesDoTreino(treino);
  const volume = volumeDoTreino(treino);

  return (
    <details className="group rounded-2xl border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs text-muted">{maiuscula(formatoData.format(fim))}</p>
          <p className="font-semibold">
            {nomeDoTreino(treino)}
          </p>
          <p className="text-sm text-muted">
            {inicio && `${formatoHora.format(inicio)} às ${formatoHora.format(fim)} · `}
            {detalhes}
            {previstas > 0 && ` · ${feitas}/${previstas} séries`}
          </p>
          {conversa && conversa.comentarios.some((c) => c.autorId !== conversa.meuId) && (
            <p className="text-sm font-semibold text-accent">Comentário do personal</p>
          )}
        </div>
        <span aria-hidden className="mt-1 text-muted transition-transform group-open:rotate-90">
          ›
        </span>
      </summary>

      <div className="flex flex-col gap-3 border-t border-border px-4 py-3">
        {exercicios.length > 0 ? (
          <ul className="flex flex-col gap-2 text-sm">
            {exercicios.map((e, n) => (
              <li key={`${e.exerciseId}-${n}`} className="flex flex-col">
                <span className={e.seriesFeitas === 0 ? "text-muted line-through" : ""}>
                  {nomeDoExercicio(e.exerciseId)}
                </span>
                {e.seriesFeitas > 0 && (
                  <span className="text-muted tabular-nums">{formatSeries(e)}</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Registro antigo, sem detalhes por exercício.</p>
        )}
        {volume > 0 && (
          <p className="text-sm text-muted">Volume: {formatKg(Math.round(volume))} kg levantados</p>
        )}
        {treino.nota && (
          <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm">{treino.nota}</p>
        )}
        <EditarRelogio relogio={treino.relogio} onSalvar={onRelogio} />
        {conversa && (
          <Comentarios
            comentarios={conversa.comentarios}
            meuId={conversa.meuId}
            nomeDe={() => "Personal"}
            onEnviar={conversa.onEnviar}
          />
        )}
        <a
          href={linkWhatsApp(textoDoTreino(treino))}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center self-start text-sm font-semibold text-accent"
        >
          Enviar pelo WhatsApp
        </a>
        <button type="button" onClick={onApagar} className="min-h-11 self-start text-sm text-danger">
          Apagar do histórico
        </button>
      </div>
    </details>
  );
}

function EditarRelogio({
  relogio,
  onSalvar,
}: {
  relogio?: DadosRelogio;
  onSalvar: (r: DadosRelogio) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [kcal, setKcal] = useState(relogio?.kcal?.toString() ?? "");
  const [fcMedia, setFcMedia] = useState(relogio?.fcMedia?.toString() ?? "");
  const [fcMax, setFcMax] = useState(relogio?.fcMax?.toString() ?? "");

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="min-h-11 self-start text-sm font-semibold text-accent"
      >
        {relogio ? "Editar dados do relógio" : "Adicionar dados do relógio"}
      </button>
    );
  }

  const campos = [
    { rotulo: "kcal ativas", valor: kcal, set: setKcal },
    { rotulo: "FC média", valor: fcMedia, set: setFcMedia },
    { rotulo: "FC máx", valor: fcMax, set: setFcMax },
  ];

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3">
      <div className="grid grid-cols-3 gap-2">
        {campos.map((c) => (
          <label key={c.rotulo} className="flex flex-col gap-1 text-xs text-muted">
            {c.rotulo}
            <input
              type="text"
              inputMode="numeric"
              placeholder="–"
              value={c.valor}
              onChange={(e) => c.set(e.target.value)}
              className="h-11 rounded-lg bg-background px-2 text-right text-base text-foreground"
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          onSalvar({ kcal: lerNumero(kcal), fcMedia: lerNumero(fcMedia), fcMax: lerNumero(fcMax) });
          setAberto(false);
        }}
        className="min-h-11 rounded-xl bg-accent text-sm font-bold text-accent-ink"
      >
        Salvar
      </button>
    </div>
  );
}
