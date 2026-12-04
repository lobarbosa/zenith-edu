# Playbook de Análise de Negócio

:: Pilar: Business · The Next Chair Method™
:: Founding Cohort · Material de uso exclusivo e confidencial

> [!EM UMA PÁGINA]
> Quem entende como a empresa ganha e gasta dinheiro participa da conversa que decide prioridade. Quem só entende a própria entrega fica do lado de fora dela. Este playbook dá o vocabulário mínimo — receita, custo direto, margem e eficiência —, quatro perguntas para ler qualquer decisão de negócio e um exercício para aplicar tudo à sua própria área.
>
> Não é um curso de finanças. É o suficiente para você parar de traduzir mentalmente o que a diretoria diz e começar a responder na mesma língua.

## 1. Por que isso muda seu valor percebido

Entender como receita, custo, margem e eficiência se conectam muda a forma como você participa de qualquer discussão — de recurso de projeto a prioridade de roadmap. Quem só entende a própria entrega técnica fica de fora da conversa que realmente decide prioridade.

> Entender receita, custo, margem e eficiência muda o valor percebido do profissional.

### 1.1 O que acontece numa reunião de prioridade

Duas pessoas pedem recurso para o mesmo trimestre. Uma diz: "essa refatoração é necessária, a arquitetura atual não escala". A outra diz: "esse projeto reduz o custo de atendimento em 15% e se paga em sete meses". A primeira pode estar certa. A segunda vai ganhar — não por ter a melhor ideia, mas por ter apresentado a ideia no formato em que a decisão é tomada.

A mesa de decisão compara iniciativas diferentes entre si, e só existe uma unidade comum para isso: dinheiro ao longo do tempo. Uma proposta que não chega nessa unidade obriga quem decide a fazer a conversão sozinho. Quase sempre, essa pessoa não faz.

### 1.2 Não saber é o ponto de partida, não a falha

É comum um profissional sênior não saber a margem da própria empresa nem quanto a sua área custa. Ninguém ensinou e ninguém cobrou. O que este playbook pede não é que você saiba tudo: é que você descubra o que não sabe e leve cada lacuna, como pergunta, para alguém dentro da empresa. Fazer essas perguntas já muda como você é percebido.

## 2. O que os dados revelam sobre a lacuna de acumen de negócio

| O que os dados mostram | Fonte |
| --- | --- |
| 4 em cada 5 organizações relatam que a falta de acumen de negócio entre profissionais técnicos tem impacto de moderado a muito alto sobre o resultado | SHRM / i4cp, The Business Knowledge Gap |
| 95% dos funcionários não entendem a estratégia da empresa; 90% não entendem as métricas de negócio que ela usa para medir sucesso | Acumen Learning |
| Entre profissionais de finanças, 70% a 90% são vistos por executivos como carentes de visão de negócio e habilidade analítica ampla, apesar do domínio técnico da função | Elements Akademia |
| Organizações que investem em comunicação eficaz entre times reportam um aumento de 17% na proporção de projetos concluídos dentro do orçamento | PwC, pesquisa global sobre maturidade em gestão de projetos |

> [!PROVOCAÇÃO]
> Se 4 em cada 5 empresas dizem que times técnicos não entendem o próprio impacto financeiro, e você é a exceção que entende — quantas conversas de prioridade você já perdeu por não ter trazido essa vantagem à mesa?

## 3. O P&L essencial — vocabulário mínimo

P&L (profit and loss) é o demonstrativo de resultado: quanto entrou, quanto saiu e o que sobrou num período. Em português aparece como DRE. Você não precisa montá-lo; precisa lê-lo.

[[figura: pl-essencial]]

| Termo | O que significa | Por que importa para você |
| --- | --- | --- |
| Receita | Valor total gerado por vendas ou serviços | Toda iniciativa deveria poder ser conectada a ela, direta ou indiretamente |
| Custo direto | O que é gasto diretamente para entregar (pessoas, ferramentas, insumos) | É o que sua eficiência afeta primeiro |
| Margem | O que sobra da receita depois dos custos | É o que financia crescimento, contratação e investimento |
| Eficiência | Resultado obtido por unidade de recurso usado | É a métrica que conecta seu trabalho técnico a margem |

### 3.1 Receita: nem toda receita é igual

Antes de dizer que uma iniciativa "aumenta receita", vale saber de que receita se trata.

| Tipo | O que é | Como a diretoria a enxerga |
| --- | --- | --- |
| Recorrente | Entra todo mês: assinatura, contrato de sustentação, mensalidade | Previsível. É a mais valorizada, porque sustenta planejamento |
| Não recorrente | Entra uma vez: projeto, implantação, venda avulsa | Boa, mas precisa ser reconquistada a cada período |
| Nova | Vem de cliente que não existia | Cara: tem custo de aquisição |
| De expansão | Vem de cliente que já existe e passou a comprar mais | Barata: o cliente já foi conquistado |
| Protegida | Receita que seria perdida e não foi | Invisível se ninguém medir — e costuma ser onde a área técnica mais contribui |

