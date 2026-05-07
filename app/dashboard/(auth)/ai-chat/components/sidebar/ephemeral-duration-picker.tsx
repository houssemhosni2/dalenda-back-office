"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldOff,
  Timer,
} from "lucide-react";

/** Quick duration presets for the picker */
const DURATION_PRESETS = [
  { label: "5m", sec: 300 },
  { label: "15m", sec: 900 },
  { label: "30m", sec: 1800 },
  { label: "1h", sec: 3600 },
  { label: "2h", sec: 7200 },
];

export function EphemeralDurationPicker({
  totalSec,
  onChange,
  locked,
}: {
  totalSec: number;
  onChange: (sec: number) => void;
  locked: boolean;
}) {
  const { t } = useTranslation();
  const isSession = totalSec === 0;
  const [customMode, setCustomMode] = useState(!isSession && !DURATION_PRESETS.some((p) => p.sec === totalSec));

  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  const update = (nh: number, nm: number, ns: number) => {
    onChange(Math.max(0, nh * 3600 + nm * 60 + ns));
  };

  return (
    <div className="space-y-2.5">
      {/* Mode tabs: Session / Timer */}
      <div className="flex rounded-lg bg-white/40 dark:bg-black/20 p-0.5">
        <button
          onClick={() => { if (!locked) { onChange(0); setCustomMode(false); } }}
          disabled={locked}
          className={cn(
            "flex-1 flex items-center justify-center gap-1 rounded-md py-1.5 text-[10px] font-semibold transition-all",
            isSession
              ? "bg-white dark:bg-violet-900/60 text-violet-700 dark:text-violet-200 shadow-sm"
              : locked ? "text-violet-300 dark:text-violet-600 cursor-not-allowed" : "text-violet-500 hover:text-violet-700"
          )}
        >
          <ShieldOff className="h-3 w-3" />
          {t("ai_chat.session")}
        </button>
        <button
          onClick={() => { if (!locked && isSession) onChange(300); }}
          disabled={locked}
          className={cn(
            "flex-1 flex items-center justify-center gap-1 rounded-md py-1.5 text-[10px] font-semibold transition-all",
            !isSession
              ? "bg-white dark:bg-violet-900/60 text-violet-700 dark:text-violet-200 shadow-sm"
              : locked ? "text-violet-300 dark:text-violet-600 cursor-not-allowed" : "text-violet-500 hover:text-violet-700"
          )}
        >
          <Timer className="h-3 w-3" />
          {t("ai_chat.timer")}
        </button>
      </div>

      {/* Timer presets or custom input */}
      <AnimatePresence mode="wait">
        {!isSession && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {!customMode ? (
              <div className="space-y-1.5">
                <div className="grid grid-cols-5 gap-1">
                  {DURATION_PRESETS.map((p) => (
                    <motion.button
                      key={p.label}
                      whileTap={locked ? {} : { scale: 0.92 }}
                      disabled={locked}
                      onClick={() => onChange(p.sec)}
                      className={cn(
                        "rounded-lg py-1.5 text-[10px] font-bold transition-all",
                        totalSec === p.sec
                          ? "bg-gradient-to-b from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/25"
                          : locked
                            ? "bg-white/20 text-violet-300 cursor-not-allowed"
                            : "bg-white/60 dark:bg-white/5 text-violet-600 dark:text-violet-300 hover:bg-white dark:hover:bg-white/10"
                      )}
                    >
                      {p.label}
                    </motion.button>
                  ))}
                </div>
                {!locked && (
                  <button
                    onClick={() => setCustomMode(true)}
                    className="w-full text-center text-[9px] text-violet-400 hover:text-violet-600 font-medium py-0.5 transition-colors"
                  >
                    {t("ai_chat.customize_duration")}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-center gap-1">
                  {[
                    { val: h, max: 23, label: "h", set: (v: number) => update(v, m, s) },
                    { val: m, max: 59, label: "m", set: (v: number) => update(h, v, s) },
                    { val: s, max: 59, label: "s", set: (v: number) => update(h, m, v) },
                  ].map((field, i) => (
                    <React.Fragment key={field.label}>
                      {i > 0 && <span className="text-violet-400 font-bold text-xs">:</span>}
                      <div className="flex flex-col items-center gap-0.5">
                        <input
                          type="number" min={0} max={field.max}
                          value={field.val} disabled={locked}
                          onChange={(e) => field.set(Math.min(field.max, Math.max(0, parseInt(e.target.value) || 0)))}
                          className={cn(
                            "w-11 h-8 rounded-lg text-center text-xs font-bold tabular-nums border-0 transition-all",
                            locked
                              ? "bg-white/20 text-violet-300 cursor-not-allowed"
                              : "bg-white/70 dark:bg-black/30 text-violet-700 dark:text-violet-200 focus:outline-none focus:ring-2 focus:ring-violet-400/50"
                          )}
                        />
                        <span className="text-[8px] text-violet-400 font-medium uppercase">{field.label}</span>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
                {!locked && (
                  <button
                    onClick={() => setCustomMode(false)}
                    className="w-full text-center text-[9px] text-violet-400 hover:text-violet-600 font-medium py-0.5 transition-colors"
                  >
                    {t("ai_chat.quick_presets")}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
