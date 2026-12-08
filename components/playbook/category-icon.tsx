import {
  Brain,
  ChartCandlestick,
  Clock,
  Target,
  LogIn,
  LogOut,
  Shapes,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";

import type { RuleCategory } from "@/lib/validation/rules";

export const CATEGORY_ICONS: Record<RuleCategory, LucideIcon> = {
  psychology: Brain,
  technical: ChartCandlestick,
  entry: LogIn,
  exit: LogOut,
  risk: ShieldAlert,
  discipline: Target,
  schedule: Clock,
  other: Shapes,
};
