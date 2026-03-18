"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  MailIcon,
  SmartphoneIcon,
  CheckIcon,
  ClockIcon,
  CalendarIcon,
  BellOffIcon,
  BellRingIcon,
  MoonIcon,
  SunIcon,
  VolumeXIcon,
  Volume2Icon,
  ChevronDownIcon,
  SparklesIcon,
  ZapIcon,
  ShieldAlertIcon
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// --- Types ---

type DayKey = "lun" | "mar" | "mer" | "jeu" | "ven" | "sam" | "dim";

interface TimeSchedule {
  startHour: number;
  endHour: number;
  days: DayKey[];
}

interface EmailAccount {
  id: string;
  email: string;
  label: string;
  type: "personnel" | "professionnel";
  color: string;
  icon: string;
  channels: {
    email: boolean;
    mobile: boolean;
  };
  schedule: TimeSchedule;
  quietMode: boolean;
  urgentBypass: boolean;
  digestMode: "instant" | "hourly" | "daily" | "weekly";
}

// --- Data ---

const allDays: { key: DayKey; labelKey: string; shortKey: string }[] = [
  { key: "lun", labelKey: "settings_notifications.monday", shortKey: "settings_notifications.mon" },
  { key: "mar", labelKey: "settings_notifications.tuesday", shortKey: "settings_notifications.tue" },
  { key: "mer", labelKey: "settings_notifications.wednesday", shortKey: "settings_notifications.wed" },
  { key: "jeu", labelKey: "settings_notifications.thursday", shortKey: "settings_notifications.thu" },
  { key: "ven", labelKey: "settings_notifications.friday", shortKey: "settings_notifications.fri" },
  { key: "sam", labelKey: "settings_notifications.saturday", shortKey: "settings_notifications.sat" },
  { key: "dim", labelKey: "settings_notifications.sunday", shortKey: "settings_notifications.sun" }
];

const weekdays: DayKey[] = ["lun", "mar", "mer", "jeu", "ven"];
const allDayKeys: DayKey[] = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

const initialAccounts: EmailAccount[] = [
  {
    id: "1",
    email: "alice@jaido.fr",
    label: "Email principal",
    type: "professionnel",
    color: "bg-blue-500",
    icon: "🔵",
    channels: { email: true, mobile: true },
    schedule: { startHour: 8, endHour: 18, days: [...weekdays] },
    quietMode: false,
    urgentBypass: true,
    digestMode: "instant"
  },
  {
    id: "2",
    email: "alice.martin@work.com",
    label: "Microsoft 365",
    type: "professionnel",
    color: "bg-indigo-500",
    icon: "📧",
    channels: { email: true, mobile: false },
    schedule: { startHour: 9, endHour: 17, days: [...weekdays] },
    quietMode: false,
    urgentBypass: true,
    digestMode: "hourly"
  },
  {
    id: "3",
    email: "alice.perso@outlook.fr",
    label: "Outlook personnel",
    type: "personnel",
    color: "bg-pink-500",
    icon: "💗",
    channels: { email: true, mobile: true },
    schedule: { startHour: 7, endHour: 22, days: [...allDayKeys] },
    quietMode: false,
    urgentBypass: false,
    digestMode: "daily"
  }
];

const digestOptions = [
  { value: "instant", labelKey: "settings_notifications.instant", icon: ZapIcon, descKey: "settings_notifications.instant_desc" },
  { value: "hourly", labelKey: "settings_notifications.hourly", icon: ClockIcon, descKey: "settings_notifications.hourly_desc" },
  { value: "daily", labelKey: "settings_notifications.daily", icon: SunIcon, descKey: "settings_notifications.daily_desc" },
  { value: "weekly", labelKey: "settings_notifications.weekly", icon: CalendarIcon, descKey: "settings_notifications.weekly_desc" }
];

// --- Helpers ---

function formatHour(h: number): string {
  return `${h.toString().padStart(2, "0")}:00`;
}

