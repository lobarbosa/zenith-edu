// As figuras dos playbooks, como dado. O arquivo do playbook só diz onde a
// figura entra (`[[figura: id]]`); o que ela mostra mora aqui, para que o
// texto de cada rótulo seja revisável sem mexer em tela.
//
// Toda figura desenha um framework que o playbook já descreve em texto ou
// tabela — nenhuma traz informação que só existe nela. Um leitor de tela, e
// o copiloto (que nunca vê figura), não perdem nada.

type Item = { label: string; text: string };

export type PlaybookFigure =
  | { kind: "cards"; caption: string; cards: Item[] }
  | { kind: "steps"; caption: string; steps: Item[] }
  | { kind: "ladder"; caption: string; axis: string; levels: Item[] }
  | {
      kind: "matrix";
      caption: string;
      xAxis: string;
      yAxis: string;
      // Na ordem de leitura: em cima à esquerda, em cima à direita, embaixo
      // à esquerda, embaixo à direita.
      cells: [Cell, Cell, Cell, Cell];
    }
  | { kind: "rings"; caption: string; rings: Item[] }
  | { kind: "curves"; caption: string; flat: Item; rising: Item; turn: string }
  | { kind: "split"; caption: string; whole: string; parts: (Item & { share: number; accent?: boolean })[]; note: string }
  | { kind: "pyramid"; caption: string; levels: Item[] }
  | { kind: "phases"; caption: string; phases: { label: string; items: string[] }[] };

type Cell = Item & { accent?: boolean };

