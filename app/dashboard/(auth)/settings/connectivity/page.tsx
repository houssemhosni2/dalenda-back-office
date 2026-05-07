"use client";

import { useState } from "react";
import { CloudIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Brand icon for connectivity providers (Gmail, OneDrive, Notion, etc.).
 * Imported by other modules (email, etc.) — the connectivity settings
 * page itself is a stub in the back-office for now.
 */
export function BrandIcon({ slug, className }: { slug: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (slug === "onedrive") {
    return <CloudIcon className={cn("size-5 text-white", className)} />;
  }

  if (failed) {
    return (
      <span className={cn("inline-flex size-5 items-center justify-center text-[10px] font-bold text-white", className)}>
        {slug.slice(0, 1).toUpperCase()}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://cdn.simpleicons.org/${slug}/white`}
      alt={slug}
      className={cn("size-5", className)}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function Page() {
  return (
    <div className="p-8 text-sm text-muted-foreground">
      La page Paramètres → Connectivité n&apos;est pas encore portée dans le back-office.
    </div>
  );
}
