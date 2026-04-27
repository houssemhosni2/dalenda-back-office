/**
 * Central constants used across the app. Extracted to avoid magic numbers
 * sprinkled through handlers and easier to tune in one place.
 *
 * Each constant has a short comment explaining WHY that specific value —
 * not just what it is, but the tradeoff it encodes.
 */

// ─── Pagination ───────────────────────────────────────────────────────────────

/** Default page size for user-facing lists with filters/sort (users, roles).
 *  100 is a balance between "one page covers most admin orgs" and "JSON payload
 *  stays under 300 KB for typical ApiUser records". */
export const ADMIN_LIST_PAGE_SIZE = 100;

/** Small lists shown inside panels / widgets (e.g. inactive users).
 *  20 fits a ~600px panel with compact rows. */
export const WIDGET_LIST_PAGE_SIZE = 20;

/** Audit logs are merged from 3 endpoints client-side for the chart. 500 ×3
 *  endpoints ≈ 1500 events max — enough to cover a month of activity for a
 *  small-team org without hitting backend limits. */
export const AUDIT_LOGS_PAGE_SIZE = 500;

// ─── Time thresholds ──────────────────────────────────────────────────────────

/** An account is considered inactive if the user hasn't logged in for this
 *  many days. Matches the `days` query param on /admin/stats/inactive-users. */
export const INACTIVE_USER_THRESHOLD_DAYS = 30;

/** Access tokens live 15 min server-side; we refresh at 14 min to give a
 *  1-min safety margin for clock drift / slow network. */
export const TOKEN_REFRESH_INTERVAL_MS = 14 * 60 * 1000;

/** Skew tolerance: we treat a token as "still fresh" if it has more than
 *  60 seconds left before exp. Protects against early expiry races. */
export const TOKEN_FRESHNESS_BUFFER_SECONDS = 60;

/** Visual feedback on "copied to clipboard" state — long enough that the
 *  user notices, short enough not to block a second copy. */
export const COPIED_FEEDBACK_DURATION_MS = 2000;

/** Redirect delay after successful password reset — lets the user read
 *  the confirmation before being bounced to the login page. */
export const PASSWORD_RESET_REDIRECT_DELAY_MS = 3000;

// ─── Security / password ──────────────────────────────────────────────────────

/** Minimum password length enforced client-side before calling the backend.
 *  The backend has the final word — this just avoids obvious round-trips. */
export const MIN_PASSWORD_LENGTH = 8;

/** Minimum strength score (0-4) required client-side before submitting a
 *  reset. Matches the UI indicator: 3 = "Bon", 4 = "Excellent". */
export const MIN_PASSWORD_STRENGTH_SCORE = 3;

// ─── Idle timeout ─────────────────────────────────────────────────────────────

/** Auto-logout the admin after this many minutes of inactivity (no mouse,
 *  keyboard, scroll or touch event). 30 min is the typical compromise for
 *  internal admin panels — long enough to not annoy users multitasking,
 *  short enough to limit damage if an unattended laptop is compromised. */
export const IDLE_TIMEOUT_MINUTES = 30;

/** How long before the auto-logout do we warn the user, giving them a
 *  chance to click "Stay logged in" without losing context. */
export const IDLE_WARNING_BEFORE_LOGOUT_SECONDS = 60;

// ─── Storage keys ─────────────────────────────────────────────────────────────

/** localStorage key holding the auth session (access_token + refresh_token
 *  + user). Namespaced so other apps on the same domain don't clash. */
export const AUTH_STORAGE_KEY = "jaido-auth";
