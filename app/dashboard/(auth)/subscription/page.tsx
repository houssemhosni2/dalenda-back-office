import { generateMeta } from "@/lib/utils";
import { Metadata } from "next";
import { BookingList } from "./components/booking-list";

export async function generateMetadata(): Promise<Metadata> {
  return generateMeta({
    title: "Subscriptions",
    description: "Manage user subscriptions and plans.",
    canonical: "/subscription"
  });
}

export default function Page() {
  return (
    <div className="space-y-4">
      <BookingList />
    </div>
  );
}
