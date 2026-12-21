import Link from "next/link";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { isMentor } from "@/lib/mentor";
import { ensureMenteeComOrigem } from "@/lib/mentee-origem";
import { isInProgram } from "@/lib/mentee-access";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ContinuarConversa } from "@/components/continuar-conversa";
import { getUltimaConversa } from "@/lib/agents/ultima-conversa";

type Inicio = { titulo: string; corpo: React.ReactNode };

export default async function HomePage() {
  const supabase = await createClient();
  const user = await getAuthUser();

  const mentor = isMentor(user?.email);
  const inicio: Inicio = mentor
    ? {
        titulo: "Área do mentor",
        corpo: (
          <Button asChild>
            <Link href="/mentor">Ir para o Mentor</Link>
          </Button>
        ),
      }
    : await menteeInicio(supabase, user!);
  const continuar = mentor ? null : await menteeContinuar(supabase, user!);

  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <Card className="w-full max-w-sm">
        <CardContent className="space-y-6 text-center">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-normal leading-tight text-foreground">{inicio.titulo}</h1>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>

          {inicio.corpo}

          {continuar && <ContinuarConversa conversa={continuar} />}
        </CardContent>
      </Card>
    </main>
  );
}

// A primeira tela depois do login diz onde a pessoa está e o que acontece em
// seguida, com as palavras dela. Os rótulos de `menteeStatus` são do mentor:
// "Perfil rejeitado pelo mentor" não é frase para quem acabou de se abrir numa
// conversa de oito blocos.
async function menteeInicio(supabase: SupabaseClient, user: User): Promise<Inicio> {
  const mentee = await ensureMenteeComOrigem(supabase, user);

  const [{ data: session }, { data: profile }] = await Promise.all([
    supabase
      .from("diagnostic_sessions")
      .select("status, current_block")
      .eq("mentee_id", mentee.id)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("executive_profiles")
      .select("status, version, motivo_rejeicao")
      .eq("mentee_id", mentee.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profile?.status === "validado") {
    // Perfil validado não é o mesmo que aceito: o mentor ainda decide se
    // esta pessoa entra na turma. Mandar pra /jornada aqui daria porta
    // fechada, porque a página recusa quem não foi aceito.
    if (!isInProgram(mentee)) {
      return {
        titulo: "Seu Perfil Executivo",
        corpo: (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Seu Perfil Executivo está validado. Seu mentor vai retomar contato para falar
              sobre a entrada no programa.
            </p>
            <Button asChild variant="outline">
              <Link href="/perfil">Ler meu Perfil Executivo</Link>
            </Button>
          </div>
        ),
      };
    }

    return {
      titulo: "Sua jornada",
      corpo: (
        <Button asChild>
          <Link href="/jornada">Ir para a Jornada</Link>
        </Button>
      ),
    };
  }

  if (profile?.status === "rejeitado") {
    return {
      titulo: "Seu Executive Diagnostic",
      corpo: (
        <p className="text-sm text-muted-foreground">
          O mentor leu o seu diagnóstico e pediu uma nova versão do Perfil Executivo antes de
          validar.{profile.motivo_rejeicao ? ` Observação dele: ${profile.motivo_rejeicao}.` : ""} Ele vai
          retomar contato com você.
        </p>
      ),
    };
  }

  if (session?.status === "concluida") {
    return {
      titulo: "Diagnóstico concluído",
      corpo: (
        <p className="text-sm text-muted-foreground">
          Suas respostas estão com o mentor. Ele lê a conversa, valida o seu Perfil Executivo e
          retorna com a devolutiva.
        </p>
      ),
    };
  }

  return {
    titulo: "Seu Executive Diagnostic",
    corpo: (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {session
            ? `Você está no bloco ${session.current_block} de 8. A conversa continua de onde parou.`
            : "Uma conversa por escrito, em oito blocos, conduzida por um agente de IA. O mentor lê o resultado e valida o seu Perfil Executivo."}
        </p>
        <Button asChild>
          <Link href="/diagnostico">
            {session ? "Continuar o Executive Diagnostic" : "Iniciar Executive Diagnostic"}
          </Link>
        </Button>
      </div>
    ),
  };
}

// O cartão de continuar só aparece para quem está no programa: o copiloto é
// liberado depois do aceite, e a página /copiloto recusa quem não foi aceito.
async function menteeContinuar(supabase: SupabaseClient, user: User) {
  const mentee = await ensureMenteeComOrigem(supabase, user);
  if (!isInProgram(mentee)) return null;
  return getUltimaConversa(supabase, mentee.id);
}
