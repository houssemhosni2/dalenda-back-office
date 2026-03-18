"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Crown, Zap, Sparkles } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const AIUpgradePricingModal = ({ children }: { children: React.ReactNode }) => {
  const { t } = useTranslation();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const plans = [
    {
      id: "free",
      name: "Free",
      price: "$0",
      period: "/month",
      description: "Perfect for getting started",
      icon: <Sparkles className="h-5 w-5" />,
      features: ["10 messages per day", "Basic AI models", "Standard support", "Web access only"],
      current: true,
      buttonText: t("ai_chat.current_plan"),
      buttonVariant: "outline" as const
    },
    {
      id: "pro",
      name: "Pro",
      price: "$20",
      period: "/month",
      description: "For power users and professionals",
      icon: <Zap className="h-5 w-5" />,
      features: [
        "Unlimited messages",
        "Advanced AI models (iBeeBot 4o)",
        "Priority support",
        "API access",
        "Custom integrations",
        "Advanced analytics"
      ],
      popular: true,
      buttonText: t("ai_chat.upgrade_to_pro"),
      buttonVariant: "default" as const
    },
    {
      id: "enterprise",
      name: "Enterprise",
      price: "$99",
      period: "/month",
      description: "For teams and organizations",
      icon: <Crown className="h-5 w-5" />,
      features: [
        "Everything in Pro",
        "Team collaboration",
        "SSO & advanced security",
        "Dedicated support",
        "Custom models",
        "On-premise deployment"
      ],
      buttonText: t("ai_chat.contact_sales"),
      buttonVariant: "outline" as const
    }
  ];

  const handleUpgrade = (planId: string) => {
    setSelectedPlan(planId);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-screen max-w-(--breakpoint-sm) overflow-y-scroll md:max-w-5xl lg:overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("ai_chat.upgrade_experience")}</DialogTitle>
          <DialogDescription>
            {t("ai_chat.upgrade_choose_plan")}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-lg border p-6 transition-all hover:shadow-lg ${
                plan.popular
                  ? "border-primary scale-105 shadow-lg"
                  : "border-border hover:border-primary/50"
              }`}>
              {plan.popular && (
                <Badge className="bg-primary text-primary-foreground absolute -top-3 left-1/2 -translate-x-1/2">
                  {t("ai_chat.most_popular")}
                </Badge>
              )}

              <div className="mb-4 flex items-center gap-2">
                <div
                  className={`rounded-md p-2 ${plan.popular ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  {plan.icon}
                </div>
                <h3 className="text-lg font-semibold">{plan.name}</h3>
              </div>

              <div className="mb-4">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
                <p className="text-muted-foreground mt-1 text-sm">{plan.description}</p>
              </div>

              <ul className="mb-6 space-y-3">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <Check className="text-primary mt-0.5 h-4 w-4 flex-shrink-0" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                className="w-full"
                variant={plan.buttonVariant}
                onClick={() => handleUpgrade(plan.id)}
                disabled={plan.current || selectedPlan === plan.id}>
                {selectedPlan === plan.id ? t("ai_chat.processing") : plan.buttonText}
              </Button>
            </div>
          ))}
        </div>

        <div className="text-muted-foreground mt-8 text-center text-sm">
          <p>{t("ai_chat.free_trial")}</p>
          <p className="mt-1">
            {t("ai_chat.custom_solution")}{" "}
            <span className="text-primary cursor-pointer hover:underline">{t("ai_chat.contact_us")}</span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
