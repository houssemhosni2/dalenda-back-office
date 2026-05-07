"use client";

import { toast } from "sonner";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface McpProvider {
  letter: string;
  name: string;
  descKey: string;
  color: string;
}

const emailProviders: McpProvider[] = [
  { letter: "G", name: "Gmail", descKey: "mail.gmail_desc", color: "bg-red-100 text-red-600" },
  { letter: "O", name: "Outlook", descKey: "mail.outlook_desc", color: "bg-blue-100 text-blue-600" },
  { letter: "Y", name: "Yahoo Mail", descKey: "mail.yahoo_desc", color: "bg-purple-100 text-purple-600" },
  { letter: "A", name: "Apple Mail", descKey: "mail.apple_desc", color: "bg-gray-100 text-gray-600" },
  { letter: "P", name: "ProtonMail", descKey: "mail.proton_desc", color: "bg-violet-100 text-violet-600" },
  { letter: "F", name: "Fastmail", descKey: "mail.fastmail_desc", color: "bg-indigo-100 text-indigo-600" }
];

const communicationTools: McpProvider[] = [
  { letter: "S", name: "Slack", descKey: "mail.slack_desc", color: "bg-emerald-100 text-emerald-600" },
  { letter: "T", name: "Teams", descKey: "mail.teams_desc", color: "bg-blue-100 text-blue-600" },
  { letter: "D", name: "Discord", descKey: "mail.discord_desc", color: "bg-indigo-100 text-indigo-600" }
];

interface ImportMcpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportMcpDialog({ open, onOpenChange }: ImportMcpDialogProps) {
  const { t } = useTranslation();

  const handleConnect = (provider: McpProvider) => {
    toast.success(t("mail.mcp_connection_started", { name: provider.name }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{t("mail.connect_mailbox")}</DialogTitle>
          <DialogDescription>
            {t("mail.add_email_via_mcp")}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          <ProviderSection title={t("mail.email_providers")} providers={emailProviders} onConnect={handleConnect} />
          <ProviderSection title={t("mail.communication_tools")} providers={communicationTools} onConnect={handleConnect} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("mail.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProviderSection({
  title,
  providers,
  onConnect
}: {
  title: string;
  providers: McpProvider[];
  onConnect: (provider: McpProvider) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        {title}
      </div>
      <div className="space-y-2">
        {providers.map((provider) => (
          <button
            key={provider.name}
            type="button"
            className="hover:bg-muted/50 flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors"
            onClick={() => onConnect(provider)}>
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                provider.color
              )}>
              {provider.letter}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{provider.name}</div>
              <div className="text-muted-foreground text-xs">{t(provider.descKey)}</div>
            </div>
            <Badge variant="secondary" className="shrink-0 text-xs font-normal">
              {t("mail.connector")}
            </Badge>
          </button>
        ))}
      </div>
    </div>
  );
}
