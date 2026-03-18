"use client";

import { CheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePreferredLanguage, allLanguages } from "@/hooks/use-preferred-language";

function FlagImage({ country, size = 24 }: { country: string; size?: number }) {
  const h = Math.round(size * 0.75);
  return (
    <img
      src={`https://flagcdn.com/${size}x${h}/${country}.png`}
      srcSet={`https://flagcdn.com/${size * 2}x${h * 2}/${country}.png 2x`}
      width={size}
      height={h}
      alt={country.toUpperCase()}
      className="inline-block rounded-[3px] object-cover"
    />
  );
}

export function LanguageSwitcher() {
  const { language, currentLang, setLanguage } = usePreferredLanguage();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 gap-2 px-2.5 text-xs font-medium">
          <FlagImage country={currentLang.country} />
          <span>{currentLang.code.toUpperCase()}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
        {allLanguages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className={`flex items-center gap-2.5 ${language === lang.code ? "bg-accent" : ""}`}
          >
            <FlagImage country={lang.country} />
            <span className="font-medium">{lang.code.toUpperCase()}</span>
            <span className="text-muted-foreground">{lang.label}</span>
            {language === lang.code && <CheckIcon className="ml-auto size-3.5 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
