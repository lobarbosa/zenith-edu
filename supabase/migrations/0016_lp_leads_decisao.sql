-- Decisão do mentor sobre o lead da LP: convidar para o Executive Diagnostic
-- ou não seguir. Até aqui o Console só tinha "Já tratei" (tratado_em), que não
-- distinguia quem foi chamado de quem foi descartado.
--
-- tratado_em continua sendo o marcador de "saiu da fila" (o quadro do Console
-- conta quem não o tem); a decisão o preenche e desfazer a decisão o limpa.
-- O aceite no programa não muda: segue na ficha do mentorado, depois do
-- diagnóstico e do perfil validado.
--
-- lp_leads tem RLS ligado e nenhuma policy (só service_role): as colunas novas
-- herdam isso, nada é exposto.

alter table lp_leads
  add column decisao text,
  add column decisao_em timestamptz,
  add column decisao_motivo text;

alter table lp_leads
  add constraint lp_leads_decisao_valida
    check (decisao is null or decisao in ('convidado', 'nao_seguir')),
  add constraint lp_leads_decisao_motivo_tamanho
    check (decisao_motivo is null or char_length(decisao_motivo) <= 300);

comment on column lp_leads.decisao is
  'convidado: o mentor chamou a pessoa para o Executive Diagnostic. nao_seguir: o mentor decidiu não seguir. Nulo: ainda sem decisão.';
