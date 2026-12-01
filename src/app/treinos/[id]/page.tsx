import { treinosFamosos } from "@/data/workouts";
import { LETRAS } from "@/lib/plano";
import { SessaoPorId } from "./SessaoPorId";

export function generateStaticParams() {
  // A-H cobrem o plano padrão e qualquer plano cadastrado pelo usuário.
  return [...LETRAS, ...treinosFamosos.map((w) => w.id)].map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const famoso = treinosFamosos.find((w) => w.id === id);
  return { title: famoso ? `Treino ${famoso.nome}` : `Treino ${id}` };
}

export default async function TreinoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SessaoPorId id={id} />;
}
