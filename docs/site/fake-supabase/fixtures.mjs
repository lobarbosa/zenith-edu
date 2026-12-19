// Dados sintéticos — nenhuma pessoa real. Nomes e e-mails são de exemplo.
const d = (s) => new Date(s).toISOString();
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const IDS = {
  cohort: id(1),
  mentor: id(10),
  ana: "0855d5be-c6c0-4ea3-8d5f-68c26eab22b1",
  rafael: id(12),
  carolina: id(13),
};

// Chave = e-mail de login do script de capturas; `email` é o que a plataforma exibe.
export const USERS = {
  "mentor@exemplo.com": { id: id(110), key: "mentor", email: "mentor@exemplo.com" },
  "mentorado.ativo.teste@example.com": { id: id(111), key: "ana", email: "ana.ribeiro@exemplo.com" },
  "rafael.tavares@exemplo.com": { id: id(112), key: "rafael", email: "rafael.tavares@exemplo.com" },
  "mentorado.prospect.teste@example.com": { id: id(113), key: "carolina", email: "carolina.menezes@exemplo.com" },
};

const perfilAna = {
  trajetoria:
    "Quinze anos em dados e engenharia, os últimos seis liderando a plataforma de dados de uma varejista de médio porte. Cresceu entregando migrações difíceis e é a pessoa a quem a empresa recorre quando o prazo aperta.",
  momento_atual:
    "Diretora de engenharia de dados, reportando ao CTO. Entrega bem, mas diz que o trabalho virou manutenção de reputação: o que a trouxe até aqui não é o que o próximo nível vai pedir.",
  proxima_cadeira: {
    declarada:
      "Liderar a área de dados e produto digital, com orçamento próprio e assento no comitê executivo.",
    nitidez: "media",
  },
  gaps: [
    {
      titulo: "Orçamento nunca defendido",
      evidencia:
        "Em duas rodadas de planejamento o orçamento foi apresentado pelo CTO; ela respondeu às perguntas técnicas.",
      impacto:
        "Quem decide sobre a próxima cadeira não a viu sustentar uma escolha de alocação diante de pares.",
    },
    {
      titulo: "Narrativa de valor em termos técnicos",
      evidencia:
        "Descreve resultados por latência, custo de nuvem e volume processado; não por receita protegida ou decisão acelerada.",
      impacto: "O que ela entrega é reconhecido, mas não é traduzido em valor para o negócio.",
    },
    {
      titulo: "Rede concentrada na tecnologia",
      evidencia:
        "Dos oito interlocutores que citou como relevantes, seis estão em tecnologia; nenhum em finanças ou comercial.",
      impacto: "O comitê executivo conhece a entrega, não a pessoa.",
    },
  ],
  evidencias_de_preparo: [
    "Liderou a migração do data warehouse sem parada de operação",
    "Formou duas lideranças que hoje conduzem times sozinhas",
  ],
  competencias_a_evoluir: ["Leitura de negócio", "Comunicação executiva", "Construção de patrocínio"],
  percepcao_atual: {
    como_e_visto: "Referência técnica confiável e discreta.",
    distancia_da_proxima_cadeira:
      "Falta ser vista decidindo sobre prioridade de negócio, não só sobre execução.",
  },
  stakeholders: [
    {
      quem: "CTO",
      percepcao_atual: "Executora excelente, que não precisa de supervisão.",
      percepcao_necessaria: "Par estratégico que o representa em fóruns de negócio.",
    },
    {
      quem: "Diretor financeiro",
      percepcao_atual: "Quase não a conhece além dos relatórios.",
      percepcao_necessaria: "Parceira que entende o custo do capital investido em dados.",
    },
  ],
  custo_da_inercia_12m:
    "Em doze meses, a janela de reorganização da diretoria técnica pode se fechar com a posição já definida por quem estiver mais visível.",
  sinais_para_o_mentor: [
    "Minimiza as próprias entregas quando fala em terceira pessoa",
    "Resistência a se expor em fóruns de negócio: 'não é minha praia'",
  ],
  confianca_do_diagnostico: "alta",
};

