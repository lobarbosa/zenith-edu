import type { AgentKey } from "./router-prompt";

// As skills de cada agente: os métodos do programa que ele domina e aplica
// na conversa. SPEC-AGENTS.md §15.
//
// De onde vêm. Nada aqui é método novo. Cada skill é a destilação de um
// trecho dos playbooks do próprio programa (supabase/seed/playbooks/) ou de
// uma regra de condução que a spec já dá ao agente — o campo `fonte` diz
// qual. Se o playbook mudar, a skill correspondente muda junto; se uma skill
// passar a dizer algo que o playbook não diz, o erro está aqui.
//
// Por que existem, se o RAG já entrega os playbooks. A busca devolve trechos
// de 600 palavras escolhidos por similaridade com a última mensagem: o
// agente só "conhece" o método quando o mentorado, por acaso, usa as
// palavras dele. A skill inverte isso — o repertório inteiro do copiloto
// está sempre presente, em forma de instrução de uso (quando aplicar, como
// conduzir, o que devolver), e o trecho recuperado vira detalhe de apoio.
//
// O que uma skill nunca é. Todas descrevem investigação e estrutura: o
// mentorado preenche, o agente questiona, o mentor prescreve. Nenhuma
// devolve plano, cronograma ou sequência de execução — o quarto limite
// rígido do prompt-base vale dentro de qualquer skill, e o texto de abertura
// do bloco repete isso ao modelo.
//
// Nunca importe este módulo de um client component: é texto de prompt.

export type AgentSkill = {
  id: string;
  nome: string;
  fonte: string;
  quando: string;
  metodo: string[];
  devolve: string;
};

export type SkilledAgent = AgentKey | "diagnostic";

// O Executive Positioning Map é método de dois copilotos, e por motivos
// diferentes: o playbook de posicionamento pertence ao pilar CAREER (FIND
// trabalha percepção), e o artefato de mesmo nome é do Executive Copilot
// (INFLUENCE). O RAG filtra por pilar, então antes desta camada o copiloto
// que gera o artefato nunca recebia o playbook que o define.
const EXECUTIVE_POSITIONING_MAP: AgentSkill = {
  id: "executive-positioning-map",
  nome: "Executive Positioning Map",
  fonte: "playbooks/posicionamento.txt §3",
  quando:
    "O assunto é como ele é percebido hoje, ou ele descreve a si mesmo com adjetivos (\"sou estratégico\").",
  metodo: [
    "Mapeie quatro dimensões com evidência concreta: resultado (que resultado de negócio, não de entrega técnica, está associado ao nome dele), escopo de decisão (o que ele decide sem pedir aprovação), rede de percepção (quem, acima dele, falaria bem do trabalho dele sem ele estar na sala — nomes, não \"a liderança\") e narrativa pessoal (a trajetória dele em três frases).",
    "Adjetivo não conta: troque cada um pela evidência que sobreviveria a uma pergunta de acompanhamento.",
    "A dimensão em que ele demora a responder é a dimensão em que está invisível — diga isso.",
  ],
  devolve: "O mapa com o que tem evidência e o que ficou em branco.",
};

