import { generateMeta } from "@/lib/utils";
import { AdminIdeasContent } from "./components/admin-ideas-content";

export async function generateMetadata() {
  return generateMeta({
    title: "Admin Boîte à Idées",
    description:
      "Modération, gestion des statuts, réponses officielles et catégorisation des idées de la communauté.",
    canonical: "/admin-ideas"
  });
}

export default function Page() {
  return <AdminIdeasContent />;
}
