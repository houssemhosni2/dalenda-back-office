import { generateMeta } from "@/lib/utils";
import { DashboardV2Content } from "./components/dashboard-v2-content";

export async function generateMetadata() {
  return generateMeta({ title: "Dashboard V2", description: "Tableau de bord intelligent — nouvelle génération.", canonical: "/dashboard-v2" });
}

export default function Page() {
  return <DashboardV2Content />;
}