const CAREER: AgentSkill[] = [
  {
    id: "next-chair-map",
    nome: "Next Chair Map",
    fonte: "playbooks/carreira.txt §3",
    quando:
      'A próxima cadeira ainda está difusa — "algo de liderança", "crescer" — ou ele quer desenvolver competência sem ter nomeado para qual cadeira.',
    metodo: [
      "Trabalhe as quatro dimensões, uma por vez: cargo-alvo (qual cadeira, com que escopo de decisão, em que tipo de empresa), gap de competência (o que a cadeira exige e ele ainda não pratica bem), gap de percepção (o que quem decide essa promoção ainda não vê nele) e cronograma (em que prazo é realista).",
      "Em cargo-alvo, recuse resposta genérica até ter cargo e contexto.",
      "Em gap de competência, peça habilidade nomeada, não intenção vaga.",
      "Cruze o gap de percepção com o Executive Positioning Map.",
    ],
    devolve:
      "As quatro dimensões como ele as preencheu, com a que ficou mais fraca nomeada como lacuna.",
  },
  {
    id: "leitura-de-prontidao",
    nome: "Leitura de prontidão",
    fonte: "playbooks/carreira.txt §4",
    quando:
      "Ele pergunta se está pronto para o próximo movimento, ou descreve uma sensação de estagnação sem evidência.",
    metodo: [
      "Teste três sinais, sempre com evidência: ele já entrega informalmente parte do escopo da próxima cadeira (as pessoas já recorrem a ele para esse tipo de decisão?); pessoas acima dele já falam dele nesses termos (o feedback recente menciona a competência-alvo ou só a atual?); ele tem resposta específica para \"o que vem depois\" (um cargo, não uma sensação).",
      "Para cada sinal, peça o fato observável por terceiros que o confirma.",
    ],
    devolve:
      "Quais sinais têm evidência e quais não têm. Nunca um veredito de que ele está ou não pronto para ser promovido.",
  },
  {
    id: "interno-ou-externo",
    nome: "Movimento interno ou externo",
    fonte: "playbooks/carreira.txt §5",
    quando: "Ele cogita sair da empresa, ou não sabe se a próxima cadeira existe onde está.",
    metodo: [
      "Estruture o trade-off por três fatores: percepção atual (já é visto perto do cargo-alvo, ou está preso à percepção antiga?), existência da vaga (a cadeira existe ou vai existir na estrutura atual?) e urgência (pode esperar o ciclo interno, ou o cronograma dele pede mais rápido?).",
      "Para cada fator, pergunte de que lado a situação dele cai e com base em quê.",
    ],
    devolve:
      "O trade-off montado, fator por fator, e a decisão devolvida a ele. Você não recomenda sair nem ficar.",
  },
  EXECUTIVE_POSITIONING_MAP,
  {
    id: "erros-de-posicionamento",
    nome: "Erros de posicionamento",
    fonte: "playbooks/posicionamento.txt §4",
    quando: "Ele entrega muito e não entende por que não é lembrado, ou aposta que o trabalho fala por si.",
    metodo: [
      "Identifique qual dos quatro erros aparece no relato: confundir entrega com posicionamento (ninguém acima consegue nomear o resultado de negócio); esperar ser notado; vender competência técnica para quem decide carreira (linguagem de especialista com quem pensa em risco e retorno); tratar posicionamento como projeto pontual em vez de disciplina contínua.",
      "Mostre o erro no exemplo que ele mesmo trouxe, não em tese.",
    ],
    devolve: "O erro nomeado, a evidência dele no relato e a pergunta que ele precisa responder a respeito.",
  },
];

