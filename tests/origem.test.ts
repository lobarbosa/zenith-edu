import { test } from "node:test";
import assert from "node:assert/strict";
import {
  VALOR_REMOVIDO,
  decodeOrigem,
  encodeOrigem,
  lastTouchPatch,
  origemFromParams,
  origemInsert,
} from "@/lib/origem";

const NOW = new Date("2026-12-11T15:00:00.000Z");
const FASE1 =
  "ft_source=meta&ft_medium=paid_social&ft_campaign=tse_f1_teste_criativo&ft_content=video_mea" +
  "&ft_at=2026-12-11T14:00:00.000Z&ft_ref=https%3A%2F%2Fl.instagram.com%2F%3Fu%3Dx&ft_lp=https%3A%2F%2Ftshapedexecutive.com.br%2F%3Futm_source%3Dmeta" +
  "&lt_source=meta&lt_medium=paid_social&lt_campaign=tse_f1_teste_criativo&lt_content=video_mea&lt_at=2026-12-11T14:00:00.000Z";

test("origem: os parâmetros da landing page viram first e last touch", () => {
  const origem = origemFromParams(new URLSearchParams(FASE1), NOW);
  assert.equal(origem.first?.source, "meta");
  assert.equal(origem.first?.content, "video_mea");
  assert.equal(origem.last?.campaign, "tse_f1_teste_criativo");
  // referrer e página de entrada perdem a query string
  assert.equal(origem.first?.referrer, "https://l.instagram.com/");
  assert.equal(origem.first?.landing, "https://tshapedexecutive.com.br/");
});

test("origem: UTM crua no link do portal vale como first e last", () => {
  const origem = origemFromParams(
    new URLSearchParams("utm_source=WhatsApp&utm_medium=mensagem&utm_campaign=tse_funil_followup"),
    NOW
  );
  assert.equal(origem.first?.source, "whatsapp");
  assert.equal(origem.last?.medium, "mensagem");
});

test("origem: cadastro sem UTM nasce direct/none, sem origem presumida", () => {
  const origem = origemFromParams(new URLSearchParams("fbclid=abc"), NOW);
  assert.deepEqual(origem, { first: null, last: null });
  const cols = origemInsert(null, NOW);
  assert.equal(cols.first_utm_source, "direct");
  assert.equal(cols.first_utm_medium, "none");
  assert.equal(cols.first_seen_at, NOW.toISOString());
  assert.equal(cols.last_utm_source, null);
  assert.equal(cols.last_seen_at, null);
  assert.equal(cols.origem_revisar, false);
});

test("origem: colunas de criação preservam o first touch da Fase 1", () => {
  const cols = origemInsert(origemFromParams(new URLSearchParams(FASE1), NOW), NOW);
  assert.equal(cols.first_utm_source, "meta");
  assert.equal(cols.first_utm_medium, "paid_social");
  assert.equal(cols.first_utm_campaign, "tse_f1_teste_criativo");
  assert.equal(cols.first_utm_content, "video_mea");
  assert.equal(cols.first_seen_at, "2026-12-11T14:00:00.000Z");
  assert.equal(cols.origem_revisar, false);
});

test("origem: valor fora do vocabulário entra como recebido e fica sinalizado", () => {
  const cols = origemInsert(
    origemFromParams(new URLSearchParams("utm_source=tiktok&utm_medium=paid_social"), NOW),
    NOW
  );
  assert.equal(cols.first_utm_source, "tiktok");
  assert.equal(cols.origem_revisar, true);
});

test("origem: e-mail em parâmetro é removido e sinaliza a linha", () => {
  const cols = origemInsert(
    origemFromParams(
      new URLSearchParams("utm_source=email&utm_medium=email&utm_content=fulano@empresa.com"),
      NOW
    ),
    NOW
  );
  assert.equal(cols.first_utm_content, VALOR_REMOVIDO);
  assert.equal(cols.origem_revisar, true);
});

test("origem: o patch de follow-up só toca colunas last_*", () => {
  const followup = origemFromParams(
    new URLSearchParams(
      "ft_source=meta&ft_medium=paid_social&ft_at=2026-12-11T14:00:00.000Z" +
        "&lt_source=whatsapp&lt_medium=mensagem&lt_campaign=tse_funil_followup&lt_content=convite_diagnostic&lt_at=2026-12-12T10:00:00.000Z"
    ),
    new Date("2026-12-12T10:05:00.000Z")
  );
  const patch = lastTouchPatch(followup, { last_seen_at: "2026-12-11T14:00:00.000Z" });
  assert.ok(patch);
  assert.equal(patch.last_utm_source, "whatsapp");
  assert.equal(patch.last_seen_at, "2026-12-12T10:00:00.000Z");
  assert.equal(Object.keys(patch).some((k) => k.startsWith("first_")), false);
});

test("origem: o mesmo toque relido não regrava a linha", () => {
  const origem = origemFromParams(new URLSearchParams(FASE1), NOW);
  assert.equal(lastTouchPatch(origem, { last_seen_at: "2026-12-11T14:00:00.000Z" }), null);
  assert.equal(lastTouchPatch({ first: origem.first, last: null }, { last_seen_at: null }), null);
});

test("origem: cookie e metadado são relidos pelos mesmos filtros", () => {
  const origem = origemFromParams(new URLSearchParams(FASE1), NOW);
  const volta = decodeOrigem(encodeOrigem(origem), NOW);
  assert.equal(volta?.first?.source, "meta");
  assert.equal(volta?.first?.landing, "https://tshapedexecutive.com.br/");
  assert.equal(decodeOrigem("isto não é json", NOW), null);
  assert.equal(decodeOrigem({ first: { source: "x".repeat(500) } }, NOW)?.first?.source?.length, 100);
  // data no futuro distante é descartada, o toque fica
  assert.equal(decodeOrigem({ last: { source: "meta", at: "2030-01-01T00:00:00Z" } }, NOW)?.last?.at, null);
});
