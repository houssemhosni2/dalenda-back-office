import { promises as fs } from "fs";
import path from "path";

import { plannedTasksDataSchema } from "./data/schema";
import { PlannedTasksPage } from "./components/planned-tasks-page";
import { generateMeta } from "@/lib/utils";

export async function generateMetadata() {
  return generateMeta({
    title: "Tâches planifiées",
    description: "Gestion des tâches planifiées et récurrentes.",
    canonical: "/apps/tasks",
  });
}

async function getTasksData() {
  const data = await fs.readFile(
    path.join(
      process.cwd(),
      "app/dashboard/(auth)/apps/tasks/data/tasks.json"
    )
  );

  const parsed = JSON.parse(data.toString());
  return plannedTasksDataSchema.parse(parsed);
}

export default async function TaskPage() {
  const { unitTasks, recurringTasks } = await getTasksData();

  return (
    <PlannedTasksPage unitTasks={unitTasks} recurringTasks={recurringTasks} />
  );
}
