-- Status do lead no funil comercial, depois do contato do mentor: agendado,
-- realizado, proposta, fechado. Separado de `decisao` (convidado / não seguir),
-- que é a triagem; este é o acompanhamento de quem já está em conversa.
--
-- Só aditiva. lp_leads continua com RLS ligado e sem policy: as colunas novas
-- herdam isso, nada é exposto.

alter table lp_leads
  add column funil_status text,
  add column funil_em timestamptz;

alter table lp_leads
  add constraint lp_leads_funil_status_valido
    check (funil_status is null or funil_status in ('agendado', 'realizado', 'proposta', 'fechado'));

comment on column lp_leads.funil_status is
  'agendado: conversa marcada. realizado: conversa feita. proposta: valor apresentado. fechado: contratou. Nulo: ainda sem status.';
