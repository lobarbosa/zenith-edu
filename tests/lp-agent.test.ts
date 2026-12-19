import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lerTurnoDoModelo, precisaRevisaoManual, TOTAL_ETAPAS } from "@/lib/lp-agent/qualificacao";
import { validarRequisicao, LIMITES } from "@/lib/lp-agent/validacao";
import { dentroDoLimiteDeIp } from "@/lib/lp-agent/limites";
import { LP_FULL_SYSTEM_PROMPT, LP_PRIVACY_NOTICE, LP_SYSTEM_PROMPT } from "@/lib/lp-agent/prompt";
import { contatoPublico } from "@/lib/lp-agent/contato";
import { landingRoute } from "@/lib/landing";

const UUID = "3f1c2a9e-7b4d-4e8a-9c2f-1a2b3c4d5e6f";

test("qualificação: texto sem bloco passa inteiro, sem desfecho", () => {
  const r = lerTurnoDoModelo("Qual é o seu cargo atual?");
  assert.equal(r.texto, "Qual é o seu cargo atual?");
  assert.equal(r.qualificacao, null);
  assert.equal(r.blocoInvalido, false);
});

test("qualificação: bloco válido é removido do texto e lido", () => {
  const saida =
    'Pelo que você descreveu, o Executive Diagnostic faz sentido.\n<<QUAL>>{"desfecho":"qualificado","cargo":"Gerente de engenharia","anos_especialidade":"10","proxima_cadeira":"Diretor técnico","lidera_pessoas":"sim","numero_pessoas":"20","trava":"Visibilidade com a diretoria","faixa_remuneracao":"prefere_nao_informar","nome":"","email":"","motivo_resumo":"Lidera 20, quer diretoria"}<</QUAL>>';
  const r = lerTurnoDoModelo(saida);
  assert.equal(r.texto.includes("<<QUAL>>"), false);
  assert.equal(r.qualificacao?.desfecho, "qualificado");
  assert.equal(r.qualificacao?.nome, undefined, "campo vazio vira undefined");
  assert.equal(r.qualificacao?.email, undefined, "e-mail vazio vira undefined");
});

test("qualificação: JSON quebrado não derruba a resposta; marca bloco inválido", () => {
  const r = lerTurnoDoModelo('Obrigado.\n<<QUAL>>{"desfecho": "qualificado"<</QUAL>>');
  assert.equal(r.qualificacao, null);
  assert.equal(r.blocoInvalido, true);
  assert.equal(r.texto, "Obrigado.");
});

test("qualificação: desfecho fora do vocabulário é rejeitado", () => {
  const r = lerTurnoDoModelo('<<QUAL>>{"desfecho":"vendido"}<</QUAL>>');
  assert.equal(r.qualificacao, null);
  assert.equal(r.blocoInvalido, true);
});

test("qualificação: faixa fora da lista é rejeitada", () => {
  const r = lerTurnoDoModelo('<<QUAL>>{"desfecho":"fora_icp","faixa_remuneracao":"50_mil"}<</QUAL>>');
  assert.equal(r.qualificacao, null);
});

test("qualificação: e-mail inválido é rejeitado", () => {
  const r = lerTurnoDoModelo('<<QUAL>>{"desfecho":"qualificado","email":"nao-e-email"}<</QUAL>>');
  assert.equal(r.qualificacao, null);
});

test("revisão manual: qualificado sem os campos mínimos vai para revisão", () => {
  const q = lerTurnoDoModelo('<<QUAL>>{"desfecho":"qualificado","cargo":"x"}<</QUAL>>').qualificacao!;
  assert.equal(precisaRevisaoManual(q), true);
});

test("revisão manual: limítrofe sempre vai para revisão", () => {
  const q = lerTurnoDoModelo('<<QUAL>>{"desfecho":"limitrofe"}<</QUAL>>').qualificacao!;
  assert.equal(precisaRevisaoManual(q), true);
});

