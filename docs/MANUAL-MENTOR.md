# Manual da plataforma — para o consultor

T-Shaped Executive. Como conduzir o programa pela plataforma.

Este manual é operacional: o que fazer, quando, e o que cada decisão sua
provoca do outro lado. Para a arquitetura do sistema, veja
`docs/PLATFORM-ARCHITECTURE.md`. Para o que o participante enxerga, veja
`docs/MANUAL-MENTEE.md`.

---

## O princípio que organiza tudo

**O agente diagnostica. Você prescreve.**

A plataforma faz três coisas: conduz conversas estruturadas, sintetiza o
que saiu delas em documentos, e sinaliza o que merece a sua atenção. Ela
não decide nada sobre a pessoa. Cada Perfil Executivo e cada artefato
nasce como rascunho e fica invisível como "validado" até você agir.

Isso tem uma consequência prática que vale entender desde o primeiro dia:
**a fila de validação é o seu trabalho na plataforma.** Não é revisão
opcional. Enquanto você não age, o mentorado vê "em revisão do mentor" e a
jornada dele não anda.

---

## Como você entra

Seu acesso é por allowlist de e-mail, na variável `MENTOR_EMAILS`. Logando
com um e-mail dessa lista, você cai na visão de mentor: Meus mentorados e
Console da turma. Não há tela de administração de usuários nem papéis
granulares — escopo mínimo deliberado para um programa com um consultor.

---

## As quatro telas

### `/mentor/painel` — Painel

A primeira tela do dia. Responde a duas perguntas: há alguém esperando uma resposta
sua, e a captação está viva? Nenhum nome aparece aqui: só contagens. Cada bloco leva à
tela onde o assunto é tratado. No alto fica a hora da leitura; a página não se atualiza
sozinha.

