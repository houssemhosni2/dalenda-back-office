"use client";

import { LocaleLink as Link } from "@/components/locale-link";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BellIcon,
  BotIcon,
  ChevronDownIcon,
  CreditCardIcon,
  DatabaseIcon,
  GlobeIcon,
  LogOutIcon,
  ScrollTextIcon,
  ShieldIcon,
  UserIcon,
  UsersIcon,
  ZapIcon,
  type LucideIcon
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useTranslation } from "react-i18next";

const sidebarNavItems = [
  {
    titleKey: "settings.profile",
    href: "/dashboard/pages/settings",
    icon: UserIcon
  },
  {
    titleKey: "settings.connected_accounts",
    href: "/dashboard/pages/settings/account",
    icon: GlobeIcon
  },
  {
    titleKey: "settings.security_access",
    href: "/dashboard/pages/settings/security",
    icon: ShieldIcon
  },
  {
    titleKey: "settings.members",
    href: "/dashboard/pages/settings/members",
    icon: UsersIcon
  },
  {
    titleKey: "settings.ai_chat_config",
    href: "/dashboard/pages/settings/ai-config",
    icon: BotIcon
  },
  {
    titleKey: "settings.automation",
    href: "/dashboard/pages/settings/automation",
    icon: ZapIcon
  },
  {
    titleKey: "settings.notifications",
    href: "/dashboard/pages/settings/notifications",
    icon: BellIcon
  },
  {
    titleKey: "settings.activity_log",
    href: "/dashboard/pages/settings/activity",
    icon: ScrollTextIcon
  },
  {
    titleKey: "settings.billing_plan",
    href: "/dashboard/pages/settings/billing",
    icon: CreditCardIcon
  },
  {
    titleKey: "settings.privacy_gdpr",
    href: "/dashboard/pages/settings/privacy",
    icon: ShieldIcon
  },
  {
    titleKey: "settings.data_export",
    href: "/dashboard/pages/settings/export",
    icon: DatabaseIcon
  }
];

const accountManagement = {
  titleKey: "settings.account_management",
  href: "/dashboard/pages/settings/account-management",
  icon: LogOutIcon
};

/* ─── Mobile nav item ─── */
function MobileNavPill({
  href,
  icon: Icon,
  label,
  isActive,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  isActive: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all",
        isActive
          ? "bg-primary text-primary-foreground shadow-sm"
          : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </Link>
  );
}

export function SidebarNav() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const allItems = [...sidebarNavItems, accountManagement];
  const activeItem = allItems.find((item) => pathname === item.href) || allItems[0];
  const ActiveIcon = activeItem.icon;

  return (
    <>
      {/* ═══ MOBILE: Compact dropdown + horizontal pills ═══ */}
      <div className="lg:hidden">
        {/* Active page indicator + toggle */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-border/60 bg-background px-4 py-3 shadow-sm transition-colors active:bg-muted/50"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <ActiveIcon className="size-4 text-primary" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold leading-tight">{t(activeItem.titleKey)}</p>
              <p className="text-[10px] text-muted-foreground">{t("settings.title")}</p>
            </div>
          </div>
          <ChevronDownIcon
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-200",
              mobileOpen && "rotate-180"
            )}
          />
        </button>

        {/* Expandable nav grid */}
        {mobileOpen && (
          <div className="mt-2 overflow-hidden rounded-xl border border-border/60 bg-background p-2 shadow-sm animate-in slide-in-from-top-1 fade-in duration-200">
            <div className="grid grid-cols-3 gap-1.5">
              {sidebarNavItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl px-2 py-3 text-center transition-all active:scale-95",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="size-5" />
                    <span className="text-[10px] font-medium leading-tight">{t(item.titleKey)}</span>
                  </Link>
                );
              })}
            </div>
            <Separator className="my-1.5" />
            <Link
              href={accountManagement.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-all active:scale-95",
                pathname === accountManagement.href
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              <LogOutIcon className="size-4" />
              {t(accountManagement.titleKey)}
            </Link>
          </div>
        )}
      </div>

      {/* ═══ DESKTOP: Classic sidebar card ═══ */}
      <Card className="hidden lg:block py-0">
        <CardContent className="p-2">
          <nav className="flex flex-col space-y-0.5">
            {sidebarNavItems.map((item) => (
              <Button
                key={item.href}
                variant="ghost"
                size="sm"
                className={cn(
                  "hover:bg-muted justify-start h-9 text-[13px]",
                  pathname === item.href
                    ? "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary"
                    : ""
                )}
                asChild>
                <Link href={item.href}>
                  {item.icon && <item.icon className="size-4" />}
                  {t(item.titleKey)}
                </Link>
              </Button>
            ))}
          </nav>
          <Separator className="my-2" />
          <Button
            variant="ghost"
            size="sm"
            className="hover:bg-muted justify-start h-9 w-full text-[13px]"
            asChild>
            <Link href="/dashboard/pages/settings/account-management">
              <LogOutIcon className="size-4" />
              {t("settings.account_management")}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
