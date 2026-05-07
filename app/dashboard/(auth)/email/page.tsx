import { cookies } from "next/headers";
import { generateMeta } from "@/lib/utils";

import { Mail } from "./components/mail";

export async function generateMetadata() {
  return generateMeta({
    title: "Email",
    description: "Boîte de réception multi-comptes — composer, répondre, rappels et traduction IA.",
    canonical: "/email",
  });
}

export default async function MailPage() {
  const layout = (await cookies()).get("react-resizable-panels:layout:mail");
  const collapsed = (await cookies()).get("react-resizable-panels:collapsed");

  const defaultLayout = layout ? JSON.parse(layout.value) : undefined;
  const defaultCollapsed = collapsed ? JSON.parse(collapsed.value) : undefined;

  return (
    <div className="h-[calc(100vh-var(--header-height)-3rem)] rounded-md border">
      <Mail
        defaultLayout={defaultLayout}
        defaultCollapsed={defaultCollapsed}
        navCollapsedSize={4}
      />
    </div>
  );
}
