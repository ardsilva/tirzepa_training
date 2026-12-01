# Tirzepa Training

PWA de treino de musculação para homens de 30+ anos que usam ou usaram Mounjaro (tirzepatida) e já treinaram alguma vez. Objetivo do usuário: perder gordura sem perder massa magra, treinando sozinho na academia (sem personal). O app é aberto principalmente no Safari do iPhone e instalado na tela de início.

O plano completo do produto está em `docs/plano.md`.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 (tokens de cor em `src/app/globals.css`, via `@theme inline`)
- PWA: `src/app/manifest.ts` + `public/sw.js` (registrado só em produção por `src/components/RegisterSW.tsx`)
- Deploy: Vercel, a partir da branch `main`
- Supabase (projeto `tirzepa-training`, ref `rwxsmzwkcnodlbmnhxqg`, São Paulo): login com e-mail e senha e sincronização do histórico. Migrações em `supabase/migrations/`

## Comandos

```bash
npm run dev     # http://localhost:3000
npm run build   # precisa passar antes de qualquer PR
npm run lint
npx tsc --noEmit
```

## Estrutura

```
src/
  app/
    page.tsx                 Hoje: próximo treino da sequência (redireciona p/ onboarding)
    boas-vindas/             Onboarding: aviso médico (plano fixo 3x, treinos do personal)
    treinos/                 Lista de treinos
    treinos/[id]/            Sessão: Começar/Encerrar, séries, carga, cronômetro de descanso
    historico/               Treinos encerrados (data, duração, reps/kg por série, relógio, anotação)
    desempenho/              Evolução: resumo 30 dias, carga por exercício, enviar ao personal
    exercicios/[id]/         Animação, dicas, erro comum, alternativa
    guia/ e guia/[slug]/     Artigos curtos
    famosos/ e famosos/[slug]/  Treinos de famosos adaptados (sessão em /treinos/[id])
    cardio/                  Opções de cardio em zona 2
    assistente/              Chatbot que monta treino e tira dúvidas (só exercícios do app)
    api/assistente/          Rota que chama o LLM (Groq, plano grátis) e valida a resposta
    treinos/personalizado/   Sessão dos treinos montados pelo assistente (?id=ia-...)
    conta/ e conta/nova-senha/  Login (entrar, criar conta, esqueci a senha), perfil e sincronização
    plano/                   Meu plano: colar o treino do personal (IA) ou montar à mão
    api/plano/               Rota que lê o texto do personal e devolve os treinos (Groq)
    personal/ e personal/aluno/  Personal: aceitar convite, alunos, treinos, plano e comentários
  components/                BottomNav, RestTimer, ExerciseAnimation, Disclaimer, RegisterSW, SyncConta
  data/                      Conteúdo: exercises.ts, workouts.ts, famosos.ts, cardio.ts, guide.ts, atividades.ts, types.ts
  lib/
    storage.ts               Estado no localStorage (hook useAppState)
    format.ts                Formatação de reps, descanso, timer
    assistente/              Prompt, catálogo para a IA e validação da resposta
    recuperacao.ts           Sugestão do dia (descanso por grupo muscular)
    conta/                   Cliente Supabase e sincronização do histórico e do plano com a conta
    plano.ts                 Plano do usuário: treinosDoPlano, sequenciaDe, treinoPorId, tituloDoTreino
supabase/migrations/         SQL das tabelas e RLS (aplicar no projeto pelo painel ou MCP)
docs/plano.md                Plano do produto
```

## Regras do produto (não quebrar)

