import React, { useState, useEffect } from "react";
import { ThemeColors } from "../theme";
import { Check, Flame, Trophy, Award, Sparkles, RefreshCw, Star, Info } from "lucide-react";

interface HabitTrackerProps {
  theme: ThemeColors;
  themeMode: "light" | "dark";
}

interface Habit {
  id: string;
  name: string;
  desc: string;
  category: "initiation" | "focus" | "mindfulness" | "completion";
  points: number;
}

const FOCUS_HABITS: Habit[] = [
  {
    id: "two-min-warmup",
    name: "The 2-Minute Warmup",
    desc: "Commited to starting a step for just 120 seconds of micro-focus.",
    category: "initiation",
    points: 15,
  },
  {
    id: "prefrontal-purge",
    name: "Prefrontal Purge",
    desc: "Parked an intrusive thought inside the Later Tray to clear mind clutter.",
    category: "mindfulness",
    points: 10,
  },
  {
    id: "hydration-reset",
    name: "Hydration Check-in",
    desc: "Drank a glass of water or completed a breathing reset during focus.",
    category: "mindfulness",
    points: 10,
  },
  {
    id: "buffer-room",
    name: "Cognitive Buffer Active",
    desc: "Injected +15% or +30% time padding to give your brain breathing room.",
    category: "focus",
    points: 10,
  },
  {
    id: "step-burn",
    name: "Runway Burner",
    desc: "Completed a full microscopic execution step from your timeline.",
    category: "completion",
    points: 20,
  },
];

