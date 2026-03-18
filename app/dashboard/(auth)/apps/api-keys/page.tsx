import { generateMeta } from "@/lib/utils";
import { promises as fs } from "fs";
import path from "path";
import PromoCodesDataTable from "./datatable";
import TotalCodesCard from "./upgrade-plan-card";
import SuccessfulRedemptionsCard from "./successful-conversions-card";
import ExpiredCodesCard from "./failed-conversions-card";
import TotalRedemptionsCard from "@/app/dashboard/(auth)/apps/api-keys/api-calls-card";

export async function generateMetadata() {
  return generateMeta({
    title: "Promo Codes",
    description: "Create and manage promotional codes for your users.",
    canonical: "/apps/api-keys"
  });
}

async function getPromoCodes() {
  const data = await fs.readFile(
    path.join(process.cwd(), "app/dashboard/(auth)/apps/api-keys/data.json")
  );
  return JSON.parse(data.toString());
}

export default async function Page() {
  const promoCodes = await getPromoCodes();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Promo Codes</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <TotalCodesCard />
        <SuccessfulRedemptionsCard />
        <ExpiredCodesCard />
        <TotalRedemptionsCard />
      </div>
      <PromoCodesDataTable data={promoCodes} />
    </div>
  );
}