- **Aviso médico obrigatório.** O texto fica em `AVISO_MEDICO` (`src/data/guide.ts`) e aparece no onboarding (com checkbox), no guia e no fim de cada artigo. Nunca remover.
- **Sem prescrição.** O app não indica dose de remédio, dieta, calorias nem gramas de proteína para o usuário. Pode citar referências gerais sempre dizendo para validar com nutricionista ou médico.
- **Plano: os treinos do personal, 3x por semana** (A Bi-sets, B Tradicional, C Bi-sets + tiros), em `src/data/workouts.ts`. Séries, reps e descansos seguem o personal, não as faixas abaixo. Itens com o mesmo `biset` são feitos em sequência sem pausa; `descansoTrocaSeg` é o descanso na troca de exercício. Não há mais D nem 4x (`plano: 4` salvo segue A, B, C). Fase de adaptação desligada (`SEMANAS_ADAPTACAO = 0`).
- **Registro por série:** a sessão guarda reps e kg de cada série (`SessaoAtiva.series`, chave de `chavesDosItens`, que vira `id#2` quando o exercício se repete, como o tiro na esteira). `semCarga` esconde o kg; `cardio` pede km/h e fica fora do assistente. Dados do relógio (`relogio`: kcal, FC média, FC máx) são digitados à mão. Nos treinos com bi-set, `SessaoAtiva.tiros` liga/desliga um tiro de 1 min entre os bi-sets (`ajustarTiros` em `workouts.ts`); o tiro salva só `kmh` e o pace (min/km) é calculado. "Enviar pelo WhatsApp" usa `wa.me/?text=` (`linkWhatsApp` em `desempenho.ts`). Cálculos de desempenho em `src/lib/desempenho.ts`.
- **Sequência, não dias fixos.** Se o usuário falta, o próximo treino continua sendo o que ele não fez (`proximoIndex` em `storage.ts`). Na tela Hoje ele pode escolher qualquer treino (ex.: começar pelo C no meio da semana); a sequência sugerida continua a partir do treino feito.
- **Começar/Encerrar.** O treino tem início e fim. Ao encerrar, salva em `historico` (`TreinoFeito`) data, duração, séries feitas por exercício, carga e anotação. O treino em andamento fica em `tirzepa-training:sessao:<id>` para sobreviver a reload. Registros antigos podem não ter os campos novos (são opcionais).
- **Sugestão do dia** (`src/lib/recuperacao.ts`): dias de calendário, não horas. Esforço pesado pede 2 dias de descanso para os grupos que trabalhou, moderado 1 dia, leve não conta. Treino do plano conta como pesado (pelos `principais`); treino de famoso ou do assistente conta pelos grupos dos exercícios feitos. Atividades avulsas (`src/data/atividades.ts`, em `atividades` no estado) não avançam a sequência nem mexem em `proximoIndex`. Regra: já treinou hoje, ou três dias seguidos de esforço, vira descanso; senão, o primeiro treino da sequência (a partir do próximo) cujos `principais` estão descansados; se nenhum, descanso.
- **Treinos de famosos** (`src/data/famosos.ts`): só rotinas públicas com fonte, adaptadas às faixas abaixo e usando exercícios que já existem. Não entram na sequência do plano (`concluirTreino` não avança `proximoIndex`). Nunca sugerir que o famoso endossa o app.
- **Cardio** (`src/data/cardio.ts`): zona 2 pelo teste da fala, sem HIIT; no dia de musculação, depois do treino.
- **Fase de adaptação:** desligada desde os treinos do personal (era semanas 1 e 2 com 2 séries; `SEMANAS_ADAPTACAO`, `SERIES_ADAPTACAO`).
- **Prescrição de treino para déficit calórico** (assistente e famosos): compostos 6-12 reps com 2-3 min de descanso; isolados 10-15 reps com 60-90 s; parar a 1-2 reps da falha. Mudanças nessas faixas devem seguir `docs/plano.md`.
- **Animações em vez de vídeos:** cada exercício mostra dois quadros (início e fim) alternando como um GIF, em `public/animacoes/<id>/0.jpg` e `1.jpg`. Fonte: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (Unlicense, domínio público); o campo `animacao.origem` guarda a pasta de lá. Exercício parado (prancha) usa `estatica: true`. Não usar GIFs do ExerciseDB, Solinca, Technogym ou similares: são protegidos por direito autoral. Ao adicionar exercício, baixar os quadros, reduzir para 600 px e conferir visualmente se batem com o exercício.
- **Assistente (chatbot):** usa só exercícios do catálogo; a resposta do modelo sempre passa por `validarResposta` (`src/lib/assistente/validar.ts`), que descarta id inexistente e força as faixas pelo campo `tipo` (composto/isolado). Dicas e erro comum vêm do `exercises.ts`, nunca do modelo. Sinais de alerta (dor no peito, falta de ar, tontura) têm resposta fixa, sem chamar o LLM. Provedor: Groq (compatível com OpenAI), `GROQ_API_KEY` na Vercel; `ASSISTENTE_MODELO` (padrão `openai/gpt-oss-120b`) e `ASSISTENTE_API_URL` trocam modelo/provedor. Treinos do assistente ficam em `treinosPersonalizados` e não avançam `proximoIndex`. O limite por IP (10 por hora) fica em `src/lib/assistente/limite.ts`, em memória; a API de Firewall da Vercel respondeu 404 para este projeto.
- **Idioma:** toda a interface e o conteúdo em português do Brasil. Nomes de variáveis do domínio também em português (`series`, `descansoSeg`, `feitas`), código de infraestrutura em inglês.

## Convenções de código

