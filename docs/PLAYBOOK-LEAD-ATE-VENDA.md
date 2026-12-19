# Do lead à primeira venda

Roteiro de operação para o fundador, escrito em 19/12/2026 a partir da revisão do
conselho (ARCHITECTURE §59). A plataforma já qualifica e registra; o que faltava era
dizer o que se faz depois, com prazo. Onde há `[preencher]`, a decisão é sua: não
inventei preço, condição nem texto comercial.

## 1. O funil, com o dono de cada passo

| Passo | Quem | Onde se vê | Prazo |
| --- | --- | --- | --- |
| Visita à LP | anúncio, rede | Meta (só quem aceita cookies) | — |
| Conversa de qualificação | agente | `lp_leads` e Console | minutos |
| Aviso do lead | sistema | e-mail (precisa da chave, ver HUMAN-CHECKLIST) e Console | na hora |
| Primeira resposta | você | WhatsApp ou e-mail do lead | **até 2 horas úteis** |
| Convite ao Executive Diagnostic | você | botão "Convidar" no Console | no mesmo contato |
| Diagnóstico e Perfil Executivo | lead e agente | `/mentor` | até 7 dias |
| Devolutiva e conversa comercial | você | reunião | até 3 dias após o perfil |
| Pagamento | lead | Pix na conta da empresa | `[preencher]` |
| Aceite no programa | você | ficha da pessoa, "Aceitar no programa" | **só depois do pagamento recebido** |

Regra: **só se aceita no programa quem já pagou.** Hoje o aceite libera a jornada na hora
e não há camada de pagamento; até a Fase 1 existir, a confirmação do Pix é manual e o
clique em "Aceitar" vem depois dela.

## 2. Primeira resposta ao lead (modelo)

Qualificado, por WhatsApp (editar a abertura conforme o que ele escreveu na conversa):

> Oi, [nome]. Aqui é o Leonardo, do T-Shaped Executive. Li a sua conversa: [uma frase
> com o que ele disse sobre a próxima cadeira e a trava]. Faz sentido a gente seguir
> para o Executive Diagnostic, que é a conversa estruturada que mapeia onde você está
> hoje. Eu te mando o acesso agora. Pode ser?

Depois do "pode": clique em **Convidar para o Diagnostic** no Console e peça que a
pessoa entre em `app.tshapedexecutive.com.br/login` com o mesmo e-mail (o sistema manda
o link de acesso). O sistema ainda **não** liga o lead ao cadastro: confira pelo e-mail.

Limítrofe (menos de 8 anos de especialidade): você decide. Se chamar, use o mesmo modelo;
se não, **Não seguir** com o motivo, e responda com cortesia se a pessoa escrever.

Fora do horário: o agente já fecha a conversa; o lead espera o próximo expediente. O
e-mail de aviso evita que ele esfrie sem você saber.

## 3. Conversa comercial

`[preencher]` Roteiro da conversa, preço, condições e forma de pagamento. O agente nunca
cita valor; isso é só seu, depois da devolutiva. Registre aqui o que funcionar, para virar
padrão.

## 4. Pagamento até a Fase 1

Pix manual: o lead paga, envia o comprovante, você confere na conta e só então clica em
**Aceitar no programa**. Anote a data e o valor numa planilha. O plano da Fase 1 (aceite
pendente de pagamento, botão "Confirmar pagamento" e link da InfinitePay) fica para o
primeiro aluno em negociação; ver ARCHITECTURE §55 e o histórico desta conversa.

## 5. Teste com gente real, antes de gastar mais em mídia

O conselho foi unânime: rode o funil com 5 a 10 pessoas da sua rede que **não** sejam
testes seus. Custa zero e mostra onde as pessoas travam.

- Link para convidar: `https://tshapedexecutive.com.br/conversa?utm_source=rede&utm_medium=convite&utm_campaign=teste_rede`
- Convite (modelo): "Estou lançando um programa de executive advisory para profissionais
  técnicos seniores e quero a sua opinião. Leva 5 minutos: [link]. Me conta depois onde
  você travou ou achou confuso?"
- Essas conversas são leads reais: **não apague**. Ao fim, anote por pessoa: terminou? onde
  parou? o que não entendeu? o que sentiu falta?

## 6. Mídia: teto e regra de parada

- Hoje o orçamento é de **R$ 25 por dia em cada conjunto, R$ 50 por dia no total** (em 4 dias,
  de 16 a 19/12, foram R$ 157). Neste ritmo a regra de parada abaixo estoura em poucos dias.
- Enquanto o aviso por e-mail não estiver ligado e testado, o conselho recomenda o gasto
  mínimo. Defina `[preencher]` o orçamento diário; uma sugestão é R$ 10 a 20 por dia no total
  até haver lead real.
- **Regra de parada:** R$ 300 gastos sem nenhum lead qualificado de verdade, pare e revise
  oferta, público e criativo antes de gastar mais.
- Qualificado é quem a conversa classifica como `qualificado` **e** responde à sua primeira
  mensagem. Meta de custo por lead: `[preencher]`.

## 7. Como ler cada etapa

- Cliques e visitas: Gerenciador de Anúncios (cliques no link, visitas à página).
- Conversas e desfechos: Console, card "Leads da landing page" (e a tabela `lp_leads`).
- Eventos de funil no Meta: Gerenciador de Eventos, pixel `1331312622454839`. O pixel só
  enxerga quem aceita cookies; a taxa de aceite hoje é baixa (cerca de 12% das visitas),
  então o número de PageView **subestima** o tráfego. Compare sempre com cliques e leads.
- Custo do agente da LP: Vercel, logs `uso_modelo`, ou a tabela `lp_custo_dia`.