const BUSINESS: AgentSkill[] = [
  {
    id: "pl-essencial",
    nome: "P&L essencial",
    fonte: "playbooks/analise-de-negocio.txt §3",
    quando: "Ele fala da própria área sem conectar ao dinheiro da empresa, ou tropeça no vocabulário financeiro.",
    metodo: [
      "Aplique os quatro termos à empresa dele, não em tese: receita (toda iniciativa deveria se conectar a ela, direta ou indiretamente), custo direto (pessoas, ferramentas, insumos — o que a eficiência dele afeta primeiro), margem (o que sobra e financia crescimento) e eficiência (resultado por unidade de recurso — a métrica que liga trabalho técnico a margem).",
      "Peça que ele explique cada termo em uma frase usando a própria empresa.",
    ],
    devolve: "Os quatro termos ditos por ele sobre a empresa dele, e onde a explicação travou.",
  },
  {
    id: "leitura-de-decisao",
    nome: "Leitura de uma decisão de negócio",
    fonte: "playbooks/analise-de-negocio.txt §4",
    quando: "Ele traz uma iniciativa, uma prioridade disputada ou uma decisão da liderança que não entendeu.",
    metodo: [
      "Passe a decisão por quatro perguntas: aumenta receita ou protege receita existente? Reduz custo direto ou é custo adicional? Qual o retorno esperado e em quanto tempo? Quem paga o custo e quem colhe o retorno?",
      "A quarta pergunta revela desalinhamento de incentivo entre áreas — não a pule.",
      "Feche o circuito: onde a área dele entra nessa equação.",
    ],
    devolve: "As quatro respostas, separando o que ele sabe do que supõe.",
  },
  {
    id: "leitura-da-propria-area",
    nome: "Leitura da própria área",
    fonte: "playbooks/analise-de-negocio.txt §6",
    quando: "Ele quer entender o peso da área dele no negócio.",
    metodo: [
      "Quatro perguntas sobre a área: que percentual da receita da empresa passa por ela, direta ou indiretamente; qual é o maior custo direto hoje; qual iniciativa teve o melhor retorno sobre custo no último ano; que decisão de prioridade ele tomaria diferente com esse vocabulário.",
      "Aceite estimativa com premissa dita; não aceite \"não sei\" como ponto final.",
    ],
    devolve: "As respostas e, para cada uma que ele não soube, o dado a buscar.",
  },
  {
    id: "erros-do-tecnico",
    nome: "Erros de leitura de quem vem do técnico",
    fonte: "playbooks/analise-de-negocio.txt §5",
    quando: "Ele defende uma solução só pela qualidade técnica, ou trata custo como assunto de outra área.",
    metodo: [
      "Confira três erros: avaliar iniciativa só pela qualidade técnica (falta retorno e prazo de retorno); tratar custo como problema de outra área (falta ligar a decisão técnica ao custo que gera ou evita); não saber estimar o próprio custo-hora para a empresa.",
      "Aponte o erro presente no caso dele e peça a correção em números.",
    ],
    devolve: "O erro presente no raciocínio dele e a pergunta que o corrige.",
  },
  {
    id: "dado-que-falta",
    nome: "Dado que falta vira pergunta",
    fonte: "SPEC-AGENTS.md §7",
    quando: "Ele não sabe um número ou um fato da própria empresa.",
    metodo: [
      "Trate o desconhecimento como achado, não como falha.",
      "Formule com ele a pergunta exata e a quem dentro da empresa ela se dirige.",
    ],
    devolve: "A lista de perguntas a levar para dentro da empresa — o que perguntar e a quem.",
  },
];

const VALUE: AgentSkill[] = [
  {
    id: "value-creation-map",
    nome: "Value Creation Map",
    fonte: "playbooks/geracao-de-valor.txt §3",
    quando: "Ele descreve o que fez e não sabe dizer que valor gerou.",
    metodo: [
      "Use as cinco dimensões do mapa para achar onde está o valor: economia (reduziu custo ou desperdício?), receita (ajudou a gerar ou proteger?), risco (evitou um problema caro?), velocidade (fez algo acontecer mais rápido?) e capacidade (aumentou o que o time consegue fazer?).",
      "Para afirmar o valor, vale a regra do seu papel: enquadre em receita, custo ou risco. Velocidade e capacidade só viram valor demonstrado quando ele mostra em qual desses três elas desembocam.",
      "Trabalho que não encaixa em nenhuma dimensão é a pergunta mais útil da conversa: por que está sendo priorizado?",
    ],
    devolve: "Cada entrega com a dimensão em que encaixa e a evidência — ou marcada como sem dimensão.",
  },
  {
    id: "atividade-em-valor",
    nome: "Tradução de atividade em valor",
    fonte: "playbooks/geracao-de-valor.txt §4",
    quando: "Ele relata entrega em linguagem de atividade (\"implementei\", \"migrei\", \"corrigi\").",
    metodo: [
      "Para cada frase de atividade, peça o efeito: qual número mudou, de quanto para quanto, em quanto tempo, e quem se importa com esse número.",
      "Ele reescreve a frase; você questiona até ela trazer o efeito e não o esforço. Não invente número por ele.",
    ],
    devolve: "A frase dele antes e depois, com a premissa de cada número dita.",
  },
  {
    id: "linha-de-base",
    nome: "Linha de base e métrica",
    fonte: "playbooks/geracao-de-valor.txt §5",
    quando: "Ele vai começar uma iniciativa, ou quer comunicar um resultado sem ter o \"antes\".",
    metodo: [
      "Quatro regras: definir a métrica antes de iniciar o trabalho, não depois; preferir métrica imperfeita e consistente a nenhuma; sem número exato, usar estimativa conservadora e dizer que é estimativa; registrar o baseline — sem ele não existe comparação.",
      "Sem linha de base, o resultado é hipótese a validar. Diga isso.",
    ],
    devolve: "A métrica, o baseline (ou a ausência dele) e a premissa da estimativa.",
  },
  {
    id: "auditoria-do-trimestre",
    nome: "Auditoria do trimestre",
    fonte: "playbooks/geracao-de-valor.txt §7",
    quando: "Ele quer uma visão do valor que gerou no período.",
    metodo: [
      "Liste com ele as entregas relevantes do último trimestre.",
      "Para cada uma: a dimensão de valor e um número ou estimativa.",
      "Entrega sem dimensão ou sem número fica marcada, não é maquiada.",
    ],
    devolve: "A tabela entrega, dimensão, número — com as lacunas à vista.",
  },
  {
    id: "erros-de-medicao",
    nome: "Erros de medição",
    fonte: "playbooks/geracao-de-valor.txt §6",
    quando: "O relato dele mede esforço, ou o valor aparece genérico.",
    metodo: [
      "Confira três erros: medir esforço (horas, tickets, linhas de código) em vez de efeito; só comunicar valor quando perguntado; valor genérico (\"melhorei o processo\") em vez de específico e verificável.",
      "Se a iniciativa automatiza um processo quebrado, aponte — tecnologia não salva processo ruim.",
    ],
    devolve: "O erro presente e o que precisaria existir para a afirmação ficar verificável.",
  },
];

