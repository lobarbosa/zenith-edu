-- O diagnóstico é uma sessão única por mentorado (src/lib/diagnostic-sessions.ts),
-- mas só o código garantia isso: ler "já existe?" e inserir são dois passos, e
-- três aberturas simultâneas deixaram 7 de 10 pessoas com três sessões no
-- stress test (ARCHITECTURE §41.3, item 5). Sessões duplicadas dividem a
-- conversa, o bloco e a soma de tokens entre linhas diferentes.
--
-- O índice único passa a garantir no banco. Não há backfill: em 19/12 a
-- produção tinha zero pessoas com mais de uma sessão (conferido por consulta
-- antes de escrever este arquivo). Se aparecer duplicata antes de aplicar, o
-- create unique index falha em vez de apagar conversa; nesse caso a
-- unificação é decisão manual, não desta migration.
--
-- Substitui diagnostic_sessions_mentee_id_idx (0001), que passa a ser
-- redundante: o índice único atende a mesma busca por mentee_id.

create unique index diagnostic_sessions_mentee_id_key
  on diagnostic_sessions (mentee_id);

drop index diagnostic_sessions_mentee_id_idx;
