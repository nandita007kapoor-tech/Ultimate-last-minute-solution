import React, { useState, useEffect } from "react";
import { ThemeColors } from "../theme";
import { SavedPlan, MicroStep } from "../types";
import { Bell, ToggleLeft, ToggleRight, Sparkles, Heart, RefreshCw, Volume2, ShieldAlert, Eye, VolumeX } from "lucide-react";

interface ContextRemindersProps {
  plan: SavedPlan;
  currentStepIndex: number;
  theme: ThemeColors;
  themeMode: "light" | "dark";
}

const MINDFULNESS_CUES = [
  "Stretch your neck and drop your shoulders right now.",
  "Take a slow, deep breath: inhale for 4, hold for 4, exhale for 4.",
  "Unclench your jaw and rest your tongue from the roof of your mouth.",
  "Blink your eyes 5 times and gaze at something 20 feet away.",
  "Take a sip of water or stand up to stretch your spine.",
  "Check your posture. Are you slouching or leaning forward too much?",
  "Sigh out loud! Release any physical tension built up in your back.",
  "Wiggle your toes and make circle-stretches with your ankles.",
];

export default function ContextReminders({ plan, currentStepIndex, theme, themeMode }: ContextRemindersProps) {
  const currentStep: MicroStep | undefined = plan.execution_plan[currentStepIndex];

  // Configurations
  const [nudgesEnabled, setNudgesEnabled] = useState(() => {
    return localStorage.getItem("lifesaver_mindfulness_nudges_enabled") !== "false";
  });
  const [nudgeInterval, setNudgeInterval] = useState(() => {
    return parseInt(localStorage.getItem("lifesaver_mindfulness_nudge_interval") || "3") || 3; // minutes
  });
  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem("lifesaver_nudge_sound_enabled") === "true";
  });

  // Rolling current cue
  const [currentCue, setCurrentCue] = useState(MINDFULNESS_CUES[0]);
  const [lastNudgeTime, setLastNudgeTime] = useState<Date>(new Date());
  const [showNotificationAlert, setShowNotificationAlert] = useState(false);

  // Persistence triggers
  useEffect(() => {
    localStorage.setItem("lifesaver_mindfulness_nudges_enabled", nudgesEnabled.toString());
  }, [nudgesEnabled]);

  useEffect(() => {
    localStorage.setItem("lifesaver_mindfulness_nudge_interval", nudgeInterval.toString());
  }, [nudgeInterval]);

  useEffect(() => {
    localStorage.setItem("lifesaver_nudge_sound_enabled", soundEnabled.toString());
  }, [soundEnabled]);

  // Rotate mindfulness cues every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      const idx = Math.floor(Math.random() * MINDFULNESS_CUES.length);
      setCurrentCue(MINDFULNESS_CUES[idx]);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Set up interval nudges timer
  useEffect(() => {
    if (!nudgesEnabled) return;

    const checkTimer = setInterval(() => {
      const elapsedMs = new Date().getTime() - lastNudgeTime.getTime();
      const intervalMs = nudgeInterval * 60000;

      if (elapsedMs >= intervalMs) {
        // Trigger nudge alert!
        setShowNotificationAlert(true);
        setLastNudgeTime(new Date());

        // Play gentle audio tone if enabled
        if (soundEnabled && "speechSynthesis" in window) {
          try {
            const utterance = new SpeechSynthesisUtterance("Time for a gentle mindfulness break");
            utterance.rate = 1.1;
            utterance.volume = 0.5;
            window.speechSynthesis.speak(utterance);
          } catch (e) {
            console.error(e);
          }
        }

        // Auto dismiss after 15 seconds
        setTimeout(() => setShowNotificationAlert(false), 15000);
      }
    }, 1000);

    return () => clearInterval(checkTimer);
  }, [nudgesEnabled, nudgeInterval, lastNudgeTime, soundEnabled]);

  // Analyze current step context to offer specialized ADH-friendly reminders
  const getContextualReminders = (title: string, asset: string): string[] => {
    const reminders: string[] = [];
    const lowerTitle = title.toLowerCase();
    const lowerAsset = asset.toLowerCase();

    if (lowerTitle.includes("draft") || lowerTitle.includes("write") || lowerTitle.includes("compose") || lowerTitle.includes("email") || lowerTitle.includes("letter")) {
      reminders.push("✍️ Write ugly! Do not correct grammar, spelling, or structure right now. Just purge the words.");
      reminders.push("⚡ Keep typing continuously. The moment you stop to polish, you lose momentum.");
    } else if (lowerTitle.includes("search") || lowerTitle.includes("research") || lowerTitle.includes("find") || lowerTitle.includes("google") || lowerTitle.includes("browse")) {
      reminders.push("⚠️ Rabbit hole threat high! Choose a maximum of 3 reference documents and close all search tabs.");
      reminders.push("⏱️ Set a hard limits of 5 minutes for looking things up, then immediately start drafting.");
    } else if (lowerTitle.includes("plan") || lowerTitle.includes("outline") || lowerTitle.includes("structure") || lowerTitle.includes("brainstorm")) {
      reminders.push("📝 Use dirty outlines! Bullet points are perfect. Do not try to make full, elegant sentences.");
      reminders.push("🧘 A 70% complete plan is infinitely better than a 100% complete blank page.");
    } else if (lowerTitle.includes("compile") || lowerTitle.includes("finalize") || lowerTitle.includes("submit") || lowerTitle.includes("send") || lowerTitle.includes("finish")) {
      reminders.push("🚀 Good enough is absolute perfection! Submit now to protect your peace of mind.");
      reminders.push("🏁 Double check that files are attached/uploaded, then celebrate immediately!");
    } else if (lowerTitle.includes("read") || lowerTitle.includes("review") || lowerTitle.includes("study") || lowerTitle.includes("analyze")) {
      reminders.push("📖 Scan first! Read only sub-headings, introduction, and conclusion. Do not read word-for-word.");
      reminders.push("🖍️ Scribble 3 summary bullets on notes to retain info without reading it twice.");
    } else {
      // Default fallback context-aware reminders
      reminders.push("⏱️ Micro-focus only on this specific action block. Block out everything else.");
      reminders.push("🛑 Eliminate task clutter! Close other application windows and silence phone notifications.");
    }

    return reminders;
  };

  const activeStepTitle = currentStep ? currentStep.action_title : "No active task";
  const activeStepAsset = currentStep ? currentStep.proactive_asset : "";
  const reminders = getContextualReminders(activeStepTitle, activeStepAsset);

  return (
    <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-5 backdrop-blur animate-fade-in relative overflow-hidden`}>
      
      {/* Dynamic Overlay Notification Nudge Alert */}
      {showNotificationAlert && (
        <div className="absolute inset-0 bg-indigo-950/95 flex flex-col items-center justify-center p-6 text-center z-20 animate-fade-in">
          <div className="w-12 h-12 bg-indigo-500/20 border border-indigo-400 rounded-full flex items-center justify-center text-indigo-400 animate-bounce mb-3">
            <Heart className="h-6 w-6 fill-indigo-400/20" />
          </div>
          <h4 className="text-sm font-bold text-white mb-2">Gentle Mindfulness Check-in</h4>
          <p className="text-xs text-indigo-200 max-w-sm mb-4 leading-relaxed font-sans">
            "{currentCue}"
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowNotificationAlert(false);
                setLastNudgeTime(new Date());
              }}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer transition"
            >
              Okay, I'm Refreshed
            </button>
            <button
              onClick={() => {
                setShowNotificationAlert(false);
                setNudgesEnabled(false);
              }}
              className="px-3 py-1.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs cursor-pointer transition"
            >
              Mute Reminders
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-4 border-b border-slate-800/10 dark:border-slate-800/40 gap-3">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-indigo-500/10 rounded-lg border border-indigo-500/20 text-indigo-400">
            <Bell className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-xs font-mono tracking-widest ${theme.textSecondary} uppercase`}>Context-Aware Reminders</h3>
            <p className={`text-xs ${theme.textSecondary} mt-0.5 opacity-80`}>Dynamic guardrails tailored to what you are doing</p>
          </div>
        </div>

        {/* Nudge Toggles */}
        <div className="flex items-center space-x-3 text-xs font-mono">
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-400">MIND-RESET:</span>
            <button
              onClick={() => {
                setNudgesEnabled(!nudgesEnabled);
                setLastNudgeTime(new Date());
              }}
              className="text-indigo-400 hover:text-indigo-300 transition"
              title="Interval mindfulness checks"
            >
              {nudgesEnabled ? (
                <ToggleRight className="h-6 w-6 text-indigo-500" />
              ) : (
                <ToggleLeft className="h-6 w-6 text-slate-600" />
              )}
            </button>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-1 rounded-lg border transition ${
              soundEnabled 
                ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400" 
                : "bg-slate-900/50 border-slate-800 text-slate-600"
            }`}
            title="Toggle sound notifications"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid md:grid-cols-12 gap-5">
        
        {/* Left: Active Step contextual rules */}
        <div className="md:col-span-7 space-y-3">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400">Current Task Context:</span>
            <span className="text-xs font-bold text-slate-300 truncate max-w-[200px]">{activeStepTitle}</span>
          </div>

          <div className="space-y-2.5">
            {reminders.map((reminder, idx) => (
              <div 
                key={idx} 
                className={`p-3 rounded-xl border flex items-start space-x-2.5 bg-indigo-500/[0.01] border-indigo-500/10`}
              >
                <div className="p-1 rounded bg-indigo-500/10 text-indigo-400 mt-0.5">
                  <ShieldAlert className="h-3.5 w-3.5" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">{reminder}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Rolling Mindfulness Cue */}
        <div className="md:col-span-5 flex flex-col justify-between bg-slate-950/10 dark:bg-slate-950/30 border border-slate-800/15 p-4 rounded-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 fill-emerald-500/20" />
              <span>Mindfulness Pivot</span>
            </span>
            <button
              onClick={() => {
                const idx = Math.floor(Math.random() * MINDFULNESS_CUES.length);
                setCurrentCue(MINDFULNESS_CUES[idx]);
              }}
              className="text-slate-500 hover:text-indigo-400 transition"
              title="Draw new mindfulness cue"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>

          <p className="text-xs text-slate-300 font-sans italic leading-relaxed min-h-[50px] flex items-center">
            "{currentCue}"
          </p>

          <div className="border-t border-slate-800/20 pt-3 mt-3 flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>Interval checks:</span>
            <select
              value={nudgeInterval}
              onChange={(e) => {
                setNudgeInterval(parseInt(e.target.value));
                setLastNudgeTime(new Date());
              }}
              className="bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-slate-400 outline-none"
            >
              <option value={1}>Every 1 min</option>
              <option value={3}>Every 3 mins</option>
              <option value={5}>Every 5 mins</option>
              <option value={10}>Every 10 mins</option>
            </select>
          </div>
        </div>

      </div>

    </div>
  );
}
