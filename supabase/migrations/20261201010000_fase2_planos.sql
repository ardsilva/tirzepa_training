-- Fase 2: plano de treino de cada aluno (os treinos A, B, C... que ele cadastrou).
-- Um plano por aluno; `treinos` segue o tipo Workout[] do app.
-- Lista vazia = o aluno voltou ao plano padrão.
-- Na Fase 3 o personal vinculado também poderá ler e editar.

create table public.planos (
  aluno_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  treinos jsonb not null default '[]'::jsonb,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid() references auth.users (id) on delete set null,
  constraint treinos_e_lista check (jsonb_typeof(treinos) = 'array'),
  constraint treinos_ate_8 check (jsonb_array_length(treinos) <= 8)
);

alter table public.planos enable row level security;

create policy "planos: dono lê" on public.planos
  for select to authenticated using ((select auth.uid()) = aluno_id);
create policy "planos: dono cria" on public.planos
  for insert to authenticated with check ((select auth.uid()) = aluno_id);
create policy "planos: dono altera" on public.planos
  for update to authenticated using ((select auth.uid()) = aluno_id) with check ((select auth.uid()) = aluno_id);
create policy "planos: dono apaga" on public.planos
  for delete to authenticated using ((select auth.uid()) = aluno_id);
