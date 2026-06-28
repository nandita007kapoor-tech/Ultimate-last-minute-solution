export type ThemeMode = "light" | "dark";
export type ThemePalette = "slate" | "warm" | "forest" | "ocean" | "royal" | "crimson";

export interface ThemeColors {
  bodyBg: string;
  gridLine: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  inputBg: string;
  inputBorder: string;
  buttonPrimary: string;
  buttonPrimaryHover: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  headerBorder: string;
  timelineStepLine: string;
}

export const THEME_STYLES: Record<ThemePalette, Record<ThemeMode, ThemeColors>> = {
  slate: {
    dark: {
      bodyBg: "bg-slate-950 text-slate-100",
      gridLine: "bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)]",
      cardBg: "bg-slate-900/40 border border-slate-900",
      cardBorder: "border-slate-900",
      textPrimary: "text-slate-100",
      textSecondary: "text-slate-400",
      inputBg: "bg-slate-950",
      inputBorder: "border-slate-800 hover:border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
      buttonPrimary: "bg-indigo-600 hover:bg-indigo-500 text-white",
      buttonPrimaryHover: "hover:bg-indigo-500",
      accentText: "text-rose-400",
      accentBg: "bg-rose-500/10",
      accentBorder: "border-rose-500/20",
      headerBorder: "border-slate-900",
      timelineStepLine: "border-slate-900",
    },
    light: {
      bodyBg: "bg-slate-50 text-slate-900",
      gridLine: "bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)]",
      cardBg: "bg-white border border-slate-200 shadow-sm",
      cardBorder: "border-slate-200",
      textPrimary: "text-slate-900",
      textSecondary: "text-slate-600",
      inputBg: "bg-slate-50",
      inputBorder: "border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
      buttonPrimary: "bg-indigo-600 hover:bg-indigo-500 text-white",
      buttonPrimaryHover: "hover:bg-indigo-500",
      accentText: "text-rose-600",
      accentBg: "bg-rose-50/80",
      accentBorder: "border-rose-100",
      headerBorder: "border-slate-200",
      timelineStepLine: "border-slate-200",
    }
  },
  warm: {
    dark: {
      bodyBg: "bg-[#16120f] text-[#f7f5f0]",
      gridLine: "bg-[linear-gradient(to_right,#241a15_1px,transparent_1px),linear-gradient(to_bottom,#241a15_1px,transparent_1px)]",
      cardBg: "bg-[#1f1814]/90 border border-[#2d211b]",
      cardBorder: "border-[#2d211b]",
      textPrimary: "text-[#f7f5f0]",
      textSecondary: "text-stone-400",
      inputBg: "bg-[#110d0a]",
      inputBorder: "border-[#2d211b] hover:border-[#3d2e26] focus:border-amber-500 focus:ring-1 focus:ring-amber-500",
      buttonPrimary: "bg-amber-600 hover:bg-amber-500 text-slate-950",
      buttonPrimaryHover: "hover:bg-amber-500",
      accentText: "text-amber-400",
      accentBg: "bg-amber-500/10",
      accentBorder: "border-amber-500/20",
      headerBorder: "border-[#2d211b]",
      timelineStepLine: "border-[#2d211b]",
    },
    light: {
      bodyBg: "bg-[#faf8f5] text-[#3e2e26]",
      gridLine: "bg-[linear-gradient(to_right,#efe8df_1px,transparent_1px),linear-gradient(to_bottom,#efe8df_1px,transparent_1px)]",
      cardBg: "bg-white border border-[#ebdcc9] shadow-sm",
      cardBorder: "border-[#ebdcc9]",
      textPrimary: "text-[#3e2e26]",
      textSecondary: "text-[#7a6458]",
      inputBg: "bg-[#fcfaf7]",
      inputBorder: "border-[#ebdcc9] hover:border-[#dec6aa] focus:border-amber-600 focus:ring-1 focus:ring-amber-600",
      buttonPrimary: "bg-amber-600 hover:bg-amber-500 text-white",
      buttonPrimaryHover: "hover:bg-amber-500",
      accentText: "text-amber-700",
      accentBg: "bg-amber-50/80",
      accentBorder: "border-amber-200/50",
      headerBorder: "border-[#ebdcc9]",
      timelineStepLine: "border-[#ebdcc9]",
    }
  },
  forest: {
    dark: {
      bodyBg: "bg-[#070b09] text-[#edf4f0]",
      gridLine: "bg-[linear-gradient(to_right,#111e18_1px,transparent_1px),linear-gradient(to_bottom,#111e18_1px,transparent_1px)]",
      cardBg: "bg-[#0e1613]/90 border border-[#1a2b23]",
      cardBorder: "border-[#1a2b23]",
      textPrimary: "text-[#edf4f0]",
      textSecondary: "text-stone-400",
      inputBg: "bg-[#050807]",
      inputBorder: "border-[#1a2b23] hover:border-[#274034] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500",
      buttonPrimary: "bg-emerald-600 hover:bg-emerald-500 text-slate-950",
      buttonPrimaryHover: "hover:bg-emerald-500",
      accentText: "text-emerald-400",
      accentBg: "bg-emerald-500/10",
      accentBorder: "border-emerald-500/20",
      headerBorder: "border-[#1a2b23]",
      timelineStepLine: "border-[#1a2b23]",
    },
    light: {
      bodyBg: "bg-[#f3f7f5] text-[#1a2d23]",
      gridLine: "bg-[linear-gradient(to_right,#dfebd4_1px,transparent_1px),linear-gradient(to_bottom,#dfebd4_1px,transparent_1px)]",
      cardBg: "bg-white border border-[#d2e0d6] shadow-sm",
      cardBorder: "border-[#d2e0d6]",
      textPrimary: "text-[#1a2d23]",
      textSecondary: "text-[#516b5c]",
      inputBg: "bg-[#fafcfb]",
      inputBorder: "border-[#d2e0d6] hover:border-[#b8ccbf] focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600",
      buttonPrimary: "bg-emerald-600 hover:bg-emerald-500 text-white",
      buttonPrimaryHover: "hover:bg-emerald-500",
      accentText: "text-emerald-700",
      accentBg: "bg-emerald-50/80",
      accentBorder: "border-emerald-200/50",
      headerBorder: "border-[#d2e0d6]",
      timelineStepLine: "border-[#d2e0d6]",
    }
  },
  ocean: {
    dark: {
      bodyBg: "bg-[#030914] text-[#ecf3fb]",
      gridLine: "bg-[linear-gradient(to_right,#08172c_1px,transparent_1px),linear-gradient(to_bottom,#08172c_1px,transparent_1px)]",
      cardBg: "bg-[#061223]/90 border border-[#0d233e]",
      cardBorder: "border-[#0d233e]",
      textPrimary: "text-[#ecf3fb]",
      textSecondary: "text-slate-400",
      inputBg: "bg-[#02050b]",
      inputBorder: "border-[#0d233e] hover:border-[#163861] focus:border-sky-500 focus:ring-1 focus:ring-sky-500",
      buttonPrimary: "bg-sky-600 hover:bg-sky-500 text-slate-950",
      buttonPrimaryHover: "hover:bg-sky-500",
      accentText: "text-sky-400",
      accentBg: "bg-sky-500/10",
      accentBorder: "border-sky-500/20",
      headerBorder: "border-[#0d233e]",
      timelineStepLine: "border-[#0d233e]",
    },
    light: {
      bodyBg: "bg-[#f1f5fa] text-[#122237]",
      gridLine: "bg-[linear-gradient(to_right,#dae4ef_1px,transparent_1px),linear-gradient(to_bottom,#dae4ef_1px,transparent_1px)]",
      cardBg: "bg-white border border-[#c4d4e3] shadow-sm",
      cardBorder: "border-[#c4d4e3]",
      textPrimary: "text-[#122237]",
      textSecondary: "text-[#516781]",
      inputBg: "bg-[#fafbfc]",
      inputBorder: "border-[#c4d4e3] hover:border-[#abc0d5] focus:border-sky-600 focus:ring-1 focus:ring-sky-600",
      buttonPrimary: "bg-sky-600 hover:bg-sky-500 text-white",
      buttonPrimaryHover: "hover:bg-sky-500",
      accentText: "text-sky-700",
      accentBg: "bg-sky-50/80",
      accentBorder: "border-sky-200/50",
      headerBorder: "border-[#c4d4e3]",
      timelineStepLine: "border-[#c4d4e3]",
    }
  },
  royal: {
    dark: {
      bodyBg: "bg-[#0b071a] text-[#f4effc]",
      gridLine: "bg-[linear-gradient(to_right,#1b123c_1px,transparent_1px),linear-gradient(to_bottom,#1b123c_1px,transparent_1px)]",
      cardBg: "bg-[#140e2b]/90 border border-[#261b4d]",
      cardBorder: "border-[#261b4d]",
      textPrimary: "text-[#f4effc]",
      textSecondary: "text-purple-300",
      inputBg: "bg-[#070411]",
      inputBorder: "border-[#261b4d] hover:border-purple-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500",
      buttonPrimary: "bg-purple-600 hover:bg-purple-500 text-white",
      buttonPrimaryHover: "hover:bg-purple-500",
      accentText: "text-amber-400",
      accentBg: "bg-amber-500/10",
      accentBorder: "border-amber-500/20",
      headerBorder: "border-[#261b4d]",
      timelineStepLine: "border-[#261b4d]",
    },
    light: {
      bodyBg: "bg-[#f8f6fc] text-[#241340]",
      gridLine: "bg-[linear-gradient(to_right,#ebdff7_1px,transparent_1px),linear-gradient(to_bottom,#ebdff7_1px,transparent_1px)]",
      cardBg: "bg-white border border-[#debef5] shadow-sm",
      cardBorder: "border-[#debef5]",
      textPrimary: "text-[#241340]",
      textSecondary: "text-[#624785]",
      inputBg: "bg-[#fbfafd]",
      inputBorder: "border-[#debef5] hover:border-[#cb97f0] focus:border-purple-600 focus:ring-1 focus:ring-purple-600",
      buttonPrimary: "bg-purple-600 hover:bg-purple-500 text-white",
      buttonPrimaryHover: "hover:bg-purple-500",
      accentText: "text-amber-600",
      accentBg: "bg-amber-50/80",
      accentBorder: "border-amber-200/50",
      headerBorder: "border-[#debef5]",
      timelineStepLine: "border-[#debef5]",
    }
  },
  crimson: {
    dark: {
      bodyBg: "bg-[#1a0709] text-[#fcf0f1]",
      gridLine: "bg-[linear-gradient(to_right,#3c1216_1px,transparent_1px),linear-gradient(to_bottom,#3c1216_1px,transparent_1px)]",
      cardBg: "bg-[#2b0e11]/90 border border-[#4d1b20]",
      cardBorder: "border-[#4d1b20]",
      textPrimary: "text-[#fcf0f1]",
      textSecondary: "text-rose-300",
      inputBg: "bg-[#110405]",
      inputBorder: "border-[#4d1b20] hover:border-rose-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500",
      buttonPrimary: "bg-rose-600 hover:bg-rose-500 text-white",
      buttonPrimaryHover: "hover:bg-rose-500",
      accentText: "text-teal-400",
      accentBg: "bg-teal-500/10",
      accentBorder: "border-teal-500/20",
      headerBorder: "border-[#4d1b20]",
      timelineStepLine: "border-[#4d1b20]",
    },
    light: {
      bodyBg: "bg-[#fcf8f8] text-[#401317]",
      gridLine: "bg-[linear-gradient(to_right,#f7dfdf_1px,transparent_1px),linear-gradient(to_bottom,#f7dfdf_1px,transparent_1px)]",
      cardBg: "bg-white border border-[#f5bec3] shadow-sm",
      cardBorder: "border-[#f5bec3]",
      textPrimary: "text-[#401317]",
      textSecondary: "text-[#85474c]",
      inputBg: "bg-[#fdfafa]",
      inputBorder: "border-[#f5bec3] hover:border-[#f097a1] focus:border-rose-600 focus:ring-1 focus:ring-rose-600",
      buttonPrimary: "bg-rose-600 hover:bg-rose-500 text-white",
      buttonPrimaryHover: "hover:bg-rose-500",
      accentText: "text-teal-750",
      accentBg: "bg-teal-50/80",
      accentBorder: "border-teal-200/50",
      headerBorder: "border-[#f5bec3]",
      timelineStepLine: "border-[#f5bec3]",
    }
  }
};
