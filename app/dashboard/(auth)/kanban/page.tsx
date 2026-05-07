import { generateMeta } from "@/lib/utils";
import KanbanBoard from "./components/kanban-board";

export async function generateMetadata() {
  return generateMeta({
    title: "Kanban",
    description: "Tableau Kanban — gestion visuelle des tâches par colonnes (Backlog / In Progress / Done) avec drag-and-drop et collaborateurs.",
    canonical: "/kanban",
  });
}

export default function Page() {
  return <KanbanBoard />;
}
