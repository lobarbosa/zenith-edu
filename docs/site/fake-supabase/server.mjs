// Supabase de mentira para fotografar as telas sem nenhuma chave: responde ao
// que o app pergunta (auth/v1/user, auth/v1/token e um recorte do PostgREST)
// com os dados sintéticos de fixtures.mjs. Não é o Supabase — não valida
// schema nem aplica RLS; só devolve linhas. Se uma tela passar a ler tabela
// ou coluna nova, acrescente em fixtures.mjs (tabela ausente devolve vazio).
// Uso: docs/site/README.md ("Capturar sem credenciais").
import http from "node:http";
import { randomUUID } from "node:crypto";
import { TABLES, USERS } from "./fixtures.mjs";

const PORT = Number(process.env.PORT ?? 54321);
const SERVICE_TOKEN = "service-role-fake";
const EMBEDS = { mentees: "mentee_id", cohorts: "cohort_id" };

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS,HEAD",
  "access-control-expose-headers": "content-range",
};

function splitTop(s) {
  const out = []; let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out.map((t) => t.trim()).filter(Boolean);
}

function project(row, select, tables) {
  if (!select || select === "*") return row;
  const out = {};
  for (const token of splitTop(select)) {
    const m = token.match(/^([a-z_]+)(?:!([a-z_]+))?\((.*)\)$/s);
    if (m) {
      const [, name, , inner] = m;
      const fk = EMBEDS[name];
      const rel = fk ? tables[name]?.find((r) => r.id === row[fk]) : null;
      out[name] = rel ? project(rel, inner, tables) : null;
    } else if (token === "*") Object.assign(out, row);
    else out[token] = row[token] ?? null;
  }
  return out;
}

function parseVal(v) {
  if (v === "null") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  return v;
}
const eqv = (a, b) => String(a) === String(b);

function matcher(col, expr) {
  let negate = false, rest = expr;
  if (rest.startsWith("not.")) { negate = true; rest = rest.slice(4); }
  const dot = rest.indexOf(".");
  const op = rest.slice(0, dot), val = rest.slice(dot + 1);
  const test = (row) => {
    const a = row[col];
    switch (op) {
      case "eq": return eqv(a, parseVal(val)) || (parseVal(val) === null && a == null);
      case "neq": return !eqv(a, val);
      case "is": return parseVal(val) === null ? a == null : a === parseVal(val);
      case "in": return val.replace(/^\(|\)$/g, "").split(",").map((x) => x.replace(/^"|"$/g, "")).includes(String(a));
      case "gt": return a > val;
      case "gte": return a >= val;
      case "lt": return a < val;
      case "lte": return a <= val;
      default: return true;
    }
  };
  return (row) => (negate ? !test(row) : test(row));
}

function send(res, status, body, extra = {}) {
  res.writeHead(status, { "content-type": "application/json", ...cors, ...extra });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }

  const bearer = (req.headers.authorization ?? "").replace(/^Bearer /i, "");
  const isService = bearer === SERVICE_TOKEN;
  const userEmail = bearer.startsWith("tok-") ? bearer.slice(4) : null;
  const user = userEmail ? Object.entries(USERS).find(([e]) => e === userEmail) : null;

  if (url.pathname === "/auth/v1/token" && req.method === "POST") {
    const { email } = await new Promise((resolve) => {
      let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => resolve(JSON.parse(b || "{}")));
    });
    const found = Object.entries(USERS).find(([e]) => e === email);
    if (!found) return send(res, 400, { error: "invalid_grant" });
    const expires = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365;
    return send(res, 200, {
      access_token: `tok-${email}`, refresh_token: "refresh-fake", token_type: "bearer",
      expires_in: 60 * 60 * 24 * 365, expires_at: expires,
      user: { id: found[1].id, aud: "authenticated", role: "authenticated", email: found[1].email, app_metadata: {}, user_metadata: {} },
    });
  }

  if (url.pathname === "/auth/v1/user") {
    if (!user) return send(res, 401, { code: 401, msg: "invalid token" });
    return send(res, 200, {
      id: user[1].id, aud: "authenticated", role: "authenticated", email: user[1].email,
      app_metadata: {}, user_metadata: {}, created_at: "2026-10-01T00:00:00Z",
    });
  }

  const m = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/);
  if (!m) return send(res, 404, { message: "not mocked", path: url.pathname });
  const table = m[1];
  TABLES[table] ??= [];
  const rows = TABLES[table];

  // RLS de brinquedo: com token de usuário, só as linhas dele.
  const me = user ? TABLES.mentees.find((r) => r.user_id === user[1].id) : null;
  const visible = (row) => {
    if (isService || !user) return true;
    if (table === "mentees") return row.user_id === user[1].id;
    const owner = row.mentee_id ?? row._mentee;
    return owner === undefined ? true : owner === me?.id;
  };

  const select = url.searchParams.get("select");
  const filters = [];
  for (const [k, v] of url.searchParams) {
    if (["select", "order", "limit", "offset", "columns", "on_conflict"].includes(k)) continue;
    filters.push(matcher(k, v));
  }

  const body = await new Promise((resolve) => {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => resolve(b ? JSON.parse(b) : null));
  });

  const wantsObject = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  const prefer = req.headers.prefer ?? "";

  if (req.method === "POST") {
    const list = Array.isArray(body) ? body : [body];
    const created = list.map((r) => ({
      id: randomUUID(), created_at: new Date().toISOString(), criado_em: new Date().toISOString(),
      started_at: new Date().toISOString(), status: "em_andamento", current_block: 1, ...r,
    }));
    rows.push(...created);
    if (!prefer.includes("return=representation")) return send(res, 201, undefined);
    const out = created.map((r) => project(r, select, TABLES));
    return send(res, 201, wantsObject ? out[0] : out);
  }

  let found = rows.filter((r) => visible(r) && filters.every((f) => f(r)));

  if (req.method === "PATCH") {
    const upd = found;
    upd.forEach((r) => Object.assign(r, body));
    if (!prefer.includes("return=representation")) return send(res, 204, undefined);
    const out = upd.map((r) => project(r, select, TABLES));
    return send(res, 200, wantsObject ? out[0] ?? null : out);
  }
  if (req.method === "DELETE") {
    for (const r of found) rows.splice(rows.indexOf(r), 1);
    return send(res, 204, undefined);
  }

  const order = url.searchParams.get("order");
  if (order) {
    for (const part of order.split(",").reverse()) {
      const [col, dir] = part.split(".");
      found.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === "desc" ? -1 : 1));
    }
  }
  const total = found.length;
  const limit = url.searchParams.get("limit");
  if (limit) found = found.slice(0, Number(limit));

  const range = { "content-range": `0-${Math.max(total - 1, 0)}/${prefer.includes("count") ? total : "*"}` };
  if (req.method === "HEAD") return send(res, 200, undefined, range);

  const out = found.map((r) => project(r, select, TABLES));
  if (wantsObject) {
    if (out.length !== 1) return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${out.length} rows` });
    return send(res, 200, out[0], range);
  }
  return send(res, 200, out, range);
});

server.listen(PORT, "127.0.0.1", () => console.log(`supabase de mentira em :${PORT}`));
