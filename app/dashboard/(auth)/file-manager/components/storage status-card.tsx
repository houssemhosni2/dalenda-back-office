"use client";

import { useTranslation } from "react-i18next";
import { Progress } from "@/components/ui/progress";

function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

const PROVIDERS = [
  { name: "Cloud Jaido", totalBytes: 6 * 1024 * 1024 * 1024, color: "bg-blue-500" },
  { name: "Google Drive", totalBytes: 15 * 1024 * 1024 * 1024, color: "bg-green-500" },
  { name: "OneDrive", totalBytes: 10 * 1024 * 1024 * 1024, color: "bg-red-500" },
];

interface StorageStatusCardProps {
  usedBytes?: number;
  totalBytes?: number;
  sourceUsedBytes?: Record<string, number>;
}

export function StorageStatusCard({ usedBytes, totalBytes, sourceUsedBytes = {} }: StorageStatusCardProps) {
  const { t } = useTranslation();
  const used = usedBytes ?? 0;
  const total = totalBytes ?? 3 * 1024 * 1024 * 1024;
  const percentage = total > 0 ? Math.min(Math.round((used / total) * 100), 100) : 0;

  return (
    <div className="space-y-3 px-3">
      {/* Per-provider breakdown */}
      {PROVIDERS.map((p) => {
        const providerUsed = sourceUsedBytes[p.name] ?? 0;
        const pct = p.totalBytes > 0 ? Math.min(Math.round((providerUsed / p.totalBytes) * 100), 100) : 0;
        return (
          <div key={p.name} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium truncate">{p.name}</span>
              <span className="text-muted-foreground">{formatSize(providerUsed)} / {formatSize(p.totalBytes)}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div className={`h-full rounded-full ${p.color}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="text-muted-foreground text-[10px] text-right">{pct}%</p>
          </div>
        );
      })}

      {/* Total local usage */}
      <div className="border-t pt-2 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium">{t("fm.total")}</span>
          <span className="text-muted-foreground">{formatSize(used)} / {formatSize(total)}</span>
        </div>
        <Progress value={percentage} className="h-2 w-full" />
        <p className="text-muted-foreground text-xs text-center">{t("fm.pct_used", { pct: percentage })}</p>
      </div>
    </div>
  );
}