Boa parte do trabalho técnico protege receita em vez de gerá-la: evita cancelamento, mantém o serviço no ar, impede multa contratual. Esse valor só existe na conversa se alguém nomeá-lo.

### 3.2 Custo: direto, indireto, fixo, variável

| Classificação | O que é | Exemplo |
| --- | --- | --- |
| Direto | Existe por causa daquela entrega | O time que atende o cliente, a licença usada no projeto |
| Indireto | Existe para a empresa funcionar | Aluguel, administrativo, sistemas internos |
| Fixo | Não muda com o volume | Salários, contratos anuais |
| Variável | Cresce junto com o volume | Consumo de nuvem, comissão, horas de terceiros |

A pergunta útil sobre qualquer custo é: **ele cresce quando a receita cresce?** Um custo variável que sobe mais rápido que a receita é um problema de escala, e é o tipo de problema que uma boa decisão técnica resolve.

### 3.3 Margem: a que a diretoria olha

"Margem" sozinha é ambígua. Pergunte de qual se está falando.

- **Margem bruta:** receita menos custo direto. Mostra se a entrega em si dá dinheiro.
- **Margem operacional:** tira também os custos indiretos. Mostra se a operação inteira se sustenta.
- **Margem de contribuição:** receita menos custos variáveis, por cliente ou por produto. Mostra se vale a pena vender mais daquilo.

Um contrato grande com margem bruta baixa pode piorar o resultado da empresa mesmo aumentando a receita. É por isso que "vendemos mais" nem sempre é comemorado.

### 3.4 Eficiência: a sua alavanca

Eficiência é a relação entre o que sai e o que entra: receita por pessoa, clientes atendidos por analista, custo por transação. É onde o trabalho técnico toca a margem de forma mais direta — automatizar, simplificar, eliminar retrabalho.

Duas contas que todo profissional sênior deveria saber fazer de cabeça:

- **Retorno sobre o investimento:** (ganho − custo) ÷ custo. Uma iniciativa que custa 100 e gera 150 de ganho tem retorno de 50%.
- **Prazo de retorno (payback):** investimento ÷ ganho mensal. Uma iniciativa que custa 120 e economiza 20 por mês se paga em seis meses.

O número exato importa menos do que a ordem de grandeza e a premissa dita em voz alta. "Estimo seis meses, assumindo que o volume de chamados se mantenha" é uma frase de quem entende o negócio.

## 4. Como ler uma decisão de negócio

[[figura: leitura-de-decisao]]

| Pergunta | O que ela revela |
| --- | --- |
| Isso aumenta receita ou protege receita existente? | Se a iniciativa tem peso ofensivo ou defensivo |
| Isso reduz custo direto ou é custo adicional? | Se a iniciativa melhora ou piora a margem no curto prazo |
| Qual é o retorno esperado e em quanto tempo? | Se a prioridade faz sentido frente a outras iniciativas |
| Quem paga o custo e quem colhe o retorno? | Se há desalinhamento de incentivo entre áreas |

> [!PROVOCAÇÃO]
> Escolha a iniciativa mais importante que você lidera hoje. Em 10 segundos, você consegue responder às quatro perguntas acima — ou precisaria consultar alguém?

### 4.1 A quarta pergunta é a que explica as decisões estranhas

Quando uma decisão da liderança parece irracional, quase sempre a explicação está em quem paga e quem colhe. Uma iniciativa boa para a empresa pode ser ruim para a área que teria de bancá-la: o custo entra no orçamento de um diretor e o ganho aparece no resultado de outro.

Enxergar isso muda a sua proposta. Em vez de insistir que a ideia é boa, você passa a resolver o desalinhamento: dividir o custo, mudar quem patrocina, mostrar o ganho para quem paga.

> [!CASO ILUSTRATIVO]
> Um gerente de engenharia propunha, havia dois trimestres, automatizar a conciliação que o time financeiro fazia à mão. Recusado duas vezes. Passando pelas quatro perguntas, apareceu o problema: o custo (três engenheiros por dois meses) saía do orçamento de tecnologia, e o ganho (quatro pessoas liberadas) aparecia no financeiro. Para o diretor de tecnologia, era só custo. A proposta foi refeita com o diretor financeiro como patrocinador e o custo dividido entre as áreas. Aprovada na primeira reunião — a ideia era a mesma.

### 4.2 Separando o que você sabe do que você supõe

Ao responder as quatro perguntas, marque cada resposta como **sei** (vi o número), **estimo** (calculei com premissa) ou **suponho** (parece razoável). Uma leitura honesta costuma ter poucas respostas do primeiro tipo. As do terceiro viram a sua lista de perguntas para dentro da empresa — e a quem dirigi-las:

| O que falta | A quem perguntar |
| --- | --- |
| Receita e margem por produto ou cliente | Controladoria ou planejamento financeiro |
| Custo real da sua área | Seu gestor ou o parceiro de negócios do financeiro |
| O que pesa na meta da diretoria neste ano | Seu gestor; a apresentação de resultados, se a empresa divulga |
| Por que uma iniciativa foi priorizada | Quem a patrocinou |

