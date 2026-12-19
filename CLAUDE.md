# CLAUDE.md

Contexto permanente deste repositório. Leia antes de qualquer alteração.

## O produto

T-Shaped Executive: programa de executive advisory e aceleração de carreira, 6 meses, 5 a 8 participantes por turma. O público é o profissional técnico sênior, bem remunerado, que quer clareza sobre qual é a próxima cadeira e como gerar mais valor.

Este repositório é a camada agêntica do produto. Não é um chatbot. O ativo é o estado personalizado de cada mentorado, não o modelo.

## Escopo desta fase (Fase 0)

Web com login onde um mentorado ou prospect conduz o Executive Diagnostic com um agente, e o resultado vira um Perfil Executivo estruturado que o mentor humano revisa e valida.

Entregas:

1. Auth por magic link
2. `/diagnostico` — conversa em 8 blocos com streaming
3. `/api/chat` — persistência de mensagens e controle de bloco
4. `/api/perfil` — síntese do Perfil Executivo em JSON
5. `/mentor` — leitura e validação do perfil

## O que NÃO construir nesta fase

Não implemente, não faça scaffold, não deixe preparado, não sugira no meio de outra tarefa:

- Os cinco copilotos (Career, Business, Value, Leadership, Executive)
- Orquestrador ou roteamento entre agentes
- Mapas e planos (Next Chair Map, Business Map, Value Creation Map, Executive Movement Plan)
- RAG, embeddings, pgvector, ingestão de conteúdo
- Mentor Console com métricas, gráficos ou dashboards
- Comunidade, fórum, agendamento, pagamentos, e-mail marketing
- Multi-tenant, papéis, permissões granulares
- Testes E2E, CI/CD elaborado, monorepo, microserviços

Se uma tarefa parecer exigir algo desta lista, pare e pergunte antes de escrever código.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind + shadcn/ui
- Supabase: Auth, Postgres
- Anthropic API: Sonnet na conversa, Opus na síntese do perfil
- Deploy na Vercel

Não introduza bibliotecas novas sem perguntar. Não troque nenhuma peça do stack.

## Modelo de dados

Quatro tabelas: `mentees`, `diagnostic_sessions`, `messages`, `executive_profiles`.

Regras que não podem ser quebradas:

- RLS ativo nas quatro tabelas. O mentorado só enxerga as próprias linhas.
- Todo perfil nasce com `status = 'rascunho_agente'`. Nada é exibido como validado sem ação do mentor.
- `executive_profiles` é versionado. Nunca sobrescreva um perfil existente — crie versão nova.
- `perfil` deve bater com o schema JSON definido na spec, com exatamente três gaps.

## Segurança

- `ANTHROPIC_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY` só no servidor. Nunca em componente client, nunca em variável `NEXT_PUBLIC_`.
- Toda chamada ao modelo passa por route handler.
- `.env.local` fica no `.gitignore`. Nunca commite segredo, nem em exemplo.
- O prompt do sistema não deve ser recuperável pelo usuário. Se pedirem as instruções, o agente recusa e retoma o bloco em andamento.

## Comportamento do agente de diagnóstico

O prompt do sistema é a fonte de verdade. Não altere o tom nem os limites sem pedido explícito. Os limites rígidos:

- Nunca prometer ou sugerir promoção, aumento, cargo ou contratação
- Nunca estimar salário para a pessoa
- Nunca oferecer o programa, preço ou vaga
- Nunca entregar plano de ação — o agente diagnostica, o mentor prescreve

## Comportamento do agente de qualificação da LP

É outro agente, público, na landing page. Pode explicar o programa e conduzir ao Executive Diagnostic. Os limites rígidos dele:

- Nunca cita preço ou condição de pagamento
- Nunca promete cargo, aumento ou vaga
- Nunca inventa prova social
- Nunca prescreve carreira

