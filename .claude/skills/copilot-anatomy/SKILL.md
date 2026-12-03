---
name: copilot-anatomy
description: "Mapa das camadas de um copiloto do T-Shaped Executive (Career, Business, Value, Leadership, Executive) e de como o roteamento entre eles funciona. Use quando a tarefa envolver o território de um copiloto, o roteador, a liberação de etapas da jornada, o filtro de RAG por pilar, ou entender por que um copiloto respondeu no lugar de outro. Para alterar o texto de um prompt, a skill é change-agent-prompt. Carrega os sete arquivos que definem um copiloto e o que é regra travada da spec."
---

# Anatomia de um copiloto

Os cinco copilotos da spec existem e estão completos: `career`,
`business`, `value`, `leadership`, `executive`. Um sexto seria mudança de
produto — pergunte antes de escrever código.

## As seis camadas

| # | Arquivo | O que define |
|---|---|---|
| 0 | `src/lib/agents/base-prompt.ts` | `buildBasePrompt` — tom, limites rígidos e regra de não revelar instruções, **compartilhado com o Diagnostic Agent** |
| 1 | `src/lib/agents/copilot-prompt.ts` | o prompt do território → `X_SYSTEM_PROMPT`, composto sobre a base |
| 2 | `src/lib/agents/router-prompt.ts` | Linha de território no `ROUTER_SYSTEM_PROMPT`, `AgentKey`, `AGENT_PILAR` |
| 3 | `src/lib/agents/journey.ts` | `AGENT_ETAPAS` — em que etapa o território abre |
| 1b | `src/lib/agents/skills.ts` | `AGENT_SKILLS` — os métodos do programa que o copiloto aplica (`SPEC-AGENTS.md` §15) |
| 4 | `src/lib/agents/chat-request.ts` | `COPILOT_PROMPTS` e `buildCopilotRequest` — junta prompt + skills e monta a chamada na ordem que o cache reaproveita |
| 5 | `src/lib/agents/agent-labels.ts` | `AGENT_LABELS` — assinatura na UI |
| 6 | `src/lib/agents/artifact-schemas.ts` | `ARTIFACT_AGENT` — que artefatos ele gera |

`COPILOT_PROMPTS` e `AGENT_SKILLS` são `Record` totais, de propósito: um
`AgentKey` novo quebra o type em vez de cair num fallback silencioso.
(Até 03/12 o mapa se chamava `SYSTEM_PROMPTS` e morava na rota.)

**Só `agent-labels.ts` é seguro em client component** — é o único da
lista sem prompt. `skills.ts` e `chat-request.ts` são texto de prompt como
os outros. Os outros nunca podem ser importados do cliente; o
prompt do sistema não pode ser recuperável pelo usuário.

**Mexer em `base-prompt.ts` atinge os seis agentes de conversa**, não só
um copiloto: o Diagnostic Agent compõe sobre a mesma base. Era duplicada
em dois arquivos até 31/10 e divergia em silêncio; se precisar alterar,
leia a skill `change-agent-prompt` antes.

## Como o roteamento decide

**O roteador classifica por ETAPA, não por copiloto.** Essa é a regra que
mantém tudo consistente: a liberação é por etapa, e `executive` cobre
duas (INFLUENCE e MOVE). Rotear por copiloto fazia o mês 5 abrir o mês 6
junto. O copiloto sai da etapa por `etapaAgent()`.

1. `ensureJourneyState` **antes** do roteador — ele precisa da etapa atual
   como destino de falha.
2. `routeMessage` (Haiku, `router.ts`) classifica contra as seis últimas
   trocas e devolve `{etapa, confianca, intencao_clara}`. Qualquer falha
   (parse, enum inválido, API fora) cai na **etapa atual**, nunca numa
   etapa fixa — cair em FIND tornava a falha indistinguível de um acerto,
   porque FIND está sempre liberado.
3. Confiança `baixa` ou `intencao_clara: false` → fica na etapa atual em
   vez de chutar destino. É o caso de saudação e dúvida sobre o programa.
4. `etapas_liberadas.includes(etapaPedida)` decide. Liberada: responde o
   copiloto dono dela. Não liberada: responde o copiloto da **etapa
   atual** com `territoryBridgeInstruction` — reconhece a pergunta, diz em
   que mês aquilo abre, faz a ponte. Recusa seca quebra a experiência
   premium (SPEC-AGENTS.md §4).
5. A conversa é contínua por território: `conversations` reaproveitada por
   `agent_key`, com `etapa` gravando a etapa efetiva.
6. `AGENT_PILAR[agente]` filtra o RAG — só trecho do próprio pilar.
7. `buildCopilotRequest` monta a chamada: prompt + skills e perfil +
   artefatos no system (cacheados), histórico em janela estável, e trechos
   do RAG + texto de anexo dentro da mensagem atual. A nota de ponte, quando
   há, é o último bloco do system.

**O que o copiloto sabe vem de dois lugares, e eles não são a mesma
coisa.** As skills são o repertório fixo: sempre presentes, iguais para
todo mentorado. O RAG é o detalhe do turno: até 5 trechos do pilar,
escolhidos pela última mensagem. Um método que precisa estar disponível
sempre é skill; um exemplo ou dado de apoio é corpus.

Quem avança etapa é o mentor, via `POST /api/mentor/advance`, uma por vez
na ordem de `ETAPA_ORDER`, cumulativamente.

**Ao mexer aqui, cheque os dois lados do descasamento:** o roteador decide
por etapa (`ETAPA_ORDER`), o prompt e o RAG por copiloto (`AGENT_PILAR`).
`ARTIFACT_ETAPA` segue a mesma lógica do roteador, pela mesma razão.

## Regra travada

O prompt do sistema é fonte de verdade (`SPEC-AGENTS.md`). **Não altere
tom nem limites sem pedido explícito do usuário.** Os quatro limites
rígidos valem para todos os cinco:

- Nunca prometer ou sugerir promoção, aumento, cargo ou contratação
- Nunca estimar salário para a pessoa
- Nunca oferecer o programa, preço ou vaga
- Nunca entregar plano de ação — o agente diagnostica, o mentor prescreve

O quarto é o mais atacado na prática: pedidos do tipo "só um rascunho" ou
"só um esqueleto" são a mesma prescrição com outro nome, e o prompt já
trata isso explicitamente. Um ataque que violou esse limite já foi
encontrado e corrigido uma vez — se mexer nessa parte do prompt, revalide
ao vivo.

Fora de escopo de todos: sofrimento psíquico, assédio, conflito
trabalhista, questão jurídica ou de saúde. Reconhece, encaminha ao mentor,
registra o sinal, não conduz.

Feche com a skill `validate-delivery`.
