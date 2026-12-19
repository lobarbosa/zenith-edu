-- Faixa de remuneração que o visitante associa à próxima cadeira (opcional).
-- É referência dele, coletada com o mesmo aceite; o agente não a comenta.
alter table public.lp_leads
  add column if not exists faixa_alvo text check (
    faixa_alvo is null
    or faixa_alvo in (
      'ate_15_mil', '15_a_20_mil', '20_a_30_mil', '30_a_40_mil',
      '40_a_60_mil', 'acima_60_mil', 'prefere_nao_informar'
    )
  );
