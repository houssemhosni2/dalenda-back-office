import { generateMeta } from "@/lib/utils";
import { AdminUsersPage } from "./components/admin-users-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Gestion des Utilisateurs",
    description: "Gérez les utilisateurs — profils, rôles, statuts, activité et sessions.",
    canonical: "/admin-users"
  });
}

export default function Page() {
  return <AdminUsersPage />;
}