function useScheduleSummary() {
  const { t } = useTranslation();
  return (schedule: TimeSchedule): string => {
    const hasAllDays = schedule.days.length === 7;
    const hasWeekdays = weekdays.every((d) => schedule.days.includes(d)) && schedule.days.length === 5;
    const hasWeekend = schedule.days.includes("sam") && schedule.days.includes("dim") && schedule.days.length === 2;

    let dayText = "";
    if (hasAllDays) dayText = t("settings_notifications.every_day");
    else if (hasWeekdays) dayText = t("settings_notifications.mon_fri");
    else if (hasWeekend) dayText = t("settings_notifications.sat_sun");
    else dayText = schedule.days.map((d) => t(allDays.find((a) => a.key === d)?.shortKey ?? "")).join(", ");

    return `${dayText} · ${formatHour(schedule.startHour)} – ${formatHour(schedule.endHour)}`;
  };
}

function isCurrentlyActive(schedule: TimeSchedule): boolean {
  const now = new Date();
  const hour = now.getHours();
  const dayIndex = now.getDay(); // 0=Sunday
  const dayMap: DayKey[] = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];
  const today = dayMap[dayIndex];
  return schedule.days.includes(today) && hour >= schedule.startHour && hour < schedule.endHour;
}

// --- Time range slider display ---

function TimeRangeBar({ start, end }: { start: number; end: number }) {
  const leftPct = (start / 24) * 100;
  const widthPct = ((end - start) / 24) * 100;
  return (
    <div className="relative h-2 w-full rounded-full bg-muted overflow-hidden">
      <div
        className="absolute h-full rounded-full bg-primary/60 transition-all duration-200 ease-out"
        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
      />
      {/* Hour markers */}
      {[0, 6, 12, 18, 24].map((h) => (
        <div
          key={h}
          className="absolute top-0 h-full w-px bg-muted-foreground/20"
          style={{ left: `${(h / 24) * 100}%` }}
        />
      ))}
    </div>
  );
}

// --- Account notification card ---

