"use client";

import { useTranslation } from "react-i18next";
import { FileText, ImageIcon, Film, File, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StarFilledIcon } from "@radix-ui/react-icons";

const KNOWN_TYPES = ["document", "image", "video"];

const FOLDER_DEFS = [
  { id: "1", name: "Documents", typeKey: "document", icon: <FileText className="size-4 text-blue-500" /> },
  { id: "2", name: "Images", typeKey: "image", icon: <ImageIcon className="size-4 text-green-500" /> },
  { id: "3", name: "Videos", typeKey: "video", icon: <Film className="size-4 text-purple-500" /> },
  { id: "4", name: "Autres", typeKey: "_other", icon: <File className="size-4 text-gray-500" /> },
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
}

export function FolderListCards({
  typeCounts = {},
  selectedType = null,
  onTypeSelect,
  favoriteIds,
  tableEntries,
  favoritesOnly,
  onFavoritesOnlyChange,
}: FolderListCardsProps) {
  const { t } = useTranslation();
  // Compute "Autres" count: sum of all types not in KNOWN_TYPES
  const otherCount = Object.entries(typeCounts)
    .filter(([k]) => !KNOWN_TYPES.includes(k))
    .reduce((sum, [, v]) => sum + v, 0);

  // Count total favorites
  const totalFavorites = tableEntries.filter((f) => favoriteIds.has(f.id) && f.type !== "folder").length;

  // Count favorites per type
  const favCountByType = (typeKey: string) => {
    if (typeKey === "_other") {
      return tableEntries.filter((f) => favoriteIds.has(f.id) && !KNOWN_TYPES.includes(f.type) && f.type !== "folder").length;
    }
    return tableEntries.filter((f) => favoriteIds.has(f.id) && f.type === typeKey).length;
  };

  return (
    <div className="space-y-1">
      {/* Favoris filter — shows all favorited files */}
      <div
        onClick={() => {
          if (favoritesOnly && !selectedType) {
            onFavoritesOnlyChange(false);
          } else {
            onTypeSelect?.(null);
            onFavoritesOnlyChange(true);
          }
        }}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors cursor-pointer ${
          favoritesOnly && !selectedType ? "bg-orange-50 text-orange-600" : "hover:bg-muted"
        }`}
      >
        <StarFilledIcon className="size-4 text-orange-400" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{t("fm.favorites")}</p>
          <p className="text-muted-foreground text-xs">{t("fm.files_count", { count: totalFavorites })}</p>
        </div>
      </div>

      {/* Category folders */}
      {FOLDER_DEFS.map((def) => {
        const count = def.typeKey === "_other" ? otherCount : (typeCounts[def.typeKey] ?? 0);
        const isActive = selectedType === def.typeKey;
        const favCount = favCountByType(def.typeKey);
        const isStarredActive = isActive && favoritesOnly;

        return (
          <div
            key={def.id}
            onClick={() => {
              if (isActive && !favoritesOnly) {
                onTypeSelect?.(null);
              } else {
                onTypeSelect?.(def.typeKey);
                onFavoritesOnlyChange(false);
              }
            }}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors cursor-pointer ${
              isActive ? "bg-primary/10 text-primary" : "hover:bg-muted"
            }`}
          >
            {def.icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{t(`fm.${def.typeKey === "document" ? "documents" : def.typeKey === "image" ? "images" : def.typeKey === "video" ? "videos" : "others"}`)}</p>
              <p className="text-muted-foreground text-xs">
                {isStarredActive ? t("fm.favorites_count", { count: favCount }) : t("fm.files_count", { count })}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                if (isStarredActive) {
                  // Already showing favorites for this type — toggle off
                  onFavoritesOnlyChange(false);
                } else {
                  // Show only favorites of this type
                  onTypeSelect?.(def.typeKey);
                  onFavoritesOnlyChange(true);
                }
              }}
              title={isStarredActive ? t("fm.show_all_files") : t("fm.show_favorites_only")}
            >
              {isStarredActive ? (
                <StarFilledIcon className="size-3.5 text-orange-400" />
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
