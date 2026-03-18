"use client";

import { useTranslation } from "react-i18next";
import { FileText, Cloud, LayoutGrid } from "lucide-react";

import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import CountAnimation from "@/components/ui/custom/count-animation";
import { Progress } from "@/components/ui/progress";
import { RiGoogleFill } from "@remixicon/react";

function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

interface ProviderDef {
  type: string;
  icon: React.ReactNode;
  count: number;
  color: string;
  indicatorColor: string;
  totalBytes: number;
}

const PROVIDERS: ProviderDef[] = [
  {
    type: "Cloud Jaido",
    icon: <FileText className="size-6" />,
    count: 1390,
    color: "text-blue-500",
    indicatorColor: "bg-blue-500",
    totalBytes: 6 * 1024 * 1024 * 1024,
  },
  {
    type: "Google Drive",
    icon: <RiGoogleFill className="size-6" />,
    count: 5678,
    color: "text-green-500",
    indicatorColor: "bg-green-500",
    totalBytes: 15 * 1024 * 1024 * 1024,
  },
  {
    type: "OneDrive",
    icon: <Cloud className="size-6" />,
    count: 901,
    color: "text-red-500",
    indicatorColor: "bg-red-500",
    totalBytes: 10 * 1024 * 1024 * 1024,
  },
];

interface FileEntry { id: number; name: string; type: string; size: number; uploadDate: Date; source: string; }

interface SummaryCardsProps {
  extraCounts?: Record<string, number>;
  selectedSource?: string | null;
  onSourceSelect?: (source: string | null) => void;
  sourceUsedBytes?: Record<string, number>;
  totalUsedBytes?: number;
  tableEntries?: FileEntry[];
}

export function SummaryCards({ selectedSource = null, onSourceSelect, sourceUsedBytes = {}, totalUsedBytes = 0, tableEntries = [] }: SummaryCardsProps) {
  const { t } = useTranslation();
  // Count files per source from actual table data
  const sourceCounts: Record<string, number> = {};
  for (const f of tableEntries) {
    for (const src of f.source.split(", ")) {
      sourceCounts[src] = (sourceCounts[src] ?? 0) + 1;
    }
  }

  const totalCount = tableEntries.length;
  const totalStorageBytes = PROVIDERS.reduce((sum, p) => sum + p.totalBytes, 0);
  const totalPct = totalStorageBytes > 0 ? Math.min(Math.round((totalUsedBytes / totalStorageBytes) * 100), 100) : 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {PROVIDERS.map((item, key) => {
        const total = sourceCounts[item.type] ?? 0;
        const isActive = selectedSource === item.type;
        const usedBytes = sourceUsedBytes[item.type] ?? 0;
        const pct = item.totalBytes > 0 ? Math.min(Math.round((usedBytes / item.totalBytes) * 100), 100) : 0;

        return (
          <Card
            key={key}
            className={`cursor-pointer transition-colors ${isActive ? "ring-primary ring-2" : "hover:bg-muted/30"}`}
            onClick={() => onSourceSelect?.(isActive ? null : item.type)}
          >
            <CardHeader>
              <CardTitle>{item.type}</CardTitle>
              <CardAction>
                <span className={item.color}>{item.icon}</span>
              </CardAction>
            </CardHeader>
            <CardContent className="space-y-2 sm:space-y-4">
              <div className="font-display text-xl sm:text-2xl lg:text-3xl">
                <CountAnimation number={total} />
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Progress value={pct} indicatorColor={item.indicatorColor} />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-[11px] sm:text-sm">{formatSize(usedBytes)} {t("fm.used")}</span>
                  <span className="text-muted-foreground text-[11px] sm:text-sm">{pct}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Total card */}
      <Card>
        <CardHeader>
          <CardTitle>{t("fm.total")}</CardTitle>
          <CardAction>
            <span className="text-purple-500"><LayoutGrid className="size-6" /></span>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-2 sm:space-y-4">
          <div className="font-display text-xl sm:text-2xl lg:text-3xl">
            <CountAnimation number={totalCount} />
          </div>
          <div className="space-y-1.5 sm:space-y-2">
            <Progress value={totalPct} indicatorColor="bg-purple-500" />
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-[11px] sm:text-sm">{formatSize(totalUsedBytes)} {t("fm.used")}</span>
              <span className="text-muted-foreground text-[11px] sm:text-sm">{totalPct}%</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
