-- Remove de lp_leads as duas colunas de faixa de remuneração.
--
-- Por quê: as perguntas saíram do roteiro do agente da LP (a faixa alvo em 19/12,
-- PR da pergunta 7; a faixa de remuneração de hoje em 19/12, PR da pergunta 6)
-- porque não entravam em nenhum critério, e coletar o que não decide nada fere a
-- minimização de dados. O código que as lia ou gravava já saiu e está em produção.
--
-- Destrutiva e irreversível, mas sem perda: conferido antes de escrever que lp_leads
-- tem 0 linhas e que as duas colunas estão vazias. O check de cada coluna só olha a
-- própria coluna e cai junto com ela.
--
-- Ordem (ship-migration): a coluna só pode sair depois de o código que a lia estar em
-- produção, nunca antes. É o caso.

alter table public.lp_leads
  drop column faixa_alvo,
  drop column faixa_remuneracao;