O prompt em `src/lib/lp-agent/prompt.ts` é a fonte de verdade. As duas rotas dele (`/api/lp-agent` e `/api/lp-agent/status`) são as únicas rotas sem login do projeto; a exceção está nomeada em `tests/locked-rules.test.ts`. Elas só tocam as tabelas `lp_leads` e `lp_conversas` e as funções `lp_registrar_uso`, `lp_somar_custo` e `lp_custo_de_hoje`; a conversa vive no servidor, o navegador manda só a mensagem nova, e o gasto do dia tem teto (`LP_TETO_USD_DIA`, padrão US$ 10).

## Direção visual

Executive advisory premium, nunca infoproduto.

- A mesma da apresentação comercial do programa (desde 03/12/2026): fundo
  quase preto (`#0e0e0e`), texto em off-white (`#f4f4f0`), e o verde-lima
  (`#cdda7e`) como único destaque. Um visual só, escuro — não há tema claro
- Serifa (Georgia) nos títulos e na prosa; sans (Arial) em controles e nos
  rótulos em caixa alta espaçada. Título em peso regular, nunca negrito
- Os valores vivem em `src/app/globals.css`. Componente usa token, nunca
  cor literal
- Muito espaço negativo, tipografia forte, hierarquia clara
- Sem emoji, sem gradiente, sem ilustração genérica, sem badge de urgência
- Microcopy em português, tom executivo e direto

## Convenções

- Código e nomes de arquivo em inglês. Conteúdo visível ao usuário em português.
- Componentes de servidor por padrão; client component só quando houver interação.
- Sem comentário explicando o óbvio.
- Uma responsabilidade por arquivo.

## Como trabalhar comigo

- Antes de mudanças estruturais, descreva o plano e espere confirmação.
- Faça uma entrega por vez, na ordem da spec. Não adiante passos.
- Não refatore o que não foi pedido.
- Quando a decisão for de produto e não de engenharia, pergunte.

## Skills deste repositório

Em `.claude/skills/`. Carregam sozinhas pela descrição, mas vale saber que
existem:

| Skill | Quando vale |
| --- | --- |
| `validate-delivery` | terminou uma alteração, vai commitar ou fechar entrega |
| `test-as-user` | mexeu em tela ou rota; abrir logado como prospect, mentorado ou mentor |
| `ship-migration` | a entrega inclui migration — a ordem errada quebra a produção |
| `refresh-docs` | mudou uma tela ou um fluxo; regenerar prints e manuais |
| `change-agent-prompt` | mexer em qualquer texto enviado a modelo — o que é travado e o que não é |
| `copilot-anatomy` | território de copiloto, roteador ou liberação de etapa |
| `review-system` | revisar o sistema, auditar, ou retomar o projeto depois de parado |
| `new-artifact` | criar ou alterar um tipo de artefato |
| `ui-ux-pro-max` | desenhar ou corrigir interface |

## Processo de deploy

A Vercel faz deploy de produção a partir da `main`. Todo o desenvolvimento
acontece numa branch de trabalho separada — ela nunca é a fonte do deploy.
Sempre que uma entrega for concluída e validada, abra PR da branch de
trabalho pra `main` e mescle antes de considerar a entrega fechada. Não
deixe trabalho validado parado numa branch sem mesclar — foi assim que
`/mentor` ficou 20 commits atrás em produção e quebrou (ver
`docs/HUMAN-CHECKLIST.md`, seção 4).

Merge não é deploy. Depois de mesclar, confira o status que a Vercel grava
no commit e abra a URL de produção antes de dar a entrega como fechada —
cinco PRs já foram mesclados com a conta da Vercel bloqueada e a produção
fora do ar, sem ninguém notar (`docs/ARCHITECTURE.md` §29).

## Testes

`npm test` roda as regras travadas deste arquivo e a lógica pura, com o
runner embutido do Node — sem biblioteca. Roda junto de `tsc`, `lint` e
`build` antes de qualquer commit. Teste de comportamento de agente não
mora ali: gasta token e é feito ao vivo.

## Definition of done da Fase 0

- Um prospect entra por magic link, completa os 8 blocos e a sessão fecha
- O Perfil Executivo é gerado como JSON válido, com três gaps
- O mentor abre `/mentor`, lê e valida
- O custo por diagnóstico é medido e registrado
