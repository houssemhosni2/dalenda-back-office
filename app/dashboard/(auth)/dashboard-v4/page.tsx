import { generateMeta } from "@/lib/utils";
import { DashboardV4 } from "./components/dashboard-v4";

export async function generateMetadata() {
  return generateMeta({ title: "Dashboard V4", description: "Dashboard style light premium avec cards arrondies et couleurs vives.", canonical: "/dashboard-v4" });
}

export default function Page() {
  return <DashboardV4 />;
}
