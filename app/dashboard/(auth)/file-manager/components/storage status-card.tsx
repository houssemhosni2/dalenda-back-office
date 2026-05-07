"use client";

import { useTranslation } from "react-i18next";
import { Cloud, HardDrive } from "lucide-react";
import { RiGoogleFill } from "@remixicon/react";
import { Progress } from "@/components/ui/progress";

function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

const PROVIDERS = [
  {
    name: "Cloud Dalenda",
    totalBytes: 6 * 1024 * 1024 * 1024,
    barColor: "bg-blue-500",
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-500",
    icon: <Cloud className="size-3.5" />,
  },
  {
    name: "Google Drive",
    totalBytes: 15 * 1024 * 1024 * 1024,
    barColor: "bg-emerald-500",
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-500",
    icon: <RiGoogleFill className="size-3.5" />,
  },
  {
    name: "OneDrive",
    totalBytes: 10 * 1024 * 1024 * 1024,
    barColor: "bg-sky-500",
    iconBg: "bg-sky-500/10",
    iconColor: "text-sky-500",
    icon: <HardDrive className="size-3.5" />,
  },
];

interface StorageStatusCardProps {
  usedBytes?: number;
  totalBytes?: number;
  sourceUsedBytes?: Record<string, number>;
}

const pctTone = (pct: number) =>
  pct >= 95 ? "text-destructive" : pct >= 80 ? "text-amber-500" : "text-muted-foreground";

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
          <div key={p.name} className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`grid size-6 place-items-center rounded-md ${p.iconBg} ${p.iconColor} shrink-0`}>
                {p.icon}
              </span>
              <span className="text-xs font-medium truncate flex-1 min-w-0">{p.name}</span>
              <span className={`text-[11px] font-medium tabular-nums ${pctTone(pct)}`}>{pct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-500 ease-out ${p.barColor}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-muted-foreground text-[10px] tabular-nums">
              {formatSize(providerUsed)} / {formatSize(p.totalBytes)}
            </p>
          </div>
        );
      })}

      {/* Total local usage */}
      <div className="border-t pt-3 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">{t("fm.total")}</span>
          <span className={`font-medium tabular-nums ${pctTone(percentage)}`}>
            {t("fm.pct_used", { pct: percentage })}
          </span>
        </div>
        <Progress value={percentage} className="h-2 w-full" />
        <p className="text-muted-foreground text-[11px] tabular-nums">
          {formatSize(used)} / {formatSize(total)}
        </p>
      </div>
    </div>
  );
}
