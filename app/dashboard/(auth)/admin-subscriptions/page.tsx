import { generateMeta } from "@/lib/utils";
import { AdminSubscriptionsPage } from "./components/admin-subscriptions-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Abonnements",
    description: "Gestion des abonnements — Consultez, modifiez et suivez tous les abonnements utilisateurs.",
    canonical: "/admin-subscriptions"
  });
}

export default function Page() {
  return <AdminSubscriptionsPage />;
}
