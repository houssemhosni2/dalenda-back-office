"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckIcon,
  FileTextIcon,
  ListChecksIcon,
  PlusIcon,
  Trash2Icon,
  StickyNoteIcon,
} from "lucide-react";
import { toast } from "sonner";

interface AddNoteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTitle?: string;
  initialContent?: string;
  // Pre-built items used when the user switches to "Checklist" mode. Lets the
  // caller seed the list with structured data (e.g. summary key points) instead
  // of relying on textarea line-splitting.
  initialChecklist?: string[];
}

type NoteKind = "text" | "checklist";
interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

// ─── Conversion helpers ──────────────────────────────────────────────────────

let counter = 0;
const newItemId = () => `item-${Date.now()}-${++counter}`;

/**
 * Turn free-text content into checklist items, one per non-empty line.
 * Strips common bullet prefixes ("- ", "* ", "• ", "[x] ") so converting
 * back-and-forth doesn't accumulate punctuation.
 */
function textToChecklist(text: string): ChecklistItem[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((raw) => {
      // Detect a leading "[x]" / "[ ]" → preserves done state when round-tripping.
      const checkedMatch = raw.match(/^\[(x|X)\]\s*(.*)$/);
      if (checkedMatch) return { id: newItemId(), text: checkedMatch[2], done: true };
      const uncheckedMatch = raw.match(/^\[\s?\]\s*(.*)$/);
      if (uncheckedMatch) return { id: newItemId(), text: uncheckedMatch[1], done: false };
      // Plain bullet
      const bullet = raw.replace(/^[-*•]\s+/, "");
      return { id: newItemId(), text: bullet, done: false };
    });
}

function checklistToText(items: ChecklistItem[]): string {
  return items
    .filter((i) => i.text.trim().length > 0)
    .map((i) => `${i.done ? "[x]" : "[ ]"} ${i.text}`)
    .join("\n");
}

// ─── Modal ───────────────────────────────────────────────────────────────────

