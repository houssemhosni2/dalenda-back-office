"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  AlarmClock,
  AlertCircle,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  Clock,
  Inbox,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { useAppSelector } from "@/store/hooks";
import { selectAuthProfile } from "@/store/slices/authSlice";
import { usePreferences } from "@/hooks/use-preferences";
import {
  formatInTimeZone,
  formatReminderDateTime,
  parseUtcTimestamp,
  resolveTimezone,
} from "./timezone-utils";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EMAIL_REMINDER_EVENT } from "@/hooks/use-agent-realtime";
import { mapReminderApiError } from "./reminder-errors";

export type EmailReminder = {
  id: number;
  user_id: number;
  tenant_id: number;
  account_id: number;
  email_id: string;
  email_subject: string;
  remind_at: string;
  status: string;
  note?: string | null;
  triggered_at?: string | null;
  created_at?: string;
  updated_at?: string;
  is_deleted?: boolean;
};

interface EmailRemindersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REMINDER_STATUSES: Array<EmailReminder["status"]> = [
  "pending",
  "triggered",
  "dismissed",
  "cancelled",
];

type Bucket = "overdue" | "today" | "upcoming" | "done";

// YYYY-MM-DD in the user's timezone — used to detect "is this today".
function dayKey(d: Date, tz: string): string {
  return formatInTimeZone(
    d,
    tz,
    { year: "numeric", month: "2-digit", day: "2-digit" },
    "en-CA"
  );
}

function bucketize(r: EmailReminder, tz: string): Bucket {
  const status = (r.status || "").toLowerCase();
  if (status === "triggered" || status === "dismissed" || status === "cancelled") return "done";
  const remindAt = parseUtcTimestamp(r.remind_at);
  const now = new Date();
  if (remindAt.getTime() < now.getTime()) return "overdue";
  return dayKey(remindAt, tz) === dayKey(now, tz) ? "today" : "upcoming";
}

function formatRelative(target: Date, locale: string): string {
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const diffMs = target.getTime() - Date.now();
    const abs = Math.abs(diffMs);
    const min = 60_000;
    const hr = 60 * min;
    const day = 24 * hr;
    const week = 7 * day;
    if (abs < min) return rtf.format(0, "second");
    if (abs < hr) return rtf.format(Math.round(diffMs / min), "minute");
    if (abs < day) return rtf.format(Math.round(diffMs / hr), "hour");
    if (abs < week) return rtf.format(Math.round(diffMs / day), "day");
    return rtf.format(Math.round(diffMs / week), "week");
  } catch {
    return "";
  }
}

