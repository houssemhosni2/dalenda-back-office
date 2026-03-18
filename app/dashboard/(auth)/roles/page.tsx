import { generateMeta } from "@/lib/utils";
import { promises as fs } from "fs";
import path from "path";
import RolesPageClient from "./components/roles-page-client";

export async function generateMetadata() {
  return generateMeta({
    title: "Roles Management",
    description: "Manage roles and permissions for your users.",
    canonical: "/roles"
  });
}

async function getData() {
  const data = await fs.readFile(
    path.join(process.cwd(), "app/dashboard/(auth)/roles/data.json")
  );
  return JSON.parse(data.toString());
}

export default async function Page() {
  const data = await getData();

  return <RolesPageClient initialRoles={data.roles} allPermissions={data.all_permissions} />;
}
