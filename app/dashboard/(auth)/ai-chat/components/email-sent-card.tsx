"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  User,
  FileText,
  MessageSquare,
  Check,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ─── Parser ─────────────────────────────────────────────────────────

export interface EmailSentData {
  recipient: string;
  subject: string;
  body: string;
  link: string;
  trailing?: string; // follow-up text after the card (e.g. "Would you like to modify…")
}

/**
 * Detects an assistant message of the form:
 *
 *   ✅ Email sent to <Recipient>
 *
 *   | Field | Value |
 *   |-------|-------|
 *   | Recipient | <name> |
 *   | Subject   | <subject> |
 *   | Body      | <body with \n> |
 *   | Link      | <url> |
 *
 *   <trailing follow-up>
 *
 * Returns `null` if the message isn't in this shape.
 */
export function parseEmailSentMessage(raw: string): EmailSentData | null {
  if (!raw) return null;
  const text = raw.replace(/\r\n/g, "\n");

  // Header — ✅ Email sent to <Recipient>
  const header = /^\s*✅\s*Email\s+sent\s+to\s+([^\n]+?)\s*$/im.exec(text);
  if (!header) return null;

  // Extract tab- or pipe-separated field/value pairs.
  const fields: Record<string, string> = {};
  const lineRe = /^\s*\|?\s*(Recipient|Subject|Body|Link)\s*[|\t]+\s*(.+?)\s*\|?\s*$/gim;
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(text))) {
    const key = m[1].toLowerCase();
    if (!(key in fields)) fields[key] = m[2];
  }
  if (!fields.recipient && !fields.subject && !fields.link) return null;

  const bodyDecoded = (fields.body ?? "")
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");

  // Whatever text appears AFTER the last captured field row — preserve it.
  const lastField = /^.*\bLink\b[\s\S]*?\n/im.exec(text);
  let trailing = "";
  if (lastField) {
    trailing = text.slice(lastField.index + lastField[0].length).trim();
  }

  return {
    recipient: fields.recipient ?? header[1] ?? "",
    subject: fields.subject ?? "",
    body: bodyDecoded,
    link: fields.link ?? "",
    trailing: trailing || undefined,
  };
}

// ─── Card ───────────────────────────────────────────────────────────

export function EmailSentCard({ data }: { data: EmailSentData }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<"body" | "link" | null>(null);
  const [showFullBody, setShowFullBody] = useState(false);

  const truncatedBody = data.body.length > 240 && !showFullBody
    ? data.body.slice(0, 240).trimEnd() + "…"
    : data.body;

  const handleCopy = async (what: "body" | "link") => {
    const value = what === "body" ? data.body : data.link;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(what);
    toast.success(t("ai_chat.copied", "Copié !"));
    setTimeout(() => setCopied((c) => (c === what ? null : c)), 1500);
  };

  const isGmail = /mail\.google\.com/.test(data.link);
  const openLabel = isGmail
    ? t("ai_chat.email_open_in_gmail", "Ouvrir dans Gmail")
    : t("ai_chat.email_open", "Ouvrir");

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="not-prose overflow-hidden rounded-xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 to-background shadow-sm dark:border-emerald-900/50 dark:from-emerald-950/30"
    >
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-emerald-200/60 px-4 py-3 dark:border-emerald-900/50">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
          <CheckCircle2 className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-400/90">
            {t("ai_chat.email_sent", "E-mail envoyé")}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">
            {t("ai_chat.email_sent_to", "À")}{" "}
            <span className="text-emerald-700 dark:text-emerald-300">
              {data.recipient}
            </span>
          </p>
        </div>
        <Mail className="h-4 w-4 shrink-0 text-emerald-600/70 dark:text-emerald-400/70" />
      </div>

      {/* Body */}
      <div className="space-y-3 px-4 py-3">
        <Field
          icon={<User className="h-3.5 w-3.5" />}
          label={t("ai_chat.email_recipient", "Destinataire")}
        >
          <span className="font-medium">{data.recipient}</span>
        </Field>

        {data.subject && (
          <Field
            icon={<FileText className="h-3.5 w-3.5" />}
            label={t("ai_chat.email_subject", "Objet")}
          >
            <span className="font-medium">{data.subject}</span>
          </Field>
        )}

        {data.body && (
          <Field
            icon={<MessageSquare className="h-3.5 w-3.5" />}
            label={t("ai_chat.email_body", "Corps")}
            action={
              <button
                type="button"
                onClick={() => handleCopy("body")}
                className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label={t("ai_chat.copy", "Copier")}
              >
                {copied === "body" ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            }
          >
            <div
              className={cn(
                "whitespace-pre-wrap break-words rounded-md bg-muted/40 px-3 py-2 text-[13px] leading-relaxed text-foreground/90",
                !showFullBody && data.body.length > 240 && "relative"
              )}
            >
              {truncatedBody}
            </div>
            {data.body.length > 240 && (
              <button
                type="button"
                onClick={() => setShowFullBody((v) => !v)}
                className="mt-1 text-[11px] font-medium text-primary hover:underline"
              >
                {showFullBody
                  ? t("ai_chat.show_less", "Voir moins")
                  : t("ai_chat.show_more", "Voir plus")}
              </button>
            )}
          </Field>
        )}
      </div>

      {/* Footer actions */}
      {data.link && (
        <div className="flex items-center justify-between gap-2 border-t border-emerald-200/60 bg-background/40 px-4 py-2.5 dark:border-emerald-900/50">
          <button
            type="button"
            onClick={() => handleCopy("link")}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {copied === "link" ? (
              <Check className="h-3 w-3 text-emerald-600" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            {t("ai_chat.email_copy_link", "Copier le lien")}
          </button>
          <Button
            asChild
            size="sm"
            className="h-8 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <a href={data.link} target="_blank" rel="noreferrer noopener">
              <ExternalLink className="h-3.5 w-3.5" />
              {openLabel}
            </a>
          </Button>
        </div>
      )}
    </motion.div>
  );
}

// ─── Small layout primitive ─────────────────────────────────────────

function Field({
  icon,
  label,
  children,
  action,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="text-muted-foreground/70">{icon}</span>
          {label}
        </div>
        {action}
      </div>
      <div className="text-[13px] text-foreground">{children}</div>
    </div>
  );
}