- Componentes de servidor por padrão; `"use client"` só onde há estado, `localStorage` ou eventos.
- Rotas dinâmicas usam `generateStaticParams` (tudo é estático) e `params` como `Promise` (Next 15).
- Conteúdo novo (exercício, treino, artigo) entra em `src/data/`, nunca hardcoded na página.
- Ao adicionar exercício: preencher `dicas` (3), `erroComum` e, se fizer sentido, `alternativaId`.
- Mobile first: largura máxima `max-w-lg`, alvos de toque com pelo menos 44 px, respeitar `env(safe-area-inset-*)`.
- Acesso ao `localStorage` sempre dentro de `try/catch` (o modo privado do Safari pode bloquear).
- Cores só pelos tokens (`bg-surface`, `text-muted`, `text-accent`...), sem hex solto nos componentes.

## Fluxo de trabalho

- Branch por mudança, PR para `main`. O Alexandre faz os comandos de git e o deploy na Vercel manualmente.
- Antes de abrir PR: `npm run lint && npx tsc --noEmit && npm run build`.
- Testar no iPhone: abrir a URL de preview da Vercel no Safari > Compartilhar > Adicionar à Tela de Início.

## Login e sincronização (Fase 1 do multiusuário)

- Plano completo em `/mnt/project-files/planos/login-multiusuario.md` (fases 2 a 4: plano editável, personal, medidas).
- Login é opcional: sem conta (ou sem as variáveis), o app funciona só com o `localStorage`.
- O aparelho continua sendo a fonte do dia a dia. `SyncConta` (no layout) chama `sincronizar()` ao abrir, ao voltar a internet e depois de cada `update`: apaga na conta o que está em `removidos`, faz upsert de todo o histórico local (`client_id` = `chaveTreino`) e traz o que só está na conta.
- A sincronização só liga depois que o usuário toca em "Enviar meu histórico" na tela Conta (aparelho compartilhado não sobe histórico de outra pessoa).
- RLS: cada usuário só vê e altera as próprias linhas; `eh_personal` não pode ser alterado pela API.

## Plano do usuário (Fase 2 do multiusuário)

- `state.meuPlano` (`MeuPlano` em `src/lib/plano.ts`) guarda os treinos que o usuário cadastrou; sem ele (ou com lista vazia), vale o plano padrão de `workouts.ts`. Sempre usar `treinosDoPlano`/`sequenciaDe`/`treinoPorId`/`tituloDoTreino`, nunca `workouts` direto nas telas.
- Ids dos treinos do plano: letras A a H (`LETRAS`); `/treinos/[id]` gera A-H e escolhe o treino no cliente (`SessaoPorId`).
- Colar o texto do personal: `/api/plano` + `validarPlano` (`src/lib/assistente/plano.ts`). Aqui os números do personal são mantidos (só limites absurdos), ao contrário do assistente. O usuário sempre confere no editor antes de salvar.
- Exercício fora do catálogo: `exerciseId = "livre:<nome>"` (`exercicioOuLivre`, `nomeDoExercicio` em `exercises.ts`); aparece sem animação nem link.
- `TreinoFeito.nome` agora é sempre salvo com o título ("A · Superiores"), porque o plano pode mudar. Mostrar com `nomeDoTreino`.
- Supabase: tabela `planos` (um por aluno, `treinos` jsonb). Na sincronização vale o `atualizado_em` mais recente.

## Personal (Fase 3 do multiusuário)

- O aluno gera um código (RPC `criar_convite`, 6 letras, 7 dias) em Conta e manda pelo WhatsApp com o link `/personal?codigo=`. O personal logado aceita (`aceitar_convite`), vira `eh_personal` e o vínculo fica `ativo`. Um personal ativo por aluno; aluno ou personal podem desfazer.
- `eh_personal_de(aluno)` (security definer) libera ao personal: ler `treinos_feitos`, `atividades_feitas`, `profiles` (nome) e `planos`; criar/alterar `planos`; ler e criar `comentarios`. Ele nunca apaga dados do aluno.
- Comentários ficam por treino (`aluno_id` + `treino_client_id`, FK para `treinos_feitos`); o aluno vê e responde no Histórico (só com login e sincronização ligada).
- Plano editado pelo personal chega ao aparelho do aluno na sincronização (vale o `atualizado_em` mais recente).
- Código em `src/lib/conta/personal.ts`; SQL em `supabase/migrations/20261201020000_fase3_personal.sql`.

## Fase 2 (planejada, versão antiga)

- Supabase Auth com link mágico por e-mail.
- Tabelas: `medidas` (peso, cintura, braço, coxa, peito por data), `treinos_feitos`, `cargas`.
- Supabase Storage privado para fotos (frente, lado, costas) com RLS por `user_id`.
- Migrar o que hoje está em `localStorage` (`AppState` em `src/lib/storage.ts`) para o banco, mantendo o modo offline.
- Variáveis em `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Nunca commitar chaves.
