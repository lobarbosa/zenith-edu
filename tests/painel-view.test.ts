import test from "node:test";
import assert from "node:assert/strict";
import {
  contar,
  custoPorDia,
  diaEmSaoPaulo,
  diasAte,
  funilDeLeads,
  mentoradosPorEtapa,
  proporcao,
  rotuloDoDia,
  versaoMaisRecente,
} from "@/lib/painel-view";

test("painel: o dia é o de Brasília, não o UTC", () => {
  assert.equal(diaEmSaoPaulo("2026-12-21T02:30:00Z"), "2026-12-20");
  assert.equal(diaEmSaoPaulo("2026-12-21T03:00:00Z"), "2026-12-21");
});

test("painel: janela de dias termina em hoje e atravessa o mês", () => {
  assert.deepEqual(diasAte("2026-12-02", 4), ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
  assert.equal(diasAte("2026-12-21", 14).length, 14);
  assert.equal(rotuloDoDia("2026-12-02"), "02/12");
});

test("painel: vale a versão mais recente de cada chave", () => {
  const perfis = [
    { mentee: "a", status: "rejeitado", version: 1 },
    { mentee: "a", status: "validado", version: 2 },
    { mentee: "b", status: "rascunho_agente", version: 1 },
  ];
  const atuais = versaoMaisRecente(perfis, (p) => p.mentee, (p) => p.version);
  assert.deepEqual(atuais.map((p) => p.status).sort(), ["rascunho_agente", "validado"]);
});

test("painel: cada etapa do funil conta quem chegou nela ou passou dela", () => {
  const funil = funilDeLeads(40, [
    { desfecho: "qualificado", decisao: "convidado", funil_status: "fechado" },
    { desfecho: "qualificado", decisao: "convidado", funil_status: "proposta" },
    { desfecho: "qualificado", decisao: "convidado", funil_status: "agendado" },
    { desfecho: "limitrofe", decisao: null, funil_status: null },
    { desfecho: "fora_de_perfil", decisao: null, funil_status: null },
  ]);
  assert.deepEqual(
    funil.map((etapa) => etapa.valor),
    [40, 5, 3, 3, 3, 2, 2, 1]
  );
  assert.equal(funil[0].rotulo, "Conversas na landing page");
});

test("painel: funil vazio não quebra", () => {
  assert.deepEqual(funilDeLeads(0, []).map((etapa) => etapa.valor), [0, 0, 0, 0, 0, 0, 0, 0]);
});

test("painel: etapas saem na ordem do programa, com as vazias", () => {
  const etapas = mentoradosPorEtapa(["FIND", "FIND", "UNDERSTAND", null, "DESCONHECIDA"]);
  assert.deepEqual(
    etapas.map((e) => [e.rotulo, e.valor]),
    [["FIND", 2], ["UNDERSTAND", 1], ["CREATE", 0], ["LEAD", 0], ["INFLUENCE", 0], ["MOVE", 0]]
  );
});

test("painel: contagem por situação ignora o que não tem rótulo", () => {
  const barras = contar(["concluida", "concluida", "em_andamento", "abandonada", null], {
    concluida: "Concluídos",
    em_andamento: "Em andamento",
  });
  assert.deepEqual(barras, [
    { rotulo: "Concluídos", valor: 2 },
    { rotulo: "Em andamento", valor: 1 },
  ]);
});

test("painel: custo por dia junta LP e plataforma no dia de Brasília", () => {
  const dias = diasAte("2026-12-21", 3);
  const custo = custoPorDia(
    dias,
    [{ dia: "2026-12-19", custo_usd: "0.7860", conversas: 10 }],
    [
      { criado_em: "2026-12-19T15:00:00Z", custo_usd: "0.30" },
      { criado_em: "2026-12-20T01:00:00Z", custo_usd: 0.2 },
      { criado_em: "2026-12-21T04:00:00Z", custo_usd: null },
    ]
  );
  assert.equal(custo.length, 3);
  assert.equal(custo[0].rotulo, "19/12");
  assert.equal(custo[0].agenteLpUsd, 0.786);
  assert.equal(custo[0].conversasLp, 10);
  assert.ok(Math.abs(custo[0].plataformaUsd - 0.5) < 1e-9);
  assert.deepEqual([custo[1].agenteLpUsd, custo[1].plataformaUsd], [0, 0]);
  assert.deepEqual([custo[2].agenteLpUsd, custo[2].plataformaUsd, custo[2].conversasLp], [0, 0, 0]);
});

test("painel: barra proporcional, e valor pequeno não some", () => {
  assert.equal(proporcao(0, 420), 0);
  assert.equal(proporcao(5, 0), 0);
  assert.equal(proporcao(420, 420), 100);
  assert.equal(proporcao(210, 420), 50);
  assert.equal(proporcao(1, 420), 1);
  assert.equal(proporcao(1, 420, 0), 0.2);
});
