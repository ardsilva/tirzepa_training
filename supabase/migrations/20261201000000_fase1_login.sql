-- Fase 1: perfil do usuário, treinos feitos e atividades avulsas.
-- Cada aluno só lê e escreve as próprias linhas (RLS).
-- Personal, vínculos e planos entram nas próximas fases.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  -- Uso de Mounjaro é opcional (null = não informado).
  usa_mounjaro boolean,
  eh_personal boolean not null default false,
  criado_em timestamptz not null default now()
);

create table public.treinos_feitos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Chave gerada no aparelho (workoutId|fim), para o reenvio offline não duplicar.
  client_id text not null,
  workout_id text not null,
  nome text,
  inicio timestamptz,
  fim timestamptz not null,
  duracao_seg integer,
  exercicios jsonb,
  nota text,
  relogio jsonb,
  criado_em timestamptz not null default now(),
  unique (aluno_id, client_id)
);
create index treinos_feitos_aluno_fim on public.treinos_feitos (aluno_id, fim desc);

create table public.atividades_feitas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  atividade_id text not null,
  data timestamptz not null,
  criado_em timestamptz not null default now(),
  unique (aluno_id, data)
);

alter table public.profiles enable row level security;
alter table public.treinos_feitos enable row level security;
alter table public.atividades_feitas enable row level security;

create policy "perfil: dono lê" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "perfil: dono altera" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "treinos: dono lê" on public.treinos_feitos
  for select to authenticated using ((select auth.uid()) = aluno_id);
create policy "treinos: dono cria" on public.treinos_feitos
  for insert to authenticated with check ((select auth.uid()) = aluno_id);
create policy "treinos: dono altera" on public.treinos_feitos
  for update to authenticated using ((select auth.uid()) = aluno_id) with check ((select auth.uid()) = aluno_id);
create policy "treinos: dono apaga" on public.treinos_feitos
  for delete to authenticated using ((select auth.uid()) = aluno_id);

create policy "atividades: dono lê" on public.atividades_feitas
  for select to authenticated using ((select auth.uid()) = aluno_id);
create policy "atividades: dono cria" on public.atividades_feitas
  for insert to authenticated with check ((select auth.uid()) = aluno_id);
create policy "atividades: dono altera" on public.atividades_feitas
  for update to authenticated using ((select auth.uid()) = aluno_id) with check ((select auth.uid()) = aluno_id);
create policy "atividades: dono apaga" on public.atividades_feitas
  for delete to authenticated using ((select auth.uid()) = aluno_id);

-- eh_personal não pode ser ligado pelo próprio usuário pela API.
revoke update on public.profiles from authenticated;
grant update (nome, usa_mounjaro) on public.profiles to authenticated;

-- Cria o perfil no cadastro, com o nome enviado em options.data.nome.
create function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', ''));
  return new;
end;
$$;
revoke execute on function public.criar_perfil() from public, anon, authenticated;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();
