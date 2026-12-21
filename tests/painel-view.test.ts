import test from "node:test";
import assert from "node:assert/strict";
import {
  canalDaOrigem,
  porCanal,
  custoPorDia,
  diaEmSaoPaulo,
  diasAte,
  diaRelativo,
  funilDeLeads,
  funilVisivel,
  mentoradosPorEtapa,
  prazoDeResposta,
  proporcao,
  ritmoDeConversas,
  rotuloDoPrazo,
  rotuloDoDia,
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

test("painel: limítrofe convidado conta como qualificado, e etapa marcada conta como convite", () => {
  const funil = funilDeLeads(3, [
    { desfecho: "limitrofe", decisao: "convidado", funil_status: null },
    { desfecho: "limitrofe", decisao: null, funil_status: "agendado" },
  ]);
  assert.deepEqual(
    funil.map((etapa) => etapa.valor),
    [3, 2, 2, 2, 1, 0, 0, 0]
  );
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

test("painel: o funil é desenhado até a última etapa com alguém", () => {
  const funil = funilDeLeads(11, [{ desfecho: "limitrofe", decisao: null, funil_status: null }]);
  const visivel = funilVisivel(funil);
  assert.deepEqual(visivel.etapas.map((e) => e.rotulo), ["Conversas na landing page", "Leads registrados"]);
  assert.equal(visivel.parouEm, "Leads registrados");

  assert.deepEqual(funilVisivel(funilDeLeads(0, [])), { etapas: [], parouEm: null });

  const completo = funilVisivel(
    funilDeLeads(5, [{ desfecho: "qualificado", decisao: "convidado", funil_status: "fechado" }])
  );
  assert.equal(completo.etapas.length, 8);
  assert.equal(completo.parouEm, null);
});

test("painel: ritmo de conversas lê hoje, ontem, a semana e o último dia", () => {
  const dias = ["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"];
  const ritmo = ritmoDeConversas(dias, [
    { dia: "2026-12-13", custo_usd: "0.4", conversas: 2 },
    { dia: "2026-12-19", custo_usd: "1.2", conversas: 8 },
    { dia: "2026-12-20", custo_usd: "0.9", conversas: 3 },
  ]);
  assert.deepEqual(ritmo, { hoje: 0, ontem: 3, seteDias: 11, ultimoDia: "2026-12-20", primeiroDia: "2026-12-13" });
  assert.deepEqual(ritmoDeConversas(dias, []), { hoje: 0, ontem: 0, seteDias: 0, ultimoDia: null, primeiroDia: null });
});

test("painel: prazo de 24 horas úteis pula sábado e domingo, no horário de Brasília", () => {
  // Terça, 09h30 de Brasília: vence na quarta, à mesma hora.
  assert.equal(prazoDeResposta("2026-12-15T12:30:00Z").toISOString(), "2026-12-16T12:30:00.000Z");
  // Sexta, 14h00: dez horas na sexta, catorze na segunda.
  assert.equal(prazoDeResposta("2026-12-18T17:00:00Z").toISOString(), "2026-12-21T17:00:00.000Z");
  // Sábado e domingo: o relógio começa na segunda, 00h00, e fecha na terça, 00h00.
  assert.equal(prazoDeResposta("2026-12-19T13:00:00Z").toISOString(), "2026-12-22T03:00:00.000Z");
  assert.equal(prazoDeResposta("2026-12-20T23:00:00Z").toISOString(), "2026-12-22T03:00:00.000Z");
  // Sexta, 23h30 de Brasília (já sábado em UTC): meia hora na sexta, o resto na segunda.
  assert.equal(prazoDeResposta("2026-12-19T02:30:00Z").toISOString(), "2026-12-22T02:30:00.000Z");
});

test("painel: o prazo é dito em dia e hora de relógio", () => {
  const prazo = "2026-12-21T17:00:00Z";
  assert.deepEqual(rotuloDoPrazo(prazo, "2026-12-21T10:00:00Z"), { vencido: false, texto: "vence hoje às 14h00" });
  assert.deepEqual(rotuloDoPrazo(prazo, "2026-12-20T15:00:00Z"), { vencido: false, texto: "vence amanhã às 14h00" });
  assert.deepEqual(rotuloDoPrazo(prazo, "2026-12-22T12:00:00Z"), { vencido: true, texto: "venceu ontem às 14h00" });
  assert.deepEqual(rotuloDoPrazo(prazo, "2026-12-26T12:00:00Z"), { vencido: true, texto: "venceu em 21/12 às 14h00" });
  assert.equal(diaRelativo("2026-12-01", "2026-11-30"), "amanhã");
});

test("painel: o canal é a fonte do primeiro toque; sem UTM é acesso direto", () => {
  assert.equal(canalDaOrigem({ first: { source: "LinkedIn" }, last: { source: "whatsapp" } }), "linkedin");
  assert.equal(canalDaOrigem({ first: null, last: { source: "meta" } }), "meta");
  assert.equal(canalDaOrigem(null), "direto");
  assert.equal(canalDaOrigem({ first: { source: "  " }, last: null }), "direto");
  assert.equal(canalDaOrigem("texto solto"), "direto");
});

test("painel: Meta e LinkedIn aparecem sempre; os outros canais, só com movimento", () => {
  const canais = porCanal(
    [
      { origem: { first: { source: "linkedin" }, last: null } },
      { origem: { first: { source: "linkedin" }, last: null } },
      { origem: null },
      { origem: { first: { source: "teste_interno" }, last: null } },
    ],
    [
      { origem: { first: { source: "linkedin" }, last: null }, desfecho: "qualificado" },
      { origem: { first: { source: "teste_interno" }, last: null }, desfecho: "limitrofe" },
    ]
  );
  assert.deepEqual(canais, [
    { canal: "meta", rotulo: "Meta", conversas: 0, leads: 0, qualificados: 0 },
    { canal: "linkedin", rotulo: "LinkedIn", conversas: 2, leads: 1, qualificados: 1 },
    { canal: "teste_interno", rotulo: "teste_interno", conversas: 1, leads: 1, qualificados: 0 },
    { canal: "direto", rotulo: "Acesso direto", conversas: 1, leads: 0, qualificados: 0 },
  ]);
  assert.deepEqual(porCanal([], []).map((c) => c.canal), ["meta", "linkedin"]);
});
