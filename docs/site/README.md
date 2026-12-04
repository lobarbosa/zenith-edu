# Versão visual dos documentos

Os markdowns em `docs/` são a fonte de verdade. Este diretório gera a
versão publicada deles — com os diagramas e os prints de tela.

- `build.py` converte os três markdowns em HTML. Entende os construtos que
  os documentos usam: títulos, tabelas, cercas de código, blockquote,
  listas, negrito e código inline. Sem dependência externa.
- `figures.py` desenha os quatro diagramas em SVG inline. Estrutura em
  `currentColor`, `var(--accent)` só no elemento
  que carrega o argumento de cada figura.
- `style.css` é o sistema visual. Segue a apresentação comercial do
  programa (fundo quase preto, serifa, rótulos em caixa alta, verde-lima
  como destaque), a mesma direção da interface do produto, em
  `src/app/globals.css`.
- `shots.mjs` captura os prints em `docs/images/`, contra o `npm run dev`.

Dois marcadores no markdown:

- `<!-- FIGURA: id -->` — invisível no GitHub, vira o diagrama no HTML.
- `![legenda](images/arquivo.png)` — renderiza nos dois lugares.

## Regenerar

```bash
npm run dev                     # o script captura contra localhost:3000
node docs/site/shots.mjs        # prints
python3 docs/site/build.py      # HTML
```

`shots.mjs` esconde o selo de dev do Next e troca os e-mails pessoais reais
do roster por endereços de exemplo — os prints vão para documentação que
pode ser compartilhada.

## Capturar sem credenciais

`shots.mjs` aceita as variáveis no ambiente, então roda contra o banco real
(com `.env.local`) ou contra `fake-supabase/`, que serve dados sintéticos
(Ana Ribeiro, Rafael Tavares, Carolina Menezes) e não precisa de chave
nenhuma. É o caminho para quando não há `.env.local` — e o que evita pôr
dado real de pessoa em documentação que vai para cliente.

```bash
node docs/site/fake-supabase/server.mjs &          # :54321
export NO_PROXY=127.0.0.1,localhost
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon-fake \
  SUPABASE_SERVICE_ROLE_KEY=service-role-fake MENTOR_EMAILS=mentor@exemplo.com npm run dev &
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon-fake \
  SHOTS_MENTOR_EMAIL=mentor@exemplo.com node docs/site/shots.mjs
```

Reinicie o servidor de mentira antes de cada rodada: a captura de
`/diagnostico` cria uma sessão e o estado fica na memória. `shots.mjs`
precisa achar o `playwright`; quando ele não está no projeto, um link
temporário em `docs/site/node_modules/` resolve — apague depois.