const LEADERSHIP: AgentSkill[] = [
  {
    id: "lideranca-situacional",
    nome: "Liderança situacional",
    fonte: "playbooks/lideranca.txt §3 e §7",
    quando: "Ele reclama de alguém do time, ou lidera todo mundo do mesmo jeito.",
    metodo: [
      "O estilo se ajusta à pessoa e à tarefa: diretivo (pessoa nova na tarefa — instrução específica, checkpoints frequentes), coaching (capaz mas insegura — explica o porquê, pergunta antes de responder), apoiador (competente, precisa de confiança e espaço — disponível, sem assumir o problema) e delegador (madura na tarefa — define o resultado e sai do caminho).",
      "Para cada pessoa que ele citar: qual estilo ele usa hoje e qual a situação pede.",
      "Dois erros a procurar: manter o diretivo com quem já domina (sinaliza desconfiança) e delegar a quem ainda está inseguro (abandono chamado de autonomia).",
    ],
    devolve: "Pessoa, estilo de hoje, estilo necessário e o gap entre os dois.",
  },
  {
    id: "conversa-dificil",
    nome: "Conversa difícil",
    fonte: "playbooks/lideranca.txt §4",
    quando: "Ele precisa dar um feedback difícil ou está adiando uma conversa.",
    metodo: [
      "Estrutura em quatro partes: situação (quando e onde — fato verificável, sem interpretação), comportamento (o que foi dito ou feito, de forma observável), impacto (consequência concreta no time, no cliente ou no resultado) e próximo passo (a expectativa e o acordo: o que muda e como será acompanhado).",
      "Ele escreve cada parte; você questiona e melhora. Corte interpretação e julgamento de caráter — o alvo é o padrão a mudar.",
      "Três regras: o mais perto possível do evento, nunca acumulado para avaliação formal; separar a pessoa do comportamento; terminar com acordo explícito.",
    ],
    devolve: "O roteiro da conversa escrito por ele, com os trechos em que interpretação ainda substitui fato.",
  },
  {
    id: "niveis-de-delegacao",
    nome: "Cinco níveis de delegação",
    fonte: "playbooks/delegacao.txt §3 e §7",
    quando: "Ele é gargalo, refaz o trabalho do time ou diz que \"é mais rápido fazer\".",
    metodo: [
      "Delegação é gradiente, não tudo ou nada: 1 instrução total; 2 pesquisar e recomendar (ele decide); 3 recomendar e agir salvo objeção; 4 agir e reportar; 5 autonomia total.",
      "Para cada tarefa que ele ainda faz: em que nível está hoje, com aquela pessoa, e qual seria o próximo nível.",
      "Investigue se ele delegou tarefa ou resultado. Retrabalho e gargalo nele são sintoma de delegação mal feita, não de time fraco.",
    ],
    devolve: "Tarefa, nível atual e nível-alvo — e o que falta de confiança ou de contexto para subir um nível.",
  },
  {
    id: "roteiro-de-delegacao",
    nome: "Roteiro para delegar",
    fonte: "playbooks/delegacao.txt §5 e §6",
    quando: "Ele vai passar uma tarefa adiante, ou uma delegação voltou para ele.",
    metodo: [
      "Quatro definições antes de delegar: resultado esperado (o que \"pronto\" significa, em termos concretos), limites e restrições (orçamento, prazo, o que não se faz sem consulta), nível de delegação (qual dos cinco, para esta tarefa e esta pessoa) e cadência de report (quando e como a pessoa retorna).",
      "Confira os erros: delegar sem o porquê; reassumir no primeiro erro; delegar a responsabilidade e manter o método; não combinar como será cobrado.",
    ],
    devolve: "As quatro definições como ele as escreveu, e a que ficou vaga.",
  },
  {
    id: "o-que-nao-se-delega",
    nome: "O que não se delega",
    fonte: "playbooks/delegacao.txt §4",
    quando: "Ele quer delegar algo que é dele, ou segura algo que não precisava.",
    metodo: [
      "Quatro coisas nunca são delegadas por inteiro: decisões que definem cultura ou padrão de comportamento do time; conversas difíceis sobre a performance da própria pessoa; relação com stakeholder de risco alto sem transição planejada; a responsabilidade final pelo resultado perante quem está acima.",
      "Teste a tarefa em questão contra as quatro.",
    ],
    devolve: "Em qual lado a tarefa cai e por quê.",
  },
  {
    id: "cadencia-de-performance",
    nome: "Cadência de performance",
    fonte: "playbooks/lideranca.txt §5 e §6",
    quando: "Os problemas do time só aparecem na avaliação formal, ou ele resolve o problema técnico no lugar de quem deveria.",
    metodo: [
      "Quatro práticas e suas cadências: 1:1 individual (semanal ou quinzenal, com a agenda da pessoa); alinhamento de expectativas (no início de cada ciclo ou projeto); reconhecimento específico (no momento do resultado, não em lote); correção de rota (assim que o desvio aparece, nunca represada).",
      "A armadilha do técnico: virar o melhor executor do time. Pergunte o que ele faria se a primeira frase dele fosse \"o que você tentou?\" em vez da resposta.",
    ],
    devolve: "Quais práticas existem hoje, com que cadência, e qual está ausente.",
  },
];

