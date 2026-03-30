import { generateMeta } from "@/lib/utils";
import { AdminStoragePage } from "./components/admin-storage-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Fichiers & Stockage",
    description: "Supervision du stockage — Quotas, fichiers, utilisateurs et nettoyage.",
    canonical: "/admin-storage"
  });
}

export default function Page() {
  return <AdminStoragePage />;
}