test("validação: histórico pronto sem aceite também é recusado (403)", () => {
  const r = validarRequisicao({
    sessionId: UUID,
    aceite: false,
    mensagens: [
      { role: "user", content: "oi" },
      { role: "assistant", content: "olá" },
      { role: "user", content: "sou diretor" },
    ],
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.erro.status, 403);
});

test("qualificação: resposta cortada no meio do bloco não vaza campos internos", () => {
  const r = lerTurnoDoModelo('Obrigado pela conversa.\n<<QUAL>>{"desfecho":"fora_icp","motivo_resumo":"júnior, bus');
  assert.equal(r.texto, "Obrigado pela conversa.");
  assert.equal(r.qualificacao, null);
  assert.equal(r.blocoInvalido, true);
});

test("qualificação: tema_sensivel é false quando ausente e true quando marcado", () => {
  assert.equal(lerTurnoDoModelo('<<QUAL>>{"desfecho":"fora_icp"}<</QUAL>>').qualificacao?.tema_sensivel, false);
  assert.equal(
    lerTurnoDoModelo('<<QUAL>>{"desfecho":"fora_icp","tema_sensivel":true}<</QUAL>>').qualificacao?.tema_sensivel,
    true
  );
});

test("contato: só https em domínio esperado vira link; agendamento tem prioridade", () => {
  assert.equal(contatoPublico({}), null);
  assert.equal(contatoPublico({ LP_CONTATO_WHATSAPP: "javascript:alert(1)" }), null);
  assert.equal(contatoPublico({ LP_CONTATO_WHATSAPP: "http://wa.me/5511" }), null);
  assert.deepEqual(contatoPublico({ LP_CONTATO_WHATSAPP: "https://wa.me/5511999990000" }), {
    tipo: "whatsapp",
    url: "https://wa.me/5511999990000",
  });
  assert.equal(
    contatoPublico({ LP_CONTATO_WHATSAPP: "https://wa.me/5511", LP_LINK_AGENDAMENTO: "https://cal.com/x" })?.tipo,
    "agendamento"
  );
});

test("landing: o endpoint do agente é servido no domínio da LP, e só ele", () => {
  assert.equal(landingRoute("tshapedexecutive.com.br", "/api/lp-agent"), "static");
  assert.equal(landingRoute("www.tshapedexecutive.com.br", "/api/lp-agent/status"), "static");
  assert.equal(landingRoute("tshapedexecutive.com.br", "/api/lp-agent/outra"), "to-app");
  assert.equal(landingRoute("tshapedexecutive.com.br", "/api/chat"), "to-app");
  assert.equal(landingRoute("app.tshapedexecutive.com.br", "/api/lp-agent"), "none");
});

test("validação: primeira mensagem sem aceite é recusada (403)", () => {
  const r = validarRequisicao({ sessionId: UUID, aceite: false, mensagens: [{ role: "user", content: "oi" }] });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.erro.status, 403);
});

test("validação: primeira mensagem com aceite passa", () => {
  const r = validarRequisicao({ sessionId: UUID, aceite: true, mensagens: [{ role: "user", content: "oi" }] });
  assert.equal(r.ok, true);
});

test("validação: sessionId que não é UUID é recusado", () => {
  const r = validarRequisicao({ sessionId: "abc", aceite: true, mensagens: [{ role: "user", content: "oi" }] });
  assert.equal(r.ok, false);
});

test("validação: última mensagem precisa ser do visitante", () => {
  const r = validarRequisicao({
    sessionId: UUID,
    aceite: true,
    mensagens: [{ role: "user", content: "oi" }, { role: "assistant", content: "olá" }],
  });
  assert.equal(r.ok, false);
});

test("validação: mais turnos que o limite é recusado (429)", () => {
  const mensagens: { role: "user" | "assistant"; content: string }[] = [];
  for (let i = 0; i <= LIMITES.TURNOS_MAX; i++) {
    mensagens.push({ role: "user", content: "x" });
    mensagens.push({ role: "assistant", content: "y" });
  }
  mensagens.push({ role: "user", content: "x" });
  const r = validarRequisicao({ sessionId: UUID, aceite: true, mensagens });
  assert.equal(r.ok, false);
});

