"use client";

import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface ReportOption {
  period: string;
  label: string;
  range: string;
}

/** "Descargar PDF": pick a period and get the report of the account being viewed. */
export function ReportDownload({ accountId, options }: { accountId: string; options: ReportOption[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="shrink-0 self-start" />}>
        <FileDown className="size-4" />
        Descargar PDF
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        {options.map((o) => (
          <DropdownMenuItem
            key={o.period}
            className="justify-between gap-4 px-2 py-2"
            render={<a href={`/dashboard/report?cuenta=${accountId}&periodo=${o.period}`} download />}
          >
            <span>{o.label}</span>
            <span className="text-xs text-muted-foreground">{o.range}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