## 5. Erros comuns de quem vem de formação técnica

| Erro | Correção |
| --- | --- |
| Avaliar iniciativa só pela qualidade técnica da solução | Avaliar também pelo retorno e pelo prazo de retorno |
| Tratar custo como "problema de outra área" | Conectar toda decisão técnica ao custo que ela gera ou evita |
| Não saber estimar o próprio custo-hora para a empresa | Calcular ao menos uma vez o custo real da própria capacidade |

### 5.1 O custo real de uma hora sua

O custo de uma pessoa para a empresa é bem maior que o salário: somam-se encargos, benefícios, equipamento, licenças e a parcela de estrutura. Uma aproximação que serve para decidir é multiplicar o salário por um fator entre 1,7 e 2 e dividir pelas horas úteis do mês.

Faça a conta uma vez, para você e para o seu time. Ela muda a forma de olhar três coisas: a reunião com dez pessoas, a tarefa manual que se repete toda semana e a iniciativa que "só vai tomar uns dias de duas pessoas".

### 5.2 Outras leituras que denunciam o olhar só técnico

| O que se diz | O que a mesa de decisão ouve | Como dizer |
| --- | --- | --- |
| "É a solução tecnicamente correta" | "Não sei quanto custa nem quando se paga" | "Custa X, se paga em Y meses, e a alternativa mais barata tem tal risco" |
| "Precisamos pagar a dívida técnica" | "Quer gastar sem entregar nada novo" | "Cada entrega nova está levando 40% mais tempo; em um ano isso custa mais que a correção" |
| "Isso é com o financeiro" | "Não é responsável pelo resultado" | "Não tenho esse número; vou buscar e volto com a conta" |

## 6. Exercício — leia sua própria área com esse vocabulário

| Pergunta | Sua resposta |
| --- | --- |
| Que % da receita da empresa passa, direta ou indiretamente, pela sua área? | |
| Qual é o maior custo direto da sua área hoje? | |
| Qual iniciativa sua teve o melhor retorno sobre custo no último ano? | |
| Que decisão de prioridade você tomaria diferente com esse vocabulário? | |

### 6.1 Um exercício preenchido

| Pergunta | Resposta |
| --- | --- |
| % da receita que passa pela área | Estimo 60%: toda a receita recorrente depende da plataforma que mantemos. Não tenho o número oficial — perguntar à controladoria |
| Maior custo direto | Pessoas (cerca de 70%), depois nuvem. A nuvem cresceu 30% no ano com a base de clientes crescendo 12% |
| Melhor retorno no último ano | A automação do onboarding: seis semanas de dois engenheiros; reduziu de cinco para dois dias o tempo de ativação |
| Decisão que tomaria diferente | Teria atacado o custo de nuvem antes de contratar: ele sobe mais rápido que a receita |

Repare na segunda linha. "A nuvem cresceu 30% com a base crescendo 12%" é uma frase que nenhum relatório técnico costuma trazer — e é a que faz um diretor financeiro prestar atenção.

### 6.2 Se você não souber responder

Escreva "não sei" e, ao lado, a quem perguntar. Uma folha com quatro "não sei" e quatro nomes é um bom resultado para este exercício. Uma folha com quatro respostas inventadas é um mau resultado.

> [!COM O COPILOTO]
> O copiloto parte da sua empresa, não de teoria: como ela ganha dinheiro, o que pressiona a margem, quem decide o quê. Quando você não souber um dado, ele não preenche por você — transforma a lacuna numa pergunta e em a quem levá-la. Se você anexar um relatório ou uma planilha da empresa, ele trabalha sobre os números reais.

## 7. Referências para aprofundar

| Autor / Obra | Por que ler agora |
| --- | --- |
| Karen Berman e Joe Knight — Financial Intelligence | O manual mais direto de letramento financeiro para quem não é do financeiro |
| Josh Kaufman — The Personal MBA | Vocabulário essencial de negócio sem o custo de um MBA tradicional |
| A.G. Lafley e Roger Martin — Playing to Win | Como conectar escolhas estratégicas a onde e como competir e gerar retorno |
| Michael Porter — Competitive Strategy | A base conceitual de como estrutura de mercado afeta margem e prioridade |

## 8. Checklist de aplicação

- [ ] Consigo explicar receita, custo direto, margem e eficiência em uma frase cada
- [ ] Sei estimar o retorno esperado de pelo menos uma iniciativa que lidero
- [ ] Avalio prioridade considerando retorno e prazo, não só qualidade técnica
- [ ] Sei nomear quem paga o custo e quem colhe o retorno nas minhas iniciativas atuais
- [ ] Calculei o custo real de uma hora minha e do meu time
- [ ] Tenho uma lista de perguntas a levar para dentro da empresa, com o nome de quem responde cada uma