const perfilRafael = {
  ...perfilAna,
  trajetoria:
    "Doze anos em operações logísticas, passando por três empresas. Subiu rápido por resultado, mas trocou de empresa antes de consolidar uma posição.",
  momento_atual:
    "Gerente sênior de operações em uma empresa em reestruturação; sente que o teto da posição atual chegou.",
  proxima_cadeira: { declarada: "Algo maior na operação, ainda sem forma definida.", nitidez: "baixa" },
  confianca_do_diagnostico: "media",
};

const mentees = [
  {
    id: IDS.ana, user_id: USERS["mentorado.ativo.teste@example.com"].id,
    email: "ana.ribeiro@exemplo.com",
    created_at: d("2026-10-20T12:00:00Z"), papel: "mentorado", aceito_em: d("2026-11-05T12:00:00Z"),
    nome: "Ana", sobrenome: "Ribeiro", cargo: "Diretora de Engenharia de Dados", empresa: "Varejista de médio porte",
    linkedin: "linkedin.com/in/exemplo-ana", telefone: "+55 11 90000-0001", data_nascimento: "1985-03-14",
    carreira_inicio_ano: 2009, consentimento_em: d("2026-10-20T12:30:00Z"), consentimento_versao: "2026-12-11",
    cohort_id: IDS.cohort,
  },
  {
    id: IDS.rafael, user_id: USERS["rafael.tavares@exemplo.com"].id, email: "rafael.tavares@exemplo.com",
    created_at: d("2026-11-18T12:00:00Z"), papel: "prospect", aceito_em: null,
    nome: "Rafael", sobrenome: "Tavares", cargo: "Gerente Sênior de Operações", empresa: "Operadora logística",
    linkedin: "linkedin.com/in/exemplo-rafael", telefone: "+55 21 90000-0002", data_nascimento: "1987-08-02",
    carreira_inicio_ano: 2014, consentimento_em: d("2026-11-18T12:30:00Z"), consentimento_versao: "2026-12-11",
    cohort_id: null,
  },
  {
    id: IDS.carolina, user_id: USERS["mentorado.prospect.teste@example.com"].id,
    email: "carolina.menezes@exemplo.com",
    created_at: d("2026-12-03T12:00:00Z"), papel: "prospect", aceito_em: null,
    nome: null, sobrenome: null, cargo: null, empresa: null, consentimento_em: null,
    consentimento_versao: null, cohort_id: null,
  },
];

const sAna = id(201), sRafael = id(202);
const diagnostic_sessions = [
  { id: sAna, mentee_id: IDS.ana, status: "concluida", current_block: 8, started_at: d("2026-10-20T13:00:00Z"),
    completed_at: d("2026-10-22T15:00:00Z"), input_tokens: 61200, output_tokens: 9800, custo_usd: 0.41 },
  { id: sRafael, mentee_id: IDS.rafael, status: "concluida", current_block: 8, started_at: d("2026-11-18T13:00:00Z"),
    completed_at: d("2026-11-19T15:00:00Z"), input_tokens: 58000, output_tokens: 9100, custo_usd: 0.39 },
];

const dialogo = [
  [1, "assistant", "Vamos começar pela sua trajetória. Em poucas palavras: o que você faz hoje e há quanto tempo?"],
  [1, "user", "Lidero a plataforma de dados de uma varejista. Estou nessa função há seis anos, na empresa há nove."],
  [2, "assistant", "Quando você descreve o que entrega, quais resultados a empresa reconheceria como seus?"],
  [2, "user", "A migração do data warehouse e a redução do tempo de fechamento dos relatórios."],
];
const messages = dialogo.map(([block, role, content], i) => ({
  id: id(300 + i), session_id: sAna, role, content, block, created_at: d(`2026-10-20T13:${10 + i}:00Z`), _mentee: IDS.ana,
}));

const executive_profiles = [
  { id: id(401), session_id: sAna, mentee_id: IDS.ana, version: 1, status: "validado", perfil: perfilAna,
    created_at: d("2026-10-22T16:00:00Z"), validated_at: d("2026-10-25T10:00:00Z"), motivo_rejeicao: null },
  { id: id(402), session_id: sRafael, mentee_id: IDS.rafael, version: 1, status: "rascunho_agente", perfil: perfilRafael,
    created_at: d("2026-11-19T16:00:00Z"), validated_at: null, motivo_rejeicao: null },
];