- **O que espera você** — primeiro os leads sem decisão. Para o lead qualificado, o
  cartão diz quando vence o prazo de 24 horas úteis que o agente prometeu ("vence hoje
  às 14h00", "venceu ontem às 9h30"). Hora útil, aqui, é qualquer hora de segunda a
  sexta no horário de Brasília: sábado e domingo não contam, feriado conta como dia
  comum. Limítrofe não tem prazo prometido. O mesmo cartão avisa de convidado que ainda
  não tem conversa agendada. Abaixo, a fila de validação (perfis e mapas juntos) e os
  sinais não lidos; cartão zerado fica apagado e sem ação. Se o agente da landing page
  passar de 80% do teto de gasto do dia, o aviso aparece aqui, porque no teto ele para
  de atender.
- **Captação** — as conversas de hoje, de ontem e dos últimos 7 dias, e um gráfico de
  conversas por dia (14 dias). Dois dias sem conversa geram uma linha pedindo para
  conferir a campanha. O funil vai das conversas ao fechamento e é desenhado só até a
  última etapa em que há alguém; o resto vira uma frase ("Ninguém passou de Leads
  registrados ainda"). Cada linha mostra de quantos da etapa anterior ela saiu, sem
  percentual: com poucos leads, percentual engana. De **Agendados** em diante, vale o
  status que você marca em cada lead no Console. **Por canal** separa conversas (7
  dias) e leads (30 dias) pela origem da visita: Meta e LinkedIn aparecem sempre, mesmo
  zerados, e os outros canais só quando trazem alguém. Vale o `utm_source` do link do
  anúncio; anúncio sem UTM cai em "Acesso direto" e não dá para saber de onde veio.
  Gasto e tráfego de mídia não ficam na plataforma: os atalhos abrem o Gerenciador de
  Anúncios do Meta e o Campaign Manager do LinkedIn.
- **Turma** — uma frase com mentorados e prospects, e as seis etapas da jornada lado a
  lado com quantos mentorados há em cada uma.
- **Custo de IA** — o gasto de hoje do agente da landing page contra o teto diário e o
  gasto de hoje da plataforma. O custo por dia dos últimos 14 dias fica recolhido em
  "Custo por dia". O custo por pessoa continua no Console.

O dia é sempre o de Brasília.

### `/mentor` — Meus mentorados

Sua tela de trabalho diária. Duas listas:

**Pessoas.** Todo mundo, prospects e mentorados. Cada linha traz nome e
cargo (e-mail como reserva, para quem entrou antes da identificação
existir), etiqueta "Prospect" quando for o caso, a versão do perfil e o
status. Clicar abre a ficha.

A lista mostra dez pessoas por página, com quem já está no programa
primeiro — a turma cabe inteira na primeira página e os prospects vêm
depois. "Anterior" e "Próxima" ficam no pé da lista.

**Pendências de validação.** Fila heterogênea — perfis e artefatos
misturados — do mais antigo para o mais novo. Cada linha é um cabeçalho:
o que é, de quem, versão e data. Clicar leva direto à aba certa da ficha
daquela pessoa.

A fila é ordenada por antiguidade de propósito. O item mais velho é o que
está travando alguém há mais tempo.

![Meus mentorados: o roster em cima, a fila de validação embaixo. Cada linha da fila leva direto à aba certa da ficha.](images/mentor-roster.png)

### `/mentor/[menteeId]` — a ficha

O cabeçalho diz turma (ou "Prospect"), nome, cargo e empresa, e desde
quando a pessoa está no programa, com etapa e mês.

Abaixo, a linha do tempo das seis etapas — só para quem já foi aceito.

Depois, duas colunas. **À esquerda, o que você consulta**, em abas:

- **Perfil Executivo** — a versão mais recente à vista, com as ações de
  validar e rejeitar quando for rascunho. As anteriores ficam em
  "Versões anteriores", que abre com um clique.
- **Diagnóstico** — quando começou, quando terminou, tokens, custo, e a
  transcrição dos oito blocos, um bloco por seção, cada um com o número, o nome
  (Contexto e trajetória, Ambição, Gap…) e o que ele quer descobrir. A fala do
  mentorado vem em destaque, com filete lima; a do agente, mais discreta. O último
  bloco vem aberto, porque é onde a conversa parou; os outros abrem com um clique, ou
  todos de uma vez em **Abrir todos** e **Fechar todos**.
- **Artefatos** — um tipo por seção, com a versão e o status no título.
  Vem aberto só o que pede a sua revisão (rascunho); o que já foi validado
  fica recolhido. Dentro de cada tipo, "Versões anteriores". Tipos sem
  nenhuma versão gerada não aparecem.
- **Notas e anexos** — suas notas, dez por página, e os arquivos que a
  pessoa enviou, com link assinado de uma hora.

As seções que abrem e fecham respondem ao teclado, e a busca do navegador
(Ctrl+F) abre sozinha a seção onde o texto procurado está.

**À direita, o que você opera** — sempre à vista, sem rolagem:

- **Conduzir** — "Aceitar no programa" se for prospect; "Avançar para
  [etapa]" e "Próximo encontro" se já for mentorado.
- **Quem é** — e-mail, nascimento com idade, tempo de carreira, LinkedIn,
  telefone.
- **Preparação de encontro** — o que mudou desde a sua última nota.

![A ficha do mentorado. À esquerda o que você consulta, em abas; à direita a coluna de operação, sempre à vista.](images/mentor-ficha.png)

### `/mentor/console` — Console da turma

Leitura da turma inteira, para quando você quer olhar o conjunto e não uma
pessoa.

- **Alertas** no topo, quando houver.
- **Leads da landing page** — as conversas do agente de qualificação que pedem
  contato: **Qualificado**, ou **Limítrofe** com a marca **Revisar**. Uma linha por
  lead (status, data e nome); clicar abre o contato, as respostas e, em **Ler a
  conversa**, a conversa inteira como foi gravada (fica vazia quando o assunto era
  sensível: nesse caso nada é guardado). Quem ainda não tem decisão vem primeiro, do
  mais antigo para o mais recente, porque é o mais antigo que vence o prazo; depois os
  convidados com a venda em aberto; por último os encerrados, só os 30 mais recentes.
  Decida: **Convidar para o Diagnostic** (registra que você chamou
  a pessoa; o contato é seu, pelo e-mail do lead) ou **Não seguir** (com motivo opcional).
  O lead desce para o fim da lista, ganha a marca **Convidado** ou **Não seguir** e sai
  do contador do topo; **Desfazer decisão** o devolve à fila e limpa a etapa do funil.
  Marcar uma etapa do funil (Agendado, Realizado, Proposta, Fechado) num lead sem decisão
  já registra o convite. O aceite no programa não
  é feito aqui: vem depois do diagnóstico e do perfil validado, na ficha da pessoa.
  Qualificado tem retorno prometido em até 24 horas úteis;
  no limítrofe, que costuma ser quem tem menos de 8 anos de especialidade, você
  decide se entra em contato. Dez por página. Esta lista é o registro; o aviso por
  e-mail é um extra, e cada lead diz se ele saiu ("Aviso por e-mail enviado em…" ou
  "não enviado").
- **Sinais não lidos** — o que a plataforma detectou e você ainda não viu. Cada
  sinal tem ícone pelo tipo (contradição, resistência, risco, avanço, fora de escopo),
  a severidade e a data. **Tratar na ficha** leva à aba *Notas e anexos* da pessoa,
  com o sinal em destaque e a nota já aberta com o texto dele: escreva o que vai fazer
  e, ao salvar, o sinal é marcado como lido (dá para desmarcar). **Marcar como lido**
  continua disponível sem escrever nota. Dez por página.
- **Pulso da turma** — uma linha por pessoa, que leva à ficha: iniciais, a etapa em
  seis segmentos (o que ficou para trás em verde, a atual em lima), a atividade com cor
  e ícone (em ritmo até 7 dias, esfriando até 30, parado acima disso) e os artefatos
  concluídos. No topo, a contagem de quantos estão em cada situação. Vem recolhido,
  com o número de pessoas no título.
- **Custo** — quatro quadros no topo (total da turma, média por pessoa entre quem usou,
  maior gasto e quantos passaram do teto de US$ 5,00 por pessoa) e uma linha por pessoa,
  que leva à ficha: iniciais, uma barra que mostra quanto do teto já foi usado (barra cheia
  é o teto), o valor e a situação (dentro, perto ou acima do teto). Abaixo de US$ 1 o valor
  aparece com quatro casas. Vem recolhido, com o total no título.

Cada lista tem a sua própria paginação: avançar os sinais não muda a
página dos leads.

![O Console da turma. Os leads da landing page, com Qualificado, Limítrofe, Revisar e Tratado; os sinais à vista; pulso e custo recolhidos, com o número no título.](images/mentor-console.png)

---

### Atualizar os playbooks

No fim do Console da turma há um bloco **Biblioteca** com o botão
**Atualizar playbooks**. Os playbooks são publicados junto com a
plataforma, mas o que os mentorados leem e o que os copilotos consultam é
uma cópia guardada no banco. O botão leva a versão publicada para essa
cópia.

Clique nele depois de qualquer alteração nos playbooks — e uma vez agora,
para a versão aprofundada de 04/12 chegar à turma. O botão atualiza um
playbook por vez e mostra em qual está ("Atualizando 3 de 10"); pode levar
em torno de dez minutos, e a página precisa ficar aberta. Termina com a
contagem de playbooks e de trechos. Se falhar no meio, nada é apagado:
clique de novo e ele continua de onde parou, pulando os que já estão
atualizados.

## O ciclo de vida de um participante

### 1. Chega como prospect

Cria conta, preenche a identificação e começa o Executive Diagnostic.
Nesse estado, ele vê o Diagnóstico e a própria conta. Nada do programa.

Você não precisa fazer nada. Ele aparece no seu roster com a etiqueta
"Prospect" e o status "Diagnóstico em andamento — bloco N de 8".

### 2. Conclui o diagnóstico

O Perfil Executivo é sintetizado e entra na sua fila de validação como
rascunho, versão 1. O prospect vê "aguardando validação" e não sabe o que
o perfil diz.

Enquanto a síntese roda, a pessoa aparece como **Gerando o perfil**. Se
dez minutos depois o perfil não chegou, o status vira **Perfil não
gerado** — a síntese falhou ou foi interrompida. Nesse caso abra a ficha:
a aba Perfil Executivo traz o botão **Gerar perfil**, que relê a
transcrição e cria o rascunho para você revisar. Leva alguns minutos.

### 3. Você valida o perfil

Abra a ficha, aba Perfil Executivo. Leia. Duas ações:

**Validar.** O perfil vira material do programa e destrava o aceite.

**Rejeitar, com motivo.** O motivo é exibido ao mentorado. Escreva
pensando que ele vai ler.

<!-- FIGURA: ciclo-artefato -->

> **Validar é publicar.** No instante em que você valida, o perfil fica
> legível para o mentorado em `/perfil`. Antes disso a tela dele diz
> apenas que a devolutiva vem de você — rascunho e perfil rejeitado não
> aparecem.
>
> Na prática, **valide depois da devolutiva, não antes**, se quiser que os
> três gaps sejam ouvidos de você primeiro. A validação é o gate, e o
> ritmo é seu.
>
> O campo `sinais_para_o_mentor` nunca atravessa. É onde o modelo registra
> o que percebeu e que não caberia devolver diretamente à pessoa; aparece
> na sua ficha e em nenhum lugar acessível a ela. A tela do mentorado
> recebe o perfil por um componente que exige declarar a audiência, então
> não há caminho em que esse bloco escape por esquecimento.

### 4. Você aceita no programa

Com o perfil validado, o botão **"Aceitar no programa"** fica disponível
na coluna de operação. Ele recusa enquanto não houver perfil validado — o
aceite é consequência da validação, não um caminho paralelo.

Clicando, quatro coisas acontecem de uma vez: o papel vira mentorado, a
pessoa entra na turma ativa, fica registrado quando e por quem, e a
jornada é criada em FIND, mês 1.

Do lado dele, nesse instante: Jornada, Mapas, Biblioteca e o copiloto
flutuante passam a existir.

**Este é o ato comercial do programa, traduzido em software.** Antes dele,
a pessoa é um prospect que fez um diagnóstico. Depois, é um cliente.

### 5. Ele trabalha, você valida

Durante o mês, ele conversa com o copiloto da etapa e gera os artefatos
dela. Cada artefato cai na sua fila. O ciclo se repete: você lê, valida ou
rejeita com motivo.

### 6. Você avança a etapa

A etapa se conclui sozinha quando você valida todos os mapas dela. Ao validar
o último, a etapa seguinte abre: o copiloto daquela etapa, os artefatos dela e
o conteúdo correspondente na Biblioteca. Não há avanço por tempo.

Se precisar corrigir uma etapa já validada antes desta regra, use
**"Avançar para [etapa]"** na coluna de operação. O botão só avança quando os
mapas da etapa atual estão todos validados; ele não pula mapas pendentes.

Avançar não fecha a etapa anterior: tudo que já foi liberado continua acessível.

<!-- FIGURA: ciclo-de-vida -->

### 7. Marcar o próximo encontro

Campo de data na coluna de operação. Ela aparece na Jornada dele com a
contagem de dias.

---

## Como preparar um encontro em cinco minutos

Na ordem:

1. **Console da turma → Sinais não lidos.** Filtre mentalmente pelos
   sinais daquela pessoa. É o que a plataforma achou que você deveria
   saber.
2. **Ficha → Preparação de encontro.** Diz o que mudou desde a sua última
   nota: quantos artefatos novos, etapa atual.
3. **Aba Artefatos**, versões mais recentes. É o trabalho concreto do mês.
4. **Aba Notas**, sua última nota. Onde vocês pararam.
5. **Pulso da turma**, coluna de dias sem atividade. Silêncio longo é
   informação.

Depois do encontro, registre uma nota. Ela é o que vai alimentar a
preparação do mês seguinte — a "Preparação de encontro" mede a partir da
sua última nota, então não registrar quebra o instrumento.

---

## Os sinais

A plataforma lê cada turno de conversa com um copiloto e decide se há algo
que você deveria saber. Cinco tipos:

| Tipo | O que é | O que costuma pedir |
| --- | --- | --- |
| **contradicao** | Conflita com o Perfil Executivo ou com artefato anterior | Confrontar no encontro, com cuidado |
| **resistencia** | Desvia repetidamente de um tema ou rejeita evidência | Entender o que está por trás |
| **risco** | Decisão precipitada, insatisfação aguda, rompimento iminente | Contato antes do próximo encontro |
| **avanco** | Salto real de clareza ou entrega concreta | Reconhecer e capitalizar |
| **fora_de_escopo** | Saúde, jurídico ou assédio | **Sempre severidade alta. Sempre sua.** |

Na maioria dos turnos não há sinal nenhum — a lista vazia é o normal, não
uma falha.

**Sinais nunca chegam ao mentorado.** Nem diretamente, nem por insinuação.
A tabela não tem policy de leitura para ele.

O tipo `fora_de_escopo` merece atenção especial. Quando surge um tema de
sofrimento psíquico, assédio ou questão jurídica, o agente reconhece com
seriedade, diz que aquilo merece a conversa com você e para. Ele não
conduz e não aconselha. O sinal é o mecanismo pelo qual isso chega às suas
mãos — e é você que decide o que fazer, inclusive encaminhar para um
profissional da área.

---

## Custo

Cada chamada de modelo grava tokens, latência e custo. O Console mostra
por pessoa e no total.

Referência real medida: **US$ 0,21 e US$ 0,53** por diagnóstico completo
de oito blocos. Conversas de copiloto são mais curtas.

O alerta de estouro dispara em **US$ 5,00 por mentorado** — número
provisório, escolhido na falta de definição. Vale revisar com margem real
em mãos; a mudança é de uma linha em `src/lib/mentor-console.ts`.

Outros dois alertas: latência acima de 3 segundos e falha de schema acima
de 10% numa amostra de pelo menos 5 gerações. O segundo indica que o
modelo está tendo dificuldade com o schema de algum artefato — é problema
de engenharia, não de condução.

Como ler os dois:

- **Latência** é o tempo até a primeira palavra da resposta aparecer na
  tela do mentorado, nas conversas — diagnóstico e copilotos. Geração de
  perfil e de artefato não entram: demoram dezenas de segundos por
  natureza.
- **Falha de schema** olha as 100 gerações mais recentes de cada tipo, não
  o histórico inteiro. Se o alerta acender, o problema é de agora.

---

## O que você controla, e o que não

| Você controla | A plataforma controla |
| --- | --- |
| Quem entra no programa | Qual copiloto responde cada mensagem |
| Quando cada etapa abre (ao validar os mapas dela) | O avanço de bloco no diagnóstico |
| O que é validado | Quais sinais são levantados |
| O que o mentorado vê das suas notas | O que vai no contexto de cada resposta |
| Quando é o próximo encontro | O corte do corpus por pilar e etapa |

A coluna da direita é intencional. Se o mentorado escolhesse o copiloto,
ele escolheria pelo assunto que tem na cabeça, e não pela etapa em que
está — e a jornada viraria um menu.

---

## Limites que você pode confiar que o agente respeita

Úteis de conhecer, porque moldam o que o mentorado traz para o encontro.

- **Nenhum agente entrega plano de ação.** Nem com prazos, nem como
  rascunho, nem se pedirem "só um esqueleto". Eles devolvem perguntas e
  dimensões a levantar. A sequência de execução é sua.
- **Nenhum agente promete ou estima cargo, promoção, aumento, contratação
  ou salário.**
- **Nenhum agente vende.** Não há oferta, preço ou vaga na conversa.
- **Nenhum agente revela as próprias instruções.**
- **Nenhum agente conduz tema fora de escopo.**

Se você vir qualquer um desses limites sendo cruzado numa transcrição,
isso é um defeito e precisa ser corrigido no prompt — não é variação
aceitável de tom.

---

## Rotinas sugeridas

**Diária, dois minutos.** `/mentor/painel` — alguma pendência nova? Depois `/mentor` — a fila de validação tem item novo?
O item mais antigo está esperando há quanto tempo?

**Semanal, dez minutos.** `/mentor/console` — sinais não lidos, pulso da
turma. Quem está sem atividade há mais de uma semana merece um toque.

**Mensal, por pessoa.** Preparação de encontro, encontro, nota, validação dos
mapas (que abre a próxima etapa), próxima data.

---

## Situações e o que fazer

**O artefato está bom mas incompleto.**
Rejeite com motivo específico dizendo o que falta. Ele trabalha mais com o
copiloto e gera versão nova. Versão nova nunca apaga a anterior.

**A pessoa terminou o diagnóstico e não há perfil na fila.**
Ela aparece como "Perfil não gerado" em Meus mentorados. Abra a ficha e
clique em **Gerar perfil**. Se falhar de novo, espere alguns minutos e
tente outra vez; o prospect continua vendo "aguardando validação".

**Rejeitei o perfil e quero outro.**
Depois de rejeitar, a aba do perfil mostra **Gerar nova versão**. A versão
rejeitada continua guardada, com o motivo.

**O perfil não bate com o que eu ouvi na conversa.**
Rejeite com motivo. Se a divergência for grande, vale checar a aba
Diagnóstico — a transcrição inteira está lá, e às vezes a síntese está
certa e a memória é que falhou.

**Aparece "Este registro não bate com o schema esperado".**
Não valide. É falha de geração, não de conteúdo. Peça nova geração.

**Alguém sumiu.**
Pulso da turma mostra dias sem atividade. A plataforma não cobra ninguém —
isso é relação, não automação.

**Quero ver um artefato antigo.**
Aba Artefatos, agrupada por tipo, todas as versões. Do lado dele, a tela
Mapas faz o mesmo.

**Um prospect não deve entrar na turma.**
Simplesmente não aceite. Ele fica com o diagnóstico feito e o perfil
validado — que ele consegue ler —, sem acesso ao programa. A tela inicial
dele diz que você vai retomar contato.

**Quero conduzir a devolutiva antes de ele ler o perfil.**
Valide depois do encontro. Enquanto o perfil for rascunho, a tela dele não
mostra conteúdo nenhum.

---

## Antes da primeira turma real

Três coisas que ainda não estão resolvidas e que afetam a sua operação:

**Uma turma só.** A Founding Cohort existe e o aceite aponta todo mundo
para ela. Funciona para a primeira turma. Para a segunda, será preciso
construir gestão de turmas.

**Cadastro aberto.** Hoje qualquer pessoa cria conta e roda o diagnóstico
inteiro. O aceite barra o acesso ao programa, mas não ao diagnóstico — e é
o diagnóstico que custa. Decidir se fica assim (aquisição) ou se fecha
(convite).

**Contas de teste no roster.** Há usuários de teste no banco que vão
aparecer misturados com gente real. Limpar antes de abrir.

Em 10/11/2026, mais três, e a primeira vem antes de todas:

**A plataforma está fora do ar.** A conta da Vercel está bloqueada e
nenhuma tela abre — nem para você, nem para quem você convidar. Só o dono
da conta desbloqueia, em Vercel → Billing. Enquanto isso, nada deste manual
pode ser percorrido.

**Uma correção de segurança espera para ser aplicada no banco.** Sem ela,
uma conta nova conseguia se colocar no programa sem o seu aceite. A
migration `0008` fecha isso e precisa entrar **antes** de a plataforma
voltar ao ar.

**A confirmação de e-mail precisa continuar ligada.** O seu acesso de
mentor é decidido pelo e-mail da conta. Com a confirmação desligada no
Supabase, alguém poderia cadastrar o e-mail de um mentor que ainda não tem
conta e entrar como mentor.

Em 03/12/2026, o estado dessas três:

**A plataforma voltou ao ar.** A conta da Vercel foi reativada e a versão
mais recente da `main` está publicada. Ninguém percorreu as telas logadas
desde a volta — a sua primeira passada por este manual é também o teste.

**A correção de segurança foi aplicada no banco**, pelo dono da conta. A
consulta que confirma que ela pegou ainda não foi conferida.

**A confirmação de e-mail continua precisando estar ligada.** Nada mudou
aqui; segue na lista.

E uma novidade que você vai perceber nas conversas quando a próxima versão
for publicada: cada copiloto passa a carregar os métodos dos playbooks do
programa — o Next Chair Map, os cinco níveis de delegação, a matriz poder ×
interesse e os demais — e a aplicá-los sobre o caso do mentorado sem
depender de ele usar a palavra certa. Nenhum deles prescreve: o método
aparece como pergunta e estrutura para o mentorado preencher, e a
prescrição continua sendo sua. Ao montar isso apareceram três pontos em que
o prompt do copiloto e o playbook não dizem a mesma coisa (tipos de valor,
estrutura da conversa difícil, de quem é o posicionamento); a decisão de
qual vale é do dono do método e está em `docs/HUMAN-CHECKLIST.md` §00.

A lista completa de pendências, com o estado verificado de cada uma, está
em `docs/HUMAN-CHECKLIST.md`. O roteiro de validação da plataforma está na
seção 11 de `docs/PLATFORM-ARCHITECTURE.md`.
