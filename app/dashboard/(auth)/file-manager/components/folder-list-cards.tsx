"use client";

import { useTranslation } from "react-i18next";
import { FileText, ImageIcon, Film, File, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StarFilledIcon } from "@radix-ui/react-icons";

const KNOWN_TYPES = ["document", "image", "video"];

const FOLDER_DEFS = [
  {
    id: "1",
    name: "Documents",
    typeKey: "document",
    icon: <FileText className="size-4" />,
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-500",
  },
  {
    id: "2",
    name: "Images",
    typeKey: "image",
    icon: <ImageIcon className="size-4" />,
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-500",
  },
  {
    id: "3",
    name: "Videos",
    typeKey: "video",
    icon: <Film className="size-4" />,
    iconBg: "bg-purple-500/10",
    iconColor: "text-purple-500",
  },
  {
    id: "4",
    name: "Autres",
    typeKey: "_other",
    icon: <File className="size-4" />,
    iconBg: "bg-muted",
    iconColor: "text-muted-foreground",
  },
];

interface FileEntry { id: number; type: string; }

interface FolderListCardsProps {
  typeCounts?: Record<string, number>;
  selectedType?: string | null;
  onTypeSelect?: (typeKey: string | null) => void;
  favoriteIds: Set<number>;
  tableEntries: FileEntry[];
  favoritesOnly: boolean;
  onFavoritesOnlyChange: (value: boolean) => void;
  categoryCounts?: Record<string, number>;
  categoryFavoritesCounts?: Record<string, number>;
  favoritesCountFromApi?: number;
}

export function FolderListCards({
  typeCounts = {},
  selectedType = null,
  onTypeSelect,
  favoriteIds,
  tableEntries,
  favoritesOnly,
  onFavoritesOnlyChange,
  categoryCounts,
  categoryFavoritesCounts,
  favoritesCountFromApi,
}: FolderListCardsProps) {
  const { t } = useTranslation();
  // Prefer API category counts when available; fall back to locally-derived typeCounts.
  const effectiveCounts = categoryCounts ?? typeCounts;
  // Compute "Autres" count: sum of all types not in KNOWN_TYPES
  const otherCount = Object.entries(effectiveCounts)
    .filter(([k]) => !KNOWN_TYPES.includes(k))
    .reduce((sum, [, v]) => sum + v, 0);

  // Total favorites comes from backend.
  const totalFavorites = favoritesCountFromApi ?? 0;

  // Favorites per type comes from backend categories_favorites.
  const favCountByType = (typeKey: string) => {
    const counts = categoryFavoritesCounts ?? {};
    if (typeKey === "_other") {
      return Object.entries(counts)
        .filter(([k]) => !KNOWN_TYPES.includes(k))
        .reduce((sum, [, v]) => sum + v, 0);
    }
    return counts[typeKey] ?? 0;
  };

  const rowBase =
    "group relative flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 transition-colors cursor-pointer " +
    "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-background";

  const handleRowKey = (e: React.KeyboardEvent<HTMLDivElement>, cb: () => void) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      cb();
    }
  };

  const favoritesActive = favoritesOnly && !selectedType;
  const toggleFavorites = () => {
    if (favoritesActive) {
      onFavoritesOnlyChange(false);
    } else {
      onTypeSelect?.(null);
      onFavoritesOnlyChange(true);
    }
  };

  return (
    <div className="space-y-0.5">
      {/* Favoris filter — shows all favorited files */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={favoritesActive}
        onClick={toggleFavorites}
        onKeyDown={(e) => handleRowKey(e, toggleFavorites)}
        className={`${rowBase} ${
          favoritesActive
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : "hover:bg-muted"
        }`}
      >
        {favoritesActive && (
          <span
            aria-hidden
            className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-amber-500"
          />
        )}
        <span className="grid size-8 place-items-center rounded-md bg-amber-500/10">
          <StarFilledIcon className="size-4 text-amber-500" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{t("fm.favorites")}</p>
          <p className="text-muted-foreground text-xs tabular-nums">
            {t("fm.files_count", { count: totalFavorites })}
          </p>
        </div>
        <span
          className={`ml-auto inline-flex min-w-7 justify-center rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
            favoritesActive ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"
          }`}
        >
          {totalFavorites}
        </span>
      </div>

      {/* Category folders */}
      {FOLDER_DEFS.map((def) => {
        const count = def.typeKey === "_other" ? otherCount : (effectiveCounts[def.typeKey] ?? 0);
        const isActive = selectedType === def.typeKey;
        const favCount = favCountByType(def.typeKey);
        const isStarredActive = isActive && favoritesOnly;
        const toggleType = () => {
          if (isActive && !favoritesOnly) {
            onTypeSelect?.(null);
          } else {
            onTypeSelect?.(def.typeKey);
            onFavoritesOnlyChange(false);
          }
        };
        const toggleStarOnly = () => {
          if (isStarredActive) {
            onFavoritesOnlyChange(false);
          } else {
            onTypeSelect?.(def.typeKey);
            onFavoritesOnlyChange(true);
          }
        };
        const label = t(
          `fm.${def.typeKey === "document"
            ? "documents"
            : def.typeKey === "image"
            ? "images"
            : def.typeKey === "video"
            ? "videos"
            : "others"}`,
        );

        return (
          <div
            key={def.id}
            role="button"
            tabIndex={0}
            aria-pressed={isActive}
            onClick={toggleType}
            onKeyDown={(e) => handleRowKey(e, toggleType)}
            className={`${rowBase} ${
              isActive ? "bg-primary/10 text-primary" : "hover:bg-muted"
            }`}
          >
            {isActive && (
              <span
                aria-hidden
                className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
              />
            )}
            <span className={`grid size-8 place-items-center rounded-md ${def.iconBg} ${def.iconColor}`}>
              {def.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{label}</p>
              <p className="text-muted-foreground text-xs tabular-nums">
                {isStarredActive
                  ? t("fm.favorites_count", { count: favCount })
                  : t("fm.files_count", { count })}
              </p>
            </div>
            <span
              className={`inline-flex min-w-7 items-center justify-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                isActive
                  ? "bg-primary/15 text-primary"
                  : "bg-muted text-muted-foreground"
              }`}
              title={t("fm.favorites_count", { count: favCount })}
            >
              {favCount}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              aria-label={isStarredActive ? t("fm.show_all_files") : t("fm.show_favorites_only")}
              aria-pressed={isStarredActive}
              onClick={(e) => {
                e.stopPropagation();
                toggleStarOnly();
              }}
              title={isStarredActive ? t("fm.show_all_files") : t("fm.show_favorites_only")}
            >
              {isStarredActive ? (
                <StarFilledIcon className="size-3.5 text-amber-500" />
              ) : (
                <Star className="text-muted-foreground size-3.5" />
              )}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
