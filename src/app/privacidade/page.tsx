import Link from "next/link";
import { CONSENT_VERSION } from "@/lib/consent";

export default function PrivacidadePage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <Link
        href="/login"
        className="text-xs font-bold uppercase tracking-widest text-primary outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm"
      >
        T-Shaped Executive
      </Link>
      <h1 className="mb-10 mt-2 font-serif text-3xl font-normal leading-tight text-foreground">
        Política de privacidade
      </h1>

      <div className="space-y-8 text-sm leading-relaxed text-foreground">
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Quem é responsável pelos seus dados
          </h2>
          <p>
            O T-Shaped Executive é conduzido por Leonardo Barbosa. Para qualquer assunto sobre
            seus dados, escreva para contato@tshapedexecutive.com.br.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Quais dados coletamos
          </h2>
          <p>
            Dados que você informa: nome, sobrenome, cargo e, se quiser preencher, data de
            nascimento, empresa, LinkedIn, telefone e ano de início da carreira; e-mail de acesso;
            as mensagens trocadas com o agente de diagnóstico e com os copilotos; o Perfil
            Executivo e os artefatos gerados a partir dessas conversas; e metadados de progresso
            na jornada do programa.
          </p>
          <p>
            Origem da sua visita: quando você chega ao nosso site por um anúncio, uma publicação
            ou um link com parâmetros de campanha, registramos de onde veio a visita (parâmetros
            UTM, página de origem e de entrada sem parâmetros, e data). Guardamos a primeira
            origem conhecida, que não é alterada depois, e a mais recente. Sem parâmetros, a
            origem fica como acesso direto. Esses registros não contêm nome, e-mail ou telefone.
          </p>
          <p>
            Cookies de medição: com o seu aceite, o site carrega o Pixel da Meta, a Insight Tag
            do LinkedIn e o Google Analytics 4. O portal não carrega essas ferramentas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Assistente de qualificação do site
          </h2>
          <p>
            Na página do programa, quem conversa com você é um assistente de inteligência
            artificial, antes de qualquer cadastro. Com o seu aceite, registramos as respostas da
            conversa (cargo, tempo de atuação, próxima cadeira, liderança e a principal trava
            profissional) e, se você aceitar agendar, o seu nome e e-mail. Usamos esses dados para
            avaliar se o Executive Diagnostic faz sentido para você e para agendar a conversa.
            Se você falar de saúde, assédio, conflito de trabalho ou questão jurídica, a conversa
            é encerrada e o conteúdo não é guardado.
          </p>
          <p>
            Para gerar as respostas, o que você escreve é enviado ao provedor do modelo de
            linguagem, a Anthropic, nos Estados Unidos, o que configura transferência
            internacional de dados. Guardamos apenas um código irreversível derivado do seu
            endereço de rede, por até 7 dias, para limitar abuso.
          </p>
          <p>
            Conversas de quem não se qualifica são apagadas automaticamente em até 90 dias.
            Conversas de quem se qualifica ficam enquanto houver relação com o programa. O
            assistente classifica a conversa, mas essa classificação não é a decisão final: se
            você não for encaminhado ao agendamento e quiser que uma pessoa da equipe reveja o
            resultado, escreva para contato@tshapedexecutive.com.br.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Cookies e armazenamento no seu navegador
          </h2>
          <p>
            Nenhuma ferramenta de medição é carregada antes do aceite. Se você recusar, o site
            funciona normalmente. Usamos ainda: registro da sua escolha sobre cookies; com o seu
            aceite, registro da origem da visita por até 180 dias; no portal, cookie de origem por
            até 7 dias. Para rever sua escolha, apague os dados do site no navegador.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Base legal
          </h2>
          <p>
            Dados operacionais: execução de contrato. Dados sensíveis compartilhados na conversa:
            consentimento explícito antes do primeiro diagnóstico, revogável com a exclusão da
            conta. Conversa com o assistente de qualificação: consentimento, dado antes da conversa. Cookies de medição: consentimento. Registro da origem da visita: legítimo
            interesse de saber quais canais trazem pessoas ao programa.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Finalidade
          </h2>
          <p>
            Conduzir o diagnóstico executivo, sintetizar o Perfil Executivo, gerar os artefatos da
            jornada e dar ao mentor humano o contexto necessário. O conteúdo das suas conversas, do
            seu perfil e dos seus artefatos não é usado para marketing nem publicidade. A origem da
            visita e os cookies de medição servem para medir desempenho do site e das campanhas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Uso por modelos de IA
          </h2>
          <p>
            Os dados da sua conta não são usados para treinar modelos de inteligência artificial.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Com quem compartilhamos
          </h2>
          <p>
            Fornecedores de infraestrutura do produto (banco de dados e autenticação, hospedagem,
            modelo de linguagem), sob os respectivos termos. Com o seu aceite de cookies, Meta,
            LinkedIn e Google recebem eventos de navegação do site. Conversas, perfil e artefatos
            nunca são enviados a essas empresas. Alguns fornecedores processam dados fora do
            Brasil. Não vendemos seus dados.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Retenção
          </h2>
          <p>
            Dados da conta retidos enquanto a conta estiver ativa; após solicitação de exclusão,
            apagados em até 30 dias. Origem no navegador expira em até 180 dias; cookie do portal
            em até 7 dias. As conversas do assistente de qualificação seguem os prazos descritos acima.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Seus direitos
          </h2>
          <p>
            A LGPD (Lei nº 13.709/2018) garante confirmar e acessar dados, corrigir, pedir
            anonimização, bloqueio ou eliminação, portabilidade, eliminação de dados tratados com
            consentimento, saber com quem compartilhamos, revogar consentimento e opor-se a
            tratamento por legítimo interesse. Para exercer, escreva para
            contato@tshapedexecutive.com.br. Você também pode reclamar à ANPD.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Como excluir seus dados
          </h2>
          <p>
            Exclusão completa da conta a qualquer momento pelo portal, em Conta.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Segurança
          </h2>
          <p>
            Cada mentorado só acessa as próprias informações, com isolamento no nível do banco de
            dados. Credenciais restritas ao servidor.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-primary">
            Alterações nesta política
          </h2>
          <p>
            Mudanças relevantes são publicadas aqui com a data, e pedimos seu consentimento
            novamente antes do próximo diagnóstico.
          </p>
        </section>
      </div>

      <p className="mt-12 font-sans text-xs text-muted-foreground">
        Versão de {CONSENT_VERSION.split("-").reverse().join("/")}.
      </p>
    </main>
  );
}