export function EmailRemindersDialog({ open, onOpenChange }: EmailRemindersDialogProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.split("-")[0] || "en";
  const authProfile = useAppSelector(selectAuthProfile);
  const userTz = resolveTimezone(authProfile?.timezone);
  const { timeFormat, dateFormat } = usePreferences();

  const [loading, setLoading] = React.useState(false);
  const [reminders, setReminders] = React.useState<EmailReminder[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [cancellingId, setCancellingId] = React.useState<number | null>(null);
  const [updatingId, setUpdatingId] = React.useState<number | null>(null);

  const fetchReminders = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/brain/email-reminders/", {
        headers: { accept: "application/json" },
      });
      const json = await res.json().catch(() => ({} as any));
      if (!res.ok) {
        throw new Error(json?.message || `HTTP ${res.status}`);
      }
      const list: EmailReminder[] = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.data?.reminders)
          ? json.data.reminders
          : Array.isArray(json)
            ? json
            : [];
      const visible = list.filter((r) => !r.is_deleted);
      visible.sort((a, b) => new Date(a.remind_at).getTime() - new Date(b.remind_at).getTime());
      setReminders(visible);
    } catch (err: any) {
      setError(err?.message || "Failed to load reminders");
      setReminders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (open) fetchReminders();
  }, [open, fetchReminders]);

  // Refresh the list when a websocket reminder event fires while open
  React.useEffect(() => {
    if (!open) return;
    const handler = () => fetchReminders();
    window.addEventListener(EMAIL_REMINDER_EVENT, handler);
    return () => window.removeEventListener(EMAIL_REMINDER_EVENT, handler);
  }, [open, fetchReminders]);

  const updateReminderStatus = React.useCallback(async (id: number, status: string) => {
    setUpdatingId(id);
    const previous = reminders;
    // If the reminder is being marked cancelled or dismissed, drop it locally;
    // otherwise just patch the status field optimistically.
    setReminders((prev) =>
      status === "cancelled" || status === "dismissed"
        ? prev.filter((r) => r.id !== id)
        : prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    try {
      const res = await fetch(`/api/brain/email-reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({} as any));
      if (!res.ok) {
        // 404 → reminder was already deleted/triggered elsewhere; the optimistic
        // removal already reflects reality, so don't restore the row.
        if (res.status === 404) {
          toast.info(mapReminderApiError(t, res.status, json, "update"));
          return;
        }
        throw { status: res.status, body: json };
      }
      toast.success(t("mail.reminder_status_updated", "Statut mis à jour"));
    } catch (err: any) {
      const httpStatus = typeof err?.status === "number" ? err.status : 0;
      const body = err?.body ?? {};
      const msg = httpStatus
        ? mapReminderApiError(t, httpStatus, body, "update")
        : t("mail.reminder_err_network", "Problème réseau. Vérifiez votre connexion.");
      toast.error(msg);
      setReminders(previous);
    } finally {
      setUpdatingId(null);
    }
  }, [reminders, t]);

  const cancelReminder = React.useCallback(async (id: number) => {
    setCancellingId(id);
    const previous = reminders;
    setReminders((prev) => prev.filter((r) => r.id !== id));
    try {
      const res = await fetch(`/api/brain/email-reminders/${id}`, {
        method: "DELETE",
        headers: { accept: "application/json" },
      });
      const json = await res.json().catch(() => ({} as any));
      if (!res.ok) {
        // 404 on DELETE → already gone; treat as success-ish.
        if (res.status === 404) {
          toast.info(mapReminderApiError(t, res.status, json, "delete"));
          return;
        }
        throw { status: res.status, body: json };
      }
      toast.success(t("mail.reminder_cancelled", "Rappel annulé"));
    } catch (err: any) {
      const httpStatus = typeof err?.status === "number" ? err.status : 0;
      const body = err?.body ?? {};
      const msg = httpStatus
        ? mapReminderApiError(t, httpStatus, body, "delete")
        : t("mail.reminder_err_network", "Problème réseau. Vérifiez votre connexion.");
      toast.error(msg);
      setReminders(previous);
    } finally {
      setCancellingId(null);
    }
  }, [reminders, t]);

  const statusMeta = React.useCallback((status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "pending")
      return {
        variant: "secondary" as const,
        label: t("mail.status_pending", "En attente"),
        Icon: Bell,
        dot: "bg-amber-500",
      };
    if (s === "triggered" || s === "sent" || s === "done")
      return {
        variant: "success" as const,
        label: t("mail.status_triggered", "Notifié"),
        Icon: Check,
        dot: "bg-emerald-500",
      };
    if (s === "dismissed")
      return {
        variant: "outline" as const,
        label: t("mail.status_dismissed", "Ignoré"),
        Icon: BellOff,
        dot: "bg-slate-400",
      };
    if (s === "cancelled")
      return {
        variant: "outline" as const,
        label: t("mail.status_cancelled", "Annulé"),
        Icon: Trash2,
        dot: "bg-slate-400",
      };
    if (s === "failed" || s === "error")
      return {
        variant: "destructive" as const,
        label: t("mail.status_failed", "Échec"),
        Icon: AlertCircle,
        dot: "bg-red-500",
      };
    return {
      variant: "outline" as const,
      label: status,
      Icon: Bell,
      dot: "bg-slate-400",
    };
  }, [t]);

  const groups = React.useMemo(() => {
    const buckets: Record<Bucket, EmailReminder[]> = {
      overdue: [],
      today: [],
      upcoming: [],
      done: [],
    };
    for (const r of reminders) buckets[bucketize(r, userTz)].push(r);
    // Done group: most recently triggered first; everything else stays soonest-first.
    buckets.done.sort(
      (a, b) =>
        new Date(b.triggered_at || b.remind_at).getTime() -
        new Date(a.triggered_at || a.remind_at).getTime()
    );
    return buckets;
  }, [reminders, userTz]);

  const totalActive = groups.overdue.length + groups.today.length + groups.upcoming.length;

  const renderCard = (r: EmailReminder, bucket: Bucket) => {
    const remindAt = parseUtcTimestamp(r.remind_at);
    const isPast = remindAt.getTime() < Date.now();
    const isCancelling = cancellingId === r.id;
    const isUpdating = updatingId === r.id;
    const meta = statusMeta(r.status);
    const overdue = bucket === "overdue";

    const accent = overdue
      ? "bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/20 dark:text-orange-400"
      : bucket === "done"
        ? "bg-muted text-muted-foreground"
        : "bg-primary/10 text-primary ring-1 ring-primary/15";

    const cardBorder = overdue
      ? "border-orange-500/40 bg-orange-500/5"
      : bucket === "done"
        ? "border-border bg-muted/30"
        : "border-border bg-card";

    return (
      <li
        key={r.id}
        className={`group/item flex items-start gap-3 rounded-lg border p-3 transition-colors hover:border-primary/40 ${cardBorder}`}>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${accent}`}>
          {overdue ? <AlarmClock className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <span
              className="min-w-0 flex-1 truncate text-sm font-medium text-foreground"
              title={r.email_subject || undefined}>
              {r.email_subject || t("mail.no_subject", "(sans objet)")}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={isUpdating}
                  aria-label={t("mail.change_status", "Changer le statut")}
                  className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
                  <Badge
                    variant={meta.variant}
                    className="h-6 max-w-[140px] cursor-pointer gap-1.5 px-2 text-[11px]">
                    <span
                      className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 truncate">{meta.label}</span>
                    {isUpdating ? (
                      <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
                    ) : (
                      <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
                    )}
                  </Badge>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[160px]">
                {REMINDER_STATUSES.map((s) => {
                  const m = statusMeta(s);
                  return (
                    <DropdownMenuItem
                      key={s}
                      disabled={s === r.status}
                      onClick={() => updateReminderStatus(r.id, s)}
                      className="gap-2">
                      <m.Icon className="h-3.5 w-3.5" />
                      <span>{m.label}</span>
                      {s === r.status && <Check className="ml-auto h-3.5 w-3.5" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span
              className={`inline-flex items-center gap-1 tabular-nums ${
                overdue
                  ? "text-orange-600 dark:text-orange-400"
                  : isPast
                    ? "text-muted-foreground"
                    : "text-foreground/80"
              }`}>
              <Clock className="h-3 w-3" />
              {formatReminderDateTime(remindAt, userTz, lang, { withZone: true, timeFormat, dateFormat })}
            </span>
            <span className="text-muted-foreground/60" aria-hidden="true">
              ·
            </span>
            <span
              className={overdue ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground"}>
              {formatRelative(remindAt, lang)}
            </span>
          </div>

          {r.note ? (
            <p className="mt-1.5 line-clamp-2 break-words text-xs text-muted-foreground">{r.note}</p>
          ) : null}
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => cancelReminder(r.id)}
              aria-label={t("mail.cancel_reminder", "Annuler le rappel")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:bg-destructive/10 focus-visible:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/30 disabled:opacity-50">
              {isCancelling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="left">
            {t("mail.cancel_reminder", "Annuler le rappel")}
          </TooltipContent>
        </Tooltip>
      </li>
    );
  };

  const renderGroup = (
    bucket: Bucket,
    items: EmailReminder[],
    heading: string,
    headingClass?: string
  ) => {
    if (items.length === 0) return null;
    return (
      <section className="space-y-2" aria-label={heading}>
        <header className="flex items-center justify-between px-0.5">
          <h3
            className={`text-[11px] font-semibold uppercase tracking-wider ${
              headingClass ?? "text-muted-foreground"
            }`}>
            {heading}
          </h3>
          <span className="text-[11px] tabular-nums text-muted-foreground">{items.length}</span>
        </header>
        <ul className="space-y-2">{items.map((r) => renderCard(r, bucket))}</ul>
      </section>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[580px]">
        <DialogHeader className="shrink-0 space-y-1.5 border-b border-border px-6 pt-6 pb-4">
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bell className="h-4 w-4" />
            </span>
            <span className="min-w-0 truncate">{t("mail.email_reminders", "Rappels d'emails")}</span>
            {!loading && totalActive > 0 && (
              <Badge variant="secondary" className="h-5 shrink-0 px-1.5 text-[10px] tabular-nums">
                {totalActive}
              </Badge>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="ml-auto h-8 w-8 shrink-0"
                  onClick={fetchReminders}
                  disabled={loading}
                  aria-label={t("mail.refresh", "Rafraîchir")}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">{t("mail.refresh", "Rafraîchir")}</TooltipContent>
            </Tooltip>
          </DialogTitle>
          <DialogDescription className="pl-10 text-xs">
            {t(
              "mail.email_reminders_desc",
              "Gérez vos rappels d'emails. Mettez à jour leur statut ou annulez ceux qui ne sont plus nécessaires."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="relative min-h-0 flex-1">
          <div className="h-full max-h-[60vh] overflow-y-auto overflow-x-hidden overscroll-contain px-6 py-4">
            {loading && reminders.length === 0 ? (
              <ul className="space-y-2" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-lg border border-border bg-card p-3">
                    <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-3.5 w-2/3" />
                        <Skeleton className="ml-auto h-5 w-20 rounded-md" />
                      </div>
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : error ? (
              <div className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <p className="text-sm text-destructive">{error}</p>
                <Button type="button" variant="outline" size="sm" onClick={fetchReminders}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t("mail.retry", "Réessayer")}
                </Button>
              </div>
            ) : reminders.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Inbox className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground">
                    {t("mail.no_email_reminders", "Aucun rappel programmé")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "mail.no_email_reminders_desc",
                      "Les rappels que vous créez sur vos emails apparaîtront ici."
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {renderGroup(
                  "overdue",
                  groups.overdue,
                  t("mail.reminders_overdue", "En retard"),
                  "text-orange-600 dark:text-orange-400"
                )}
                {renderGroup("today", groups.today, t("mail.reminders_today", "Aujourd'hui"))}
                {renderGroup(
                  "upcoming",
                  groups.upcoming,
                  t("mail.reminders_upcoming", "À venir")
                )}
                {renderGroup("done", groups.done, t("mail.reminders_done", "Terminés"))}
              </div>
            )}
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-background to-transparent"
            aria-hidden="true"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
