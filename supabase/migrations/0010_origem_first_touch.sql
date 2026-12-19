-- Origem de aquisição gravada junto do cadastro.
--
-- A landing page já repassava as UTMs até o link do Executive Diagnostic,
-- mas o portal não guardava nada: dava para medir clique no CTA por
-- origem, não Diagnostic por origem — que é a pergunta que decide onde o
-- dinheiro de mídia continua. E quem chegava por anúncio e voltava por um
-- link de WhatsApp aparecia como WhatsApp.
--
-- Por isso são dois conjuntos. `first_*` é a primeira origem conhecida e
-- responde "de onde veio este cadastro"; `last_*` é o toque mais recente e
-- serve ao follow-up. Relatório de aquisição lê `first_*`.
--
-- `first_*` é imutável, e a garantia está no banco, não na disciplina de
-- quem escreve código: a trigger recusa qualquer update que mude uma
-- coluna `first_*` já preenchida, inclusive com service role. Preencher
-- uma linha antiga que está nula continua permitido — é o que deixa um
-- backfill futuro possível.
--
-- Ficam em `mentees` pelo mesmo motivo do consentimento (0009): vínculo um
-- para um, e a exclusão de conta já apaga a linha.
--
-- Todas nullable: quem já está no banco fica sem origem registrada, que é
-- a verdade. Não há backfill. Cadastro novo sem UTM nasce `direct`/`none`
-- pelo código, nunca com origem presumida.
--
-- `origem_revisar` marca valor fora do vocabulário do padrão de UTMs. O
-- valor entra como recebido; a marca é o que impede o descarte em silêncio.
--
-- A policy de insert NÃO muda: a linha é criada pela sessão da própria
-- pessoa, que precisa poder gravar a origem. Diferente do consentimento,
-- origem autodeclarada não é prova de nada — é dado de marketing.
--
-- ORDEM: esta migration precisa entrar ANTES do código que a consome. O
-- código novo grava estas colunas na criação do cadastro (`/auth/callback`
-- e a home); sem elas, todo cadastro novo falha.

begin;

alter table mentees
  add column first_utm_source text,
  add column first_utm_medium text,
  add column first_utm_campaign text,
  add column first_utm_content text,
  add column first_utm_term text,
  add column first_referrer text,
  add column first_landing_page text,
  add column first_seen_at timestamptz,
  add column last_utm_source text,
  add column last_utm_medium text,
  add column last_utm_campaign text,
  add column last_utm_content text,
  add column last_utm_term text,
  add column last_seen_at timestamptz,
  add column origem_revisar boolean not null default false;

create function mentees_first_touch_imutavel() returns trigger
language plpgsql as $$
begin
  if old.first_seen_at is not null and (
    new.first_utm_source is distinct from old.first_utm_source
    or new.first_utm_medium is distinct from old.first_utm_medium
    or new.first_utm_campaign is distinct from old.first_utm_campaign
    or new.first_utm_content is distinct from old.first_utm_content
    or new.first_utm_term is distinct from old.first_utm_term
    or new.first_referrer is distinct from old.first_referrer
    or new.first_landing_page is distinct from old.first_landing_page
    or new.first_seen_at is distinct from old.first_seen_at
  ) then
    raise exception 'first-touch de mentees é imutável';
  end if;
  return new;
end;
$$;

create trigger mentees_first_touch_imutavel
  before update on mentees
  for each row execute function mentees_first_touch_imutavel();

commit;