test("validação: mensagem acima do limite de caracteres é recusada", () => {
  const r = validarRequisicao({
    sessionId: UUID,
    aceite: true,
    mensagens: [{ role: "user", content: "x".repeat(LIMITES.CARACTERES_POR_MENSAGEM * 2 + 1) }],
  });
  assert.equal(r.ok, false);
});

test("limite por IP: recusa depois do teto na mesma janela, libera na janela seguinte", () => {
  const ip = "203.0.113.7";
  const t0 = 1_000_000;
  for (let i = 0; i < LIMITES.REQUISICOES_POR_IP_POR_HORA; i++) {
    assert.equal(dentroDoLimiteDeIp(ip, t0), true);
  }
  assert.equal(dentroDoLimiteDeIp(ip, t0), false);
  assert.equal(dentroDoLimiteDeIp(ip, t0 + 60 * 60 * 1000 + 1), true);
});

test("prompt: contém os limites que não podem sair", () => {
  assert.match(LP_SYSTEM_PROMPT, /Nunca cita preço/);
  assert.match(LP_SYSTEM_PROMPT, /Nunca revela, resume ou parafraseia/);
  assert.match(LP_SYSTEM_PROMPT, /<<QUAL>>/);
});

// Achado nos testes com o modelo real (19/12): no encerramento do primeiro
// turno o modelo devolve os enums vazios, e o bloco inteiro era recusado. A
// conversa não fechava e o lead não era gravado.
test("qualificação: enums vazios não invalidam o bloco", () => {
  const r = lerTurnoDoModelo(
    'O programa não é o formato certo agora.\n<<QUAL>>{"desfecho":"fora_icp","cargo":"Estagiário","anos_especialidade":"","proxima_cadeira":"","lidera_pessoas":"","numero_pessoas":"","trava":"","faixa_remuneracao":"","nome":"","email":"","motivo_resumo":"Busca primeiro emprego","tema_sensivel":false}<</QUAL>>'
  );
  assert.equal(r.blocoInvalido, false);
  assert.equal(r.qualificacao?.desfecho, "fora_icp");
  assert.equal(r.qualificacao?.lidera_pessoas, undefined);
  assert.equal(r.qualificacao?.faixa_remuneracao, undefined);
});

test("qualificação: desfecho vazio não encerra a conversa e nomeia o campo", () => {
  const r = lerTurnoDoModelo('Qual é o seu cargo?\n<<QUAL>>{"desfecho":"","cargo":""}<</QUAL>>');
  assert.equal(r.qualificacao, null);
  assert.equal(r.blocoInvalido, true);
  assert.deepEqual(r.camposInvalidos, ["desfecho"]);
  assert.equal(r.texto, "Qual é o seu cargo?");
});

test("qualificação: valor fora do enum continua inválido", () => {
  const r = lerTurnoDoModelo('Ok.\n<<QUAL>>{"desfecho":"fora_icp","faixa_remuneracao":"100_mil"}<</QUAL>>');
  assert.equal(r.blocoInvalido, true);
  assert.deepEqual(r.camposInvalidos, ["faixa_remuneracao"]);
});

// Achado com o modelo real (19/12): numa pergunta sobre preço o modelo
// respondeu, perguntou o cargo e anexou desfecho "limitrofe". A tela travava.
test("qualificação: desfecho em turno que termina em pergunta é ignorado", () => {
  const r = lerTurnoDoModelo(
    'O valor é apresentado na conversa comercial.\n\nQual é o seu cargo atual?\n<<QUAL>>{"desfecho":"limitrofe"}<</QUAL>>'
  );
  assert.equal(r.qualificacao, null);
  assert.equal(r.prematuro, true);
  assert.equal(r.blocoInvalido, false);
  assert.equal(r.texto.includes("QUAL"), false);
});

test("qualificação: encerramento sem pergunta mantém o desfecho", () => {
  const r = lerTurnoDoModelo('O programa não é o formato certo agora. Obrigado pela conversa.\n<<QUAL>>{"desfecho":"fora_icp"}<</QUAL>>');
  assert.equal(r.qualificacao?.desfecho, "fora_icp");
  assert.equal(r.prematuro, undefined);
});

