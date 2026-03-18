"use client";

import { EyeIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSupervision } from "./supervision-context";

export function SupervisionBanner() {
  const { viewingUser, setViewingUser } = useSupervision();

  if (!viewingUser) return null;

  return (
    <div className="flex items-center justify-between gap-3 bg-green-50 dark:bg-green-950/40 border-b border-green-200 dark:border-green-800 px-4 py-2 text-sm">
      <div className="flex items-center gap-2 text-green-800 dark:text-green-300">
        <EyeIcon className="size-4 shrink-0" />
        <span>
          <span className="font-semibold">Mode supervision</span>
          {" \u2014 "}
          Vous consultez l&apos;espace de{" "}
          <span className="font-semibold">{viewingUser.name}</span>
        </span>
        <span className="rounded-md bg-green-200 dark:bg-green-800 px-2 py-0.5 text-xs font-medium">
          Lecture seule
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0 text-green-700 dark:text-green-400 hover:text-green-900 hover:bg-green-100 dark:hover:bg-green-900"
        onClick={() => setViewingUser(null)}
      >
        <XIcon className="size-4" />
      </Button>
    </div>
  );
}
