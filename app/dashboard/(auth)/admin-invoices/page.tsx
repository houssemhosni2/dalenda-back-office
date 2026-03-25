import { generateMeta } from "@/lib/utils";
import { AdminInvoicesPage } from "./components/admin-invoices-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Gestion des Factures",
    description: "Gérez les factures — création, suivi, paiements et exports PDF.",
    canonical: "/admin-invoices"
  });
}

export default function Page() {
  return <AdminInvoicesPage />;
}
