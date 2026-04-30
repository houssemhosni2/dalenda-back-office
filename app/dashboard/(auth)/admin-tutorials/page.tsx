import { generateMeta } from "@/lib/utils";
import { AdminTutorialsPage } from "./components/admin-tutorials-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Tutoriels Admin",
    description: "Centre d'apprentissage du back-office Jaido — vidéos et guides pour maîtriser chaque module admin.",
    canonical: "/admin-tutorials",
  });
}

export default function Page() {
  return <AdminTutorialsPage />;
}
