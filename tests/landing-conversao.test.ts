import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lp = readFileSync(path.join(ROOT, "public/lp/index.html"), "utf8");
const agente = readFileSync(path.join(ROOT, "public/lp/agente.js"), "utf8");

test("landing: nenhum CTA da página abre o login; todos levam à conversa", () => {
  assert.equal(lp.includes("app.tshapedexecutive.com.br/login"), false, "o login não pode mais ser destino da landing");
  const ctas = lp.match(/<a [^>]*data-conversa[^>]*>/g) ?? [];
  assert.ok(ctas.length >= 8, `esperava CTAs para a conversa (hero, como funciona, leitura, três repetidos, próximo passo, fechamento, barra fixa), achei ${ctas.length}`);
  for (const cta of ctas) assert.match(cta, /href="\/conversa"/);
});

test("landing: o CTA principal do hero abre a conversa sem login", () => {
  const hero = lp.slice(lp.indexOf('<section class="hero"'), lp.indexOf('<div class="mq"'));
  assert.match(hero, /<a class="btn btn-fill" href="\/conversa" data-conversa>Começar a conversa — mapear minha próxima cadeira<\/a>/);
});

test("landing: ordem do hero para 'Como funciona' e para a autoavaliação", () => {
  const hero = lp.indexOf('<section class="hero"');
  const como = lp.indexOf('id="como"');
  const leitura = lp.indexOf('id="leitura"');
  const metodo = lp.indexOf('id="metodo"');
  assert.ok(hero >= 0 && como > hero, "como funciona vem depois do hero");
  assert.ok(leitura > como, "a autoavaliação vem depois de como funciona");
  assert.ok(metodo > leitura || metodo < como, "a autoavaliação não pode ficar antes do bloco de como funciona");
});

test("landing: como funciona tem os três passos pedidos", () => {
  const como = lp.slice(lp.indexOf('id="como"'), lp.indexOf('id="leitura"'));
  assert.equal((como.match(/<li>/g) ?? []).length, 3);
  assert.match(como, /conversa de qualificação/);
  assert.match(como, /Executive Diagnostic™ nos quatro pilares/);
  assert.match(como, /Conversa de 30 minutos com o Leonardo/);
});

test("landing: o resultado da autoavaliação termina em convite para a conversa", () => {
  const leitura = lp.slice(lp.indexOf('id="leitura"'), lp.indexOf("</section>", lp.indexOf('id="leitura"')));
  assert.match(leitura, /Quer a leitura completa\? Continue na conversa/);
});

test("landing: sem preço, sem promessa de cargo ou aumento, sem número de prova social não verificado", () => {
  assert.equal(/R\$/.test(lp), false, "preço não aparece na landing");
  assert.equal(/9\.600|8\.640|12\.000/.test(lp), false, "valores do programa não aparecem na landing");
  assert.equal(/3\.000|3 mil profissionais/.test(lp), false, "o número de profissionais treinados não tem fonte no repositório");
  // A FAQ já tem perguntas sobre promoção que negam a promessa; o texto novo não pode prometer nada.
  const novo = lp.slice(lp.indexOf('id="como"'), lp.indexOf('id="metodo"') > 0 ? lp.indexOf('id="metodo"') : lp.indexOf('id="curvas"'));
  assert.equal(/promoção|aumento|cargo|vaga/i.test(novo), false, "o texto novo não fala em promoção, aumento, cargo ou vaga");
});

test("agente.js: CTAs com data-conversa recebem as UTMs da visita e a medição do clique", () => {
  assert.match(agente, /querySelectorAll\("a\[data-conversa\]"\)/);
  assert.match(agente, /PAGINA \+ location\.search/);
  assert.match(agente, /disparar\("cta_conversa"\)/);
});

test("landing: o hero exibe o vídeo Âncora (Short) com a capa atual como fallback", () => {
  const hero = lp.slice(lp.indexOf('<section class="hero"'), lp.indexOf('<div class="cred-strip"'));
  assert.match(hero, /<a class="hero-video" href="https:\/\/www\.youtube\.com\/shorts\/qaY6gpq-p5s" target="_blank" rel="noopener" data-yt="qaY6gpq-p5s">/);
  assert.match(hero, /<img src="\/lp\/img\/hero\.jpg"/, "a capa é a foto atual, para quem não carrega o player");
});

test("landing: o CTA principal vem antes do vídeo no hero (ordem de leitura, foco e mobile)", () => {
  const hero = lp.slice(lp.indexOf('<section class="hero"'), lp.indexOf('<div class="cred-strip"'));
  const cta = hero.indexOf('data-conversa>Começar a conversa — mapear minha próxima cadeira');
  const video = hero.indexOf('data-yt="qaY6gpq-p5s"');
  assert.ok(cta > 0 && video > 0, "CTA e vídeo presentes no hero");
  assert.ok(cta < video, "o CTA vem antes do vídeo na ordem do documento, que é a ordem de foco e de leitura");
  assert.equal(/[;{]order:\d/.test(lp), false, "sem reordenação por CSS: a ordem visual é a do documento");
});

test("landing: o player carrega só pelo domínio sem cookies, depois do clique", () => {
  assert.match(lp, /https:\/\/www\.youtube-nocookie\.com\/embed\//);
  assert.equal(/youtube\.com\/embed/.test(lp), false, "nunca o domínio com cookies");
  assert.match(lp, /e\.preventDefault\(\)/, "o clique troca a capa pelo player, sem abrir outra aba");
});
