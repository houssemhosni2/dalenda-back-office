import { generateMeta } from "@/lib/utils";
import { DashboardContent } from "@/app/dashboard/(auth)/default/components/dashboard-content";

export async function generateMetadata() {
  return generateMeta({
    title: "Tableau de bord Admin",
    description:
      "Panneau d'administration Jaido - KPIs, monitoring système, activité utilisateurs et alertes en temps réel.",
    canonical: "/default"
  });
}

export default function Page() {
  return <DashboardContent />;
}
