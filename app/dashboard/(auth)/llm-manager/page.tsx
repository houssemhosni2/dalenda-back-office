import { generateMeta } from "@/lib/utils";
import { LlmManagerPage } from "./components/llm-manager-page";

export async function generateMetadata() {
  return generateMeta({
    title: "LLM Manager",
    description: "Gestion des providers LLM — Démarrage, arrêt, modèles et monitoring.",
    canonical: "/llm-manager"
  });
}

export default function Page() {
  return <LlmManagerPage />;
}
