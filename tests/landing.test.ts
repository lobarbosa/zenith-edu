import { test } from "node:test";
import assert from "node:assert/strict";
import { landingRoute } from "@/lib/landing";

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
