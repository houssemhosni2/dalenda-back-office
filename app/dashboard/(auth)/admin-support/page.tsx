import { generateMeta } from "@/lib/utils";
import { AdminSupportContent } from "./components/admin-support-content";

export async function generateMetadata() {
  return generateMeta({
    title: "Admin Support",
    description:
      "Gestion des tickets, FAQ, base de connaissances et suivi SLA pour l'équipe support.",
    canonical: "/admin-support"
  });
}

export default function Page() {
  return <AdminSupportContent />;
}
