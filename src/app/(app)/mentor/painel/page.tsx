import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { getPainel } from "@/lib/mentor-painel";
import { PainelView } from "./painel-view";

export default async function MentorPainelPage() {
  const user = await getAuthUser();

  if (!user || !isMentor(user.email)) {
    redirect("/");
  }

  const painel = await getPainel(createAdminClient());

  return <PainelView painel={painel} />;
}
