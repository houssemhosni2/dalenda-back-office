import { generateMeta } from "@/lib/utils";
import { ReunionsContent } from "./components/reunions-content";

export async function generateMetadata() {
  return generateMeta({
    title: "Réunions",
    description:
      "Réserve un créneau avec un agent support, rejoins une réunion en cours, ou parcoure tes enregistrements.",
    canonical: "/reunions",
  });
}

export default function Page() {
  return <ReunionsContent />;
}
