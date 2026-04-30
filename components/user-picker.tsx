"use client";

import { useMemo, useState } from "react";
import { CheckIcon, ChevronDownIcon, SearchIcon, UserIcon, XIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useUserDirectory } from "@/hooks/use-user-directory";
import { deriveDisplayName, deriveInitials, deriveAvatarColor } from "@/lib/api/users";

/**
 * Searchable user picker — replaces "type the user id" inputs with a
 * combobox showing avatar + name + email, fed by the shared user directory.
 *
 * The selected value is the **numeric user id** (or null) — the consumer
 * can still pass that to backend endpoints that expect an id.
 */
export function UserPicker({
  value,
  onChange,
  placeholder = "Sélectionne un utilisateur…",
  className,
}: {
  value: number | null;
  onChange: (userId: number | null) => void;
  placeholder?: string;
  className?: string;
}) {
  const { isLoading, users, getUser } = useUserDirectory();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedUser = value !== null ? getUser(value) : null;

  const filtered = useMemo(() => {
    const visible = users.filter(u => !u.deleted_at);
    const q = search.trim().toLowerCase();
    if (!q) return visible;
    return visible.filter(u => {
      const name = deriveDisplayName(u).toLowerCase();
      return (
        name.includes(q) ||
        u.email.toLowerCase().includes(q) ||
        String(u.id).includes(q)
      );
    });
  }, [users, search]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("h-9 justify-start gap-2 px-2.5", className)}
        >
          {selectedUser ? (
            <>
              <span className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full text-white text-[9px] font-semibold shrink-0",
                deriveAvatarColor(selectedUser),
              )}>
                {deriveInitials(selectedUser)}
              </span>
              <span className="truncate text-xs flex-1 text-left">{deriveDisplayName(selectedUser)}</span>
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => { e.stopPropagation(); onChange(null); }}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); onChange(null); } }}
                className="text-muted-foreground hover:text-foreground p-0.5 rounded hover:bg-muted cursor-pointer"
                aria-label="Effacer la sélection"
              >
                <XIcon className="h-3 w-3" />
              </span>
            </>
          ) : (
            <>
              <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="truncate text-xs flex-1 text-left text-muted-foreground">{placeholder}</span>
              <ChevronDownIcon className="h-3 w-3 text-muted-foreground" />
            </>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="p-0 w-[320px]" align="start">
        <div className="flex flex-col">
          {/* Search box */}
          <div className="relative border-b">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher par nom, email ou ID…"
              className="h-9 pl-9 border-0 rounded-none focus-visible:ring-0"
            />
          </div>

          {/* Results */}
          <div className="max-h-[280px] overflow-y-auto">
            {isLoading && users.length === 0 && (
              <div className="py-6 text-center text-xs text-muted-foreground">
                Chargement des utilisateurs…
              </div>
            )}

            {!isLoading && filtered.length === 0 && (
              <div className="py-6 text-center text-xs text-muted-foreground">
                {search ? "Aucun utilisateur ne correspond" : "Aucun utilisateur"}
              </div>
            )}

            {filtered.map(u => {
              const selected = u.id === value;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => { onChange(u.id); setOpen(false); }}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-muted/60 transition-colors border-l-2 border-transparent",
                    selected && "bg-muted/40 border-l-violet-500",
                  )}
                >
                  <span className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full text-white text-[10px] font-semibold shrink-0",
                    deriveAvatarColor(u),
                  )}>
                    {deriveInitials(u)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{deriveDisplayName(u)}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{u.email}</p>
                  </div>
                  {selected && <CheckIcon className="h-3.5 w-3.5 text-violet-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Clear footer */}
          {value !== null && (
            <div className="border-t">
              <button
                type="button"
                onClick={() => { onChange(null); setOpen(false); }}
                className="w-full px-3 py-2 text-xs text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors flex items-center justify-center gap-1.5"
              >
                <XIcon className="h-3 w-3" />
                Effacer la sélection
              </button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
