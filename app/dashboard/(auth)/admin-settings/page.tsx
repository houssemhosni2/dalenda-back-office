import { generateMeta } from "@/lib/utils";
import { AdminSettingsPage } from "./components/admin-settings-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Paramètres Admin",
    description: "Configuration de la plateforme — Général, sécurité, emails, intégrations et conformité.",
    canonical: "/admin-settings"
  });
}

export default function Page() {
  return <AdminSettingsPage />;
}