export default function HabitTracker({ theme, themeMode }: HabitTrackerProps) {
  const [completedToday, setCompletedToday] = useState<string[]>(() => {
    const saved = localStorage.getItem("lifesaver_habits_today");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Check if saved is from today
        const savedDate = localStorage.getItem("lifesaver_habits_date");
        const todayStr = new Date().toDateString();
        if (savedDate === todayStr) {
          return parsed;
        }
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const [streak, setStreak] = useState(() => {
    const saved = localStorage.getItem("lifesaver_habits_streak");
    return saved ? parseInt(saved) || 0 : 0;
  });

  const [totalXP, setTotalXP] = useState(() => {
    const saved = localStorage.getItem("lifesaver_habits_xp");
    return saved ? parseInt(saved) || 0 : 0;
  });

  // Save changes to local storage
  useEffect(() => {
    localStorage.setItem("lifesaver_habits_today", JSON.stringify(completedToday));
    localStorage.setItem("lifesaver_habits_date", new Date().toDateString());
  }, [completedToday]);

  useEffect(() => {
    localStorage.setItem("lifesaver_habits_streak", streak.toString());
  }, [streak]);

  useEffect(() => {
    localStorage.setItem("lifesaver_habits_xp", totalXP.toString());
  }, [totalXP]);

  // Handle habit toggling
  const handleToggleHabit = (habitId: string, points: number) => {
    const isCompleted = completedToday.includes(habitId);
    let updated: string[];
    if (isCompleted) {
      updated = completedToday.filter(id => id !== habitId);
      setTotalXP(prev => Math.max(0, prev - points));
    } else {
      updated = [...completedToday, habitId];
      setTotalXP(prev => prev + points);
    }
    setCompletedToday(updated);

    // If completed all 5 habits, award a streak boost!
    if (updated.length === FOCUS_HABITS.length && !isCompleted) {
      setStreak(prev => prev + 1);
      setTotalXP(prev => prev + 50); // Streak bonus
    } else if (completedToday.length === FOCUS_HABITS.length && isCompleted) {
      // If unchecking when all were completed, drop streak boost if it was just added today
      // (Simple streak management)
    }
  };

  const handleResetDaily = () => {
    if (window.confirm("Do you want to reset today's habits? Your XP will be preserved!")) {
      setCompletedToday([]);
    }
  };

  // Focus rank calculations
  const getFocusRank = (xp: number) => {
    if (xp < 100) return { rank: "Focus Rookie", color: "text-slate-400", next: 100 };
    if (xp < 300) return { rank: "Runway Burner", color: "text-indigo-400", next: 300 };
    if (xp < 600) return { rank: "Procrastination Slayer", color: "text-amber-400", next: 600 };
    if (xp < 1000) return { rank: "Focus Commander", color: "text-rose-400", next: 1000 };
    return { rank: "Attention Archmage", color: "text-emerald-400", next: 99999 };
  };

  const rankInfo = getFocusRank(totalXP);
  const progressPercent = Math.min(100, Math.round((totalXP / rankInfo.next) * 100));

  return (
    <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-5 backdrop-blur animate-fade-in`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-4 border-b border-slate-800/10 dark:border-slate-800/40 gap-3">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-emerald-400">
            <Trophy className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-xs font-mono tracking-widest ${theme.textSecondary} uppercase`}>Gamified Focus Habits</h3>
            <p className={`text-xs ${theme.textSecondary} mt-0.5 opacity-80`}>Earn XP, maintain streaks, and crush activation blocks</p>
          </div>
        </div>

        {/* Streak and Rank badges */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1 bg-amber-500/15 border border-amber-500/20 px-2.5 py-1 rounded-xl text-amber-400 font-mono text-xs">
            <Flame className="h-3.5 w-3.5 fill-amber-500/20 animate-pulse" />
            <span className="font-bold">{streak} Day Streak</span>
          </div>

          <div className="flex items-center space-x-1 bg-indigo-500/15 border border-indigo-500/20 px-2.5 py-1 rounded-xl text-indigo-400 font-mono text-xs">
            <Award className="h-3.5 w-3.5" />
            <span className="font-bold">{totalXP} XP</span>
          </div>
        </div>
      </div>

      {/* Level / Rank progress bar */}
      <div className="bg-slate-950/10 dark:bg-slate-950/30 border border-slate-800/15 p-3 rounded-xl mb-4 text-xs font-mono">
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-slate-400">CURRENT FOCUS RANK:</span>
          <span className={`font-bold uppercase ${rankInfo.color} flex items-center gap-1`}>
            <Star className="h-3.5 w-3.5 fill-current" />
            {rankInfo.rank}
          </span>
        </div>
        <div className="w-full bg-slate-900 rounded-full h-2 mb-1 border border-slate-800/50">
          <div 
            className="bg-indigo-600 h-1.8 rounded-full transition-all duration-500" 
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex justify-between text-[9px] text-slate-500">
          <span>{totalXP} XP</span>
          <span>Next Rank: {rankInfo.next} XP</span>
        </div>
      </div>

      {/* Habits Grid / Checklist */}
      <div className="space-y-2.5">
        {FOCUS_HABITS.map((habit) => {
          const isCompleted = completedToday.includes(habit.id);
          return (
            <div 
              key={habit.id}
              onClick={() => handleToggleHabit(habit.id, habit.points)}
              className={`p-3 rounded-xl border cursor-pointer select-none transition-all duration-300 flex items-center justify-between gap-3 ${
                isCompleted 
                  ? "bg-emerald-500/5 border-emerald-500/30 text-slate-400 dark:text-slate-400" 
                  : `${theme.inputBg} ${theme.cardBorder} hover:border-slate-500`
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center flex-shrink-0 transition-all ${
                  isCompleted 
                    ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" 
                    : "border-slate-700 bg-slate-950/20"
                }`}>
                  {isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>
                <div>
                  <h4 className={`text-xs font-bold font-sans ${isCompleted ? 'text-slate-400 line-through' : theme.textPrimary}`}>
                    {habit.name}
                  </h4>
                  <p className="text-[10px] text-slate-400 font-sans leading-relaxed mt-0.5">{habit.desc}</p>
                </div>
              </div>
              <div className="flex-shrink-0 text-right">
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                  isCompleted 
                    ? "bg-emerald-500/10 text-emerald-400" 
                    : "bg-slate-800/50 text-slate-400"
                }`}>
                  +{habit.points} XP
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer controls */}
      <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-800/10 dark:border-slate-800/40 text-[10px] font-mono text-slate-500">
        <span className="flex items-center gap-1">
          <Info className="h-3 w-3" />
          <span>Completing all habits awards a +50 XP bonus!</span>
        </span>
        <button
          onClick={handleResetDaily}
          className="text-indigo-400 hover:text-indigo-300 cursor-pointer flex items-center gap-1 text-[10px] uppercase font-bold"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Reset Today</span>
        </button>
      </div>
    </div>
  );
}