export function AddNoteModal({
  open,
  onOpenChange,
  initialTitle = "",
  initialContent = "",
  initialChecklist,
}: AddNoteModalProps) {
  const [kind, setKind] = useState<NoteKind>("text");
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  // Tracks the index of an item that was just added so we can autofocus it.
  const focusItemIdRef = useRef<string | null>(null);

  // Reset state every time the modal re-opens with fresh initial content.
  useEffect(() => {
    if (open) {
      setKind("text");
      setTitle(initialTitle);
      setContent(initialContent);
      setItems([]);
      focusItemIdRef.current = null;
    }
  }, [open, initialTitle, initialContent]);

  // Switch between text and checklist without losing data.
  const switchTo = (next: NoteKind) => {
    if (next === kind) return;
    if (next === "checklist") {
      // First entry into checklist mode: prefer caller-provided seed items
      // (e.g. summary key points) over parsing the textarea.
      if (items.length === 0 && initialChecklist && initialChecklist.length > 0) {
        setItems(initialChecklist.map((text) => ({ id: newItemId(), text, done: false })));
      } else {
        const parsed = textToChecklist(content);
        setItems(parsed.length > 0 ? parsed : [{ id: newItemId(), text: "", done: false }]);
      }
    } else {
      // checklist → text: serialize back so editing roundtrips cleanly.
      setContent(checklistToText(items));
    }
    setKind(next);
  };

  const addItem = () => {
    const id = newItemId();
    focusItemIdRef.current = id;
    setItems((prev) => [...prev, { id, text: "", done: false }]);
  };
  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };
  const updateItem = (id: string, patch: Partial<ChecklistItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  };
  const toggleItem = (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  };

  // Stats for the footer hint
  const checklistStats = useMemo(() => {
    const total = items.filter((i) => i.text.trim().length > 0).length;
    const done = items.filter((i) => i.done && i.text.trim().length > 0).length;
    return { total, done };
  }, [items]);

  const isEmpty =
    kind === "text"
      ? content.trim().length === 0
      : items.every((i) => i.text.trim().length === 0);

  const handleSave = () => {
    if (isEmpty) {
      toast.error("Ajoute du contenu avant d'enregistrer");
      return;
    }
    if (kind === "checklist") {
      toast.success("Checklist enregistrée (stub)", {
        description: `${title || "(sans titre)"} · ${checklistStats.done}/${checklistStats.total}`,
      });
    } else {
      toast.success("Note enregistrée (stub)", {
        description: title || "(sans titre)",
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden gap-0 sm:max-h-[85vh] flex flex-col">
        {/* Header — light gradient, scope-aware icon */}
        <div className="relative bg-gradient-to-br from-amber-500/10 via-orange-500/8 to-rose-500/8 px-5 py-4">
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-amber-500/20 blur-2xl" />
          <DialogHeader className="relative space-y-1">
            <div className="flex items-center gap-3">
              <motion.div
                key={kind}
                initial={{ scale: 0.85, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 240, damping: 14 }}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md flex-shrink-0"
              >
                {kind === "text" ? <StickyNoteIcon className="h-5 w-5" /> : <ListChecksIcon className="h-5 w-5" />}
              </motion.div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-base font-bold tracking-tight">
                  Créer une note
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {kind === "text"
                    ? "Texte libre — idéal pour rédiger une note classique."
                    : "Checklist — pour cocher au fil de l'eau."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Type selector — text vs checklist */}
          <div className="grid grid-cols-2 gap-2">
            <KindCard
              active={kind === "text"}
              icon={<FileTextIcon className="h-4 w-4" />}
              label="Texte libre"
              hint="Rédige librement"
              onClick={() => switchTo("text")}
            />
            <KindCard
              active={kind === "checklist"}
              icon={<ListChecksIcon className="h-4 w-4" />}
              label="Checklist"
              hint="Liste à cocher"
              onClick={() => switchTo("checklist")}
            />
          </div>

          {/* Title — common to both kinds */}
          <div className="space-y-1.5">
            <Label htmlFor="note-title" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Titre
            </Label>
            <Input
              id="note-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre de la note"
            />
          </div>

          {/* Content — adaptive */}
          <AnimatePresence mode="wait" initial={false}>
            {kind === "text" ? (
              <motion.div
                key="text-mode"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="space-y-1.5"
              >
                <Label htmlFor="note-content" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Contenu
                </Label>
                <Textarea
                  id="note-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={10}
                  placeholder="Écris ta note ici…"
                  className="resize-y"
                />
                <p className="text-[10px] text-muted-foreground">
                  {content.trim().split(/\s+/).filter(Boolean).length} mots · {content.length} caractères
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="checklist-mode"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Éléments · {checklistStats.done}/{checklistStats.total}
                  </Label>
                  {checklistStats.total > 0 && (
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {Math.round((checklistStats.done / Math.max(1, checklistStats.total)) * 100)}% fait
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                {checklistStats.total > 0 && (
                  <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div
                      animate={{ width: `${(checklistStats.done / Math.max(1, checklistStats.total)) * 100}%` }}
                      transition={{ duration: 0.4 }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <ChecklistRow
                        key={item.id}
                        item={item}
                        autoFocus={focusItemIdRef.current === item.id}
                        onAutofocused={() => {
                          if (focusItemIdRef.current === item.id) focusItemIdRef.current = null;
                        }}
                        onToggle={() => toggleItem(item.id)}
                        onChangeText={(text) => updateItem(item.id, { text })}
                        onRemove={() => removeItem(item.id)}
                        onEnterAddNew={() => addItem()}
                      />
                    ))}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={addItem}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border/60 bg-muted/20 hover:bg-muted/40 hover:border-amber-500/40 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  Ajouter un élément
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <DialogFooter className="border-t border-border/60 bg-muted/20 px-5 py-3">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button
            onClick={handleSave}
            disabled={isEmpty}
            className="gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 disabled:opacity-50"
          >
            <CheckIcon className="h-4 w-4" />
            Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Kind selector card (Texte / Checklist) ──────────────────────────────────

function KindCard({
  active,
  icon,
  label,
  hint,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -1, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      className={`relative overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-all ${
        active
          ? "border-transparent bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/30"
          : "border-border/60 bg-card hover:border-border hover:bg-muted/40"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${active ? "bg-white/25" : "bg-amber-500/10 text-amber-600 dark:text-amber-300"}`}>
          {icon}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold leading-tight">{label}</p>
          <p className={`text-[10px] mt-0.5 leading-tight ${active ? "text-white/85" : "text-muted-foreground"}`}>
            {hint}
          </p>
        </div>
      </div>
    </motion.button>
  );
}

// ─── Checklist row ───────────────────────────────────────────────────────────

function ChecklistRow({
  item,
  autoFocus,
  onAutofocused,
  onToggle,
  onChangeText,
  onRemove,
  onEnterAddNew,
}: {
  item: ChecklistItem;
  autoFocus: boolean;
  onAutofocused: () => void;
  onToggle: () => void;
  onChangeText: (text: string) => void;
  onRemove: () => void;
  onEnterAddNew: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
      onAutofocused();
    }
  }, [autoFocus, onAutofocused]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 6, height: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
      className="group/item flex items-center gap-2 rounded-lg border border-border/50 bg-card hover:border-amber-500/40 px-2 py-1.5 transition-colors"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={item.done ? "Marquer non fait" : "Marquer comme fait"}
        className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border-2 transition-all ${
          item.done
            ? "border-transparent bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm"
            : "border-border hover:border-amber-500/60"
        }`}
      >
        {item.done && <CheckIcon className="h-3 w-3" strokeWidth={3.5} />}
      </button>
      <input
        ref={inputRef}
        value={item.text}
        onChange={(e) => onChangeText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onEnterAddNew();
          } else if (e.key === "Backspace" && item.text === "") {
            e.preventDefault();
            onRemove();
          }
        }}
        placeholder="Élément à faire…"
        className={`flex-1 min-w-0 bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground/60 ${
          item.done ? "line-through text-muted-foreground" : ""
        }`}
      />
      <button
        type="button"
        onClick={onRemove}
        title="Supprimer"
        className="h-7 w-7 flex-shrink-0 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300 opacity-0 group-hover/item:opacity-100 transition-all"
      >
        <Trash2Icon className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
}
