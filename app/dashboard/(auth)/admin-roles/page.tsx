import { generateMeta } from "@/lib/utils";
import { AdminRolesPage } from "./components/admin-roles-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Rôles & Permissions",
    description: "Gérez les rôles, permissions et assignations des utilisateurs de la plateforme.",
    canonical: "/admin-roles"
  });
}

export default function Page() {
  return <AdminRolesPage />;
}
