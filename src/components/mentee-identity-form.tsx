"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MenteeIdentityValues } from "@/lib/mentee-identity";

export type { MenteeIdentityValues };

type Campo = {
  name: keyof MenteeIdentityValues;
  label: string;
  type?: string;
  required?: boolean;
  hint?: string;
  half?: boolean;
};

const CAMPOS: Campo[] = [
  { name: "nome", label: "Nome", required: true, half: true },
  { name: "sobrenome", label: "Sobrenome", required: true, half: true },
  { name: "cargo", label: "Cargo atual", required: true, half: true },
  { name: "empresa", label: "Empresa", half: true },
  { name: "data_nascimento", label: "Data de nascimento", type: "date", half: true },
  {
    name: "carreira_inicio_ano",
    label: "Ano de início da carreira",
    type: "number",
    half: true,
    hint: "O ano do seu primeiro trabalho na área.",
  },
  { name: "linkedin", label: "LinkedIn", half: true },
  { name: "telefone", label: "Telefone", type: "tel", half: true },
];

export function MenteeIdentityForm({
  initial,
  submitLabel,
  requireConsent = false,
  onSaved,
}: {
  initial: MenteeIdentityValues;
  submitLabel: string;
  // Só na entrada do diagnóstico. Em /conta o formulário edita dados de quem
  // já passou por aqui.
  requireConsent?: boolean;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(CAMPOS.map((campo) => [campo.name, String(initial[campo.name] ?? "")]))
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [consent, setConsent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSaved(false);

    const response = await fetch("/api/mentee/perfil", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requireConsent ? { ...values, consentimento: consent } : values),
    });

    if (!response.ok) {
      setError(await response.text());
      setIsSubmitting(false);
      return;
    }

    setSaved(true);
    setIsSubmitting(false);
    onSaved?.();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {CAMPOS.map((campo) => (
          <div key={campo.name} className={campo.half ? "space-y-1.5" : "space-y-1.5 sm:col-span-2"}>
            <Label htmlFor={`identidade-${campo.name}`}>
              {campo.label}
              {!campo.required && (
                <span className="ml-1.5 font-normal text-muted-foreground">opcional</span>
              )}
            </Label>
            <Input
              id={`identidade-${campo.name}`}
              name={campo.name}
              type={campo.type ?? "text"}
              required={campo.required}
              value={values[campo.name] ?? ""}
              onChange={(event) =>
                setValues((current) => ({ ...current, [campo.name]: event.target.value }))
              }
            />
            {campo.hint && <p className="text-xs text-muted-foreground">{campo.hint}</p>}
          </div>
        ))}
      </div>

      {requireConsent && (
        <div className="flex items-start gap-3 border-t border-border pt-5">
          <input
            id="identidade-consentimento"
            name="consentimento"
            type="checkbox"
            required
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1 size-4 flex-none accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <label
            htmlFor="identidade-consentimento"
            className="font-serif text-sm leading-relaxed text-foreground"
          >
            Li a{" "}
            <Link
              href="/privacidade"
              target="_blank"
              className="text-primary hover:underline"
            >
              Política de privacidade
            </Link>{" "}
            e autorizo o tratamento dos dados que eu informar aqui e na conversa — inclusive
            os sensíveis, como remuneração, avaliação de liderança e relação com a empresa —
            para conduzir o diagnóstico, gerar o meu Perfil Executivo e dar contexto ao
            mentor. Posso revogar a qualquer momento excluindo a conta.
          </label>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : submitLabel}
        </Button>
        {saved && <p className="text-xs text-muted-foreground">Salvo.</p>}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
