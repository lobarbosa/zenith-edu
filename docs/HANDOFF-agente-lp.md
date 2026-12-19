# Passagem de bastão — agente de qualificação da LP (19/12/2026)

Estado para quem continua no Claude Code. Branch `feat/agente-lp-qualificacao`,
PR #47 em rascunho, sem conflito com a `main`.

## Onde está

| Item | Estado |
|---|---|
| Código do agente, tela, Console do mentor | No branch; suíte 123 de 123; build do preview verde |
| Supabase do Zenith | Projeto `vyoqtlkklmcdcjpivtgv` ("zenith's Project"). **Nunca** `phvxhahignvsgnhozxrr` (ACXYA) |
| Histórico de migrations | Regularizado em 19/12: 0001–0010 registradas, 0011 aplicada |
| Migration `0012_lp_leads_faixa_alvo.sql` | **Aplicada e conferida em 19/12** no projeto `vyoqtlkklmcdcjpivtgv` |
| Vercel | Preview com as 4 chaves estendidas a todo Preview e `LP_AGENTE_ATIVO=true` só neste branch. Production sem `LP_AGENTE_ATIVO` |
| Agente em produção | Desligado |

## Decisões em aberto (do dono do projeto)

1. ~~Aplicar a 0012 em produção e mesclar o PR #47.~~ Feito em 19/12: 0012
   aplicada, PR mesclado com o agente desligado.
2. ~~Manter a pergunta 7?~~ **Cortada em 19/12** (ver `docs/ARCHITECTURE.md`
   §39). O texto original da pendência: faixa que a pessoa associa à próxima cadeira. Risco:
   sugere promessa de remuneração; a redação diz que não há promessa.
3. Aprovar textos novos: pergunta 7, ordem do roteiro, frase do aviso de
   privacidade (versão do aceite `2026-12-19-lp`; depois do corte da pergunta 7,
   `2026-12-19-lp2`).
4. Página dedicada `/conversa` em formato híbrido (LP mantém resumo e botão).
   Avaliação feita: recomendada. Falta a revisão do conselho.
5. Oferta para não qualificado: aula gratuita para "não é o momento" e "fora do
   perfil"; nunca para tema sensível nem limítrofe. Falta a aula e o link.

## O que ainda não foi verificado

- Cartão "Leads da landing page" em `/mentor/console` (exige login de mentor).
- Num teste o agente repetiu a pergunta 7 uma vez após uma seleção; causa não
  investigada.
- Limite por IP e e-mail opcional (Resend) não foram exercitados.
- Faixas de remuneração: confirmar se são de valor bruto.

## Próximos passos sugeridos

1. Rodar as skills do repositório (`review-system`, `validate-delivery`,
   `ui-ux-pro-max`) e a de conselho sobre o PR #47.
2. `ship-migration` para a 0012.
3. Mesclar o PR; conferir produção (LP igual, `/login`, Console).
4. Em PRs separados: página `/conversa` e botão da aula.

## Como testar o agente no preview

A URL do preview muda a cada commit (ver o PR). Os testes gravam em `lp_leads`
de produção: marque a origem com `utm_source=teste_interno` e apague depois com
`delete from public.lp_leads where origem->'first'->>'source' = 'teste_interno'`.

## Depois da revisão (19/12)

As skills e o conselho rodaram; o registro está em `docs/ARCHITECTURE.md`
§39, "Revisão antes do merge". Veredito do conselho: página dedicada
`/conversa` sim (5 a 0), cortar a pergunta 7 (4 a 1), mesclar desligado
(4 a 1). O cartão do Console foi visto renderizando num ambiente local. O
que trava ligar o agente está em `docs/HUMAN-CHECKLIST.md` §8.