export const TABLES = {
  cohorts: [{ id: IDS.cohort, nome: "Founding Cohort", inicio: "2026-11-05", fim: "2027-05-05", status: "ativa" }],
  mentees,
  diagnostic_sessions,
  messages,
  executive_profiles,
  journey_state: [
    { id: id(501), mentee_id: IDS.ana, etapa_atual: "UNDERSTAND", mes: 2,
      etapas_liberadas: ["FIND", "UNDERSTAND"], atualizado_em: d("2026-12-01T12:00:00Z"), atualizado_por: IDS.mentor },
  ],
  mentor_notes: [
    { id: id(601), mentee_id: IDS.ana, etapa: "UNDERSTAND", visivel_ao_mentorado: true,
      conteudo: "Para o próximo encontro, traga a última apresentação de orçamento em que você esteve na sala.",
      criado_em: d("2026-11-28T12:00:00Z") },
    { id: id(602), mentee_id: IDS.ana, etapa: "UNDERSTAND", visivel_ao_mentorado: false,
      conteudo: "Ela fala do orçamento como 'do CTO'. Voltar a isso sem confrontar.",
      criado_em: d("2026-11-28T12:10:00Z") },
  ],
  conversations: [
    { id: id(701), mentee_id: IDS.ana, agent_key: "career", titulo: "Qual é a minha próxima cadeira", etapa: "UNDERSTAND",
      criada_em: d("2026-11-10T12:00:00Z"), ultima_atividade: d("2026-12-02T12:00:00Z") },
  ],
  mentor_flags: [
    { id: id(801), mentee_id: IDS.ana, origem: "career", tipo: "resistencia", severidade: "media", lido: false,
      descricao: "Evita falar de orçamento e dinheiro; volta a assuntos técnicos quando o tema aparece.",
      criado_em: d("2026-12-02T12:05:00Z") },
  ],
  lp_leads: [
    { id: id(1001), session_id: id(1101), criado_em: d("2026-12-19T13:20:00Z"), desfecho: "qualificado", revisar_manual: false,
      nome: "Helena Duarte", email: "helena.duarte@exemplo.com", cargo: "Diretora de engenharia numa fintech", anos_especialidade: "12",
      proxima_cadeira: "CTO, com responsabilidade sobre tecnologia e produto", lidera_pessoas: "sim", numero_pessoas: "14",
      trava: "Nunca defendi orçamento diante do conselho.", motivo_resumo: "Sênior, próxima cadeira definida e trava clara.", tratado_em: null },
    { id: id(1002), session_id: id(1102), criado_em: d("2026-12-19T11:05:00Z"), desfecho: "limitrofe", revisar_manual: true,
      nome: "Bruno Almeida", email: "bruno.almeida@exemplo.com", cargo: "Desenvolvedor sênior numa operadora", anos_especialidade: "5",
      proxima_cadeira: "Líder de time, com responsabilidade sobre custos e receita", lidera_pessoas: "sim", numero_pessoas: "4",
      trava: "Saber se posicionar e gerar valor para o negócio.", motivo_resumo: "Compatível em tudo, com menos de 8 anos de especialidade.", tratado_em: null },
    { id: id(1003), session_id: id(1103), criado_em: d("2026-12-18T15:40:00Z"), desfecho: "qualificado", revisar_manual: false,
      nome: "Patrícia Lima", email: "patricia.lima@exemplo.com", cargo: "Head de dados", anos_especialidade: "15",
      proxima_cadeira: "VP de tecnologia", lidera_pessoas: "sim", numero_pessoas: "22",
      trava: "Posicionamento diante do comitê executivo.", motivo_resumo: "Sênior com cadeira definida.", tratado_em: d("2026-12-18T18:00:00Z") },
  ],
  agent_runs: [
    { id: id(901), mentee_id: IDS.ana, agent_key: "career", modelo: "claude-sonnet-5", input_tokens: 24000,
      output_tokens: 1800, custo_usd: 0.07, latencia_ms: 2100, sucesso: true, erro: null, criado_em: d("2026-12-02T12:00:00Z") },
  ],
  artifacts: [],
  attachments: [],
  knowledge_documents: [],
};
