import type { WorkoutItem } from "@/data/types";

export function formatReps(item: WorkoutItem): string {
  const faixa =
    item.repsMin === item.repsMax
      ? `${item.repsMin}`
      : `${item.repsMin}-${item.repsMax}`;
  if (item.isometrico) return `${faixa} s`;
  return item.porLado ? `${faixa} cada lado` : faixa;
}

export function formatDescanso(seg: number): string {
  if (seg < 60) return `${seg} s`;
  const min = Math.floor(seg / 60);
  const resto = seg % 60;
  return resto ? `${min}min${resto}` : `${min} min`;
}

export function formatTimer(seg: number): string {
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Duração de um treino: "48 min", "1h05". */
export function formatDuracao(seg: number): string {
  const min = Math.round(seg / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return `${h}h${(min % 60).toString().padStart(2, "0")}`;
}

/** Cronômetro do treino em andamento: "12:34" ou "1:02:03". */
export function formatCronometro(seg: number): string {
  const h = Math.floor(seg / 3600);
  const resto = formatTimer(seg % 3600);
  return h ? `${h}:${resto.padStart(5, "0")}` : resto;
}

/** Número no formato brasileiro, sem zeros sobrando: 22.5 → "22,5". */
export function formatKg(v: number): string {
  return v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/** Lê o que o usuário digitou ("22,5", "22.5", "20 kg"); undefined se vazio ou inválido. */
export function lerNumero(texto: string): number | undefined {
  const limpo = texto.replace(",", ".").replace(/[^\d.]/g, "");
  if (!limpo) return undefined;
  const v = Number.parseFloat(limpo);
  return Number.isFinite(v) && v >= 0 ? v : undefined;
}

/** Pace (min/km) a partir da velocidade: 12 km/h → "5:00". */
export function formatPace(kmh: number): string {
  if (!(kmh > 0)) return "–";
  const seg = Math.round(3600 / kmh);
  return `${Math.floor(seg / 60)}:${(seg % 60).toString().padStart(2, "0")}`;
}

/** Lê um pace digitado ("5:13", "5.13", "5") e devolve a velocidade em km/h. */
export function lerPace(texto: string): number | undefined {
  const t = texto.trim();
  const m = t.match(/^(\d{1,2})(?:[:.,'](\d{1,2}))?$/);
  if (!m) return undefined;
  const seg = Number(m[1]) * 60 + Number(m[2] ?? 0);
  if (seg <= 0) return undefined;
  return Math.round((3600 / seg) * 10) / 10;
}