export const PLAYBOOK_FIGURES: Record<string, PlaybookFigure> = {
  "duas-curvas": {
    kind: "curves",
    caption:
      "As duas curvas. A técnica entrega muito no começo e achata; a de negócio, pessoas e influência demora a responder e não achata. A carreira trava quando se insiste na primeira depois do ponto de troca.",
    flat: { label: "Profundidade técnica", text: "Retorno alto no início. Achata." },
    rising: { label: "Negócio, pessoas, influência", text: "Demora a responder. Não achata." },
    turn: "ponto de troca",
  },
  "next-chair-map": {
    kind: "cards",
    caption: "O Next Chair Map. Quatro dimensões; a mais fraca é onde o trabalho começa.",
    cards: [
      { label: "Cargo-alvo", text: "Qual cadeira, com que escopo de decisão, em que tipo de empresa." },
      { label: "Gap de competência", text: "O que a cadeira exige e você ainda não pratica bem." },
      { label: "Gap de percepção", text: "O que quem decide a promoção ainda não vê em você." },
      { label: "Cronograma", text: "Em que prazo isso é realista, dado o mercado e a sua situação." },
    ],
  },
  "positioning-map": {
    kind: "cards",
    caption: "O Executive Positioning Map. Cada célula se preenche com evidência, nunca com adjetivo.",
    cards: [
      { label: "Resultado", text: "Que resultado de negócio é associado ao seu nome." },
      { label: "Escopo de decisão", text: "O que você decide sem pedir aprovação." },
      { label: "Rede de percepção", text: "Quem, acima de você, fala bem do seu trabalho sem você na sala." },
      { label: "Narrativa pessoal", text: "A sua trajetória em três frases, como os outros a contam." },
    ],
  },
  "leitura-recomendacao-risco": {
    kind: "steps",
    caption: "Para recomendar. A conclusão vem antes do raciocínio; o risco de não agir é o que decide.",
    steps: [
      { label: "Leitura", text: "O diagnóstico objetivo, apoiado em dado." },
      { label: "Recomendação", text: "O que fazer, direto, sem hedging." },
      { label: "Risco de não agir", text: "O custo concreto da inação." },
    ],
  },
  "contexto-decisao-numero": {
    kind: "steps",
    caption: "Para contar uma decisão passada. Sem número no fim, a história é relato de esforço.",
    steps: [
      { label: "Contexto", text: "As restrições no momento da decisão." },
      { label: "Decisão", text: "O que foi decidido, em uma frase." },
      { label: "Número", text: "O resultado mensurável — mesmo quando foi aprendizado caro." },
    ],
  },
  "arco-de-autoridade": {
    kind: "steps",
    caption: "O arco de autoridade. O erro assumido entra como contexto de uma recomendação de hoje, nunca como autopromoção.",
    steps: [
      { label: "Competência", text: "O domínio antes do evento." },
      { label: "Erro", text: "A decisão equivocada, sem eufemismo." },
      { label: "Perda de confiança", text: "O custo real." },
      { label: "Aprendizado", text: "O que mudou na forma de decidir." },
      { label: "Reconstrução", text: "As ações para reverter." },
      { label: "Nova autoridade", text: "Por que isso o qualifica hoje." },
    ],
  },
  "pl-essencial": {
    kind: "split",
    caption: "O P&L em uma linha. As proporções são ilustrativas — o exercício é desenhar a da sua empresa.",
    whole: "Receita",
    parts: [
      { label: "Custo direto", text: "Pessoas, ferramentas, insumos. É o que a sua eficiência afeta primeiro.", share: 62 },
      { label: "Margem", text: "O que sobra. Financia crescimento, contratação e investimento.", share: 38, accent: true },
    ],
    note: "Eficiência é resultado por unidade de recurso: ela empurra a divisa para a esquerda sem mexer na receita.",
  },
  "leitura-de-decisao": {
    kind: "cards",
    caption: "As quatro perguntas para ler qualquer decisão de negócio. A quarta é a que revela desalinhamento entre áreas.",
    cards: [
      { label: "Receita", text: "Aumenta receita ou protege a que já existe?" },
      { label: "Custo", text: "Reduz custo direto ou é custo adicional?" },
      { label: "Retorno", text: "Qual o retorno esperado, e em quanto tempo?" },
      { label: "Incentivo", text: "Quem paga o custo e quem colhe o retorno?" },
    ],
  },
  "value-creation-map": {
    kind: "cards",
    caption: "O Value Creation Map. Trabalho que não encaixa em nenhuma dimensão merece a pergunta: por que está sendo priorizado?",
    cards: [
      { label: "Economia", text: "Reduziu custo ou desperdício?" },
      { label: "Receita", text: "Ajudou a gerar ou proteger receita?" },
      { label: "Risco", text: "Evitou um problema caro?" },
      { label: "Velocidade", text: "Fez algo acontecer mais rápido?" },
      { label: "Capacidade", text: "Aumentou o que o time consegue fazer?" },
    ],
  },
  "atividade-em-valor": {
    kind: "steps",
    caption: "Da atividade ao valor. Quatro perguntas transformam \"o que eu fiz\" em \"o que mudou\".",
    steps: [
      { label: "Atividade", text: "O que foi feito." },
      { label: "Número", text: "O que mudou, de quanto para quanto." },
      { label: "Prazo", text: "Em quanto tempo." },
      { label: "Interessado", text: "Quem se importa com esse número." },
    ],
  },
  "lideranca-situacional": {
    kind: "ladder",
    caption: "Liderança situacional. O estilo acompanha a maturidade da pessoa naquela tarefa — não a pessoa em geral, nem o gosto do líder.",
    axis: "maturidade da pessoa na tarefa",
    levels: [
      { label: "Diretivo", text: "Instrução específica, checkpoints frequentes." },
      { label: "Coaching", text: "Explica o porquê, pergunta antes de responder." },
      { label: "Apoiador", text: "Disponível, sem assumir o problema." },
      { label: "Delegador", text: "Define o resultado e sai do caminho." },
    ],
  },
  "conversa-dificil": {
    kind: "steps",
    caption: "A conversa difícil em quatro partes. Fato antes de interpretação; acordo antes de encerrar.",
    steps: [
      { label: "Situação", text: "Quando e onde. Fato verificável." },
      { label: "Comportamento", text: "O que foi dito ou feito." },
      { label: "Impacto", text: "A consequência concreta." },
      { label: "Próximo passo", text: "O que muda e como será acompanhado." },
    ],
  },
  "niveis-de-delegacao": {
    kind: "ladder",
    caption: "Os cinco níveis de delegação. O objetivo não é começar no cinco: é saber em que degrau cada tarefa está e subir um de cada vez.",
    axis: "autonomia de quem recebe",
    levels: [
      { label: "Instrução total", text: "Você diz o que fazer, passo a passo." },
      { label: "Pesquisar e recomendar", text: "A pessoa traz opções; você decide." },
      { label: "Agir salvo objeção", text: "A pessoa decide e avisa antes." },
      { label: "Agir e reportar", text: "A pessoa decide, executa e informa." },
      { label: "Autonomia total", text: "A pessoa decide e executa." },
    ],
  },
  "roteiro-de-delegacao": {
    kind: "cards",
    caption: "As quatro definições antes de delegar. Delegação que volta quase sempre pulou uma delas.",
    cards: [
      { label: "Resultado", text: "O que \"pronto\" significa, em termos concretos." },
      { label: "Limites", text: "Orçamento, prazo, o que não se faz sem consulta." },
      { label: "Nível", text: "Qual dos cinco, para esta tarefa e esta pessoa." },
      { label: "Cadência", text: "Quando e como a pessoa retorna." },
    ],
  },
  bluf: {
    kind: "pyramid",
    caption: "A ordem executiva. Quem decide lê o topo e resolve quanto do resto quer ouvir.",
    levels: [
      { label: "Conclusão", text: "O que a pessoa precisa saber ou decidir. Primeira frase." },
      { label: "Argumentos", text: "Os dois ou três que sustentam a conclusão." },
      { label: "Detalhe", text: "O raciocínio completo. Só se for pedido." },
    ],
  },
  audiencias: {
    kind: "cards",
    caption: "A mesma mensagem, três registros. O erro caro é levar o registro de par técnico ao board.",
    cards: [
      { label: "Par técnico", text: "Como foi feito, trade-offs, detalhe de implementação." },
      { label: "Liderança direta", text: "O que decidir, o impacto, o risco de não agir." },
      { label: "Board", text: "Resultado, número e próximo passo em uma frase." },
    ],
  },
  "quatro-circulos": {
    kind: "rings",
    caption: "Os quatro círculos. Quanto mais ao centro, menos gente e mais profundidade; é o patrocinador que move promoção.",
    rings: [
      { label: "Patrocinadores", text: "Têm poder de decisão e falam por você numa sala fechada." },
      { label: "Mentores", text: "Orientam as suas decisões de carreira." },
      { label: "Pares", text: "Mesmo nível, dentro ou fora da empresa." },
      { label: "Mercado", text: "Ampliam a sua visibilidade externa." },
    ],
  },
  "antes-durante-depois": {
    kind: "phases",
    caption: "Uma reunião de alto stakes em três tempos. A decisão se ganha no primeiro.",
    phases: [
      { label: "Antes", items: ["Objetivo único em uma frase", "Pré-alinhamento com quem pode travar", "Material enviado com antecedência", "As duas objeções mais difíceis"] },
      { label: "Durante", items: ["Abrir pela recomendação", "Leitura → Recomendação → Risco", "Sinalizar tempo e o que falta decidir", "Fechar dizendo quem faz o quê até quando"] },
      { label: "Depois", items: ["Resumo por escrito em até 24 horas", "Objeções não resolvidas registradas", "O objetivo único foi atingido?"] },
    ],
  },
  "poder-interesse": {
    kind: "matrix",
    caption: "A matriz poder × interesse. O esforço de comunicação segue o quadrante, não o volume de quem pede.",
    xAxis: "interesse no resultado",
    yAxis: "poder de decisão",
    cells: [
      { label: "Manter satisfeito", text: "Alto poder, baixo interesse. Resumos objetivos, sem sobrecarregar." },
      { label: "Gerenciar de perto", text: "Alto poder, alto interesse. Envolvimento direto e frequente.", accent: true },
      { label: "Monitorar", text: "Baixo poder, baixo interesse. Esforço mínimo." },
      { label: "Manter informado", text: "Baixo poder, alto interesse. Influencia quem decide." },
    ],
  },
};