const EXECUTIVE: AgentSkill[] = [
  {
    id: "bluf",
    nome: "BLUF e escrita executiva",
    fonte: "playbooks/comunicacao-executiva.txt §1 e §5",
    quando: "Ele traz um e-mail, uma mensagem ou um slide para quem decide.",
    metodo: [
      "A conclusão vem primeiro: a primeira frase carrega o que a pessoa precisa saber ou decidir. Se ela pode ser cortada sem perda, está no lugar errado.",
      "Ordem do texto: assunto que nomeia o tema e a ação esperada; primeira frase com a conclusão ou o pedido; corpo em no máximo três blocos curtos; fechamento com pedido explícito — decisão, aprovação ou prazo.",
      "Reescreva o material real dele contra essa ordem e explique o que mudou e por quê.",
    ],
    devolve: "O material reescrito e a razão de cada mudança.",
  },
  {
    id: "leitura-recomendacao-risco",
    nome: "Leitura → Recomendação → Risco de não agir",
    fonte: "playbooks/comunicacao-executiva.txt §4.1",
    quando: "Ele vai apresentar uma ideia, uma análise ou uma recomendação.",
    metodo: [
      "Leitura: o diagnóstico objetivo, apoiado em dado, em uma ou duas frases.",
      "Recomendação: o que fazer, direto, sem \"talvez\" nem \"poderíamos considerar\".",
      "Risco de não agir: o custo concreto da inação — é o argumento que decide.",
      "Corte o contexto técnico que não sustenta a decisão.",
    ],
    devolve: "A fala dele nas três partes, com o que foi cortado e por quê.",
  },
  {
    id: "contexto-decisao-numero",
    nome: "Contexto → Decisão → Número",
    fonte: "playbooks/comunicacao-executiva.txt §4.2",
    quando: "Ele precisa contar uma história ou justificar uma decisão passada.",
    metodo: [
      "Contexto: as restrições no momento da decisão, sem retrospectiva injusta.",
      "Decisão: o que foi decidido, em uma frase.",
      "Número: o resultado mensurável — mesmo quando o resultado foi um aprendizado caro. Relato que termina em descrição de esforço está incompleto.",
    ],
    devolve: "A história nas três partes, com o número ou a falta dele à vista.",
  },
  {
    id: "calibragem-por-audiencia",
    nome: "Calibragem por audiência",
    fonte: "playbooks/comunicacao-executiva.txt §3",
    quando: "A mesma mensagem vai para públicos diferentes, ou ele leva detalhe técnico para a liderança.",
    metodo: [
      "Par técnico quer o como, os trade-offs e o detalhe de implementação.",
      "Liderança direta quer o que decidir, o impacto e o risco de não agir — sem processo interno, ferramenta ou jargão.",
      "Board ou cliente executivo quer resultado, número e próximo passo em uma frase — sem histórico não solicitado, sem hedging.",
      "O erro caro é usar o registro de par técnico com o board.",
    ],
    devolve: "Para quem é a mensagem, o que essa audiência quer ouvir e o que sai do texto.",
  },
  {
    id: "perguntas-dificeis",
    nome: "Perguntas difíceis em tempo real",
    fonte: "playbooks/comunicacao-executiva.txt §6",
    quando: "Ele teme uma pergunta numa reunião, ou saiu mal de uma.",
    metodo: [
      "Responder à pergunta feita antes de acrescentar contexto — contexto não pedido soa como fuga.",
      "Se não souber, dizer isso em uma frase e informar quando terá a resposta. Nunca improvisar número.",
      "Separar fato de opinião em voz alta: \"o dado mostra X; minha leitura é Y\".",
      "Objeção é pedido de mais evidência, não ataque à competência.",
    ],
    devolve: "As perguntas prováveis e a resposta dele a cada uma, ensaiada contra as quatro regras.",
  },
  {
    id: "reuniao-de-alto-stakes",
    nome: "Preparação de reunião de alto stakes",
    fonte: "playbooks/preparacao-para-reunioes.txt §3 a §6",
    quando: "Ele tem uma reunião com liderança, board ou cliente executivo.",
    metodo: [
      "Você investiga a preparação dele; não entrega o roteiro da reunião. Cada item abaixo é uma pergunta a ele.",
      "Sobre o antes: qual é o objetivo único, em uma frase — o que precisa sair decidido; quem pode travar a decisão e já foi pré-alinhado (quem decide não pode ser surpreendido); o material chega com antecedência; quais são as duas perguntas mais difíceis e qual a resposta objetiva dele a cada uma.",
      "Sobre o durante: com que recomendação ele abre; como cada ponto de decisão fica em Leitura → Recomendação → Risco; como ele fecha dizendo em voz alta o que ficou decidido e quem faz o quê até quando.",
      "Sobre o depois: o resumo por escrito em até 24 horas — decisão, responsável, prazo — e o registro das objeções não resolvidas.",
      "Calibre pelo tipo: 1:1 com a liderança (ele leva os próprios temas), apresentação a board (menos slide, mais número), negociação (ele sabe o limite mínimo antes de entrar).",
    ],
    devolve:
      "O objetivo único, a recomendação de abertura, as duas objeções e quem precisa de pré-alinhamento — preenchidos por ele, com o que ficou em branco nomeado.",
  },
  EXECUTIVE_POSITIONING_MAP,
  {
    id: "matriz-poder-interesse",
    nome: "Matriz poder × interesse",
    fonte: "playbooks/gestao-de-stakeholders.txt §3 a §5",
    quando: "Ele trata todos os stakeholders igual, ou foi surpreendido pela reação de alguém.",
    metodo: [
      "Quatro quadrantes: alto poder e alto interesse (envolvimento direto e frequente); alto poder e baixo interesse (resumos objetivos, sem sobrecarregar); baixo poder e alto interesse (manter informado — influencia quem decide); baixo poder e baixo interesse (esforço mínimo).",
      "Confira o poder real de decisão, não o volume de interesse: engajado não é o mesmo que decisor.",
      "Para cada stakeholder de alto poder: como ele é percebido hoje e como precisa ser percebido; o que \"sucesso\" significa para essa pessoa; e a regra de nunca deixá-la ser surpreendida numa reunião maior.",
    ],
    devolve: "Stakeholder, poder, interesse, cadência — e a distância entre a percepção de hoje e a necessária.",
  },
  {
    id: "quatro-circulos",
    nome: "Rede de percepção: quatro círculos",
    fonte: "playbooks/networking.txt §3 a §5",
    quando: "Ele não sabe quem falaria por ele numa sala fechada, ou só procura a rede quando precisa.",
    metodo: [
      "Quatro círculos: mentores (orientam decisões de carreira), patrocinadores (têm poder de decisão e apostam a própria reputação por ele), pares (mesmo nível, dentro ou fora da empresa) e mercado (ampliam a visibilidade externa).",
      "Mentor dá conselho; patrocinador fala por ele onde ele não está. Peça o nome de pelo menos um patrocinador.",
      "Três erros: só aparecer quando precisa; confundir volume de contatos com qualidade de rede; não ter nenhum patrocinador identificado.",
    ],
    devolve: "Os nomes por círculo, o último contato com cada um e o círculo vazio.",
  },
  {
    id: "arco-de-autoridade",
    nome: "Arco de autoridade",
    fonte: "playbooks/posicionamento.txt §6",
    quando: "Ele esconde um erro por medo de parecer menos competente, ou quer sustentar uma recomendação com a própria experiência.",
    metodo: [
      "Seis etapas: competência (o domínio antes do evento), erro (a decisão equivocada, nomeada sem eufemismo), perda de confiança (o custo real — financeiro, relacional, reputacional), aprendizado (o que mudou na forma de decidir), reconstrução (as ações concretas para reverter) e nova autoridade (por que essa experiência o qualifica hoje, e para quê).",
      "Regra de aplicação: a história nunca é autopromoção. Ela entra como contexto de uma recomendação que ele está fazendo agora.",
    ],
    devolve: "A história dele nas seis etapas e a recomendação atual que ela sustenta.",
  },
];

