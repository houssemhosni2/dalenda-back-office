"use client";

import React from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";

import { AI_MODELS, type AIModel } from "../ai-models";
import { getLLMIcon } from "../llm-icons";

export function ModelSelector({
  selectedId,
  onChange,
  models,
}: {
  selectedId: string;
  onChange: (id: string) => void;
  /** Restrict the dropdown to a custom subset of models. Defaults to AI_MODELS. */
  models?: AIModel[];
}) {
  const list = models ?? AI_MODELS;
  const selected = list.find((m) => m.id === selectedId) ?? list[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 rounded-full gap-1.5 px-3 focus-visible:ring-0"
        >
          <span className="shrink-0 flex items-center">
            {getLLMIcon(selected.id, 14)}
          </span>
          <span className="hidden lg:inline text-sm font-medium">{selected.name}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="top" align="start" className="w-64 p-1">
        <ScrollArea className="max-h-[320px]">
          {list.map((model, i) => {
            const showSep =
              i > 0 &&
              list[i - 1].provider.split("—")[0].trim() !==
                model.provider.split("—")[0].trim() &&
              !model.isDalenda;

            return (
              <React.Fragment key={model.id}>
                {showSep && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onClick={() => onChange(model.id)}
                  className="flex items-center gap-3 px-3 py-2 cursor-pointer rounded-lg"
                >
                  <div className="h-5 w-5 flex items-center justify-center shrink-0">
                    {getLLMIcon(model.id, 18)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-tight">{model.name}</p>
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                      {model.provider}
                    </p>
                  </div>
                  {selectedId === model.id && (
                    <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  )}
                </DropdownMenuItem>
              </React.Fragment>
            );
          })}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
