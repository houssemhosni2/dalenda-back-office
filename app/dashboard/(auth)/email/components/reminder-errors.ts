import type { TFunction } from "i18next";

/**
 * Map a brain `email-reminders` API failure to a user-friendly localized
 * message. Falls back to the server `detail` / `message` / `error` field, then
 * to a generic HTTP message.
 */
export function mapReminderApiError(
  t: TFunction,
  status: number,
  body: any,
  action: "create" | "update" | "delete"
): string {
  const raw: string =
    (typeof body?.detail === "string" && body.detail) ||
    (typeof body?.message === "string" && body.message) ||
    (typeof body?.error === "string" && body.error) ||
    "";
  const lower = raw.toLowerCase();

  // 400 — remind_at validation
  if (status === 400 && lower.includes("remind_at") && lower.includes("future")) {
    return t("mail.reminder_err_in_past", "L'heure du rappel doit être dans le futur.");
  }

  // 404 — only meaningful for PATCH / DELETE (the reminder doesn't exist or
  // belongs to another user; the server filters by user_id).
  if (status === 404 && action !== "create") {
    return t("mail.reminder_err_not_found", "Ce rappel n'existe plus.");
  }

  // 401 / 403 — auth
  if (status === 401 || status === 403) {
    return t("mail.reminder_err_unauthorized", "Session expirée. Merci de vous reconnecter.");
  }

  // 429 — rate limited
  if (status === 429) {
    return t("mail.reminder_err_rate_limited", "Trop de requêtes. Réessayez dans quelques instants.");
  }

  // 5xx
  if (status >= 500) {
    return t("mail.reminder_err_server", "Erreur serveur. Réessayez plus tard.");
  }

  // Fallback — surface the server message if it looks readable, else generic.
  if (raw && raw.length < 200) return raw;
  return t("mail.reminder_err_generic", "Une erreur est survenue.");
}
