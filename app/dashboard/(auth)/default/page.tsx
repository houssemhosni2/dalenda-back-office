import { generateMeta } from "@/lib/utils";
import { DashboardContent } from "@/app/dashboard/(auth)/default/components/dashboard-content";

export async function generateMetadata() {
  return generateMeta({
    title: "Tableau de bord",
    description:
      "Votre tableau de bord personnel Jaido - Vue d'ensemble de votre activité, tâches, événements et plus.",
    canonical: "/default"
  });
}

export default function Page() {
  return <DashboardContent />;
}
