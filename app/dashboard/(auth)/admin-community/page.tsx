import { generateMeta } from "@/lib/utils";
import { AdminCommunityPage } from "./components/admin-community-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Admin Communauté",
    description: "Modération, gestion des communautés, utilisateurs et contenus de la plateforme sociale Jaido.",
    canonical: "/admin-community",
  });
}

export default function Page() {
  return <AdminCommunityPage />;
}
