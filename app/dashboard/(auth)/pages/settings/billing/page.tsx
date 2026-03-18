"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DownloadIcon,
  PlusIcon,
  CreditCardIcon,
  LandmarkIcon,
  UsersIcon
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

// --- Types & Data ---

interface Pack {
  id: string;
  name: string;
  description: string;
  price: string;
  icon: string;
  active: boolean;
}

interface Invoice {
  date: string;
  amount: string;
  status: "Payée";
}

const packs: Pack[] = [
  {
    id: "famille",
    name: "Pack Famille",
    description: "Jusqu'à 5 membres, espaces partagés",
    price: "+12\u20AC/mois",
    icon: "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67\u200D\uD83D\uDC66",
    active: false
  },
  {
    id: "equipe",
    name: "Pack Équipe",
    description: "Jusqu'à 10 collaborateurs, admin centralisé",
    price: "+25\u20AC/mois",
    icon: "\uD83C\uDFE2",
    active: false
  },
  {
    id: "stockage",
    name: "Pack Stockage+",
    description: "100 Go supplémentaires",
    price: "+5\u20AC/mois",
    icon: "\uD83D\uDCC1",
    active: true
  }
];

const invoices: Invoice[] = [
  { date: "2026-02-01", amount: "29.00\u20AC", status: "Payée" },
  { date: "2026-01-01", amount: "29.00\u20AC", status: "Payée" },
  { date: "2025-12-01", amount: "29.00\u20AC", status: "Payée" }
];

export default function Page() {
  const { t } = useTranslation();
  const [activePacks, setActivePacks] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(packs.map((p) => [p.id, p.active]))
  );

  function togglePack(id: string) {
    setActivePacks((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-6">
      {/* Plan actuel */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="py-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                {t("settings_billing.current_plan")}
              </p>
              <p className="mt-1">
                <span className="text-2xl font-bold">Pro</span>
                <span className="text-muted-foreground ml-2">— 29\u20AC/mois</span>
              </p>
            </div>
            <Button className="w-full sm:w-auto">{t("settings_billing.change_plan")}</Button>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm text-muted-foreground">
              {t("settings_billing.usage")} : 72/100 {t("settings_billing.credits_month")}
            </p>
            <Progress value={72} className="h-2.5" />
          </div>
        </CardContent>
      </Card>

      {/* Packs & Utilisateurs */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm">{t("settings_billing.packs_users")}</h4>
            <Button variant="outline" size="sm">
              <PlusIcon className="size-4" />
              {t("settings_billing.add")}
            </Button>
          </div>

          <div className="space-y-3">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className={cn(
                  "flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
                  activePacks[pack.id] && "border-primary/30 bg-primary/5"
                )}>
                <div className="flex items-center gap-3">
                  <span className="text-xl">{pack.icon}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{pack.name}</p>
                    <p className="text-muted-foreground text-xs">{pack.description}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-sm text-muted-foreground">{pack.price}</span>
                  <Button
                    size="sm"
                    variant={activePacks[pack.id] ? "outline" : "default"}
                    className={cn(
                      activePacks[pack.id] &&
                        "border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700"
                    )}
                    onClick={() => togglePack(pack.id)}>
                    {activePacks[pack.id] ? t("settings_billing.remove") : t("settings_billing.add")}
                  </Button>
                </div>
              </div>
            ))}

            {/* Inviter */}
            <div className="flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <UsersIcon className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{t("settings_billing.invite_user")}</p>
                  <p className="text-muted-foreground text-xs">
                    {t("settings_billing.invite_desc")}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                <PlusIcon className="size-4" />
                {t("settings_billing.invite")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Moyen de paiement */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <h4 className="font-semibold text-sm">{t("settings_billing.payment_method")}</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border-2 border-primary/30 bg-primary/5 px-4 py-3">
              <div className="flex items-center gap-2">
                <CreditCardIcon className="size-4 text-primary" />
                <span className="text-sm font-medium">Visa &bull;&bull;&bull;&bull; 6411</span>
              </div>
              <p className="text-muted-foreground text-xs mt-1">{t("settings_billing.expires")} 08/27</p>
            </div>
            <div className="rounded-lg border px-4 py-3">
              <div className="flex items-center gap-2">
                <LandmarkIcon className="size-4 text-muted-foreground" />
                <span className="text-sm font-medium">IBAN</span>
              </div>
              <p className="text-muted-foreground text-xs mt-1">{t("settings_billing.auto_debit")}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Historique des factures */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <h4 className="font-semibold text-sm">{t("settings_billing.invoice_history")}</h4>
          <div>
            {/* Header */}
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span>{t("settings_billing.date")}</span>
              <span>{t("settings_billing.amount")}</span>
              <span>{t("settings_billing.status")}</span>
              <span />
            </div>
            {/* Rows */}
            {invoices.map((invoice) => (
              <div
                key={invoice.date}
                className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 border-t px-2 py-3">
                <span className="text-sm">{invoice.date}</span>
                <span className="text-sm">{invoice.amount}</span>
                <Badge variant="success" className="text-xs">
                  {invoice.status}
                </Badge>
                <button className="text-muted-foreground hover:text-foreground transition-colors">
                  <DownloadIcon className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
