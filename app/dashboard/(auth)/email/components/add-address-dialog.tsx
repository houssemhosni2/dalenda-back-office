"use client";

import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";

import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Can } from "@/components/permission-gate";
import { useMailStore } from "../use-mail";
import { useAppSelector } from "@/store/hooks";
import { selectUserId, selectTenantId } from "@/store/slices/userWorkspaceSlice";

type Provider = "gmail" | "outlook" | "yahoo" | "imap";


function GmailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" fill="#EA4335"/>
      <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" fill="url(#gmail-grad)"/>
      <defs>
        <linearGradient id="gmail-grad" x1="0" y1="0" x2="24" y2="24">
          <stop offset="0%" stopColor="#4285F4"/>
          <stop offset="25%" stopColor="#EA4335"/>
          <stop offset="50%" stopColor="#FBBC05"/>
          <stop offset="100%" stopColor="#34A853"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

function OutlookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 7.387v10.478c0 .23-.08.424-.238.576-.158.154-.352.23-.58.23h-8.547v-6.959l1.6 1.229c.102.076.222.113.36.113.14 0 .26-.037.362-.113l6.806-5.22c.08-.064.178-.096.237-.096z" fill="#0078D4"/>
      <path d="M7.86 7.652c.372-.37.832-.555 1.38-.555.548 0 1.008.185 1.38.555.372.37.558.82.558 1.348 0 .528-.186.978-.558 1.348-.372.37-.832.555-1.38.555-.548 0-1.008-.185-1.38-.555-.372-.37-.558-.82-.558-1.348 0-.528.186-.978.558-1.348z" fill="#0078D4"/>
      <path d="M14.635 5.671V17.88c0 .246-.076.456-.228.631-.152.174-.344.274-.576.297L0 21.087V2.913L13.831 5.04c.243.026.441.128.593.308.152.18.21.202.21.323z" fill="#0364B8"/>
      <path d="M9.24 7.097c-.548 0-1.008.185-1.38.555-.372.37-.558.82-.558 1.348 0 .528.186.978.558 1.348.372.37.832.555 1.38.555.548 0 1.008-.185 1.38-.555.372-.37.558-.82.558-1.348 0-.528-.186-.978-.558-1.348-.372-.37-.832-.555-1.38-.555zM9.24 12.5c-1.054 0-1.936-.355-2.648-1.067C5.88 10.72 5.524 9.84 5.524 8.79c0-1.05.355-1.93 1.068-2.643C7.304 5.434 8.186 5.078 9.24 5.078c1.054 0 1.936.356 2.648 1.069.712.712 1.068 1.593 1.068 2.643 0 1.05-.356 1.93-1.068 2.643-.712.712-1.594 1.067-2.648 1.067z" fill="#fff"/>
    </svg>
  );
}

function YahooIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="12" fill="#6001D2"/>
      <path d="M6.5 6.5h2.8l2.7 5.5 2.7-5.5h2.8L13.3 14v4h-2.6v-4L6.5 6.5z" fill="#fff"/>
      <circle cx="17.2" cy="7" r="1.2" fill="#fff"/>
    </svg>
  );
}

function ImapIcon({ className }: { className?: string }) {
  return <Mail className={className} />;
}

const providerIcons: Record<Provider, (props: { className?: string }) => React.ReactElement> = {
  gmail: GmailIcon,
  outlook: OutlookIcon,
  yahoo: YahooIcon,
  imap: ImapIcon,
};

const providerLabels: { value: Provider; label: string }[] = [
  { value: "gmail", label: "Gmail" },
  { value: "outlook", label: "Outlook" },
  { value: "yahoo", label: "Yahoo Mail" },
  { value: "imap", label: "Autre (IMAP)" },
];

interface AddAddressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddAddressDialog({ open, onOpenChange }: AddAddressDialogProps) {
  const { t } = useTranslation();
  const [provider, setProvider] = useState<Provider>("gmail");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [imapServer, setImapServer] = useState("");
  const [imapPort, setImapPort] = useState("993");
  const [smtpServer, setSmtpServer] = useState("");
  const [smtpPort, setSmtpPort] = useState("465");
  const [accountLabel, setAccountLabel] = useState("");
  const [connecting, setConnecting] = useState(false);
  const { fetchAccounts } = useMailStore();
  const userId = useAppSelector(selectUserId);
  const tenantId = useAppSelector(selectTenantId);

