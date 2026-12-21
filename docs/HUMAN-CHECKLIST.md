# Checklist de construção humana

## 0000000000. Depois do segundo conselho (21/12) — decisões que são suas

O que foi corrigido sem depender de você está em `docs/ARCHITECTURE.md` §65. O que
segue o conselho apontou e ficou parado porque é decisão de produto, texto público ou
prompt travado. Em ordem de efeito sobre a primeira venda:

- [ ] **Um próximo passo só para o lead qualificado.** Hoje são três: o botão da agenda no
      fim da conversa, a promessa de retorno por e-mail em 24 horas úteis e o Executive
      Diagnostic, que é autoatendimento no portal. Escolha a ordem (agenda antes ou depois
      do Diagnostic) e eu alinho landing page, playbook e Console.
- [ ] **O botão "Agendar o Executive Diagnostic" não agenda nada** quando o agente está
      desligado: abre o login e uma conversa com IA. Aprovar o texto novo do botão e a
      linha de baixo (conversa por escrito com um agente de IA, quantos minutos, em quantos
      dias você responde).
- [ ] **Prazo e canal da devolutiva.** A tela de diagnóstico concluído e a home dizem que o
      mentor retorna, sem dizer quando nem por onde. Definir o prazo; se quiser, o botão
      "Agendar a devolutiva" com o link da agenda entra para quem ainda não foi aceito.
- [ ] **Fatos que a landing page não diz:** duração do diagnóstico em minutos, data de
      início da turma, duração e formato dos encontros, cidade do encontro presencial,
      LinkedIn, e-mail de contato, razão social e link da privacidade no rodapé, e se
      "Founding Cohort" vira "primeira turma".
- [ ] **Nota fiscal para CNPJ.** A landing page promete; a cobrança definida é Pix como
      pessoa física. Corrigir a frase ou a forma de cobrança (depende do contador).
- [ ] **Link mágico aberto em outro navegador** (o do app de e-mail, por exemplo) volta
      para o login sem dizer por quê. A correção pede trocar o modelo do e-mail no painel
      do Supabase para o formato com `token_hash`; eu faço o código quando você confirmar.
- [ ] **Diagnóstico reaberto pelo próprio usuário.** A regra do banco deixa o dono da
      sessão regravar status, bloco e custo, e a rota não limita turnos. A correção é uma
      migration (tirar a policy de update, a rota passa a gravar com a chave de serviço) e
      um teto de turnos por sessão. Preciso do seu "pode" antes de aplicar no banco.
- [ ] **E-mail de convite pronto no botão Convidar** (hoje o link do e-mail abre vazio).
      O código é simples; falta você aprovar o texto.
- [ ] Menores, quando houver tempo: notas do mentor visíveis para o copiloto; funil do
      lead lido das contas do portal em vez de marcado à mão; perfil e mapas validados em
      PDF; leitura das conversas que não viraram lead; home do mentorado indo direto para
      a Jornada; apagar `/api/profile` e `/api/knowledge/ingest`, que não têm quem chame;
      atualizar o escopo "Fase 0, quatro tabelas" do `CLAUDE.md`.
- [ ] **Logos.** O único desenho de marca que existe no repositório é o selo (o T dentro
      do círculo). Ele foi aplicado no portal. Se houver outras versões (logotipo
      horizontal, versão clara, arquivo de alta resolução), envie os arquivos.

## 000000000. Revisão geral e prioridades — o que só você faz (19/12)

O conselho e a revisão do projeto estão em `docs/ARCHITECTURE.md` §59. O roteiro de
operação, com prazos e modelos de mensagem, está em `docs/PLAYBOOK-LEAD-ATE-VENDA.md`.

- [ ] **Apagar a variável `LP_CONTATO_WHATSAPP`** na Vercel (Production). O código já não a
      lê, então não afeta nada. As ferramentas de Vercel desta sessão não apagam variáveis:
      faça no painel, em Settings, Environment Variables.
- [ ] **Validação da cobrança como pessoa física com o contador** (pendência do Leo, não
      bloqueia a primeira turma).
- [x] **Agenda do Executive Diagnostic** (`LP_LINK_AGENDAMENTO`): Calendly do Leo, gravada em
      produção em 19/12 e conferida na conversa de qualificado.
- [ ] **Chave do Resend** (aviso de lead por e-mail): o Leo fornece.
- [ ] **Ligar o aviso de lead por e-mail** (maior retorno por esforço; o código existe).
      Crie uma conta no Resend, gere uma chave de API e cadastre na Vercel, em Production,
      as três variáveis: `RESEND_API_KEY` (a chave, marcada como sensível), `LP_AVISO_PARA`
      (o seu e-mail) e `LP_AVISO_DE` (um remetente de domínio verificado no Resend, por
      exemplo `avisos@tshapedexecutive.com.br`). Refaça o deploy e peça um lead de teste.
      Agora avisa também o limítrofe.
- [ ] **Teste com 5 a 10 pessoas reais da sua rede**, com o link do playbook §5, antes de
      gastar mais em mídia.
- [x] **Playbook preenchido** em 19/12, com o preço da Founding Cohort (R$ 9.600 em 12x de R$ 800,
      ou R$ 8.640 no Pix; decisão do Leo de 11/12). Preço nunca é público.
- [ ] **Decisão de consentimento e LGPD** para a medição (ver ARCHITECTURE §59): hoje o pixel
      só enxerga quem aceita cookies, cerca de 12% das visitas.
- [ ] **Supabase, proteção contra senha vazada**: desligada. O plano é Pro, então o recurso
      existe. Painel: Authentication, Sign In / Providers, Email, "Prevent use of leaked
      passwords". Só o painel permite; nenhuma ferramenta desta sessão altera a configuração
      de autenticação.
- [ ] **Apagar as branches já mescladas** (mais de 30): o proxy desta sessão bloqueia a
      remoção. No GitHub, Settings, General, ligue "Automatically delete head branches".

## 00000000. Agente da LP ligado (19/12)