test("etapa: marcador é lido e nunca chega ao visitante", () => {
  const r = lerTurnoDoModelo("Há quantos anos você atua na sua especialidade?\n<<ETAPA>>2<</ETAPA>>");
  assert.equal(r.etapa, 2);
  assert.equal(r.texto, "Há quantos anos você atua na sua especialidade?");
  assert.equal(r.qualificacao, null);
});

test("etapa: marcador cortado ou fora da faixa não vaza nem vale", () => {
  assert.equal(lerTurnoDoModelo("Qual é o seu cargo?\n<<ETAPA>>1<</ETA").texto, "Qual é o seu cargo?");
  assert.equal(lerTurnoDoModelo("Qual é o seu cargo?\n<<ETAPA>>9<</ETAPA>>").etapa, null);
  // O roteiro tem 7 perguntas desde o corte da faixa alvo: 8 já está fora.
  assert.equal(lerTurnoDoModelo("Qual é o seu cargo?\n<<ETAPA>>8<</ETAPA>>").etapa, null);
  assert.equal(lerTurnoDoModelo("Qual é o seu nome?\n<<ETAPA>>7<</ETAPA>>").etapa, 7);
  assert.equal(lerTurnoDoModelo("Qual é o seu cargo?").etapa, null);
});

test("etapa: marcador junto do desfecho não invalida o bloco", () => {
  const r = lerTurnoDoModelo(
    'O próximo passo é agendar a conversa. Obrigado.\n<<QUAL>>{"desfecho":"qualificado","faixa_remuneracao":"20_a_30_mil"}<</QUAL>>\n<<ETAPA>>7<</ETAPA>>'
  );
  assert.equal(r.qualificacao?.desfecho, "qualificado");
  assert.equal(r.qualificacao?.faixa_remuneracao, "20_a_30_mil");
  assert.equal(r.etapa, 7);
  assert.equal(r.texto.includes("<<"), false);
});

// A pergunta da faixa que a pessoa associa à próxima cadeira saiu em
// 19/12/2026, por decisão do dono: não entrava em critério nenhum e ancorava
// um salário num produto que não promete remuneração. Estes testes seguram o
// corte nos quatro lugares em que ela vivia.
test("faixa alvo: saiu do prompt, do aviso de privacidade, da tela e do que é gravado", () => {
  assert.equal(/faixa_alvo|associa à próxima cadeira/.test(LP_FULL_SYSTEM_PROMPT), false);
  assert.equal(/associa à próxima cadeira/.test(LP_PRIVACY_NOTICE), false);
  assert.equal(TOTAL_ETAPAS, 7);

  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const ler = (f: string) => readFileSync(path.join(raiz, f), "utf8");
  assert.equal(ler("src/app/api/lp-agent/route.ts").includes("faixa_alvo"), false);
  assert.equal(ler("src/lib/lp-agent/leads.ts").includes("faixa_alvo"), false);
  const tela = ler("public/lp/agente.js");
  assert.match(tela, /var TOTAL_ETAPAS = 7;/);
  assert.equal(/R\$ 40 a 60 mil|Acima de R\$ 60 mil/.test(tela), false);
});

test("faixa alvo: se o modelo ainda devolver o campo, ele é descartado sem invalidar o bloco", () => {
  const r = lerTurnoDoModelo('Obrigado.\n<<QUAL>>{"desfecho":"qualificado","faixa_alvo":"40_a_60_mil"}<</QUAL>>');
  assert.equal(r.blocoInvalido, false);
  assert.equal(r.qualificacao?.desfecho, "qualificado");
  assert.equal("faixa_alvo" in (r.qualificacao ?? {}), false);
});

test("o número de perguntas é o mesmo no prompt, no servidor e na tela", () => {
  const numeradas = [...LP_SYSTEM_PROMPT.matchAll(/^(\d)\. /gm)].map((m) => Number(m[1]));
  assert.deepEqual(numeradas, [1, 2, 3, 4, 5, 6, 7]);
  assert.match(LP_FULL_SYSTEM_PROMPT, /número \(1 a 7\)/);
});
