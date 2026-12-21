import { Card, CardContent } from "@/components/ui/card";
import { MenteeIdentityForm, type MenteeIdentityValues } from "@/components/mentee-identity-form";

// Antes do bloco 1. Sem isso o perfil chegava ao mentor identificado por
// endereço de e-mail, e o agente abria a conversa sem saber com quem fala.
export function DiagnosticOnboarding({
  initial,
  jaIdentificado = false,
}: {
  initial: MenteeIdentityValues;
  jaIdentificado?: boolean;
}) {
  return (
    <main className="shell-narrow px-6 py-12">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        Executive Diagnostic
      </p>
      <h1 className="mt-1 font-serif text-3xl font-normal leading-tight text-foreground">
        {jaIdentificado ? "Antes de continuar" : "Antes de começar"}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {jaIdentificado
          ? "A conversa trata de assuntos sensíveis — remuneração, liderança, a sua relação com a empresa. Confira os seus dados e autorize o tratamento para seguir de onde parou."
          : "São oito blocos de conversa por escrito com um agente de IA, sobre a sua trajetória. Alguns tocam em assuntos sensíveis: remuneração, liderança, a sua relação com a empresa. Comece se apresentando: é o que o seu mentor lê junto com o diagnóstico."}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Os campos opcionais vão para a sua ficha, que o mentor lê junto com o diagnóstico. Deixe
        em branco o que preferir.
      </p>

      <Card className="mt-8">
        <CardContent>
          <MenteeIdentityForm
            initial={initial}
            submitLabel={jaIdentificado ? "Continuar o diagnóstico" : "Começar o diagnóstico"}
            requireConsent
          />
        </CardContent>
      </Card>
    </main>
  );
}
