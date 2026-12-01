-- Fase 3: o personal acompanha o aluno.
-- O aluno gera um código de convite (válido por 7 dias) e manda ao personal.
-- O personal, logado, aceita o código: o vínculo fica ativo e ele passa a ler
-- o histórico do aluno, editar o plano e comentar os treinos. Um personal ativo
-- por aluno; aceitar um código novo substitui o anterior.

create table public.vinculos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references auth.users (id) on delete cascade,
  personal_id uuid references auth.users (id) on delete cascade,
  codigo text unique,
  status text not null default 'pendente' check (status in ('pendente', 'ativo')),
  criado_em timestamptz not null default now(),
  aceito_em timestamptz
);
create index vinculos_personal on public.vinculos (personal_id) where status = 'ativo';
create unique index vinculos_um_ativo_por_aluno on public.vinculos (aluno_id) where status = 'ativo';
create unique index vinculos_um_pendente_por_aluno on public.vinculos (aluno_id) where status = 'pendente';

alter table public.vinculos enable row level security;

-- Leitura: o aluno vê os próprios; o personal vê os vínculos ativos com ele.
create policy "vinculos: aluno lê" on public.vinculos
  for select to authenticated using ((select auth.uid()) = aluno_id);
create policy "vinculos: personal lê" on public.vinculos
  for select to authenticated using ((select auth.uid()) = personal_id and status = 'ativo');
-- Desfazer: aluno ou personal podem apagar o vínculo.
create policy "vinculos: aluno ou personal apaga" on public.vinculos
  for delete to authenticated using ((select auth.uid()) in (aluno_id, personal_id));
-- Criar e aceitar só pelas funções abaixo.

create function public.eh_personal_de(aluno uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.vinculos v
    where v.aluno_id = aluno and v.personal_id = (select auth.uid()) and v.status = 'ativo'
  );
$$;
revoke execute on function public.eh_personal_de(uuid) from public, anon;
grant execute on function public.eh_personal_de(uuid) to authenticated;

-- Aluno: gera (ou troca) o código de convite. Devolve o código.
create function public.criar_convite()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  letras text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  novo text;
  i int;
begin
  if eu is null then raise exception 'login necessário'; end if;
  delete from public.vinculos where aluno_id = eu and status = 'pendente';
  loop
    novo := '';
    for i in 1..6 loop
      novo := novo || substr(letras, 1 + floor(random() * length(letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.vinculos where codigo = novo);
  end loop;
  insert into public.vinculos (aluno_id, codigo) values (eu, novo);
  return novo;
end;
$$;
revoke execute on function public.criar_convite() from public, anon;
grant execute on function public.criar_convite() to authenticated;

-- Personal: aceita o código. Devolve o nome do aluno.
create function public.aceitar_convite(p_codigo text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  v public.vinculos;
  nome_aluno text;
begin
  if eu is null then raise exception 'login necessário'; end if;
  select * into v from public.vinculos
    where codigo = upper(trim(p_codigo)) and status = 'pendente'
      and criado_em > now() - interval '7 days';
  if v.id is null then raise exception 'código inválido ou vencido'; end if;
  if v.aluno_id = eu then raise exception 'este código é seu: mande para o seu personal'; end if;
  delete from public.vinculos where aluno_id = v.aluno_id and status = 'ativo';
  update public.vinculos
    set personal_id = eu, status = 'ativo', codigo = null, aceito_em = now()
    where id = v.id;
  update public.profiles set eh_personal = true where id = eu;
  select nome into nome_aluno from public.profiles where id = v.aluno_id;
  return coalesce(nullif(nome_aluno, ''), 'Aluno');
end;
$$;
revoke execute on function public.aceitar_convite(text) from public, anon;
grant execute on function public.aceitar_convite(text) to authenticated;

-- Perfis: o personal vê o nome dos alunos; o aluno vê o nome do personal.
create policy "perfil: personal lê aluno" on public.profiles
  for select to authenticated using (public.eh_personal_de(id));
create policy "perfil: aluno lê personal" on public.profiles
  for select to authenticated using (
    exists (
      select 1 from public.vinculos v
      where v.personal_id = profiles.id and v.aluno_id = (select auth.uid()) and v.status = 'ativo'
    )
  );

-- Histórico: o personal só lê.
create policy "treinos: personal lê" on public.treinos_feitos
  for select to authenticated using (public.eh_personal_de(aluno_id));
create policy "atividades: personal lê" on public.atividades_feitas
  for select to authenticated using (public.eh_personal_de(aluno_id));

-- Plano: o personal lê, cria e altera (não apaga).
create policy "planos: personal lê" on public.planos
  for select to authenticated using (public.eh_personal_de(aluno_id));
create policy "planos: personal cria" on public.planos
  for insert to authenticated with check (public.eh_personal_de(aluno_id));
create policy "planos: personal altera" on public.planos
  for update to authenticated using (public.eh_personal_de(aluno_id)) with check (public.eh_personal_de(aluno_id));

-- Comentários num treino feito (do personal ou do próprio aluno).
create table public.comentarios (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null,
  treino_client_id text not null,
  autor_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 1000),
  criado_em timestamptz not null default now(),
  foreign key (aluno_id, treino_client_id)
    references public.treinos_feitos (aluno_id, client_id) on delete cascade
);
create index comentarios_treino on public.comentarios (aluno_id, treino_client_id);

alter table public.comentarios enable row level security;

create policy "comentarios: aluno ou personal lê" on public.comentarios
  for select to authenticated using (
    (select auth.uid()) = aluno_id or public.eh_personal_de(aluno_id)
  );
create policy "comentarios: aluno ou personal cria" on public.comentarios
  for insert to authenticated with check (
    (select auth.uid()) = autor_id
    and ((select auth.uid()) = aluno_id or public.eh_personal_de(aluno_id))
  );
create policy "comentarios: autor apaga" on public.comentarios
  for delete to authenticated using ((select auth.uid()) = autor_id);
