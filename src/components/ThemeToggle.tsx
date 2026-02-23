"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn("relative rounded-full", className)}
    >
      <Sun className={cn("size-5 transition-transform", isDark ? "scale-0" : "scale-100")} />
      <Moon className={cn("absolute size-5 transition-transform", isDark ? "scale-100" : "scale-0")} />
    </Button>
  );
}
