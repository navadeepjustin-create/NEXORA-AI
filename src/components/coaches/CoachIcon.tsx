import {
  Briefcase,
  ChefHat,
  Code2,
  Dumbbell,
  GraduationCap,
  Languages,
  Music2,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import type { CoachSlug } from "@/lib/coaches/catalog";

const ICON_MAP = {
  interview: Briefcase,
  chef: ChefHat,
  sports: Trophy,
  study: GraduationCap,
  fitness: Dumbbell,
  coding: Code2,
  language: Languages,
  finance: TrendingUp,
  music: Music2,
  creativity: Sparkles,
} as const;

export function CoachIcon({
  slug,
  className = "h-5 w-5",
}: {
  slug: CoachSlug;
  className?: string;
}) {
  const Icon = ICON_MAP[slug] ?? Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