function AccountNotifCard({
  account,
  onUpdate
}: {
  account: EmailAccount;
  onUpdate: (id: string, updates: Partial<EmailAccount>) => void;
}) {
  const { t } = useTranslation();
  const getScheduleSummary = useScheduleSummary();
  const [expanded, setExpanded] = useState(false);
  const anyChannelOn = account.channels.email || account.channels.mobile;
  const active = isCurrentlyActive(account.schedule) && anyChannelOn && !account.quietMode;

  const toggleDay = (day: DayKey) => {
    const days = account.schedule.days.includes(day)
      ? account.schedule.days.filter((d) => d !== day)
      : [...account.schedule.days, day];
    onUpdate(account.id, { schedule: { ...account.schedule, days } });
  };

  const setPresetDays = (preset: "weekdays" | "weekend" | "all") => {
    const days = preset === "weekdays" ? [...weekdays] : preset === "weekend" ? ["sam", "dim"] as DayKey[] : [...allDayKeys];
    onUpdate(account.id, { schedule: { ...account.schedule, days } });
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={cn(
        "overflow-hidden transition-all",
        !anyChannelOn && "opacity-60"
      )}>
        <CardContent className="p-0">
          {/* Header */}
          <div
            className="flex items-center justify-between px-5 py-4 cursor-pointer"
            onClick={() => setExpanded(!expanded)}
          >
            <div className="flex items-center gap-4">
              <div className={cn(
                "flex size-11 items-center justify-center rounded-xl text-lg text-white shadow-sm",
                account.color
              )}>
                {account.icon}
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{account.email}</span>
                  <Badge variant="outline" className={cn(
                    "text-[10px]",
                    account.type === "professionnel"
                      ? "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-400"
                      : "border-pink-200 bg-pink-50 text-pink-600 dark:border-pink-900 dark:bg-pink-950/30 dark:text-pink-400"
                  )}>
                    {account.type === "professionnel" ? t("settings_notifications.pro") : t("settings_notifications.perso")}
                  </Badge>
                  {active && anyChannelOn && (
                    <span className="flex items-center gap-1 text-[10px] text-green-600">
                      <span className="size-1.5 rounded-full bg-green-500 animate-pulse" />
                      {t("settings_notifications.active")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <ClockIcon className="size-3" />
                  {getScheduleSummary(account.schedule)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Quick channel toggles */}
              <div className="flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdate(account.id, { channels: { ...account.channels, email: !account.channels.email } });
                      }}
                      className={cn(
                        "rounded-lg p-2 transition-all",
                        account.channels.email
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <MailIcon className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{t("settings_notifications.email_notif")}</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdate(account.id, { channels: { ...account.channels, mobile: !account.channels.mobile } });
                      }}
                      className={cn(
                        "rounded-lg p-2 transition-all",
                        account.channels.mobile
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <SmartphoneIcon className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{t("settings_notifications.mobile_notif")}</TooltipContent>
                </Tooltip>
              </div>

              {/* Quiet mode */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdate(account.id, { quietMode: !account.quietMode });
                    }}
                    className={cn(
                      "rounded-lg p-2 transition-all",
                      account.quietMode
                        ? "bg-amber-100 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {account.quietMode ? <VolumeXIcon className="size-4" /> : <Volume2Icon className="size-4" />}
                  </button>
                </TooltipTrigger>
                <TooltipContent>{account.quietMode ? t("settings_notifications.silent_mode") : t("settings_notifications.enable_silent")}</TooltipContent>
              </Tooltip>

              <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
                <ChevronDownIcon className="size-4 text-muted-foreground" />
              </motion.div>
            </div>
          </div>

          {/* Expanded settings */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="border-t px-5 py-5 space-y-5">
                  {/* Time range */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium flex items-center gap-2">
                        <ClockIcon className="size-4 text-muted-foreground" />
                        {t("settings_notifications.notif_schedule")}
                      </label>
                      <span className="text-xs text-muted-foreground font-mono">
                        {formatHour(account.schedule.startHour)} – {formatHour(account.schedule.endHour)}
                      </span>
                    </div>

                    {/* Visual time bar */}
                    <TimeRangeBar start={account.schedule.startHour} end={account.schedule.endHour} />
                    <div className="flex justify-between text-[10px] text-muted-foreground px-0.5">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>24:00</span>
                    </div>

                    {/* Start / End selectors */}
                    <div className="flex items-center gap-4">
                      <div className="flex-1 space-y-1.5">
                        <label className="text-xs text-muted-foreground flex items-center gap-1">
                          <SunIcon className="size-3" /> {t("settings_notifications.start")}
                        </label>
                        <Slider
                          value={[account.schedule.startHour]}
                          min={0}
                          max={account.schedule.endHour - 1}
                          step={1}
                          onValueChange={([v]) =>
                            onUpdate(account.id, {
                              schedule: { ...account.schedule, startHour: v }
                            })
                          }
                        />
                        <p className="text-center text-xs font-mono font-medium">{formatHour(account.schedule.startHour)}</p>
                      </div>
                      <div className="text-muted-foreground text-xs pt-3">→</div>
                      <div className="flex-1 space-y-1.5">
                        <label className="text-xs text-muted-foreground flex items-center gap-1">
                          <MoonIcon className="size-3" /> {t("settings_notifications.end")}
                        </label>
                        <Slider
                          value={[account.schedule.endHour]}
                          min={account.schedule.startHour + 1}
                          max={24}
                          step={1}
                          onValueChange={([v]) =>
                            onUpdate(account.id, {
                              schedule: { ...account.schedule, endHour: v }
                            })
                          }
                        />
                        <p className="text-center text-xs font-mono font-medium">{formatHour(account.schedule.endHour)}</p>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Days */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium flex items-center gap-2">
                        <CalendarIcon className="size-4 text-muted-foreground" />
                        {t("settings_notifications.active_days")}
                      </label>
                      {/* Preset buttons */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setPresetDays("weekdays")}
                          className={cn(
                            "rounded-md px-2 py-1 text-[10px] font-medium transition-all",
                            account.schedule.days.length === 5 && weekdays.every((d) => account.schedule.days.includes(d))
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {t("settings_notifications.week")}
                        </button>
                        <button
                          onClick={() => setPresetDays("weekend")}
                          className={cn(
                            "rounded-md px-2 py-1 text-[10px] font-medium transition-all",
                            account.schedule.days.length === 2 && account.schedule.days.includes("sam")
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {t("settings_notifications.weekend")}
                        </button>
                        <button
                          onClick={() => setPresetDays("all")}
                          className={cn(
                            "rounded-md px-2 py-1 text-[10px] font-medium transition-all",
                            account.schedule.days.length === 7
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {t("settings_notifications.all")}
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      {allDays.map((day) => {
                        const isActive = account.schedule.days.includes(day.key);
                        const isWeekend = day.key === "sam" || day.key === "dim";
                        return (
                          <button
                            key={day.key}
                            onClick={() => toggleDay(day.key)}
                            className={cn(
                              "flex-1 rounded-lg py-2.5 text-xs font-medium transition-all",
                              isActive
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : isWeekend
                                  ? "bg-muted/60 text-muted-foreground/50 hover:bg-muted"
                                  : "bg-muted text-muted-foreground hover:bg-muted/80"
                            )}
                          >
                            <div className="text-center">
                              <p>{t(day.shortKey)}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Separator />

                  {/* Digest mode */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <SparklesIcon className="size-4 text-muted-foreground" />
                      {t("settings_notifications.frequency")}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {digestOptions.map((opt) => {
                        const isSelected = account.digestMode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            onClick={() => onUpdate(account.id, { digestMode: opt.value as EmailAccount["digestMode"] })}
                            className={cn(
                              "rounded-lg border p-3 text-left transition-all",
                              isSelected
                                ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                                : "hover:bg-muted/50"
                            )}
                          >
                            <opt.icon className={cn("size-4 mb-1.5", isSelected ? "text-primary" : "text-muted-foreground")} />
                            <p className={cn("text-xs font-medium", isSelected ? "text-primary" : "text-foreground")}>{t(opt.labelKey)}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{t(opt.descKey)}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Separator />

                  {/* Advanced options */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <ShieldAlertIcon className="size-4 text-muted-foreground" />
                      {t("settings_notifications.advanced")}
                    </label>

                    {/* Urgent bypass */}
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex size-8 items-center justify-center rounded-lg bg-red-100 dark:bg-red-950/30">
                          <BellRingIcon className="size-4 text-red-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{t("settings_notifications.urgent")}</p>
                          <p className="text-xs text-muted-foreground">
                            {t("settings_notifications.urgent_desc")}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={account.urgentBypass}
                        onCheckedChange={(v) => onUpdate(account.id, { urgentBypass: v })}
                      />
                    </div>

                    {/* Quiet mode */}
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "flex size-8 items-center justify-center rounded-lg",
                          account.quietMode
                            ? "bg-amber-100 dark:bg-amber-950/30"
                            : "bg-muted"
                        )}>
                          {account.quietMode
                            ? <BellOffIcon className="size-4 text-amber-500" />
                            : <Volume2Icon className="size-4 text-muted-foreground" />
                          }
                        </div>
                        <div>
                          <p className="text-sm font-medium">{t("settings_notifications.dnd")}</p>
                          <p className="text-xs text-muted-foreground">
                            {t("settings_notifications.dnd_desc")}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={account.quietMode}
                        onCheckedChange={(v) => onUpdate(account.id, { quietMode: v })}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// --- Global quiet hours indicator ---

function QuietHoursPreview({ accounts, t }: { accounts: EmailAccount[]; t: (key: string) => string }) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentPos = ((currentHour + currentMinute / 60) / 24) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg border bg-muted/30 p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium flex items-center gap-2">
          <ClockIcon className="size-4 text-muted-foreground" />
          {t("settings_notifications.schedule_preview")}
        </h4>
        <span className="text-xs text-muted-foreground font-mono">
          {t("settings_notifications.now")} {currentHour.toString().padStart(2, "0")}:{currentMinute.toString().padStart(2, "0")}
        </span>
      </div>

      {/* Timeline view */}
      <div className="space-y-2">
        {accounts.map((acc) => {
          const active = isCurrentlyActive(acc.schedule) && !acc.quietMode && (acc.channels.email || acc.channels.mobile);
          const leftPct = (acc.schedule.startHour / 24) * 100;
          const widthPct = ((acc.schedule.endHour - acc.schedule.startHour) / 24) * 100;
          return (
            <div key={acc.id} className="flex items-center gap-3">
              <div className="w-32 truncate flex items-center gap-2">
                <div className={cn("size-2 rounded-full", acc.color)} />
                <span className="text-xs text-muted-foreground truncate">{acc.email.split("@")[0]}</span>
              </div>
              <div className="flex-1 relative">
                <div className="h-6 rounded-md bg-muted relative overflow-hidden">
                  {/* Active period - use style directly for instant updates */}
                  <div
                    className={cn(
                      "absolute top-0 h-full rounded-md transition-all duration-300 ease-out",
                      active ? "bg-primary/30" : "bg-primary/15",
                      acc.quietMode && "bg-amber-300/20"
                    )}
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`
                    }}
                  />
                  {/* Current time indicator */}
                  <div
                    className="absolute top-0 h-full w-0.5 bg-red-400 z-10"
                    style={{ left: `${currentPos}%` }}
                  />
                  {/* Time labels inside */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={cn(
                      "text-[10px] font-mono font-medium transition-colors",
                      active ? "text-primary" : "text-muted-foreground"
                    )}>
                      {formatHour(acc.schedule.startHour)} – {formatHour(acc.schedule.endHour)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="w-12">
                {acc.quietMode ? (
                  <span className="text-[10px] text-amber-500 font-medium flex items-center gap-1">
                    <VolumeXIcon className="size-3" />
                    DND
                  </span>
                ) : active ? (
                  <span className="text-[10px] text-green-600 font-medium flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-green-500 animate-pulse" />
                    {t("settings_notifications.on")}
                  </span>
                ) : (
                  <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-muted-foreground/30" />
                    {t("settings_notifications.off")}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hour scale */}
      <div className="flex justify-between text-[9px] text-muted-foreground/60 pl-[calc(8rem+0.75rem)] pr-12">
        <span>00h</span>
        <span>06h</span>
        <span>12h</span>
        <span>18h</span>
        <span>24h</span>
      </div>
    </motion.div>
  );
}

// --- Main page ---

export default function Page() {
  const { t } = useTranslation();
  const [accounts, setAccounts] = useState(initialAccounts);
  const [globalQuiet, setGlobalQuiet] = useState(false);
  const [, setTick] = useState(0);

  // Refresh every second so clock updates in real time
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  function updateAccount(id: string, updates: Partial<EmailAccount>) {
    setAccounts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
    );
  }

  function handleSave() {
    toast.success(t("settings_notifications.update_notif"));
  }

  function toggleGlobalQuiet() {
    setGlobalQuiet(!globalQuiet);
    if (!globalQuiet) {
      setAccounts((prev) => prev.map((a) => ({ ...a, quietMode: true })));
      toast(t("settings_notifications.global_silent_on"), { icon: "🔇" });
    } else {
      setAccounts((prev) => prev.map((a) => ({ ...a, quietMode: false })));
      toast(t("settings_notifications.global_silent_off"), { icon: "🔔" });
    }
  }

  const activeCount = accounts.filter((a) =>
    isCurrentlyActive(a.schedule) && (a.channels.email || a.channels.mobile) && !a.quietMode
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold">{t("settings_notifications.title")}</h3>
          <p className="text-muted-foreground text-sm">
            {t("settings_notifications.subtitle")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Global quiet mode */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={globalQuiet ? "default" : "outline"}
                size="sm"
                onClick={toggleGlobalQuiet}
                className={cn(globalQuiet && "bg-amber-500 hover:bg-amber-600")}
              >
                {globalQuiet ? <BellOffIcon className="size-4" /> : <Volume2Icon className="size-4" />}
                {globalQuiet ? t("settings_notifications.silent") : t("settings_notifications.sound_on")}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("settings_notifications.mute_all")}</TooltipContent>
          </Tooltip>

          {/* Status badge */}
          <Badge variant="outline" className="gap-1.5">
            <span className={cn(
              "size-2 rounded-full",
              activeCount > 0 ? "bg-green-500" : "bg-muted-foreground/30"
            )} />
            {activeCount}/{accounts.length} {t("settings_notifications.active_count")}
          </Badge>
        </div>
      </div>

      {/* Timeline overview */}
      <QuietHoursPreview accounts={accounts} t={t} />

      {/* Per-account notification cards */}
      <div className="space-y-3">
        {accounts.map((account, i) => (
          <motion.div
            key={account.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <AccountNotifCard account={account} onUpdate={updateAccount} />
          </motion.div>
        ))}
      </div>

      {/* Save button */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <Button onClick={handleSave}>
          <CheckIcon className="size-4" />
          {t("settings_notifications.update_notif")}
        </Button>
      </motion.div>
    </div>
  );
}