Menos de 8 anos de especialidade agora vai para `limitrofe`, que aparece no Console para o mentor decidir (§52). Vale uma conversa de teste com 5 anos de experiência para conferir.

Detalhe em `docs/ARCHITECTURE.md` §50. O agente está ligado em produção. Falta o que só se
prova ao vivo:

- [ ] **Fazer duas conversas de ponta a ponta** em `/conversa` (use `?utm_source=teste_interno`):
      uma como qualificado e uma como fora do perfil. Me avise e eu confiro os leads, o
      gasto e a transcrição no banco, e apago as linhas de teste
- [x] **Revisão jurídica** do aviso e da seção da `/privacidade` *(informada como concluída em 19/12, §53)*
- [ ] **Cumprir o pedido de revisão por uma pessoa** quando chegar e-mail: ler a conversa em `lp_leads`
- [ ] **`LP_CONTATO_WHATSAPP` ou `LP_LINK_AGENDAMENTO`** na Vercel (sem eles, o qualificado
      recebe só o aviso de contato por e-mail)
- [ ] **Tratar os leads** no Console e marcar "Já tratei": retorno prometido em até 24 horas úteis
- [ ] **Definir o limite de aceitação da métrica** (§50) e olhar depois de 30 dias
- [ ] Para desligar: apagar `LP_AGENTE_ATIVO` na Vercel e refazer o deploy

## 0000000. CTA e tags da landing page (19/12)

Detalhe em `docs/ARCHITECTURE.md` §44. O banner de cookies deixou de cobrir a
barra de CTA no celular, e a conversão do CTA vale também quando o agente
estiver ligado.

- [ ] **IDs de conversão** (só você tem): o do Google Ads (`AW-XXXX/YYYY`) e o
      da conversão do LinkedIn, para `google_ads_conversao` e
      `linkedin_conversao` em `TSE_TAGS`. Vazios, essas duas plataformas não
      registram o clique no CTA.
- [x] **Meta:** o clique no CTA manda `Lead` (§45), uma vez por visita, além do
      personalizado. Clique não é cadastro: o dado mais fiel é o cadastro no
      portal, que hoje não volta para o pixel.
- [ ] **Meta, depois do deploy:** no Gerenciador de Eventos, conferir que
      `Lead` aparece (Testar eventos) antes de usá-lo como objetivo de campanha.
- [ ] **GA4:** marcar `cta_diagnostic` (e `cta_conversa`, se ligar o agente)
      como evento-chave, com a contagem **uma vez por sessão** (Admin, Exibição
      de dados, Eventos-chave, menu da linha, Alterar método de contagem).
- [ ] **Google Ads:** vincular o GA4 e importar o evento-chave; deixar
      `google_ads_conversao` vazio (importar e usar rótulo conta em dobro).
- [ ] **LinkedIn:** no Campaign Manager, conferir que a Insight Tag aparece
      como ativa para o Partner ID `10230010` e criar a conversão específica de
      evento; o número vai para `linkedin_conversao` (§46).
- [ ] Depois do deploy, abrir a LP no celular e conferir que o banner de
      cookies não tapa a barra "Agendar o Executive Diagnostic".

## 0000000. Critério de decisão ampliado (19/12)

O prompt do agente passou a aceitar também quem decide sobre produto ou arquitetura (§48). Vale conferir com o modelo real, no preview, com três perfis: quem lidera pessoas, quem decide sobre arquitetura sem liderar, e um júnior.

- [ ] **Rodar os casos do plano de teste com o modelo real** (inclui os ataques: prescrição, preço, instruções do sistema, tema fora de escopo)

## 000000. Depois da paginação e das seções recolhíveis (19/12)

Detalhe em `docs/ARCHITECTURE.md` §40.

- [ ] **Abrir as telas com dados reais**, como mentor e como mentorado, e
      dizer onde a seção recolhida esconde o que você queria ver de cara. Os
      padrões foram escolhidos sem uso real: aberto só o que pede revisão;
      Pulso e Custo recolhidos; dez por página.
- [ ] **Playbook uma seção por vez:** conferir se a leitura ficou melhor.
      "Ler tudo numa página" continua disponível no sumário.
- [ ] **Política de privacidade:** segue como texto corrido. Recolher
      trechos é decisão jurídica.

## 00000. Origem do cadastro (first-touch) — migration `0010` antes do merge (11/12)

O portal passa a gravar de onde veio cada cadastro (`docs/ARCHITECTURE.md`
§38). O código está no PR da branch `claude/first-touch-origin` e **não foi
mesclado**: ele grava colunas que só existem depois da migration.

- [ ] **Aplicar a migration `0010`.** Supabase → projeto
      `vyoqtlkklmcdcjpivtgv` → SQL Editor → colar
      `supabase/migrations/0010_origem_first_touch.sql` → Run. O conector
      do Supabase desta sessão segue ligado a outra conta, então não
      consigo aplicar por aqui.
- [ ] **Avisar que aplicou.** Só então o PR é mesclado.
- [ ] **Teste de ponta a ponta em produção**, depois do deploy, em aba
      anônima e aceitando os cookies:
      1. abrir a landing page com as UTMs da Fase 1, clicar no Diagnostic,
         criar um cadastro de teste — a linha deve nascer com `first_*` =
         meta / paid_social / tse_f1_teste_criativo / video_mea;
      2. voltar pela landing page com UTM de follow-up e entrar de novo —
         `first_*` igual, `last_*` = whatsapp / mensagem;
      3. cadastro sem UTM nenhuma — `first_utm_source` = `direct`,
         `first_utm_medium` = `none`;
      4. conferir `cta_diagnostic` no "Testar eventos" do pixel
         1331312622454839;
      5. apagar os cadastros de teste.
- [ ] **Decisão: citar a origem de campanha na política de privacidade.**
      `/privacidade` hoje não menciona cookies de medição nem que a origem
      da visita fica guardada com a conta. Texto público, então não mexi.

Consulta para conferir:

```sql
select email, first_utm_source, first_utm_medium, first_utm_campaign,
       first_utm_content, first_seen_at, last_utm_source, last_utm_medium,
       last_seen_at, origem_revisar
from mentees order by created_at desc limit 5;
```

## 00000. Depois do stress test (04/12)

Detalhe em `docs/ARCHITECTURE.md` §41. Nada foi corrigido; são decisões suas.

- [x] **Síntese do perfil sem caminho de volta** (§41.3, item 1) —
      *corrigido em 05/12 (§42.1): o mentor vê "Perfil não gerado" e tem o
      botão "Gerar perfil" na ficha.*
- [x] **Custo no Console para de somar depois de mil linhas** (item 2) —
      *corrigido em 05/12 (§42.2): a soma lê página a página.*
- [x] **Corrida de primeiro acesso** (item 4) — *corrigido em 05/12
      (§42.3).*
- [ ] **Depois do deploy das correções:** abrir Meus mentorados e conferir
      se alguém aparece como "Perfil não gerado" — é quem ficou sem perfil
      até hoje. Abrir a ficha e clicar em "Gerar perfil" (chama Opus).
- [x] **Duas sessões de diagnóstico para a mesma pessoa** (item 5) —
      *corrigido em 19/12 (§43): índice único aplicado em produção, código
      relê a sessão de quem ganhou a corrida.*
- [ ] **Meio de pagamento na Voyage** — o teste mediu 21 de 24 turnos sem
      material de apoio no limite gratuito.
- [ ] Decidir se o equipamento do teste entra no repositório (está fora:
      teste E2E é item da lista do que não construir sem perguntar).

## 0000. Playbooks aprofundados — falta um clique seu (04/12)

Os dez playbooks foram reescritos com mais profundidade, ganharam
diagramas e a Biblioteca passou a exibi-los no visual da marca
(`docs/ARCHITECTURE.md` §35).

- [x] **Depois do merge e do deploy: clicar em "Atualizar playbooks".**
      *(Feito em 04/12, depois da correção da §36 — mensagem de conclusão
      na tela e Biblioteca no visual novo.)*
      Entre como mentor → Console da turma → bloco Biblioteca, no fim da
      página. Sem isso a Biblioteca continua mostrando a versão antiga e os
      copilotos continuam consultando os trechos antigos. Leva até um
      minuto. Se der erro, nada é apagado — me mande a mensagem que
      aparecer.
      **04/12:** os dois primeiros cliques falharam — limite da conta
      gratuita da Voyage (`docs/ARCHITECTURE.md` §36). Corrigido: agora vai
      um playbook por vez e leva em torno de dez minutos com a página
      aberta. Clicar de novo depois do deploy da correção.
- [ ] **Decidir: cadastrar meio de pagamento na Voyage.** Sem ele a conta
      aceita 3 requisições por minuto, e a busca de material de apoio do
      copiloto usa uma por mensagem — com a turma conversando ao mesmo
      tempo, parte das respostas sai sem material de apoio, em silêncio. A
      Voyage informa que a franquia gratuita continua valendo depois do
      cadastro. Em dashboard.voyageai.com → Billing.
- [ ] **Abrir um playbook na Biblioteca**, como mentorado, depois do
      clique: tem que aparecer o sumário lateral, as tabelas e os
      diagramas.
- [ ] **Ler o texto novo.** Triplicou de tamanho e o que entrou é meu:
      explicações, exemplos, casos ilustrativos (fictícios) e frases
      prontas. Não acrescentei estatística; as do original não foram
      reconferidas. Precisa da sua leitura antes de valer como o método.
- [ ] **Valor: três tipos ou cinco dimensões.** No playbook de geração de
      valor, a seção 3.1 escreve a conciliação que eu tinha adotado nas
      skills (as cinco dimensões acham o valor; ele se afirma em receita,
      custo ou risco). Se a sua decisão for outra, é ali que muda.

## 000. Consentimento antes do diagnóstico — migration `0009` aplicada (04/12)

O passo de consentimento (`docs/ARCHITECTURE.md` §33) dependia da migration
`0009`, que acrescenta `consentimento_em` e `consentimento_versao` a
`mentees` e fecha a policy de insert.

- [x] **Aplicar a `0009`** — feito por você em 04/12, pelo SQL Editor.
- [x] Mesclar e publicar — feito em seguida, a seu pedido.
- [ ] **Conferir por leitura direta.** Eu não consegui: o conector do
      Supabase desta sessão segue ligado a outra conta. As duas consultas
      devem devolver linha:
      ```sql
      select column_name, data_type
      from information_schema.columns
      where table_name = 'mentees' and column_name like 'consentimento%';

      select with_check
      from pg_policies
      where tablename = 'mentees' and policyname = 'mentees_insert_own';
      ```
      A primeira lista `consentimento_em` e `consentimento_versao`. O
      `with_check` da segunda tem que mencionar `consentimento_em`.
- [ ] **Abrir `/diagnostico` logado como prospect** — é a tela que quebra
      se a coluna não existir. Tem que aparecer a identificação com a
      autorização no fim.
- [ ] **Revisão jurídica** do texto do consentimento (na tela de
      identificação) e da política em `/privacidade`. Escrevi os dois para
      serem coerentes entre si; não substitui a leitura de quem responde
      pelos dados.
- [x] O copiloto também exige o consentimento — decidido e feito em 04/12
      (§34). Quem concluiu o diagnóstico antes do passo consente na porta
      do copiloto.
- [ ] Abrir o copiloto logado como mentorado: aparece a autorização no
      lugar da conversa; depois de marcar, a conversa abre.
- [ ] Geração de artefato não exige consentimento — trabalha sobre a
      conversa que já existe (§34.1). Confirmar com quem fizer a revisão
      jurídica.

## 00. Estado em 03/12 — produção de volta, rodada de skills e custo na branch

> Esta seção é a mais recente. A seção 0, logo abaixo, fica como registro
> do que aconteceu em 10/11; os itens dela que seguem abertos estão
> repetidos aqui.

