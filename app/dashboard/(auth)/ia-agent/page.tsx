import { generateMeta } from "@/lib/utils";
import { IaAgentPage } from "./components/ia-agent-page";

export async function generateMetadata() {
  return generateMeta({
    title: "IA Agent",
    description: "Centre de contrôle IA — Agents, prompts, garde-fous, logs et routing intelligent.",
    canonical: "/ia-agent"
  });
}

export default function Page() {
  return <IaAgentPage />;
}
