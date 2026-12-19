-- O linter de segurança do Supabase (19/12) apontou duas funções com
-- search_path mutável: quem chama pode mudar o schema de busca e fazer a função
-- resolver um objeto de outro lugar. Nenhuma é security definer, então o risco é
-- baixo, mas a correção é de uma linha e não muda o comportamento.
--
-- vector vive no schema `extensions`; pg_temp fica por último, como recomenda
-- o Postgres, para tabela temporária não sombrear objeto real.

alter function public.match_knowledge_chunks(vector, text, text[], integer)
  set search_path = public, extensions, pg_temp;

alter function public.mentees_first_touch_imutavel()
  set search_path = public, pg_temp;
