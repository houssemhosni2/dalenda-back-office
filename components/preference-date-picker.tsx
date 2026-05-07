"use client";

import * as React from "react";
import { format, parse } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { usePreferences } from "@/hooks/use-preferences";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Props = {
  // Canonical "YYYY-MM-DD" string (matches <input type="date">). The component
  // always reads/writes this form; only the display switches to the user's
  // preferred date format.
  value: string;
  onChange: (next: string) => void;
  className?: string;
  placeholder?: string;
  min?: string;
  id?: string;
};

function parseIso(value: string): Date | undefined {
  if (!value) return undefined;
  const d = parse(value, "yyyy-MM-dd", new Date());
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function toIso(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function PreferenceDatePicker({
  value,
  onChange,
  className,
  placeholder,
  min,
  id,
}: Props) {
  const { dateFormat, dateFnsDatePattern } = usePreferences();
  const [open, setOpen] = React.useState(false);

  const date = parseIso(value);
  const minDate = min ? parseIso(min) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-normal",
            !date && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="mr-2 size-4" />
          {date ? format(date, dateFnsDatePattern) : <span>{placeholder ?? dateFormat}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          mode="single"
          selected={date}
          defaultMonth={date}
          disabled={minDate ? { before: minDate } : undefined}
          onSelect={(next) => {
            if (next) {
              onChange(toIso(next));
              setOpen(false);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
