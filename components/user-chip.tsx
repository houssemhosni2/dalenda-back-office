"use client";

import { cn } from "@/lib/utils";
import { useUserDirectory } from "@/hooks/use-user-directory";

/**
 * Inline user reference — replaces "User #42" with a name + colored
 * avatar that's safe to drop anywhere a user_id appears (audit logs,
 * notifications, role assignment lists, etc.).
 *
 * Variants:
 *   size  : "xs" | "sm" | "md"   visual scale
 *   showName  : include the name next to the avatar (default true)
 *   showEmail : include "· email@..." after the name (for tooltips)
 *   onClick   : if provided, the chip becomes a button. Pass an
 *               `(id) => …` that opens a profile drawer.
 *
 * Behavior:
 *   - Soft-deleted users render in italics + grey, can't be clicked.
 *   - Unknown ids (not yet in the directory) render as "User #id" + "?"
 *     — they remain clickable so the consumer can still attempt actions.
 *   - On hover, the email appears as native title= tooltip.
 */
export function UserChip({
  userId,
  size = "sm",
  showName = true,
  showEmail = false,
  onClick,
  className,
}: {
  userId: number;
  size?: "xs" | "sm" | "md";
  showName?: boolean;
  showEmail?: boolean;
  onClick?: (userId: number) => void;
  className?: string;
}) {
  const { getDisplayName, getInitials, getAvatarColor, isDeleted, getEmail } = useUserDirectory();

  const name = getDisplayName(userId);
  const initials = getInitials(userId);
  const color = getAvatarColor(userId);
  const deleted = isDeleted(userId);
  const email = getEmail(userId);

  const sizes = {
    xs: { avatar: "h-5 w-5 text-[9px]", text: "text-xs" },
    sm: { avatar: "h-6 w-6 text-[10px]", text: "text-sm" },
    md: { avatar: "h-8 w-8 text-xs", text: "text-base" },
  } as const;

  const inner = (
    <>
      <span
        className={cn(
          "flex items-center justify-center rounded-full text-white font-semibold shrink-0",
          color,
          sizes[size].avatar,
        )}
        aria-hidden="true"
      >
        {initials}
      </span>
      {showName && (
        <span
          className={cn(
            "truncate",
            sizes[size].text,
            deleted && "italic text-muted-foreground",
          )}
        >
          {name}
        </span>
      )}
      {showEmail && email && (
        <span className="text-xs text-muted-foreground truncate hidden sm:inline">
          · {email}
        </span>
      )}
    </>
  );

  const tooltip = email ? `${name} · ${email}` : `${name} · #${userId}`;

  if (onClick && !deleted) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick(userId);
        }}
        title={tooltip}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-muted/70 transition-colors max-w-full",
          className,
        )}
      >
        {inner}
      </button>
    );
  }

  return (
    <span
      title={tooltip}
      className={cn("inline-flex items-center gap-1.5 max-w-full", className)}
    >
      {inner}
    </span>
  );
}
