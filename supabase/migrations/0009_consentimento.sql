-- Registro do consentimento para tratar dados sensíveis.
--
-- A política de privacidade afirma que os dados sensíveis compartilhados na
-- conversa — remuneração, avaliação de liderança, relação com a empresa — são
-- tratados "sob consentimento explícito, obtido antes do início do primeiro
-- diagnóstico". Não existia esse passo: a pessoa entrava, se identificava e
-- começava a conversar. A política prometia uma coisa que o produto não
-- fazia.
--
-- Consentimento que não deixa registro não se prova. Estas duas colunas
-- guardam quando ele foi dado e a que versão do texto se refere. Ficam em
-- `mentees` e não numa tabela própria porque o vínculo é um para um e porque
-- a exclusão de conta já apaga a linha — revogar é excluir, como a política
-- diz.
--
-- As duas são nullable: quem já está no banco fica sem consentimento
-- registrado, que é a verdade. O código passa a pedir antes de deixar a
-- conversa do diagnóstico continuar.
--
-- ORDEM: esta migration precisa entrar ANTES do código que a consome. O
-- código novo lê as colunas em `/diagnostico` e em `/api/mentee/perfil`; sem
-- elas, as duas telas quebram.
--
-- A policy de insert é recriada pelo mesmo motivo da 0008: quem grava o
-- consentimento é o servidor, com a versão que ele conhece. Sem a condição
-- nova, a conta recém-criada poderia inserir a própria linha pela REST API já
-- com um consentimento de data e versão arbitrárias — e o registro deixaria
-- de valer como prova.

begin;

alter table mentees
  add column consentimento_em timestamptz,
  add column consentimento_versao text;

drop policy "mentees_insert_own" on mentees;

create policy "mentees_insert_own" on mentees
  for insert with check (
    user_id = auth.uid()
    and papel = 'prospect'
    and cohort_id is null
    and aceito_em is null
    and aceito_por is null
    and consentimento_em is null
    and consentimento_versao is null
  );

commit;