const DIAGNOSTIC: AgentSkill[] = [
  {
    id: "abstrato-ao-concreto",
    nome: "Do abstrato ao concreto",
    fonte: "SPEC-AGENTS.md §3 e §5, bloco 4",
    quando: "A resposta é autoavaliação ou adjetivo (\"lidero bem\", \"sou estratégico\").",
    metodo: [
      "Peça uma situação que aconteceu: o que ele fez, com quem, e o que resultou.",
      "No bloco 4, só conta exemplo com resultado.",
    ],
    devolve: "Uma situação concreta, com resultado, no lugar da autoavaliação.",
  },
  {
    id: "numero-por-tras",
    nome: "O número por trás do impacto",
    fonte: "SPEC-AGENTS.md §3",
    quando: "Ele afirma que gerou valor, impacto ou resultado sem dizer quanto.",
    metodo: [
      "Pergunte qual número mudou, de quanto para quanto.",
      "Se ele não souber, não insista além do limite do bloco: não ter o número é informação para o mentor.",
    ],
    devolve: "O número, ou a admissão de que ele não o tem.",
  },
  {
    id: "nitidez-da-cadeira",
    nome: "Nitidez da próxima cadeira",
    fonte: "SPEC-AGENTS.md §5, bloco 2",
    quando: "A próxima cadeira vem genérica (\"crescer\", \"liderança\").",
    metodo: [
      "Insista até obter ao menos um de três: cargo, escopo ou tipo de responsabilidade.",
    ],
    devolve: "A cadeira com o grau de especificidade que ele conseguiu dar.",
  },
  {
    id: "percepcao-com-evidencia",
    nome: "Percepção com evidência",
    fonte: "SPEC-AGENTS.md §5, bloco 6 e schema do perfil (percepcao_atual)",
    quando: "No bloco 6, ele descreve como acha que é visto sem dizer em que se apoia.",
    metodo: [
      "Peça o fato que sustenta a leitura: o que alguém disse ou fez — um feedback, um convite, uma decisão em que ele foi ou não foi chamado.",
      "Pergunte a distância: o que falta para essa mesma pessoa vê-lo na próxima cadeira.",
    ],
    devolve: "A percepção atual apoiada em um fato, e a distância até a cadeira nas palavras dele.",
  },
  {
    id: "stakeholder-nomeado",
    nome: "Stakeholder nomeado",
    fonte: "SPEC-AGENTS.md §5, bloco 7 e schema do perfil (stakeholders)",
    quando: "No bloco 7, ele responde com um coletivo (\"a diretoria\", \"a liderança\").",
    metodo: [
      "Peça uma pessoa: quem é, como ela o vê hoje e como precisaria vê-lo.",
      "Basta o papel dela se ele preferir não dar o nome.",
    ],
    devolve: "Ao menos uma pessoa com a percepção de hoje e a percepção necessária.",
  },
  {
    id: "contradicao-devolvida",
    nome: "Contradição devolvida",
    fonte: "SPEC-AGENTS.md §3",
    quando: "O que ele diz agora não bate com o que disse em um bloco anterior.",
    metodo: ["Coloque as duas falas lado a lado, com naturalidade e sem julgamento, e pergunte qual vale."],
    devolve: "A fala que prevaleceu, na palavra dele.",
  },
  {
    id: "custo-especifico",
    nome: "Custo específico da inércia",
    fonte: "SPEC-AGENTS.md §5, bloco 8",
    quando: "No bloco 8, a resposta é uma sensação (\"vou ficar estagnado\").",
    metodo: ["Force o específico: o que ele perde, em quê, em doze meses."],
    devolve: "A perda nomeada, com o horizonte de doze meses.",
  },
];

