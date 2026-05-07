"use client";

import * as React from "react";
import { Mail, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useMailStore, type MailAccount } from "../use-mail";
import { BrandIcon } from "@/app/dashboard/(auth)/settings/connectivity/page";
import { useTranslation } from "react-i18next";

interface AccountSwitcherProps {
  isCollapsed: boolean;
  accounts?: {
    label: string;
    email: string;
    icon: React.ReactNode;
  }[];
}

export function AccountSwitcher({ isCollapsed }: AccountSwitcherProps) {
  const { accounts, selectedAccount, setSelectedAccount } = useMailStore();
  const { t } = useTranslation();

  return (
    <Select value={selectedAccount} onValueChange={setSelectedAccount}>
      <SelectTrigger
        className={cn(
          "hover:bg-primary/10! bg-primary/5! flex w-full items-center gap-2 border-primary/20 text-primary focus:ring-primary/30 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0 [&>span]:line-clamp-1 [&>span]:flex [&>span]:w-full [&>span]:items-center [&>span]:gap-1 [&>span]:truncate",
          isCollapsed &&
            "flex h-9 w-9 shrink-0 items-center justify-center p-0 [&>span]:w-auto [&>svg]:hidden"
        )}
        aria-label={t("mail.select_account")}>
        <SelectValue placeholder="Select an account">
          {selectedAccount === "all" ? (
            <>
              <Users className="h-4 w-4 text-primary" />
              <span className={cn("ml-1", isCollapsed && "hidden")}>{t("mail.all_accounts")}</span>
            </>
          ) : (() => {
            const acct = accounts.find((a) => a.email === selectedAccount);
            return (
              <>
                {acct?.slug ? <BrandIcon slug={acct.slug} className="h-4 w-4" /> : <Mail className="h-4 w-4 text-primary/60" />}
                <span className={cn("ml-1", isCollapsed && "hidden")}>{acct?.label}</span>
              </>
            );
          })()}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all" className="focus:bg-primary/10 focus:text-primary">
          <div className="flex items-center gap-3">
            <Users className="h-4 w-4 shrink-0 text-primary" />
            {t("mail.all_accounts")}
          </div>
        </SelectItem>
        {accounts.map((account) => (
          <SelectItem key={account.email} value={account.email} className="focus:bg-primary/10 focus:text-primary">
            <div className="flex items-center gap-3">
              {account.slug ? <BrandIcon slug={account.slug} className="h-4 w-4 shrink-0" /> : <Mail className="h-4 w-4 shrink-0 text-primary/60" />}
              {account.email}
              {account.readOnly && (
                <span className="ml-auto rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary/70">
                  {t("mail.read_only")}
                </span>
              )}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
