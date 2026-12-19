import { test } from "node:test";
import assert from "node:assert/strict";
import { landingDocument, landingRoute } from "@/lib/landing";

test("landing: o domínio principal serve a landing page na raiz", () => {
  assert.equal(landingRoute("tshapedexecutive.com.br", "/"), "serve");
  assert.equal(landingRoute("www.tshapedexecutive.com.br", "/"), "serve");
  assert.equal(landingRoute("TShapedExecutive.com.br:443", "/"), "serve");
});

test("landing: os arquivos de /lp/ passam sem sessão em qualquer domínio", () => {
  assert.equal(landingRoute("tshapedexecutive.com.br", "/lp/index.html"), "static");
  assert.equal(landingRoute("zenith-edu-kappa.vercel.app", "/lp/index.html"), "static");
});

test("landing: rota do portal pedida no domínio principal vai para app.", () => {
  assert.equal(landingRoute("tshapedexecutive.com.br", "/login"), "to-app");
  assert.equal(landingRoute("tshapedexecutive.com.br", "/api/chat"), "to-app");
});

test("landing: o portal segue igual nos seus domínios", () => {
  assert.equal(landingRoute("app.tshapedexecutive.com.br", "/"), "none");
  assert.equal(landingRoute("zenith-edu-kappa.vercel.app", "/login"), "none");
  assert.equal(landingRoute(null, "/"), "none");
  // /lp sem a barra final não é arquivo da landing page
  assert.equal(landingRoute("app.tshapedexecutive.com.br", "/lpx"), "none");
});

test("landing: /conversa é servida no domínio da LP, com o documento próprio, e só lá", () => {
  assert.equal(landingRoute("tshapedexecutive.com.br", "/conversa"), "serve");
  assert.equal(landingRoute("www.tshapedexecutive.com.br", "/conversa"), "serve");
  assert.equal(landingDocument("/conversa"), "/lp/conversa.html");
  assert.equal(landingDocument("/"), "/lp/index.html");
  // No portal, /conversa não existe: nada de servir a página da LP lá.
  assert.equal(landingRoute("app.tshapedexecutive.com.br", "/conversa"), "none");
  // Variações não viram a página: só o caminho exato.
  assert.equal(landingRoute("tshapedexecutive.com.br", "/conversa/outra"), "to-app");
  assert.equal(landingRoute("tshapedexecutive.com.br", "/conversa.html"), "to-app");
});
