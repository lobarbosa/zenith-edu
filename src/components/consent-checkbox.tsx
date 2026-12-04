import Link from "next/link";

// O texto do consentimento, num lugar só. `CONSENT_VERSION` (lib/consent.ts)
// identifica exatamente este parágrafo: a tela de identificação do
// diagnóstico e a porta do copiloto precisam mostrar as mesmas palavras, e
// mudar o sentido delas aqui é motivo para mudar a versão lá.
export function ConsentCheckbox({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        name="consentimento"
        type="checkbox"
        required
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 size-4 flex-none accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
      <label htmlFor={id} className="font-serif text-sm leading-relaxed text-foreground">
        Li a{" "}
        <Link href="/privacidade" target="_blank" className="text-primary hover:underline">
          Política de privacidade
        </Link>{" "}
        e autorizo o tratamento dos dados que eu informar aqui e na conversa — inclusive os
        sensíveis, como remuneração, avaliação de liderança e relação com a empresa — para
        conduzir o diagnóstico, gerar o meu Perfil Executivo e dar contexto ao mentor. Posso
        revogar a qualquer momento excluindo a conta.
      </label>
    </div>
  );
}
