import { generateMeta } from "@/lib/utils";
import { AdminAutomationsPage } from "./components/admin-automations-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Admin Automatisations",
    description: "Supervision des workflows automatisés — Monitoring, logs, templates et statistiques.",
    canonical: "/admin-automations"
  });
}

export default function Page() {
  return <AdminAutomationsPage />;
}
