import { generateMeta } from "@/lib/utils";
import { AdminCreditsPage } from "./components/admin-credits-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Gestion des Crédits",
    description: "Gérez les crédits utilisateurs — ajustements, transactions et soldes.",
    canonical: "/admin-credits"
  });
}

export default function Page() {
  return <AdminCreditsPage />;
}
