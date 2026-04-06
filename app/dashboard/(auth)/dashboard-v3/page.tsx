import { generateMeta } from "@/lib/utils";
import { DashboardV3 } from "./components/dashboard-v3";

export async function generateMetadata() {
  return generateMeta({ title: "Dashboard V3", description: "Tableau de bord nouvelle génération — IA, insights, prédictions.", canonical: "/dashboard-v3" });
}

export default function Page() {
  return <DashboardV3 />;
}
