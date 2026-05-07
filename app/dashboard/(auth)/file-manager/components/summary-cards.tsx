"use client";

import { useTranslation } from "react-i18next";
import { LayoutGrid } from "lucide-react";

import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import CountAnimation from "@/components/ui/custom/count-animation";
import { Progress } from "@/components/ui/progress";
import { useCloudProviders, type CloudProvider } from "./cloud-providers";

function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

interface FileEntry { id: number; name: string; type: string; size: number; uploadDate: Date; source: string; }

interface SummaryCardsProps {
  extraCounts?: Record<string, number>;
  selectedSource?: string | null;
  onSourceSelect?: (source: string | null) => void;
  sourceUsedBytes?: Record<string, number>;
  totalUsedBytes?: number;
  tableEntries?: FileEntry[];
  totalFilesCount?: number;
  sourceFileCounts?: Record<string, number>;
}

export function SummaryCards({ selectedSource = null, onSourceSelect, sourceUsedBytes = {}, totalUsedBytes = 0, tableEntries = [], totalFilesCount, sourceFileCounts }: SummaryCardsProps) {
  const { t } = useTranslation();
  const { providers, isLoading } = useCloudProviders();

  // Fallback counts from loaded table data when stats not provided
  const localCounts: Record<string, number> = {};
  for (const f of tableEntries) {
    for (const src of f.source.split(", ")) {
      localCounts[src] = (localCounts[src] ?? 0) + 1;
    }
  }
  const sourceCounts: Record<string, number> = sourceFileCounts && Object.keys(sourceFileCounts).length > 0
    ? { ...localCounts, ...sourceFileCounts }
    : localCounts;

  const totalCount = typeof totalFilesCount === "number" && totalFilesCount > 0 ? totalFilesCount : tableEntries.length;
  const totalStorageBytes = providers.reduce((sum: number, p: CloudProvider) => sum + p.totalBytes, 0);
  const totalPct = totalStorageBytes > 0 ? Math.min(Math.round((totalUsedBytes / totalStorageBytes) * 100), 100) : 0;
  const allCloudActive = selectedSource === null;

  if (isLoading) {
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-2 sm:gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="px-3 pt-3 pb-1.5">
              <CardTitle className="h-3.5 w-20 rounded bg-muted" />
            </CardHeader>
            <CardContent className="space-y-2 px-3 pb-3">
              <div className="h-6 w-12 rounded bg-muted" />
              <div className="h-2 w-full rounded bg-muted" />
              <div className="h-2.5 w-16 rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const selectableCardBase =
    "group relative cursor-pointer transition-all " +
    "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] outline-none will-change-transform " +
    "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const activeCardClass =
    "border-primary bg-primary/5 -translate-y-1.5 shadow-2xl shadow-primary/30";
  const inactiveCardClass =
    "hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/10";

  const handleCardKey = (e: React.KeyboardEvent<HTMLDivElement>, cb: () => void) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      cb();
    }
  };

  const storageTone = (pct: number) =>
    pct >= 95 ? "text-destructive" : pct >= 80 ? "text-amber-500" : "text-muted-foreground";

  // Keep class names literal so Tailwind JIT can statically extract them.
  const iconTintByIndicator: Record<string, string> = {
    "bg-blue-500": "bg-blue-500/10",
    "bg-green-500": "bg-green-500/10",
    "bg-sky-500": "bg-sky-500/10",
    "bg-indigo-500": "bg-indigo-500/10",
    "bg-emerald-500": "bg-emerald-500/10",
    "bg-purple-500": "bg-purple-500/10",
  };

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-2 sm:gap-3">
      <Card
        role="button"
        tabIndex={0}
        aria-pressed={allCloudActive}
        aria-label={`All Cloud Storage, ${totalCount} files, ${totalPct}% used`}
        className={`${selectableCardBase} ${allCloudActive ? activeCardClass : inactiveCardClass}`}
        onClick={() => onSourceSelect?.(null)}
        onKeyDown={(e) => handleCardKey(e, () => onSourceSelect?.(null))}
      >
        {allCloudActive && (
          <span
            aria-hidden
            className="absolute left-0 top-4 h-8 w-[3px] rounded-r-full bg-primary"
          />
        )}
        <CardHeader className="gap-2 px-3 pt-3 pb-1.5">
          <CardTitle className="min-w-0 truncate text-sm">All Cloud Storage</CardTitle>
          <CardAction>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-purple-500/10 text-purple-500">
              <LayoutGrid className="size-5" />
            </span>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-2 px-3 pb-3">
          <div className="font-display text-2xl tabular-nums sm:text-3xl">
            <CountAnimation number={totalCount} />
          </div>
          <div className="space-y-1.5">
            <Progress value={totalPct} indicatorColor="bg-purple-500" />
            <div className="flex items-center justify-between text-[11px] sm:text-xs">
              <span className="text-muted-foreground tabular-nums">
                {formatSize(totalUsedBytes)} {t("fm.used")}
              </span>
              <span className={`font-medium tabular-nums ${storageTone(totalPct)}`}>{totalPct}%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {providers.map((item, key) => {
        const total = sourceCounts[item.sourceName] ?? 0;
        const isActive = selectedSource === item.sourceName;
        const usedBytes = sourceUsedBytes[item.sourceName] ?? 0;
        const pct = item.totalBytes > 0 ? Math.min(Math.round((usedBytes / item.totalBytes) * 100), 100) : 0;
        const isDalenda = item.providerId === "cloud_dalenda";
        const providerName = item.providerId.replace(/_/g, " ");
        const toggle = () => onSourceSelect?.(isActive ? null : item.sourceName);
        const iconBg = iconTintByIndicator[item.indicatorColor] ?? "bg-muted";

        return (
          <Card
            key={item.id || key}
            role="button"
            tabIndex={0}
            aria-pressed={isActive}
            aria-label={`${item.label}, ${total} files, ${pct}% used`}
            className={`${selectableCardBase} ${isActive ? activeCardClass : inactiveCardClass}`}
            onClick={toggle}
            onKeyDown={(e) => handleCardKey(e, toggle)}
          >
            {isActive && (
              <span
                aria-hidden
                className="absolute left-0 top-4 h-8 w-[3px] rounded-r-full bg-primary"
              />
            )}
            <CardHeader className="gap-2 px-3 pt-3 pb-1.5">
              <CardTitle className="min-w-0 space-y-0.5">
                <div className="truncate text-sm leading-tight">{item.label}</div>
                {!isDalenda && (
                  <div className="text-muted-foreground truncate text-[10px] font-normal uppercase tracking-wide">
                    {providerName} · {item.accountLabel}{item.connectionId ? ` · #${item.connectionId}` : ""}
                  </div>
                )}
              </CardTitle>
              <CardAction>
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-lg ${iconBg} ${item.color} [&>svg]:!size-5`}
                >
                  {item.icon}
                </span>
              </CardAction>
            </CardHeader>
            <CardContent className="space-y-2 px-3 pb-3">
              <div className="font-display text-2xl tabular-nums sm:text-3xl">
                <CountAnimation number={total} />
              </div>
              <div className="space-y-1.5">
                <Progress value={pct} indicatorColor={item.indicatorColor} />
                <div className="flex items-center justify-between text-[11px] sm:text-xs">
                  <span className="text-muted-foreground tabular-nums">
                    {formatSize(usedBytes)} {t("fm.used")}
                  </span>
                  <span className={`font-medium tabular-nums ${storageTone(pct)}`}>{pct}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