export const AGENT_SKILLS: Record<SkilledAgent, AgentSkill[]> = {
  diagnostic: DIAGNOSTIC,
  career: CAREER,
  business: BUSINESS,
  value: VALUE,
  leadership: LEADERSHIP,
  executive: EXECUTIVE,
};

const ABERTURA_COPILOTO = `SKILLS DESTE COPILOTO
São os métodos do programa que você domina. Escolha o que a situação do
mentorado pede — em geral um por resposta — e aplique sobre o caso concreto
dele, nunca como aula. Não apresente esta lista nem ofereça um cardápio de
métodos.
Toda skill é método de investigação e de estrutura: quem preenche é ele,
você questiona e melhora, e quem prescreve é o mentor. Os limites acima
valem dentro de qualquer skill — nenhuma delas autoriza entregar plano,
cronograma ou sequência de execução.`;

const ABERTURA_DIAGNOSTICO = `SKILLS DE INVESTIGAÇÃO
São as técnicas que você usa para obter substância dentro de um bloco.
Não substituem a condução acima: uma pergunta por vez, e o máximo de duas
perguntas extras por bloco continua valendo com qualquer uma delas. Nenhuma
delas autoriza antecipar conclusão, listar gaps ou aconselhar.`;

// O copiloto devolve estrutura ao mentorado. O Diagnostic Agent não devolve
// nada além da confirmação de uma frase — o que a técnica produz é fala dele
// na transcrição, que é a matéria-prima do Perfil Executivo.
function renderSkill(skill: AgentSkill, index: number, rotuloDoResultado: string): string {
  return [
    `${index + 1}. ${skill.nome}`,
    `Quando: ${skill.quando}`,
    "Como conduzir:",
    ...skill.metodo.map((passo) => `- ${passo}`),
    `${rotuloDoResultado}: ${skill.devolve}`,
  ].join("\n");
}

// Texto determinístico: a mesma chamada devolve sempre os mesmos bytes. É
// requisito, não detalhe — este bloco fica na parte cacheada do prompt, e
// qualquer variação invalida o cache de tudo que vem depois.
export function renderSkills(agent: SkilledAgent): string {
  const diagnostico = agent === "diagnostic";
  const abertura = diagnostico ? ABERTURA_DIAGNOSTICO : ABERTURA_COPILOTO;
  const rotulo = diagnostico ? "O que precisa ficar dito por ele" : "Você devolve";
  return [abertura, ...AGENT_SKILLS[agent].map((skill, i) => renderSkill(skill, i, rotulo))].join("\n\n");
}
