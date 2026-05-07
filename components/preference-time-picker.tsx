"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/hooks/use-preferences";

type Props = {
  // "HH:mm" 24h string. The component always reads/writes this canonical form;
  // only the display switches between 12h/24h based on the user's preference.
  value: string;
  onChange: (next: string) => void;
  className?: string;
  minuteStep?: number;
};

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

export function PreferenceTimePicker({ value, onChange, className, minuteStep = 5 }: Props) {
  const { timeFormat } = usePreferences();
  const is12h = timeFormat === "12h";

  const [hStr, mStr] = value.split(":");
  const h24 = Number.isFinite(parseInt(hStr)) ? parseInt(hStr) : 0;
  const m = Number.isFinite(parseInt(mStr)) ? parseInt(mStr) : 0;
  const isPm = h24 >= 12;
  const h12 = ((h24 + 11) % 12) + 1; // 0→12, 13→1, 23→11

  const commit = (h: number, mi: number) => {
    onChange(`${pad(h)}:${pad(mi)}`);
  };

  const onHourChange = (next: number) => {
    if (is12h) {
      const newH24 = (next % 12) + (isPm ? 12 : 0);
      commit(newH24, m);
    } else {
      commit(next, m);
    }
  };

  const onMinuteChange = (next: number) => commit(h24, next);

  const onAmPmChange = (ampm: "AM" | "PM") => {
    const baseHour = h24 % 12; // 0..11
    const newH24 = ampm === "PM" ? baseHour + 12 : baseHour;
    commit(newH24, m);
  };

  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => i * minuteStep);
  const hours24 = Array.from({ length: 24 }, (_, i) => i);
  const hours12 = Array.from({ length: 12 }, (_, i) => i + 1);

  const selectClass =
    "h-7 rounded-md border bg-background px-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20";

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <select
        className={selectClass}
        value={is12h ? h12 : h24}
        onChange={(e) => onHourChange(parseInt(e.target.value))}
        aria-label="Hours">
        {(is12h ? hours12 : hours24).map((h) => (
          <option key={h} value={h}>
            {is12h ? h : pad(h)}
          </option>
        ))}
      </select>
      <span className="text-xs text-muted-foreground">:</span>
      <select
        className={selectClass}
        value={m}
        onChange={(e) => onMinuteChange(parseInt(e.target.value))}
        aria-label="Minutes">
        {minutes.map((mi) => (
          <option key={mi} value={mi}>
            {pad(mi)}
          </option>
        ))}
      </select>
      {is12h && (
        <select
          className={selectClass}
          value={isPm ? "PM" : "AM"}
          onChange={(e) => onAmPmChange(e.target.value as "AM" | "PM")}
          aria-label="AM/PM">
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      )}
    </div>
  );
}
