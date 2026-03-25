import { generateMeta } from "@/lib/utils";
import { PromoCodesPage } from "./components/promo-codes-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Codes Promo",
    description: "Gestion des codes promotionnels — Créez, suivez et analysez vos campagnes promo.",
    canonical: "/promo-codes"
  });
}

export default function Page() {
  return <PromoCodesPage />;
}
