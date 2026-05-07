/**
 * Timezone helpers used by the email reminder UI.
 *
 * The brain backend sends/receives reminder timestamps in UTC. Some endpoints
 * include the trailing `Z` ("…T08:00:00.000Z"), others omit it ("…T08:00:00").
 * The user, however, thinks in their profile timezone (e.g., `Africa/Tunis`) —
 * not the browser's local zone. These helpers bridge that gap without adding a
 * date-fns-tz dependency by leaning on `Intl.DateTimeFormat`.
 */

/** Parse a brain timestamp as UTC. Trusts an explicit `Z`/offset if present. */
export function parseUtcTimestamp(input: string | Date | null | undefined): Date {
  if (!input) return new Date(NaN);
  if (input instanceof Date) return input;
  // If already has timezone marker, let the parser handle it.
  if (/[Zz]|[+-]\d{2}:?\d{2}$/.test(input)) return new Date(input);
  // Otherwise treat the naked timestamp as UTC.
  return new Date(input + "Z");
}

/**
 * Convert a wall-clock time in `tz` to the UTC `Date` it actually represents.
 *
 * Iterates twice to handle the rare moments where the offset itself changes
 * between the initial guess and the final instant (DST transitions).
 */
export function zonedWallTimeToUtc(
  year: number,
  monthIndex: number, // 0-based
  day: number,
  hour: number,
  minute: number,
  tz: string
): Date {
  const wallUtc = Date.UTC(year, monthIndex, day, hour, minute, 0, 0);

  const offsetAt = (instant: number): number => {
    const dtf = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const parts = dtf.formatToParts(new Date(instant));
    const lookup = (type: string) =>
      parseInt(parts.find((p) => p.type === type)?.value || "0", 10);
    const tzAsUtc = Date.UTC(
      lookup("year"),
      lookup("month") - 1,
      lookup("day"),
      lookup("hour"),
      lookup("minute"),
      lookup("second")
    );
    // Positive when `tz` is ahead of UTC.
    return tzAsUtc - instant;
  };

  // First approximation: subtract the offset at the wall-clock-as-UTC instant.
  let utc = wallUtc - offsetAt(wallUtc);
  // Refine once more in case of DST transition mismatch.
  utc = wallUtc - offsetAt(utc);
  return new Date(utc);
}

/** Format a Date in the given IANA timezone using `Intl.DateTimeFormat`. */
export function formatInTimeZone(
  date: Date,
  tz: string,
  options: Intl.DateTimeFormatOptions,
  locale: string = "en"
): string {
  return new Intl.DateTimeFormat(locale, { timeZone: tz, ...options }).format(date);
}

/**
 * Format a Date for the reminder UI in the user's timezone. Date + time are
 * formatted separately so the user's `timeFormat` and `dateFormat` preferences
 * override the locale defaults. Pass `withZone` to append the timezone
 * abbreviation.
 *
 * `dateFormat` accepts the same API tokens as /settings/preferences:
 *   "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD" | "DD MMM YYYY"
 * When omitted, falls back to the locale's medium date style.
 */
function formatDateWithPreference(
  date: Date,
  tz: string,
  locale: string,
  dateFormat: string
): string {
  const monthStyle: "2-digit" | "short" = dateFormat === "DD MMM YYYY" ? "short" : "2-digit";
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: tz,
    year: "numeric",
    month: monthStyle,
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const dd = get("day");
  const mm = get("month");
  const yyyy = get("year");
  switch (dateFormat) {
    case "DD/MM/YYYY": return `${dd}/${mm}/${yyyy}`;
    case "MM/DD/YYYY": return `${mm}/${dd}/${yyyy}`;
    case "YYYY-MM-DD": return `${yyyy}-${mm}-${dd}`;
    case "DD MMM YYYY": return `${dd} ${mm} ${yyyy}`;
    default: return `${dd} ${mm} ${yyyy}`;
  }
}

export function formatReminderDateTime(
  date: Date,
  tz: string,
  locale: string = "en",
  opts: { withZone?: boolean; timeFormat?: "12h" | "24h"; dateFormat?: string } = {}
): string {
  const datePart = opts.dateFormat
    ? formatDateWithPreference(date, tz, locale, opts.dateFormat)
    : formatInTimeZone(date, tz, { dateStyle: "medium" }, locale);
  const timeOpts: Intl.DateTimeFormatOptions = {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
  };
  if (opts.timeFormat) timeOpts.hour12 = opts.timeFormat === "12h";
  const timePart = new Intl.DateTimeFormat(locale, timeOpts).format(date);
  const main = `${datePart}, ${timePart}`;
  if (!opts.withZone) return main;
  const tzAbbr = new Intl.DateTimeFormat(locale, {
    timeZone: tz,
    timeZoneName: "short",
  })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;
  return tzAbbr ? `${main} (${tzAbbr})` : main;
}

/** Resolve the effective timezone, falling back to the browser's. */
export function resolveTimezone(profileTz: string | null | undefined): string {
  if (profileTz && profileTz.trim()) return profileTz;
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
