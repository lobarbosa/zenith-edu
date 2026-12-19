-- Agente da LP: a conversa passa a viver no servidor, e o limite de uso e o
-- teto de gasto saem da memória da instância.
--
-- Por quê (revisão e conselho de 19/12, ARCHITECTURE §39): na v1 o histórico
-- vinha do navegador, então (1) recarregar a página apagava a conversa e (2)
-- quem forjasse o histórico fabricava um lead "qualificado". Com a conversa
-- aqui, o navegador manda só a última mensagem. O limite por IP e o teto de
-- gasto também eram memória do processo: na Vercel cada instância tinha o seu
-- contador, então não eram teto de nada.
--
-- Todas as tabelas: RLS ligado, sem política, sem privilégio para anon e
-- authenticated. Só o servidor, com a chave de serviço, lê e grava. O mentorado
-- e o prospect do portal não têm acesso a nada daqui.
--
-- Aditiva: não altera nem apaga nada que já existe, e o código em produção hoje
-- não lê nenhuma destas tabelas (o agente está desligado).

-- 1. A conversa em andamento. Uma linha por sessão, apagada em 7 dias. O que
--    a mentoria guarda é lp_leads (transcrição do desfecho); aqui é só o estado
--    de trabalho, e some junto do aviso de que a pessoa já não precisa dele.
create table public.lp_conversas (
  session_id uuid primary key,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  mensagens jsonb not null default '[]'::jsonb,
  turnos integer not null default 0,
  etapa smallint,
  encerrada boolean not null default false,
  desfecho text check (desfecho in ('qualificado', 'nao_momento', 'fora_icp', 'limitrofe')),
  tem_email boolean not null default false,
  custo_usd numeric(10, 6) not null default 0,
  -- Hash do IP, nunca o IP: serve para investigar abuso, não para identificar.
  ip_hash text,
  origem jsonb,
  consentimento_em timestamptz not null,
  consentimento_versao text not null,
  expira_em timestamptz not null default (now() + interval '7 days')
);
create index lp_conversas_expira_em_idx on public.lp_conversas (expira_em);

-- 2. Limite de uso por janela (IP por hora e por dia). Janela fixa: a chave é o
--    início da janela. O contador sobe numa instrução só, então duas instâncias
--    não perdem contagem uma da outra.
create table public.lp_uso (
  chave text not null,
  janela timestamptz not null,
  total integer not null default 0,
  primary key (chave, janela)
);
create index lp_uso_janela_idx on public.lp_uso (janela);

-- 3. Gasto do dia, no fuso do negócio. É o teto global: o servidor compara com
--    LP_TETO_USD_DIA antes de cada chamada ao modelo.
create table public.lp_custo_dia (
  dia date primary key,
  custo_usd numeric(10, 4) not null default 0,
  conversas integer not null default 0
);

alter table public.lp_conversas enable row level security;
alter table public.lp_uso enable row level security;
alter table public.lp_custo_dia enable row level security;

revoke all on public.lp_conversas, public.lp_uso, public.lp_custo_dia from anon, authenticated;
grant select, insert, update, delete on public.lp_conversas, public.lp_uso, public.lp_custo_dia to service_role;

-- 4. Funções atômicas. security definer com search_path fixo, e execução só
--    para a chave de serviço.
create or replace function public.lp_registrar_uso(p_chave text, p_janela timestamptz, p_limite integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
begin
  insert into lp_uso (chave, janela, total) values (p_chave, p_janela, 1)
  on conflict (chave, janela) do update set total = lp_uso.total + 1
  returning total into v_total;
  return v_total <= p_limite;
end;
$$;

create or replace function public.lp_somar_custo(p_custo numeric, p_conversa_nova boolean default false)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_custo numeric;
begin
  insert into lp_custo_dia (dia, custo_usd, conversas)
  values ((now() at time zone 'America/Sao_Paulo')::date, p_custo, case when p_conversa_nova then 1 else 0 end)
  on conflict (dia) do update
    set custo_usd = lp_custo_dia.custo_usd + excluded.custo_usd,
        conversas = lp_custo_dia.conversas + excluded.conversas
  returning custo_usd into v_custo;
  return v_custo;
end;
$$;

create or replace function public.lp_custo_de_hoje()
returns numeric
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select custo_usd from lp_custo_dia where dia = (now() at time zone 'America/Sao_Paulo')::date),
    0
  );
$$;

revoke all on function public.lp_registrar_uso(text, timestamptz, integer) from public, anon, authenticated;
revoke all on function public.lp_somar_custo(numeric, boolean) from public, anon, authenticated;
revoke all on function public.lp_custo_de_hoje() from public, anon, authenticated;
grant execute on function public.lp_registrar_uso(text, timestamptz, integer) to service_role;
grant execute on function public.lp_somar_custo(numeric, boolean) to service_role;
grant execute on function public.lp_custo_de_hoje() to service_role;

-- 5. "Já tratei" no Console: o mentor marca o lead que já respondeu.
alter table public.lp_leads add column tratado_em timestamptz;

-- 6. Retenção automática. O aviso de privacidade promete apagar em até 90 dias
--    quem não se qualificou; até aqui a limpeza era manual. A função apaga o
--    que expirou e roda todo dia pelo pg_cron.
create or replace function public.lp_limpar()
returns table (leads integer, conversas integer, uso integer, custo integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_leads integer;
  v_conversas integer;
  v_uso integer;
  v_custo integer;
begin
  delete from lp_leads where expira_em is not null and expira_em < now();
  get diagnostics v_leads = row_count;
  delete from lp_conversas where expira_em < now();
  get diagnostics v_conversas = row_count;
  delete from lp_uso where janela < now() - interval '2 days';
  get diagnostics v_uso = row_count;
  delete from lp_custo_dia where dia < (now() at time zone 'America/Sao_Paulo')::date - 90;
  get diagnostics v_custo = row_count;
  return query select v_leads, v_conversas, v_uso, v_custo;
end;
$$;

revoke all on function public.lp_limpar() from public, anon, authenticated;
grant execute on function public.lp_limpar() to service_role;

create extension if not exists pg_cron with schema pg_catalog;

-- 06:17 UTC, depois da madrugada do Brasil. Horário fora de hora cheia, para
-- não brigar com outras rotinas do projeto.
select cron.schedule('lp_limpeza_diaria', '17 6 * * *', $$select public.lp_limpar()$$);
