"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, ShieldOff, Timer } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export const DURATION_PRESETS_CHAT = [
  { label: "5 min", sec: 300 },
  { label: "15 min", sec: 900 },
  { label: "30 min", sec: 1800 },
  { label: "1 heure", sec: 3600 },
  { label: "2 heures", sec: 7200 },
];

export function EphemeralSessionPopover({
  ephemeralDurationSec,
  currentDurationLabel,
  locked,
  onChangeDuration,
}: {
  ephemeralDurationSec: number;
  currentDurationLabel: string;
  locked: boolean;
  onChangeDuration: (sec: number) => void;
}) {
  const { t } = useTranslation();
  const isSession = ephemeralDurationSec === 0;

  const [customH, setCustomH] = useState(Math.floor(ephemeralDurationSec / 3600));
  const [customM, setCustomM] = useState(Math.floor((ephemeralDurationSec % 3600) / 60));
  const [showCustom, setShowCustom] = useState(false);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1 rounded-full bg-fuchsia-100 dark:bg-fuchsia-900/30 px-3 py-1 text-[10px] font-semibold text-fuchsia-600 dark:text-fuchsia-400 transition-all hover:bg-fuchsia-200 dark:hover:bg-fuchsia-900/50 hover:shadow-sm cursor-pointer">
          <Timer className="h-2.5 w-2.5" />
          {isSession ? t("ai_chat.session") : currentDurationLabel}
          <ChevronDown className="h-2.5 w-2.5 ml-0.5 opacity-60" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="center"
        className="w-72 rounded-2xl border border-violet-200/50 dark:border-violet-800/30 p-0 shadow-xl"
      >
        <div className="flex items-center gap-2.5 border-b border-violet-100 dark:border-violet-800/30 px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-sm">
            <Timer className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold">{t("ai_chat.session_duration")}</p>
            <p className="text-[10px] text-muted-foreground">
              {isSession ? t("ai_chat.deleted_end_session") : t("ai_chat.auto_delete_after", { duration: currentDurationLabel })}
            </p>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <button
            onClick={() => { onChangeDuration(0); setShowCustom(false); }}
            disabled={locked}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all",
              isSession
                ? "border-violet-400 bg-violet-50 dark:bg-violet-900/20 dark:border-violet-600"
                : "border-transparent bg-muted/40 hover:bg-muted/70",
              locked && "opacity-50 cursor-not-allowed"
            )}
          >
            <div className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
              isSession ? "bg-violet-500 text-white" : "bg-muted text-muted-foreground"
            )}>
              <ShieldOff className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold">{t("ai_chat.session")}</p>
              <p className="text-[10px] text-muted-foreground truncate">{t("ai_chat.deleted_end_session")}</p>
            </div>
            {isSession && <Check className="h-4 w-4 text-violet-500 shrink-0" />}
          </button>

          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1">
              {t("ai_chat.timer")}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {DURATION_PRESETS_CHAT.map((p) => (
                <button
                  key={p.sec}
                  onClick={() => { onChangeDuration(p.sec); setShowCustom(false); }}
                  disabled={locked}
                  className={cn(
                    "rounded-xl py-2 text-[11px] font-semibold transition-all",
                    ephemeralDurationSec === p.sec
                      ? "bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white shadow-md"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                    locked && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {p.label}
                </button>
              ))}

              <button
                onClick={() => setShowCustom(!showCustom)}
                disabled={locked}
                className={cn(
                  "rounded-xl py-2 text-[11px] font-semibold transition-all",
                  showCustom || (!isSession && !DURATION_PRESETS_CHAT.some((p) => p.sec === ephemeralDurationSec))
                    ? "bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white shadow-md"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                  locked && "opacity-50 cursor-not-allowed"
                )}
              >
                {t("ai_chat.custom") || "Personnalisé"}
              </button>
            </div>
          </div>

          {showCustom && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-center gap-2 rounded-xl bg-muted/30 py-3">
                <div className="flex flex-col items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={customH}
                    onChange={(e) => setCustomH(Math.min(23, Math.max(0, parseInt(e.target.value) || 0)))}
                    disabled={locked}
                    className="w-14 h-9 rounded-lg bg-background border text-center text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-400/50"
                  />
                  <span className="text-[9px] text-muted-foreground font-medium uppercase">heures</span>
                </div>
                <span className="text-lg font-bold text-muted-foreground mt-[-14px]">:</span>
                <div className="flex flex-col items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={customM}
                    onChange={(e) => setCustomM(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                    disabled={locked}
                    className="w-14 h-9 rounded-lg bg-background border text-center text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-400/50"
                  />
                  <span className="text-[9px] text-muted-foreground font-medium uppercase">minutes</span>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const total = customH * 3600 + customM * 60;
                    if (total > 0) onChangeDuration(total);
                  }}
                  disabled={locked || (customH === 0 && customM === 0)}
                  className="h-9 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white px-4 mt-[-14px]"
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
