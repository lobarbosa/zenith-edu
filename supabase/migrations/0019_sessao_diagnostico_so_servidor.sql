-- O dono da sessão de diagnóstico conseguia regravar a própria linha pela API
-- do banco: a policy de update de 0001 não restringia coluna nenhuma. Com o
-- token da própria conta, dava para voltar uma sessão concluída para
-- "em_andamento" e chamar a rota de novo sem fim (cada turno paga dois
-- modelos), mudar o bloco ou zerar o custo que o mentor lê no Console. O
-- cadastro é aberto, então qualquer pessoa podia fazer isso.
--
-- Desde o PR que acompanha esta migration, quem grava status, bloco e custo é
-- só o servidor, com a chave de serviço, depois de conferir a posse pelo RLS
-- (src/app/api/diagnostic/route.ts e src/lib/agents/executive-profile.ts). O
-- update do dono deixa de existir.
--
-- O insert continua com o dono (src/lib/diagnostic-sessions.ts cria a sessão
-- com o client da pessoa), mas só no estado inicial: sessão nascendo
-- concluída, em outro bloco ou com custo já preenchido é recusada. A sessão é
-- única por mentorado (0013), então essa é a única linha que a pessoa cria.
--
-- Ordem de aplicação, ao contrário do costume: o código que grava com a chave
-- de serviço vai para a produção ANTES desta migration. Aplicada antes, a rota
-- antiga (que gravava com o client da pessoa) deixaria de avançar o bloco, e o
-- diagnóstico de quem estivesse no meio pararia sem erro na tela.

drop policy diagnostic_sessions_update_own on diagnostic_sessions;

drop policy diagnostic_sessions_insert_own on diagnostic_sessions;

create policy diagnostic_sessions_insert_own on diagnostic_sessions
  for insert
  with check (
    mentee_id in (select id from mentees where user_id = auth.uid())
    and status = 'em_andamento'
    and current_block = 1
    and completed_at is null
    and input_tokens = 0
    and output_tokens = 0
    and custo_usd = 0
  );
