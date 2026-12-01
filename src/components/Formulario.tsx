// Peças de formulário (Conta, Meu plano).

export const campo =
  "min-h-11 w-full rounded-xl border border-border bg-surface-2 px-3 text-base text-foreground placeholder:text-muted";

export const botaoPrincipal =
  "min-h-11 rounded-2xl bg-accent py-3.5 text-center text-lg font-bold text-accent-ink disabled:opacity-40";

export const botaoSecundario =
  "min-h-11 rounded-2xl border border-border py-3 text-center font-semibold disabled:opacity-40";

export function Rotulo({ texto, children }: { texto: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted">{texto}</span>
      {children}
    </label>
  );
}

/** Mensagens de erro do Supabase Auth em português. */
export function erroEmPortugues(mensagem: string): string {
  const m = mensagem.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  if (m.includes("already registered")) return "Já existe uma conta com esse e-mail. Tente entrar.";
  if (m.includes("password should be")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("not authorized") || m.includes("error sending"))
    return "Não conseguimos enviar o e-mail para esse endereço agora. Avise o Alexandre.";
  if (m.includes("rate limit")) return "Muitas tentativas. Espere alguns minutos e tente de novo.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Sem conexão. Tente de novo quando tiver internet.";
  if (m.includes("código inválido")) return "Código inválido ou vencido. Peça um novo ao aluno.";
  if (m.includes("este código é seu")) return "Esse código é seu: mande para o seu personal.";
  if (m.includes("login necessário") || m.includes("faça login")) return "Entre na sua conta primeiro.";
  if (m.includes("same password")) return "A nova senha precisa ser diferente da atual.";
  return "Não deu certo. Tente de novo em instantes.";
}
