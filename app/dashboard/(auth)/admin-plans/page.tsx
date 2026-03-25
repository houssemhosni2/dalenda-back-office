import { generateMeta } from "@/lib/utils";
import { AdminPlansPage } from "./components/admin-plans-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Gestion des Plans",
    description: "Gérez les plans d'abonnement — tarification, quotas, règles et cycles de facturation.",
    canonical: "/admin-plans"
  });
}

export default function Page() {
  return <AdminPlansPage />;
}