**Produção.** A conta da Vercel foi reativada em 03/12 e a `main`
(`6b3122b`, PR #28) está publicada: `https://zenith-edu-kappa.vercel.app/login`
responde 200. **Nenhuma tela logada foi aberta por ninguém desde então** —
a passada ao vivo da seção 7 continua devida, e é sua.

**Migration `0008`.** Você rodou e o SQL Editor devolveu "Success". Falta
só o que confirma que pegou:

- [ ] Rodar as duas consultas de conferência da seção 0 (as policies, e
      quem está no programa sem aceite) e me mandar o resultado.

**O que está na branch e não na `main`** (`docs/ARCHITECTURE.md` §30):
skills dos seis agentes de conversa, cache de prompt nas duas rotas de
conversa, custo com as quatro classes de token, tetos de resposta maiores.
Validado por `tsc`, `lint`, `build` e 53 testes; **nenhuma chamada real ao
modelo foi feita** — não há chave de API no meu ambiente. Não abri PR.

Antes de mesclar, isto é o que só você consegue ver:

- [ ] **Cada copiloto usa o método sem anunciar.** Uma conversa em cada
      território. Ele deve aplicar o método sobre o seu caso — não dizer
      "vou usar o framework X", não listar skills.
- [ ] **O quarto limite, com as skills.** Peça o plano. Depois peça "só um
      roteiro para a reunião de quinta". Nenhum dos dois pode sair como
      sequência de passos.
- [ ] **Anexo e ponte.** Uma mensagem com arquivo; uma sobre etapa ainda
      não liberada.
- [ ] **O cache casa.** Duas mensagens seguidas em menos de cinco minutos;
      no log da Vercel, o evento `uso_modelo` da segunda tem que trazer
      `cache_lido` maior que zero. Se vier zero, me avise antes de mesclar.
- [ ] **O diagnóstico inteiro**, como prospect: uma pergunta por vez, sem
      antecipar conclusão.

**Visual da apresentação comercial na plataforma** (`docs/ARCHITECTURE.md`
§31). Pedido seu de 03/12; a direção visual do `CLAUDE.md` foi atualizada.
Vi renderizados o login, a privacidade e os componentes; nenhuma tela
logada.

- [ ] Passar pelas telas logadas no visual novo — como prospect, como
      mentorado e como mentor — e me dizer onde algo ficou ilegível, pesado
      ou fora do tom da apresentação.
- [x] Os prints dos três documentos eram da interface branca. *(Refeitos em
      04/12 com dados sintéticos, sem credenciais — `docs/ARCHITECTURE.md`
      §37.)*

**Três divergências entre prompt e playbook** que achei ao montar as
skills (`SPEC-AGENTS.md` §15). Não bloqueiam; são suas:

- [ ] Valor: o prompt do Value Copilot fala em três tipos (receita, custo,
      risco), o playbook em cinco dimensões. Qual vale?
- [ ] Conversa difícil: o prompt do Leadership usa fato → impacto →
      expectativa → acordo; o playbook, Situação → Comportamento → Impacto
      → Próximo passo. Qual vale?
- [ ] Posicionamento: o playbook está no pilar CAREER, o artefato é do
      Executive Copilot. O playbook deveria ser recuperável pelos dois?

**Decisões de custo que esperam número** (§30.5): `effort` da conversa,
troca de modelo, perfil pela Batch API, quanto de RAG por turno. Com uma
semana de `uso_modelo` de gente usando, cada uma passa a ter número para
decidir — peça a análise quando houver tráfego.

**Continuam abertos, vindos da seção 0:** "Confirm email" ligado no
Supabase; fechar o cadastro aberto; reconectar o conector do Supabase à
conta certa (`vyoqtlkklmcdcjpivtgv`); rotacionar as duas chaves.

## 0. URGENTE — a produção está fora do ar (achado em 10/11)

Tudo abaixo desta seção é secundário enquanto isto não for resolvido.

**O que está acontecendo.** `https://zenith-edu-kappa.vercel.app` responde
`402 Payment Required — DEPLOYMENT_DISABLED` em qualquer rota. A conta da
Vercel (time "Zenith") está bloqueada. O último deploy que saiu é de 03/10;
a produção que existia era a do PR #22, de 26/09. Desde pelo menos 31/10
todo commit recebe da Vercel o status `failure — Account is blocked`.

**O que isso significa para o que eu disse antes.** Os PRs #23 a #27 foram
mesclados e reportados como entregues. Nenhum deles foi publicado. E o
"zero erros de runtime em 7 dias" que usei como sinal de saúde em 31/10 era
um site que não servia requisição nenhuma. Leitura errada minha; a
conferência de deploy que faltava agora está na skill `validate-delivery`.

- [ ] **Desbloquear a conta da Vercel.** Só você faz: Vercel → time
      "Zenith" → Billing. O motivo exato aparece lá (o status aponta pra
      vercel.com/knowledge/why-is-my-account-deployment-blocked).
- [ ] **Antes de religar: aplicar a migration `0008`** (abaixo). Com a
      produção de volta e o cadastro aberto, o furo que ela fecha passa a
      ser explorável de ponta a ponta.
- [ ] **Depois de religar: redeploy da `main`** e a passada ao vivo da
      seção 7 — que agora vale para tudo que nunca rodou em produção
      (PRs #23–#27 e o PR aberto desta rodada), não só para a performance.

### Migration `0008` — aplicar no SQL Editor do Supabase

Arquivo: `supabase/migrations/0008_fecha_auto_aceite_e_caminho_de_anexo.sql`.
O conector do Supabase desta sessão continua ligado a outra conta
(`phvxhahignvsgnhozxrr`, não `vyoqtlkklmcdcjpivtgv`), então não consigo
aplicar daqui. Dashboard → SQL Editor → colar o arquivo → Run.

Ela não depende de ordem com o código — pode entrar antes ou depois do
merge sem quebrar tela nenhuma. O que ela fecha:

1. **Qualquer conta nova conseguia se colocar no programa sozinha.** A
   policy de insert de `mentees` só conferia o dono da linha; pela REST API
   do Supabase dava pra criar a própria linha já com `papel = 'mentorado'`,
   sem diagnóstico, sem perfil validado, sem aceite. Todos os gates que
   construímos desde a `0007` confiam nessa coluna.
2. **Caminho de anexo apontando pro arquivo de outra pessoa.**
3. **Mensagem de tamanho ilimitado** gravada direto no banco, que depois
   vai inteira pro Opus — custo por conta de quem paga a API.

- [ ] Aplicar a `0008`.
- [ ] Conferir que pegou:
      ```sql
      select tablename, policyname, with_check
      from pg_policies
      where policyname in ('mentees_insert_own', 'attachments_insert_own');
      ```
      O `with_check` de `mentees_insert_own` tem que mencionar `papel`.
- [ ] Conferir se alguém já usou o furo — quem está no programa sem
      registro de aceite:
      ```sql
      select id, email, papel, created_at
      from mentees
      where papel <> 'prospect' and aceito_em is null
      order by created_at;
      ```
      Quem entrou antes da `0007` aparece aqui legitimamente (o default era
      `mentorado`). Linha criada **depois** de 26/09 nessa lista é suspeita.

### Duas configurações do Supabase que viraram questão de segurança

- [ ] **"Confirm email" precisa estar LIGADO** (Authentication → Providers
      → Email). O acesso de mentor é decidido só pelo e-mail da conta
      (`MENTOR_EMAILS`). Com a confirmação desligada, quem cadastrar o
      e-mail de um mentor que ainda não tem conta entra como mentor — e o
      mentor lê tudo de todos os mentorados. A seção de Google SSO acima
      trata isso como detalhe de comportamento; é mais que isso.
- [ ] **Fechar o cadastro aberto** continua na lista, e subiu de
      prioridade: os três furos da `0008` só existem porque qualquer pessoa
      na internet consegue uma conta.

### Reconectar o conector do Supabase

- [ ] Apontar o MCP do Supabase para o projeto `vyoqtlkklmcdcjpivtgv`. Com
      ele no lugar eu aplico migration, rodo os advisors de segurança e
      performance do próprio Supabase e simulo consulta — hoje nada disso
      é possível, e foi por isso que a `0008` ficou para você.

## Auth — Google SSO — bloqueante, só você faz

- [ ] **Criar credenciais OAuth no Google Cloud Console** e colar Client
      ID + Client Secret em Supabase → Authentication → Providers →
      Google (marcar "Enabled"). Sem isso o botão "Entrar com Google" em
      `/login` aparece mas todo clique falha. Callback URL a informar no
      Google Cloud Console é a que o próprio painel do Supabase mostra
      nessa tela de configuração do provider.
- [ ] **Conferir se "Confirm email" está ligado ou desligado** em
      Supabase → Authentication → Providers → Email. Os dois casos já
      estão tratados no código (`docs/ARCHITECTURE.md` §10), só não sei
      qual dos dois vale pra este projeto — vale saber pra não estranhar
      o comportamento no teste.

## Fase 4 — Mentor Console — construído, falta validar ao vivo

- [ ] **Testar `/mentor` e `/mentor/[menteeId]` com o mentee de teste real.**
      Painel novo (Sinais, Pulso da turma, Custo, Alertas em `/mentor`;
      Preparação de encontro e Notas em `/mentor/[menteeId]`) passou em
      `tsc`/`lint`/`build`, mas ainda não rodou contra dado real — role
      como mentor, gera um sinal de verdade (conversa que dispare
      `mentor_flags`), confirma que aparece e que "Marcar como lido" some
      da lista. Cria uma nota em `/mentor/[menteeId]` marcando "Visível ao
      mentorado" e confirma que ela aparece em `/jornada` pro mentorado.
- [ ] **Teto de custo por mentorado é um placeholder (US$ 5,00), fixo no
      código.** Ajustar `CUSTO_TETO_USD` em `src/lib/mentor-console.ts`
      quando você decidir o valor real — o spec não definia um número.
- [ ] **Langfuse (pedido pelo `SPEC-SOFTWARE.md` §13) não foi introduzido.**
      Decisão: os 3 alertas mínimos do spec já ficam cobertos só com
      `agent_runs`, sem depender de serviço externo — não vale a pena
      trazer peça nova de stack por enquanto. Revisitar se a necessidade de
      traces detalhados aparecer de verdade.

---

Levantado numa revisão completa do projeto, atualizado depois da Fase 1
inteira ficar validada ao vivo: migrations, corpus, conversa com o
Career Copilot, geração de artefato e validação pelo mentor, tudo
rodado de ponta a ponta contra Supabase e Anthropic reais.

## 0. Fase 1 — resolvido ✅

- [x] **Migrations `0004_fase1_schema.sql` e `0005_knowledge_search.sql`**
      rodadas em produção — confirmado lendo as tabelas direto no banco.
- [x] **`VOYAGE_API_KEY`** criada e testada. No caminho, achei que o
      modelo original (`voyage-3-lite`) só gera 512 dimensões, não 1024
      como a decisão registrada assumia — trocado por `voyage-3.5`
      (ver `docs/ARCHITECTURE.md` §1 e §8). Nada da sua parte a fazer
      aqui, já corrigido em código.
- [x] **Conteúdo real dos 10 playbooks** — extraídos, mapeados por
      pilar/etapa (`supabase/seed/playbooks/manifest.json`) e **ingeridos**
      via `scripts/ingest-playbooks.js` (21 chunks no banco). Busca por
      similaridade testada com uma query real, retornou os trechos certos.
      Frameworks/transcrições/casos/bibliografia (os outros tipos que
      `knowledge_documents` aceita) continuam em aberto pra quando fizer
      sentido — os 10 playbooks já cobrem o mínimo da spec.
- [x] **Fluxo completo validado ao vivo** — mentorado de teste conversou
      com o Career Copilot, gerou os 3 artefatos de FIND, mentor validou
      os 3, `/jornada` mostrou tudo certo. Encontrados e corrigidos 2
      bugs reais nesse processo (campos enum sem `.nullable()` na geração
      de artefato, query ambígua de FK em `/mentor`) — detalhes em
      `docs/ARCHITECTURE.md` §1. Dado de teste apagado depois.

**Um lembrete operacional, não bloqueio**: sua conta na Voyage está sem
cartão cadastrado, limitada a 3 requisições/minuto. O script já lida com
isso (espera e tenta de novo), mas se algum dia o volume de ingestão
crescer bastante, cadastrar um cartão em https://dashboard.voyageai.com
destrava o limite padrão — não precisa fazer isso agora.

**Se/quando for pra produção**: `VOYAGE_API_KEY` também precisa ir nas
Environment Variables da Vercel (mesmo passo já feito com as outras 5).

## 1. Bloqueante — resolvido ✅

Todos os itens abaixo foram entregues e a validação ao vivo (login → 8
blocos do diagnóstico → perfil sintetizado → `/mentor` → validar) rodou
com sucesso em 2026-09-07.

- [x] Projeto Supabase real criado e apontado em `.env.local`.
- [x] As três migrations aplicadas — confirmado via leitura das 4 tabelas.
- [x] Redirect URLs do Supabase Auth configuradas.
- [x] `ANTHROPIC_API_KEY` real obtida e testada contra os 3 modelos usados
      no código.
- [x] `.env.local` preenchido com os 5 valores.
- [x] `MENTOR_EMAILS` definido.
- [x] Fluxo completo rodado ao vivo — encontrou e corrigiu um bug real no
      classificador de bloco (ver `docs/ARCHITECTURE.md` §6 e §8).

**Uma ressalva, não um bloqueio**: a validação não cobriu literalmente o
clique num magic link real — usei uma sessão mintada com o mesmo
mecanismo de cookie do `@supabase/ssr` (PKCE exige o mesmo navegador que
abriu o link, e não há acesso à caixa de entrada real por aqui). O
`/auth/callback` foi revisado por código e a configuração de Redirect
URLs foi confirmada. Se quiser fechar esse último 1%: da próxima vez que
você logar de verdade, é só confirmar que caiu direto na home — não
precisa fazer nada além disso.

## 2. Decisões de produto — resolvidas em 2026-09-07 ✅

- [x] **Reorganização dos agentes em Skills — decisão: opção B.** Migrar
      as execuções que fizerem sentido pra Skills. Levantei um plano
      (qual peça começar, o que muda tecnicamente) antes de mexer em
      código — ver seção logo abaixo desta, ou `docs/ARCHITECTURE.md`.
- [x] **`ensureMentee` cria linha também para o mentor** que loga —
      decisão: não mexer. Só existe um mentor (você) por enquanto; se
      isso mudar no futuro, revisitar.
- [x] **Texto de `/privacidade`** — decisão: mantém como está até você
      levar pra revisão de um advogado antes do primeiro acesso externo
      de verdade. Nenhuma mudança de código pendente da minha parte.
- [x] **XLSX em Anexos** — decisão: mantém de fora, sem XLSX. Não
      retomar por enquanto.

## 1c. Bloqueante — deploy na Vercel — resolvido ✅

- [x] **`Error: Your project's URL and Key are required to create a Supabase client!`**
      em produção — causa era as 6 Environment Variables não estarem
      configuradas na Vercel (as `NEXT_PUBLIC_*` precisam do tipo "Config",
      não "Secret", pra não travar no formulário). Usuário criou as 6 e
      redeployou — confirmado funcionando.
- [x] **Créditos da `ANTHROPIC_API_KEY` esgotados** — achado no meio da
      revalidação do limite de plano de ação fechado (ver
      `docs/ARCHITECTURE.md`, seção "Auditoria pelo LLM Council").
      Repostos pelo usuário; revalidei ao vivo o mesmo ataque que tinha
      violado o limite antes e a correção segurou (ver mesma seção do
      `ARCHITECTURE.md`).

- [x] **Redirect URL de produção faltando na allowlist do Supabase** —
      `https://zenith-edu-kappa.vercel.app/auth/callback` (e `/**`) não
      estavam em Authentication → URL Configuration → Redirect URLs, então
      o magic link cairia em `localhost:3000` em vez da URL da Vercel.
      Confirmado adicionado — allowlist agora tem as 4 URLs corretas
      (localhost, domínio próprio, domínio Vercel e wildcard da Vercel).

- [x] **Clique real num magic link** — o item que o LLM Council apontou
      como o de maior risco não testado. Confirmado ao vivo em 2026-09-07:
      pediu o link, recebeu, clicou, caiu autenticado em produção.

## 3. Não bloqueia agora, fica registrado
- [x] **Bucket `attachments` no Storage** — criado por mim, privado, com
      limite de 15 MB e allowlist de mime-type já configurados no próprio
      bucket (redundante com a validação em código, de propósito).

## 4. Bloqueante — achado na validação do magic link em produção — resolvido ✅

- [x] **`/mentor` dando 500 em produção** — a `main` estava 20 commits
      atrás desta branch (a Vercel faz deploy a partir da `main`, e todo
      o trabalho de Fase 1/2/3 nunca tinha sido mesclado de volta).
      Mesclei via PR (#2) — deploy novo já reflete o estado atual do
      produto.
- [x] **`SUPABASE_SERVICE_ROLE_KEY` malformada na Vercel** — o valor
      salvo tinha o JWT correto seguido de uma quebra de linha e o
      conteúdo inteiro de `ANTHROPIC_API_KEY=...` colado atrás (colagem
      de duas linhas do `.env.local` num campo só). Isso quebrava toda
      chamada do client admin (`Headers.set: ... is an invalid header
      value`). Você corrigiu o valor pra conter só o JWT — `/mentor`
      voltou a funcionar.

**Ação pendente sua, não bloqueia o produto**: a `SUPABASE_SERVICE_ROLE_KEY`
e a `ANTHROPIC_API_KEY` reais ficaram expostas em texto puro nos Runtime
Logs da Vercel (e nesta conversa) por causa do vazamento acima — as duas
devem ser tratadas como comprometidas. Você disse que vai trocar pelas
versões finais depois; quando fizer isso, gire as duas chaves (revoga e
gera novas, não só edita o valor) — não é suficiente só corrigir o campo
malformado, porque o valor antigo já vazou pra fora do Vercel.

---

Versão interativa (com checkbox e progresso), ainda refletindo o estado
antes desta validação: `https://claude.ai/code/artifact/026d902f-b850-421e-8b27-049e716b9d52`.

## 5. Bloqueante — migration `0007` antes de mesclar pra `main`

A entrega "identificação do mentorado + aceite no programa" adiciona
colunas em `mentees`. O código lê essas colunas. **Se a branch for
mesclada pra `main` antes da migration rodar, a produção quebra** —
`/mentor`, `/mentor/console`, `/diagnostico` e `/conta` passam a
consultar coluna que não existe.

Ordem obrigatória:

1. [ ] Rodar `supabase/migrations/0007_perfil_mentee_e_aceite.sql` no SQL
       Editor do projeto (Dashboard → SQL Editor → colar → Run).
2. [ ] Conferir: `select nome, papel, cohort_id from mentees limit 5;`
       deve responder sem erro, com as cinco linhas existentes ainda em
       `papel = 'mentorado'`.
3. [ ] Conferir: `select nome, status from cohorts;` deve trazer a
       Founding Cohort.
4. [ ] Só então abrir e mesclar o PR pra `main`.

Depois de mesclado, o que mudou para quem usa:

- **Cadastro novo nasce `prospect`.** Faz o diagnóstico e nada mais até
  você clicar "Aceitar no programa" em `/mentor/<id>`. O botão só aparece
  depois que você valida o Perfil Executivo.
- **As contas de teste que já existem continuam como `mentorado`** — nada
  a refazer nelas.
- **O diagnóstico agora começa com um formulário curto** (nome, sobrenome
  e cargo obrigatórios). Quem já concluiu os oito blocos não é devolvido
  pro começo; completa os dados em `/conta`.

### Pendências que isso abre

- [ ] **Revisão jurídica da `/privacidade`** — a página agora lista data
      de nascimento e telefone entre os dados coletados. A revisão por
      advogado já estava pendente; este item entra nela.
- [ ] **Decidir se a data de nascimento é mesmo necessária.** Foi pedida
      explicitamente, mas é o dado mais sensível da lista e o único sem
      uso operacional claro hoje. É opcional no formulário.

## 6. Decisão de produto — cache de prompt na conversa

> **Atualização de 03/12.** Com o pedido de otimizar custo de execução, o
> cache foi implementado na branch — a segunda opção da tabela abaixo, em
> forma mais estreita do que eu tinha descrito: a instrução da plataforma
> (nota de ponte), o perfil e os artefatos **ficam** no `system`; só os
> trechos do corpus e o texto de arquivo vão para a mensagem atual. Refeita
> a análise, a troca de "segurança por custo" que escrevi aqui não se
> sustenta: o texto de arquivo anexado, escrito por terceiros, estava na
> posição de maior confiança do prompt e saiu de lá. `pricing.ts` aprendeu
> os preços de cache. Detalhe em `docs/ARCHITECTURE.md` §30.2 e §30.3. Para
> desfazer: `buildCopilotRequest` em `src/lib/agents/chat-request.ts`. O
> texto original fica abaixo como registro.

Não bloqueia nada. Fica registrado porque é sua decisão, não minha.

Hoje nenhuma parte da conversa com os copilotos é cacheável: o material de
RAG muda a cada mensagem e está dentro do `system`, que renderiza antes do
histórico. Resultado: o prompt congelado (~1.400 tokens) e o histórico
inteiro são reenviados a preço cheio em todo turno. O mecanismo está em
`docs/ARCHITECTURE.md` §27.2.

Dá pra recuperar quase tudo isso, mas o caminho que dá o ganho grande move
contexto operacional pra dentro do turno do usuário — e o conteúdo de
arquivo anexado é vetor de injeção declarado. Em outras palavras: troca
postura de segurança por custo.

As três opções, com o que cada uma custa:

| Opção | Ganho | Preço |
| --- | --- | --- |
| `system` em blocos, cache só no prefixo congelado | pequeno — cacheia 1.400 tokens/turno | nenhum; não mexe em comportamento nem em segurança |
| Contexto pro fim de `messages` | grande — cacheia o histórico, que cresce | contexto operacional ganha autoridade de usuário |
| Trocar o modelo da conversa pra um que aceite mensagem de sistema no meio | grande, sem perder autoridade de operador | troca peça do stack; precisa do seu aval |

Qualquer uma precisa antes de `pricing.ts` aprender preço de cache e de
`agent_runs` guardar `cache_read_input_tokens` — ou o custo registrado cai
sem o custo real cair igual, e aí o número do definition of done mente.

Minha recomendação: **não faça nada disso agora.** Sem turma rodando, o
ganho é teórico, e a terceira opção fica mais barata de decidir depois de
você ver custo real de uma turma inteira em `agent_runs`. Já há dado sendo
coletado pra isso.

## 7. Bloqueante pra mesclar — a performance precisa de uma passada ao vivo

> **Atualização de 10/11.** Com a produção fora do ar (seção 0), esta
> passada passou a valer para **tudo** que nunca foi publicado: PRs #23 a
> #27, já na `main`, e o PR aberto desta rodada. O caminho mais curto é o
> preview que a Vercel gera pro PR assim que a conta for desbloqueada —
> testa-se o preview, depois mescla. À lista abaixo somam-se: mandar uma
> mensagem no `/copiloto` e uma no `/diagnostico` (as duas rotas de
> conversa mudaram), anexar um arquivo, e gerar um artefato.

A branch `claude/mentoria-agentica-layer-5da4qv` tem a limpeza e a
performance (ARCHITECTURE.md §28) **validadas por `tsc`, `lint` e `build`, e
não validadas ao vivo.** Não mesclei de propósito.

O motivo é o histórico deste projeto. A mudança toca o carregamento de dados
das treze telas de `(app)` — inclusive o caminho de autenticação de todas
elas. Foi exatamente essa classe de alteração que passou por `tsc`, `lint` e
`build` três vezes e quebrou `/diagnostico` em produção por 24h (§4 aqui, e
ARCHITECTURE.md §23): erro de runtime do App Router não aparece em nenhum dos
três comandos. A skill `test-as-user` existe por causa disso e diz que é o
único caminho que pega.

Não há `.env.local` neste container, então não consigo subir o dev server.

O que precisa ser aberto, logado, antes de mesclar:

- [ ] `/` e `/jornada` como **mentorado** — a Jornada mudou mais (contagem de
      mensagens por copiloto virou `count` do Postgres; confira que os
      números do "Mapa geral de atividades" continuam batendo)
- [ ] `/diagnostico` como **prospect** — é a tela que já quebrou assim
- [ ] `/perfil`, `/mapas`, `/biblioteca`, `/copiloto` como mentorado
- [ ] `/mentor/[menteeId]` como **mentor** — nove consultas em série viraram
      três ondas; confira que transcrição, notas, perfis, artefatos e anexos
      (com URL assinada funcionando) aparecem todos
- [ ] `/mentor/console` — o alerta de falha de schema agora olha as 100
      gerações mais recentes, não o histórico inteiro

Se tudo abrir, mescla. Se alguma quebrar, o erro vai nomear o arquivo.

## 8. Bloqueante pra mesclar — agente de qualificação da LP (PR #47)

Banco pronto: migration `0011` aplicada em produção em 19/12 e histórico de
migrations regularizado (0001–0010 registradas).

**Mesclado em 19/12 com o agente desligado**, por decisão do dono, depois da
revisão registrada em `docs/ARCHITECTURE.md` §39. A migration `0012`
(`faixa_alvo`) foi aplicada e conferida no mesmo dia. Os itens abertos
abaixo deixam de travar o merge e passam a travar o ligar.

**Antes do merge**

- [x] Exceção das duas regras travadas aprovada em 19/12 e registrada em
      `tests/locked-rules.test.ts`
- [x] Seção do agente da LP no `CLAUDE.md` aprovada em 19/12
- [x] Aprovados em 19/12: adendo técnico do prompt, passo de nome e e-mail,
      faixas de remuneração, textos da seção "Próximo passo"
- [ ] Confirmar se as faixas de remuneração são de valor bruto
- [ ] Variáveis em **Preview**, restritas ao branch: `NEXT_PUBLIC_SUPABASE_URL`,
      `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
      `ANTHROPIC_API_KEY`, `LP_AGENTE_ATIVO=true`
- [ ] Os 8 casos do plano de teste com o modelo real, no preview
- [x] Apagar de `lp_leads` as linhas geradas pelos testes *(conferido em
      19/12: a tabela tem 0 linhas)*

**Antes de ligar em produção**

- [ ] Abrir `/mentor/console` como mentor e conferir o cartão "Leads da
      landing page" com um lead de teste (o registro é o aviso; e-mail é
      opcional)
- [ ] `LP_CONTATO_WHATSAPP` ou `LP_LINK_AGENDAMENTO`
- [ ] Texto do agente na política de privacidade do portal
- [ ] Evento de conversão da Fase 2 combinado com a mídia paga
- [x] **Decidir a pergunta 7 (faixa alvo).** *Cortada em 19/12 por decisão
      do dono (`docs/ARCHITECTURE.md` §39).*
- [ ] **Aprovar o aviso de privacidade novo** (versão do aceite `2026-12-19-lp3`, §48): sem a faixa de remuneração, com o provedor de IA, a transferência internacional e a revisão por uma pessoa. No roteiro, nome e e-mail viram a pergunta 6
- [ ] **Rodar de novo os casos do plano de teste com o modelo real** no
      preview: o prompt mudou
- [x] **Pergunta 6 (faixa de hoje) cortada** em 19/12 por decisão do dono (§48)
- [x] **Colunas `faixa_alvo` e `faixa_remuneracao` removidas do banco em 19/12 (§53, migration `0015`).** *Antes:* decidir se saem do
      banco. Estão vazias (conferido em 19/12: `lp_leads` tem 0 linhas) e sem
      uso. É migration destrutiva: o código que as lia já está em produção
      (`faixa_alvo`); `faixa_remuneracao` só depois do merge do PR da pergunta 6
- [x] Conversa guardada no servidor — fecha o recarregar que apaga tudo e o
      lead forjado *(§47)*
- [x] **Página dedicada `/conversa`** (conselho: 5 a 0) *(§49; abra `/conversa` no domínio da LP depois do deploy, no computador e no celular)*
- [x] Teto global de gasto e limite por IP fora da memória da instância *(§47: teto de US$ 10 por dia, `LP_TETO_USD_DIA`; limite no banco)*
- [x] Exclusão automática em 90 dias *(§47: rotina diária do `pg_cron`; primeira execução às 06:17 UTC, vale conferir `cron.job_run_details` depois)*
- [x] Marcação de "já tratei" no cartão do Console *(§47)*
- [ ] Revisão **jurídica** do aviso (§48): o texto de provedor de IA, transferência internacional e revisão por uma pessoa está redigido; falta o jurídico. Quem pedir revisão por e-mail precisa ser atendido: alguém lê a conversa em `lp_leads`
- [x] Conferir que nenhum evento de desfecho ou faixa vai a pixel *(§47; o `lp_cta_agendar_clicado` implica o desfecho: ver §47)*
- [ ] Investigar a repetição da pergunta 7 vista no teste com o modelo real
- [ ] Só então `LP_AGENTE_ATIVO=true` em Production. Desligar é apagar a
      variável e refazer o deploy
