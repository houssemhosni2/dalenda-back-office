import { generateMeta } from "@/lib/utils";
import { LlmClientsPage } from "./components/llm-clients-page";

export async function generateMetadata() {
  return generateMeta({
    title: "LLM Clients",
    description: "Gestion des clients LLM — CRUD, recherche, monitoring et statistiques.",
    canonical: "/llm-clients"
  });
}

export default function Page() {
  return <LlmClientsPage />;
}
