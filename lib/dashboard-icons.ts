import {
  LayoutDashboardIcon,
  BarChart3Icon,
  PieChartIcon,
  LineChartIcon,
  ActivityIcon,
  TrendingUpIcon,
  TargetIcon,
  RocketIcon,
  SparklesIcon,
  StarIcon,
  ZapIcon,
  FlameIcon,
  TrophyIcon,
  HeartIcon,
  BriefcaseIcon,
  GaugeIcon,
  CompassIcon,
  CrownIcon,
  GemIcon,
  PaletteIcon,
  type LucideIcon,
} from "lucide-react";

export interface DashboardIconChoice {
  id: string;
  icon: LucideIcon;
  label: string;
}

export const DASHBOARD_ICONS: DashboardIconChoice[] = [
  { id: "layout", icon: LayoutDashboardIcon, label: "Dashboard" },
  { id: "bar-chart", icon: BarChart3Icon, label: "Barres" },
  { id: "pie-chart", icon: PieChartIcon, label: "Secteur" },
  { id: "line-chart", icon: LineChartIcon, label: "Courbe" },
  { id: "activity", icon: ActivityIcon, label: "Activité" },
  { id: "trending", icon: TrendingUpIcon, label: "Tendance" },
  { id: "target", icon: TargetIcon, label: "Objectif" },
  { id: "rocket", icon: RocketIcon, label: "Fusée" },
  { id: "sparkles", icon: SparklesIcon, label: "Étincelles" },
  { id: "star", icon: StarIcon, label: "Étoile" },
  { id: "zap", icon: ZapIcon, label: "Éclair" },
  { id: "flame", icon: FlameIcon, label: "Flamme" },
  { id: "trophy", icon: TrophyIcon, label: "Trophée" },
  { id: "heart", icon: HeartIcon, label: "Cœur" },
  { id: "briefcase", icon: BriefcaseIcon, label: "Mallette" },
  { id: "gauge", icon: GaugeIcon, label: "Jauge" },
  { id: "compass", icon: CompassIcon, label: "Boussole" },
  { id: "crown", icon: CrownIcon, label: "Couronne" },
  { id: "gem", icon: GemIcon, label: "Gemme" },
  { id: "palette", icon: PaletteIcon, label: "Palette" },
];

export const DASHBOARD_COLORS = [
  { id: "violet", class: "bg-gradient-to-br from-violet-500 to-purple-600", ring: "ring-violet-500/40" },
  { id: "blue", class: "bg-gradient-to-br from-blue-500 to-cyan-600", ring: "ring-blue-500/40" },
  { id: "emerald", class: "bg-gradient-to-br from-emerald-500 to-teal-600", ring: "ring-emerald-500/40" },
  { id: "amber", class: "bg-gradient-to-br from-amber-500 to-orange-600", ring: "ring-amber-500/40" },
  { id: "rose", class: "bg-gradient-to-br from-pink-500 to-rose-600", ring: "ring-pink-500/40" },
  { id: "indigo", class: "bg-gradient-to-br from-indigo-500 to-blue-600", ring: "ring-indigo-500/40" },
  { id: "fuchsia", class: "bg-gradient-to-br from-fuchsia-500 to-pink-600", ring: "ring-fuchsia-500/40" },
  { id: "slate", class: "bg-gradient-to-br from-slate-600 to-slate-800", ring: "ring-slate-500/40" },
];

export function getDashboardIcon(id: string): LucideIcon {
  return DASHBOARD_ICONS.find(i => i.id === id)?.icon ?? LayoutDashboardIcon;
}

export function getDashboardColor(id: string): string {
  return DASHBOARD_COLORS.find(c => c.id === id)?.class ?? DASHBOARD_COLORS[0].class;
}
