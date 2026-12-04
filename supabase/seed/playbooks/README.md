# Playbooks do programa

Os dez playbooks do T-Shaped Executive (`SPEC-SOFTWARE.md` §9). São a fonte
de três coisas: o que o mentorado lê na Biblioteca, os trechos que o
copiloto recupera como material de apoio, e as skills dos agentes
(`src/lib/agents/skills.ts`), que citam seção por seção.

## Origem e autoria

A primeira versão foi extraída dos `.docx` originais do programa. Em
04/12/2026 os dez foram aprofundados — de cerca de 9 mil para cerca de 24
mil palavras. Nada do original saiu: toda seção, tabela, dado e fonte foi
mantida, com a mesma numeração. O que entrou é explicação de uso, exemplos
de resposta fraca e forte, casos ilustrativos, frases prontas e mapas
preenchidos.

Dois avisos sobre o que entrou:

- **Os casos ilustrativos são fictícios**, escritos para mostrar o método
  em uso. Não descrevem pessoas nem empresas reais.
- **Nenhuma estatística nova foi acrescentada.** Os números das seções "O
  que os dados revelam" são os do material original, com as fontes que ele
  citava; não foram reconferidos.

O texto novo precisa da leitura de quem é dono do método.

## Formato

Markdown, num subconjunto pequeno lido por `src/lib/playbook/parse.ts`:

| Marcação | Vira |
| --- | --- |
| `:: texto` | linha de identificação no topo |
| `## 3. Título` | seção numerada (entra no sumário) |
| `### 3.1 Título` | subseção |
| `> texto` | frase de destaque |
| `> [!PROVOCAÇÃO]` + linhas com `>` | destaque com rótulo (provocação, caso, etc.) |
| tabela com `\|` | tabela; célula vazia vira espaço de resposta |
| `- [ ] item` | item de checklist |
| `[[figura: id]]` | diagrama definido em `src/lib/playbook/figures.ts` |

**A numeração das seções é referência.** As skills dos agentes apontam para
`playbooks/arquivo.md §N`, e um teste confere que a seção existe. Para
acrescentar conteúdo, prefira subseção (`### 3.5`) a seção nova no meio.

## Publicar uma alteração

1. Editar o arquivo e mesclar para a `main`.
2. Depois do deploy, entrar como mentor, abrir **Console da turma** e clicar
   em **Atualizar playbooks**. Isso leva o texto para a Biblioteca e refaz
   os trechos que os copilotos consultam.
   Vai um playbook por vez e pode levar em torno de dez minutos; se parar
   no meio, clicar de novo continua de onde parou.

Sem o passo 2 a plataforma continua mostrando a versão anterior: o que ela
lê é o banco, não o arquivo.

## Pilar e etapa

`manifest.json` mapeia cada arquivo para o `pilar` e as `etapas` que o
filtro do RAG usa (`SPEC-AGENTS.md` §1, §2). Uma divergência foi encontrada
e resolvida: os dois arquivos abaixo se autodeclaram "Pilar: People &
Relationships" no cabeçalho do documento, mas `SPEC-AGENTS.md` §1 os atribui
ao Executive Copilot (`COMMUNICATION`). Decisão do usuário: seguir a spec,
não o cabeçalho do documento.

- `networking.md`
- `gestao-de-stakeholders.md`

Isso significa que esses dois só ficam visíveis via RAG a partir de
INFLUENCE (mês 5, Executive Copilot), não LEAD (mês 4, Leadership Copilot)
como o cabeçalho do documento sugeriria.
