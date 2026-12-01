import { NextResponse } from "next/server";
import { excedeuLimite, ipDe, LIMITE_POR_HORA } from "@/lib/assistente/limite";
import { LIMITE_TEXTO_PLANO, promptDoPlano, validarPlano } from "@/lib/assistente/plano";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Mesmo provedor do assistente (Groq, compatível com OpenAI).
const API_URL = process.env.ASSISTENTE_API_URL ?? "https://api.groq.com/openai/v1/chat/completions";
const MODELO = process.env.ASSISTENTE_MODELO ?? "openai/gpt-oss-120b";
const SISTEMA = promptDoPlano();

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

export async function POST(req: Request) {
  const chave = process.env.GROQ_API_KEY ?? process.env.ASSISTENTE_API_KEY;
  if (!chave) return erro("A leitura automática ainda não foi configurada. Monte o plano à mão.", 503);

  if (excedeuLimite(ipDe(req))) {
    return erro(`Limite de ${LIMITE_POR_HORA} pedidos por hora atingido. Tente mais tarde ou monte à mão.`, 429);
  }

  let textoPlano = "";
  try {
    const corpo = await req.json();
    textoPlano = typeof corpo?.texto === "string" ? corpo.texto.trim() : "";
  } catch {}
  if (textoPlano.length < 10 || textoPlano.length > LIMITE_TEXTO_PLANO) {
    return erro(`Cole o treino do personal (até ${LIMITE_TEXTO_PLANO} caracteres).`, 400);
  }

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` },
      body: JSON.stringify({
        model: MODELO,
        messages: [
          { role: "system", content: SISTEMA },
          { role: "user", content: textoPlano },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 4000,
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(40_000),
    });
  } catch {
    return erro("Demorou demais para ler o treino. Tente de novo.", 504);
  }

  if (res.status === 429) return erro("A leitura gratuita atingiu o limite por agora. Tente mais tarde ou monte à mão.", 429);
  if (!res.ok) {
    console.error("plano: provedor respondeu", res.status);
    return erro("A leitura automática está indisponível agora. Monte o plano à mão.", 502);
  }

  try {
    const dados = await res.json();
    const conteudo: string = dados?.choices?.[0]?.message?.content ?? "";
    const treinos = validarPlano(JSON.parse(conteudo));
    if (!treinos.length) return erro("Não encontrei exercícios nesse texto. Confira se colou o treino inteiro.", 422);
    return NextResponse.json({ treinos });
  } catch {
    return erro("Não consegui ler esse treino. Tente de novo ou monte à mão.", 502);
  }
}
