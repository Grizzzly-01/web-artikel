"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
}

interface TabsProps {
  tabs: TabItem[];
  activeTabId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeTabId, onChange, className }: TabsProps) {
  return (
    <div className={cn("flex flex-wrap gap-1 p-1 bg-secondary rounded-lg border border-border/40 w-fit", className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={cn(
            "px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer select-none",
            activeTabId === tab.id
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-card/40"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
