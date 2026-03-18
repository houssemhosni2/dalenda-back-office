"use client";

import Link, { type LinkProps } from "next/link";
import { useLocale } from "@/hooks/use-locale";
import { forwardRef } from "react";

type LocaleLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & LinkProps & { children?: React.ReactNode };

export const LocaleLink = forwardRef<HTMLAnchorElement, LocaleLinkProps>(
  function LocaleLink({ href, ...props }, ref) {
    const locale = useLocale();
    const localizedHref =
      typeof href === "string" && href.startsWith("/") && !/^\/(fr|en)(\/|$)/.test(href)
        ? `/${locale}${href}`
        : href;

    return <Link ref={ref} href={localizedHref} {...props} />;
  }
);
