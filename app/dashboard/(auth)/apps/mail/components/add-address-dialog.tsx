"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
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
import { useMailStore } from "../use-mail";

type Provider = "gmail" | "outlook" | "imap";

const providers: { value: Provider; label: string; color: string }[] = [
  { value: "gmail", label: "Gmail", color: "text-red-500" },
  { value: "outlook", label: "Outlook", color: "text-blue-500" },
  { value: "imap", label: "Autre (IMAP)", color: "text-muted-foreground" }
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
  const [readOnly, setReadOnly] = useState(false);
  const [imapServer, setImapServer] = useState("");
  const [imapPort, setImapPort] = useState("993");
  const { addAccount } = useMailStore();

  const handleConnect = (e: React.FormEvent) => {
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
    const label = email.split("@")[0];
    addAccount({ label, email: email.trim(), provider, readOnly });
    onOpenChange(false);
    setEmail("");
    setPassword("");
    setImapServer("");
    setReadOnly(false);
    setImapPort("993");
    setProvider("gmail");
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
            <div className="grid grid-cols-3 gap-3">
              {providers.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors",
                    provider === p.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-muted-foreground/50"
                  )}
                  onClick={() => setProvider(p.value)}>
                  <Mail className={cn("h-6 w-6", p.color)} />
                  <span className="text-sm font-medium">{p.label}</span>
                </button>
              ))}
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
            <Label htmlFor="add-address-password">{t("mail.password")}</Label>
            <Input
              id="add-address-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {provider === "imap" && (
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
            
          )}
          <Label htmlFor="mute" className="flex items-center gap-2 text-xs font-normal">
            <Switch onChange={()=>{
              setReadOnly(!readOnly);console.log(readOnly)}} id="mute" aria-label="Mute thread" /> Read Only
          </Label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("mail.cancel")}
            </Button>
            <Button type="submit">{t("mail.connect")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