  const RAG_API = "/api/brain";
  // /rag/credentials/connect lives at the root, not under /api/v1
  const BASE_URL = RAG_API.replace(/\/api\/v1\/?$/, "");

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error(t("mail.enter_email_error"));
      return;
    }
    if (!password.trim()) {
      toast.error(t("mail.enter_password_error"));
      return;
    }
    if (provider === "imap" && !imapServer.trim()) {
      toast.error(t("mail.enter_imap_error"));
      return;
    }

    setConnecting(true);

    try {
      let res: Response;

      if (provider === "gmail") {
        res = await fetch(`${BASE_URL}/rag/credentials/connect`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            user_id: userId,
            tenant_id: tenantId,
            service: "gmail",
            credentials: {
              Email: email.trim(),
              "App Password": password.trim(),
            },
            account_label: accountLabel.trim() || "default",
          }),
        });
      } else if (provider === "outlook") {
        res = await fetch(`${BASE_URL}/rag/credentials/connect`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            user_id: userId,
            tenant_id: tenantId,
            service: "outlook",
            credentials: {
              Email: email.trim(),
              Password: password.trim(),
            },
            account_label: accountLabel.trim() || "default",
          }),
        });
      } else if (provider === "yahoo") {
        res = await fetch(`${BASE_URL}/rag/credentials/connect`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            user_id: userId,
            tenant_id: tenantId,
            service: "yahoo_mail",
            credentials: {
              Email: email.trim(),
              "App Password": password.trim(),
            },
            account_label: accountLabel.trim() || "default",
          }),
        });
      } else {
        // IMAP
        res = await fetch(`${BASE_URL}/rag/credentials/connect`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            user_id: userId,
            tenant_id: tenantId,
            service: "custom_imap",
            credentials: {
              Email: email.trim(),
              Password: password.trim(),
              "IMAP Server": imapServer.trim(),
              "IMAP Port": imapPort.trim() || "993",
              "SMTP Server": smtpServer.trim(),
              "SMTP Port": smtpPort.trim() || "465",
            },
            account_label: accountLabel.trim() || "default",
          }),
        });
      }

      const json = await res.json();

      if (!res.ok || json?.error || json?.detail) {
        throw new Error(json?.detail || json?.error || json?.message || "Connection failed");
      }

      toast.success(t("mail.account_connected", "Account connected successfully"));

      // Refetch accounts from API to get the new account
      if (userId && tenantId) {
        // Reset accountsFetched to force refetch
        useMailStore.setState({ accountsFetched: false });
        fetchAccounts(userId, tenantId);
      }

      onOpenChange(false);
      setEmail("");
      setPassword("");
      setImapServer("");
      setImapPort("993");
      setSmtpServer("");
      setSmtpPort("465");
      setAccountLabel("");
      setProvider("gmail");
    } catch (err: any) {
      toast.error(err?.message || t("mail.connection_failed", "Connection failed"));
    } finally {
      setConnecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t("mail.add_email_address")}</DialogTitle>
          <DialogDescription>
            {t("mail.add_email_desc")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleConnect} className="grid gap-5">
          <div className="grid gap-2">
            <Label>{t("mail.provider")}</Label>
            <div className="grid grid-cols-4 gap-3">
              {providerLabels.map((p) => {
                const Icon = providerIcons[p.value];
                return (
                  <button
                    key={p.value}
                    type="button"
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-lg border-2 p-3 transition-colors",
                      provider === p.value
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-muted-foreground/50"
                    )}
                    onClick={() => setProvider(p.value)}>
                    <Icon className="h-8 w-8" />
                    <span className="text-xs font-medium">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="add-address-email">{t("mail.email_address")}</Label>
            <Input
              id="add-address-email"
              type="email"
              placeholder="nom@exemple.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="add-address-password">
              {provider === "gmail" || provider === "yahoo"
                ? t("mail.app_password", "App Password")
                : t("mail.password")}
            </Label>
            <Input
              id="add-address-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {provider === "imap" && (
            <>
              <div className="grid grid-cols-[1fr_100px] gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="add-address-imap-server">{t("mail.imap_server")}</Label>
                  <Input
                    id="add-address-imap-server"
                    placeholder="imap.exemple.com"
                    value={imapServer}
                    onChange={(e) => setImapServer(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="add-address-imap-port">{t("mail.port")}</Label>
                  <Input
                    id="add-address-imap-port"
                    placeholder="993"
                    value={imapPort}
                    onChange={(e) => setImapPort(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-[1fr_100px] gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="add-address-smtp-server">{t("mail.smtp_server", "SMTP Server")}</Label>
                  <Input
                    id="add-address-smtp-server"
                    placeholder="smtp.exemple.com"
                    value={smtpServer}
                    onChange={(e) => setSmtpServer(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="add-address-smtp-port">{t("mail.smtp_port", "Port")}</Label>
                  <Input
                    id="add-address-smtp-port"
                    placeholder="465"
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}
          <div className="grid gap-2">
            <Label htmlFor="add-address-label">{t("mail.account_label", "Account Label")}</Label>
            <Input
              id="add-address-label"
              placeholder={t("mail.account_label_placeholder", "default")}
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={connecting}>
              {t("mail.cancel")}
            </Button>
            <Can resource="email" action="create">
              <Button type="submit" disabled={connecting}>
                {connecting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {t("mail.connect")}
              </Button>
            </Can>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
