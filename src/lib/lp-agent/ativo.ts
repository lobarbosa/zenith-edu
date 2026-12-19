// Kill switch do agente da LP. LP_AGENTE_ATIVO=true liga; qualquer outro valor,
// ou ausência, desliga. Desligado, o endpoint responde 503 e a LP volta ao CTA
// anterior (ver status). Mudar a variável na Vercel não exige novo deploy de
// código, só redeploy da configuração.
export function lpAgenteAtivo(): boolean {
  return process.env.LP_AGENTE_ATIVO === "true";
}
