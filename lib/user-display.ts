/**
 * Pure functions to derive user-facing display strings (name, initials,
 * avatar color) from an email or an explicit name. Kept in their own module
 * so the same logic powers the user list, the sidebar avatar, and the
 * supervision dropdown without copy-pasting the regex-split ritual.
 */

const AVATAR_COLOR_CLASSES = [
  "bg-violet-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-orange-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-pink-500",
];

/**
 * Turn an email's local part into a human-readable display name.
 * Examples:
 *   "mootaz.b@jaido.ia"      → "Mootaz B"
 *   "houssem_hosni@foo.com"  → "Houssem Hosni"
 *   "no-reply@bar"           → "No Reply"
 * Falls back to "Utilisateur" for empty / malformed inputs so the UI
 * never renders a blank.
 */
export function deriveDisplayNameFromEmail(email: string | null | undefined): string {
  if (!email) return "Utilisateur";
  const local = email.split("@")[0] ?? "";
  if (!local) return "Utilisateur";
  return (
    local
      .split(/[._-]/)
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ") || "Utilisateur"
  );
}

/**
 * Pick a 2-letter initials badge for a given name, with a fallback on the
 * first two characters of the email (useful when `name` is empty or a
 * single character). Always returns a 2-char uppercase string.
 */
export function deriveInitialsFromName(
  name: string,
  emailFallback: string | null | undefined,
): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  if (emailFallback && emailFallback.length >= 2) return emailFallback.slice(0, 2).toUpperCase();
  return "U?";
}

/**
 * Stable avatar-color class derived from a numeric ID. Uses the class list
 * above, so the same user always gets the same Tailwind color — useful to
 * visually recognize a user across pages without storing color in the db.
 */
export function deriveAvatarColorClass(id: number | string): string {
  const n = typeof id === "number" ? id : [...id].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return AVATAR_COLOR_CLASSES[Math.abs(n) % AVATAR_COLOR_CLASSES.length];
}
