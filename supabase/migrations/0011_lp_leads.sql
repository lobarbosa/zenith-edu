-- Leads do agente de qualificação da landing page (público, sem login).
--
-- Uma linha por conversa que chegou a um desfecho. Gravada só pelo servidor,
-- com a chave de serviço. RLS ligado e sem política: anon e authenticated não
-- leem nem escrevem nada aqui.
--
-- Retenção: desfechos que não são 'qualificado' recebem expira_em (90 dias).
-- A limpeza é manual na v1; a automação entra na v2.

create table if not exists public.lp_leads (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),

  desfecho text not null
    check (desfecho in ('qualificado', 'nao_momento', 'fora_icp', 'limitrofe')),
  revisar_manual boolean not null default false,

  cargo text,
  anos_especialidade text,
  proxima_cadeira text,
  lidera_pessoas text check (lidera_pessoas in ('sim', 'nao', 'nao_informado')),
  numero_pessoas text,
  trava text,
  faixa_remuneracao text check (
    faixa_remuneracao is null
    or faixa_remuneracao in (
      'ate_5_mil', '5_a_10_mil', '10_a_15_mil', '15_a_20_mil',
      '20_a_30_mil', 'acima_30_mil', 'prefere_nao_informar'
    )
  ),
  motivo_resumo text,

  nome text,
  email text,

  -- UTMs da visita (first/last), no formato da LP. Sem dado pessoal.
  origem jsonb,

  transcricao jsonb not null default '[]'::jsonb,
  turnos integer not null default 0,

  consentimento_em timestamptz not null,
  consentimento_versao text not null,

  expira_em timestamptz,
  notificado_em timestamptz
);

create index if not exists lp_leads_expira_em_idx on public.lp_leads (expira_em);
create index if not exists lp_leads_desfecho_idx on public.lp_leads (desfecho, criado_em desc);

alter table public.lp_leads enable row level security;

-- Privilégios explícitos: não depende do padrão do projeto (que varia entre
-- produção e branches). Só o servidor, com a chave de serviço, lê e grava.
revoke all on public.lp_leads from anon, authenticated;
grant select, insert, update, delete on public.lp_leads to service_role;
