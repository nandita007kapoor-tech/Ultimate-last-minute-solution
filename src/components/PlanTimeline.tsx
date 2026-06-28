import React, { useState, useEffect, useRef } from "react";
import { SavedPlan, MicroStep } from "../types";
import PlanDashboard from "./PlanDashboard";
import { ThemeColors } from "../theme";
import { 
  formatDateTime, 
  formatDuration, 
  exportToICS, 
  generateMarkdownPlan, 
  downloadFile,
  parseTimeBlock
} from "../utils";
import { 
  Clock, AlertTriangle, Calendar, FileText, Check, Copy, Play, Pause,
  ChevronDown, ChevronUp, CheckSquare, Square, Trash2, HelpCircle,
  Volume2, VolumeX, GripVertical, Loader2, CalendarDays
} from "lucide-react";

interface PlanTimelineProps {
  plan: SavedPlan;
  onToggleStep: (stepNumber: number) => void;
  onLaunchFocus: (stepIndex: number) => void;
  onDeletePlan: () => void;
  theme: ThemeColors;
  themeMode: "light" | "dark";
  onReorderSteps: (updatedSteps: MicroStep[], updatedCompletedSteps: number[]) => void;
  onChangeBufferPercent: (planId: string, percent: number) => void;
  onConnectGoogleCalendar?: () => void;
  gcalUser?: any;
  gcalToken?: string | null;
}

interface StepScratchpadProps {
  planId: string;
  stepNumber: number;
  theme: ThemeColors;
}

function StepScratchpad({ planId, stepNumber, theme }: StepScratchpadProps) {
  const [note, setNote] = useState(() => {
    return localStorage.getItem(`lifesaver_notes_${planId}_${stepNumber}`) || "";
  });

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNote(val);
    localStorage.setItem(`lifesaver_notes_${planId}_${stepNumber}`, val);
  };

  return (
    <div className={`mt-3 ${theme.inputBg} border ${theme.cardBorder} rounded-xl p-3 relative`}>
      <div className="flex items-center justify-between mb-1.5 pb-1.5 border-b border-slate-800/10 dark:border-slate-800/40">
        <span className={`text-[10px] font-mono tracking-wider uppercase ${theme.textSecondary} flex items-center gap-1`}>
          <FileText className="h-3 w-3 text-indigo-400" />
          <span>📓 Step Scratchpad & Notes</span>
        </span>
        <span className="text-[9px] font-mono text-emerald-500">Auto-saves</span>
      </div>
      <textarea
        value={note}
        onChange={handleChange}
        rows={3}
        className="w-full bg-transparent text-xs font-sans leading-relaxed text-slate-800 dark:text-slate-200 outline-none resize-none border-none focus:ring-0 placeholder-slate-500"
        placeholder="Type notes, draft code, or copy/paste snippets here..."
      />
    </div>
  );
}

export default function PlanTimeline({ 
  plan, 
  onToggleStep, 
  onLaunchFocus,
  onDeletePlan,
  theme,
  themeMode,
  onReorderSteps,
  onChangeBufferPercent,
  onConnectGoogleCalendar,
  gcalUser,
  gcalToken
}: PlanTimelineProps) {
  const [copiedMd, setCopiedMd] = useState(false);
  const [gcalSyncing, setGcalSyncing] = useState(false);
  const [gcalSyncStatus, setGcalSyncStatus] = useState<"idle" | "syncing" | "success" | "error">("idle");
  const [gcalSyncMessage, setGcalSyncMessage] = useState("");
  const [expandedSteps, setExpandedSteps] = useState<number[]>([1]); // step 1 expanded by default
  const [timeLeftStr, setTimeLeftStr] = useState("");
  const [urgencyColor, setUrgencyColor] = useState("border-slate-800 text-slate-400");
  const [copiedStep, setCopiedStep] = useState<number | null>(null);

  // Drag and Drop reordering states for pending steps
  const [draggedStepNumber, setDraggedStepNumber] = useState<number | null>(null);
  const [dragOverStepNumber, setDragOverStepNumber] = useState<number | null>(null);

  const activeUtterancesRef = useRef<SpeechSynthesisUtterance[]>([]);

  // Text-To-Speech (TTS) hands-free reader states
  const [spokenStep, setSpokenStep] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>("");

  // Update voices on mount and whenever changed
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const updateVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      const enVoices = allVoices.filter(v => v.lang.startsWith("en") || v.lang.includes("EN"));
      setVoices(enVoices.length > 0 ? enVoices : allVoices);
      
      // Auto-select a nice English voice if available
      if (enVoices.length > 0) {
        const defaultVoice = enVoices.find(v => v.name.toLowerCase().includes("google") || v.name.toLowerCase().includes("natural")) || enVoices[0];
        setSelectedVoiceName(defaultVoice.name);
      } else if (allVoices.length > 0) {
        setSelectedVoiceName(allVoices[0].name);
      }
    };

    updateVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  // Cancel speech on unmount or active plan change
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setSpokenStep(null);
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [plan.id]);

  const stopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    activeUtterancesRef.current = [];
    setIsSpeaking(false);
    setIsPaused(false);
    setSpokenStep(null);
  };

  const pauseSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const resumeSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  };

  const speakAllSteps = () => {
    if (!('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel();
    activeUtterancesRef.current = [];
    setIsSpeaking(true);
    setIsPaused(false);
    setSpokenStep(null);

    // Let the asynchronous cancel operation settle in the browser engine
    setTimeout(() => {
      const activeVoice = voices.find(v => v.name === selectedVoiceName);
      const utterances: SpeechSynthesisUtterance[] = [];

      // 1. Intro Utterance
      const introText = `Starting hands-free plan review for: ${plan.title}. Urgency level is ${plan.urgency_score} out of 10. Let's begin the breakdown.`;
      const introUtterance = new SpeechSynthesisUtterance(introText);
      introUtterance.rate = rate;
      if (activeVoice) introUtterance.voice = activeVoice;
      
      introUtterance.onstart = () => {
        setSpokenStep(null);
      };
      introUtterance.onerror = (e) => {
        if (e.error !== "interrupted" && e.error !== "canceled") {
          console.error("Intro speech error", e);
          stopSpeech();
        }
      };

      utterances.push(introUtterance);

      // 2. Queue each step in the execution plan
      plan.execution_plan.forEach((step) => {
        const stepText = `Step ${step.step_number}. ${step.action_title}. Estimated duration is ${step.duration_minutes} minutes. Suggested starting template is: ${step.proactive_asset.slice(0, 180)}.`;
        const stepUtterance = new SpeechSynthesisUtterance(stepText);
        stepUtterance.rate = rate;
        if (activeVoice) stepUtterance.voice = activeVoice;

        stepUtterance.onstart = () => {
          setSpokenStep(step.step_number);
        };
        stepUtterance.onerror = (e) => {
          if (e.error !== "interrupted" && e.error !== "canceled") {
            console.error(`Step ${step.step_number} speech error`, e);
          }
        };

        utterances.push(stepUtterance);
      });

      // 3. Outro Utterance
      const outroText = `Review complete. You are ready to beat this deadline. Select any step to start a focused high-tempo sprint.`;
      const outroUtterance = new SpeechSynthesisUtterance(outroText);
      outroUtterance.rate = rate;
      if (activeVoice) outroUtterance.voice = activeVoice;

      outroUtterance.onstart = () => {
        setSpokenStep(null);
      };
      outroUtterance.onend = () => {
        stopSpeech();
      };
      outroUtterance.onerror = (e) => {
        if (e.error !== "interrupted" && e.error !== "canceled") {
          console.error("Outro speech error", e);
          stopSpeech();
        }
      };

      utterances.push(outroUtterance);

      // Save to ref so they can be referenced/canceled if needed
      activeUtterancesRef.current = utterances;

      // Speak all of them to register with the browser's speech queue
      utterances.forEach((utterance) => {
        window.speechSynthesis.speak(utterance);
      });
    }, 100);
  };

  // Countdown calculations
  useEffect(() => {
    const calculateCountdown = () => {
      const now = new Date();
      // Replace space with T to handle safari or simple parser
      const target = new Date(plan.deadline.replace(" ", "T"));
      const diffMs = target.getTime() - now.getTime();

      if (diffMs <= 0) {
        setTimeLeftStr("Deadline Reached!");
        setUrgencyColor("border-rose-900 bg-rose-950/20 text-rose-500 animate-pulse");
        return;
      }

      const totalSecs = Math.floor(diffMs / 1000);
      const hrs = Math.floor(totalSecs / 3600);
      const mins = Math.floor((totalSecs % 3600) / 60);
      const secs = totalSecs % 60;

      let countdownText = "";
      if (hrs > 0) {
        countdownText += `${hrs}h ${mins}m ${secs}s`;
      } else {
        countdownText += `${mins}m ${secs}s`;
      }
      setTimeLeftStr(countdownText);

      // Urgency state coloring
      if (hrs < 1) {
        setUrgencyColor("border-rose-500/30 bg-rose-500/5 text-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.05)]");
      } else if (hrs < 4) {
        setUrgencyColor("border-amber-500/30 bg-amber-500/5 text-amber-500");
      } else {
        setUrgencyColor("border-emerald-500/30 bg-emerald-500/5 text-emerald-400");
      }
    };

    calculateCountdown();
    const interval = setInterval(calculateCountdown, 1000);
    return () => clearInterval(interval);
  }, [plan.deadline]);

  // Toggle step expansion in UI
  const toggleExpand = (stepNo: number) => {
    if (expandedSteps.includes(stepNo)) {
      setExpandedSteps(expandedSteps.filter(id => id !== stepNo));
    } else {
      setExpandedSteps([...expandedSteps, stepNo]);
    }
  };

  const handleGoogleCalendarSync = async () => {
    if (!gcalToken) {
      if (onConnectGoogleCalendar) {
        onConnectGoogleCalendar();
      }
      return;
    }

    setGcalSyncing(true);
    setGcalSyncStatus("syncing");
    setGcalSyncMessage("Syncing steps to Google Calendar...");

    try {
      for (const step of plan.execution_plan) {
        const start = parseTimeBlock(step.suggested_time_block);
        const end = new Date(start.getTime() + step.duration_minutes * 60000);

        const event = {
          summary: `Rescue Plan: ${step.action_title}`,
          description: `Plan: "${plan.title}"\n\n🎯 Starter Strategy:\n${step.proactive_asset}`,
          start: {
            dateTime: start.toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
          end: {
            dateTime: end.toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        };

        const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${gcalToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(event),
        });

        if (!res.ok) {
          throw new Error(`Failed to sync step "${step.action_title}"`);
        }
      }

      setGcalSyncStatus("success");
      setGcalSyncMessage("Plan synced successfully!");
    } catch (err: any) {
      console.error(err);
      setGcalSyncStatus("error");
      setGcalSyncMessage(err?.message || "Sync failed. Try again.");
    } finally {
      setGcalSyncing(false);
      setTimeout(() => {
        setGcalSyncStatus("idle");
        setGcalSyncMessage("");
      }, 4000);
    }
  };

  const handleCopyMarkdown = () => {
    const md = generateMarkdownPlan(plan);
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const handleCopyStepAsset = (step: MicroStep) => {
    navigator.clipboard.writeText(step.proactive_asset);
    setCopiedStep(step.step_number);
    setTimeout(() => setCopiedStep(null), 2000);
  };

  // Drag and drop handlers for pending steps reordering
  const handleDragStart = (e: React.DragEvent, stepNumber: number) => {
    const isCompleted = plan.completedSteps.includes(stepNumber);
    if (isCompleted) {
      e.preventDefault();
      return;
    }
    setDraggedStepNumber(stepNumber);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, targetStepNumber: number) => {
    if (draggedStepNumber === null || draggedStepNumber === targetStepNumber) return;
    
    // Only allow dropping if target step is also pending
    const isTargetCompleted = plan.completedSteps.includes(targetStepNumber);
    if (isTargetCompleted) return;

    e.preventDefault();
    setDragOverStepNumber(targetStepNumber);
  };

  const handleDragLeave = () => {
    setDragOverStepNumber(null);
  };

  const handleDragEnd = () => {
    setDraggedStepNumber(null);
    setDragOverStepNumber(null);
  };

  const handleDrop = (e: React.DragEvent, targetStepNumber: number) => {
    e.preventDefault();
    if (draggedStepNumber === null || draggedStepNumber === targetStepNumber) {
      setDraggedStepNumber(null);
      setDragOverStepNumber(null);
      return;
    }

    const draggedIdx = plan.execution_plan.findIndex(s => s.step_number === draggedStepNumber);
    const targetIdx = plan.execution_plan.findIndex(s => s.step_number === targetStepNumber);

    if (draggedIdx === -1 || targetIdx === -1) {
      setDraggedStepNumber(null);
      setDragOverStepNumber(null);
      return;
    }

    const newExecutionPlan = [...plan.execution_plan];
    const [movedStep] = newExecutionPlan.splice(draggedIdx, 1);
    newExecutionPlan.splice(targetIdx, 0, movedStep);

    // Re-assign step_numbers sequentially from 1 to N, so the timeline is clean
    const stepNumberMap = new Map<number, number>();
    const updatedExecutionPlan = newExecutionPlan.map((step, idx) => {
      const oldStepNum = step.step_number;
      const newStepNum = idx + 1;
      stepNumberMap.set(oldStepNum, newStepNum);
      return {
        ...step,
        step_number: newStepNum
      };
    });

    // Remap completedSteps to their new step_numbers
    const updatedCompletedSteps = plan.completedSteps
      .map(oldNum => stepNumberMap.get(oldNum))
      .filter((num): num is number => num !== undefined);

    // Remap UI local states (expandedSteps and spokenStep)
    const updatedExpandedSteps = expandedSteps
      .map(oldNum => stepNumberMap.get(oldNum))
      .filter((num): num is number => num !== undefined);
    setExpandedSteps(updatedExpandedSteps);

    if (spokenStep !== null) {
      const newSpokenStep = stepNumberMap.get(spokenStep);
      if (newSpokenStep !== undefined) {
        setSpokenStep(newSpokenStep);
      } else {
        setSpokenStep(null);
      }
    }

    onReorderSteps(updatedExecutionPlan, updatedCompletedSteps);

    setDraggedStepNumber(null);
    setDragOverStepNumber(null);
  };

  // Plan progress and remaining durations
  const totalStepsCount = plan.execution_plan.length;
  const completedCount = plan.completedSteps.length;
  const progressPercent = Math.round((completedCount / totalStepsCount) * 100) || 0;
  
  const cushionPercent = plan.timeBufferPercent || 0;
  const remainingMins = plan.execution_plan
    .filter(step => !plan.completedSteps.includes(step.step_number))
    .reduce((acc, step) => {
      const duration = cushionPercent > 0 
        ? Math.round(step.duration_minutes * (1 + cushionPercent / 100))
        : step.duration_minutes;
      return acc + duration;
    }, 0);

  // Get dynamic badge for Urgency Level
  const getUrgencyBadge = (score: number) => {
    if (score >= 9) return { text: "CRITICAL COLLAPSE DANGER", color: "bg-rose-500/10 text-rose-400 border-rose-500/20" };
    if (score >= 7) return { text: "HIGH-ALERT EMERGENCY", color: "bg-rose-500/10 text-amber-400 border-rose-500/20" };
    if (score >= 5) return { text: "ACTIVE FOCUS DRILL", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" };
    return { text: "MANAGEABLE TIMELINE", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" };
  };

  const badge = getUrgencyBadge(plan.urgency_score);

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      
      {/* Recharts Progress Dashboard */}
      <PlanDashboard plan={plan} theme={theme} themeMode={themeMode} />

      {/* Top Level Summary Block */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Countdown & Speed dial */}
        <div className={`border p-6 rounded-2xl flex flex-col justify-between transition duration-500 ${urgencyColor}`}>
          <div>
            <span className="text-xs font-mono tracking-widest uppercase opacity-70 flex items-center space-x-1.5 mb-1">
              <Clock className="h-3 w-3" />
              <span>Rescue Time Left</span>
            </span>
            <div className="text-3xl font-mono font-bold tracking-tight mt-1">{timeLeftStr}</div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-800/20 flex justify-between items-center text-xs opacity-80 font-mono">
            <span>Deadline:</span>
            <span>{formatDateTime(plan.deadline)}</span>
          </div>
        </div>

        {/* Urgency score and analysis */}
        <div className={`${theme.cardBg} border ${theme.cardBorder} p-6 rounded-2xl md:col-span-2 flex flex-col justify-between`}>
          <div className="flex items-start justify-between">
            <div>
              <span className={`text-xs font-mono tracking-widest uppercase ${theme.textSecondary}`}>Situation Threat Level</span>
              <div className="flex items-center space-x-2 mt-1">
                <span className={`text-3xl font-bold ${theme.textPrimary} font-mono`}>{plan.urgency_score}</span>
                <span className={`${theme.textSecondary} font-mono`}>/ 10</span>
                <span className={`text-[10px] font-mono font-bold border px-2 py-0.5 rounded-full uppercase ml-3 tracking-wider ${badge.color}`}>
                  {badge.text}
                </span>
              </div>
            </div>

            <button
              onClick={onDeletePlan}
              className={`p-1.5 ${theme.textSecondary} hover:text-rose-500 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/20 transition cursor-pointer`}
              title="Delete Active Plan"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <p className={`${theme.textPrimary} text-sm italic mt-3 leading-relaxed opacity-95`}>
            &ldquo;{plan.analysis}&rdquo;
          </p>
        </div>

      </div>

      {/* Action Progress Bar */}
      <div className={`${theme.cardBg} border ${theme.cardBorder} p-4 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}>
        <div className="flex-1">
          <div className={`flex justify-between text-xs font-mono ${theme.textSecondary} mb-1.5`}>
            <span>Plan Progress: {progressPercent}% done</span>
            <span>{completedCount} / {totalStepsCount} micro-steps completed</span>
          </div>
          <div className={`w-full ${theme.inputBg} rounded-full h-2 overflow-hidden border ${theme.cardBorder}`}>
            <div 
              className="bg-indigo-500 h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className={`text-left sm:text-right border-t sm:border-t-0 sm:border-l ${themeMode === "light" ? "border-slate-200" : "border-slate-800/60"} pt-3 sm:pt-0 sm:pl-6 min-w-[150px]`}>
          <span className={`text-xs font-mono ${theme.textSecondary} block`}>Workload Remaining:</span>
          <span className={`text-sm font-semibold ${theme.textPrimary}`}>{formatDuration(remainingMins)}</span>
        </div>
      </div>

      {/* Integration & Export Tools */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => exportToICS(plan)}
          className={`flex items-center space-x-2 px-4 py-2 ${theme.buttonPrimary} text-white font-medium text-xs rounded-xl shadow-md transition-all active:scale-98 cursor-pointer`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Export to Calendar (.ics)</span>
        </button>

        {gcalUser ? (
          <button
            onClick={handleGoogleCalendarSync}
            disabled={gcalSyncing}
            className={`flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-medium text-xs rounded-xl shadow-md transition-all active:scale-98 cursor-pointer`}
          >
            {gcalSyncStatus === "syncing" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{gcalSyncMessage}</span>
              </>
            ) : gcalSyncStatus === "success" ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{gcalSyncMessage}</span>
              </>
            ) : gcalSyncStatus === "error" ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 text-amber-200" />
                <span>{gcalSyncMessage}</span>
              </>
            ) : (
              <>
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Add to Google Calendar ({gcalUser.email?.split("@")[0] || "Connected"})</span>
              </>
            )}
          </button>
        ) : (
          <button
            onClick={onConnectGoogleCalendar}
            className={`flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl shadow-md transition-all active:scale-98 cursor-pointer`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Connect & Add to Google Calendar</span>
          </button>
        )}

        <button
          onClick={handleCopyMarkdown}
          className={`flex items-center space-x-2 px-4 py-2 ${theme.inputBg} hover:opacity-80 border ${theme.cardBorder} ${theme.textSecondary} font-medium text-xs rounded-xl transition cursor-pointer`}
        >
          {copiedMd ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Markdown Copied!</span>
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5" />
              <span>Copy Full Markdown Plan</span>
            </>
          )}
        </button>
      </div>

      {/* Crisis Cushion & Decompression Buffer */}
      <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm`}>
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl flex-shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h4 className={`text-sm font-bold ${theme.textPrimary}`}>Crisis Cushion & Decompression Buffer</h4>
            <p className={`text-xs ${theme.textSecondary}`}>Add a cognitive breathing room multiplier to pending micro-steps.</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 bg-slate-950/10 dark:bg-slate-950/20 p-1 rounded-xl border border-slate-800/20 w-full md:w-auto justify-between md:justify-end">
          <button
            onClick={() => onChangeBufferPercent(plan.id, 0)}
            className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-all cursor-pointer ${
              cushionPercent === 0 
                ? "bg-slate-700 text-white font-bold shadow-sm" 
                : `${theme.textSecondary} hover:text-slate-200`
            }`}
          >
            0% (Strict)
          </button>
          <button
            onClick={() => onChangeBufferPercent(plan.id, 15)}
            className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-all cursor-pointer ${
              cushionPercent === 15 
                ? "bg-indigo-600 text-white font-bold shadow-sm animate-pulse" 
                : `${theme.textSecondary} hover:text-indigo-400`
            }`}
            title="Adds 15% padding to step durations for steady pacing"
          >
            +15% Cushion
          </button>
          <button
            onClick={() => onChangeBufferPercent(plan.id, 30)}
            className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-all cursor-pointer ${
              cushionPercent === 30 
                ? "bg-amber-600 text-white font-bold shadow-sm" 
                : `${theme.textSecondary} hover:text-amber-400`
            }`}
            title="Adds 30% padding for high-stress emergency buffer"
          >
            +30% Panic Buffer
          </button>
        </div>
      </div>

      {/* Hands-Free Audio Reader Console */}
      <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4`}>
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="p-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl flex-shrink-0">
            <Volume2 className={`h-5 w-5 ${isSpeaking && !isPaused ? "animate-pulse" : ""}`} />
          </div>
          <div>
            <h4 className={`text-sm font-bold ${theme.textPrimary}`}>Hands-Free Audio Companion</h4>
            <p className={`text-xs ${theme.textSecondary}`}>Review your execution roadmap out loud while you work.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto justify-start sm:justify-end">
          {/* Voice Select */}
          {voices.length > 0 && (
            <div className="flex flex-col">
              <span className={`text-[9px] font-mono ${theme.textSecondary} uppercase tracking-wider mb-0.5`}>Voice Companion</span>
              <select
                value={selectedVoiceName}
                onChange={(e) => {
                  setSelectedVoiceName(e.target.value);
                  if (isSpeaking) stopSpeech();
                }}
                className={`${theme.inputBg} border ${theme.inputBorder} text-xs rounded-lg px-2.5 py-1 ${theme.textSecondary} outline-none max-w-[140px] focus:border-indigo-500 cursor-pointer`}
              >
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name.replace("Microsoft", "").replace("Google", "").replace("Desktop", "").trim()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Speed Select */}
          <div className="flex flex-col">
            <span className={`text-[9px] font-mono ${theme.textSecondary} uppercase tracking-wider mb-0.5`}>Speed</span>
            <div className={`flex ${theme.inputBg} rounded-lg p-0.5 border ${theme.inputBorder}`}>
              {[1, 1.25, 1.5].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setRate(s);
                    if (isSpeaking) {
                      stopSpeech();
                    }
                  }}
                  className={`px-1.5 py-0.5 text-[10px] font-mono rounded cursor-pointer ${
                    rate === s ? "bg-amber-500 text-slate-950 font-bold" : `${theme.textSecondary} hover:text-white`
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center space-x-2 self-end">
            {!isSpeaking ? (
              <button
                onClick={speakAllSteps}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Listen Hands-Free</span>
              </button>
            ) : (
              <div className="flex items-center space-x-2">
                {isPaused ? (
                  <button
                    onClick={resumeSpeech}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Resume</span>
                  </button>
                ) : (
                  <button
                    onClick={pauseSpeech}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-850 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-lg transition"
                  >
                    <Pause className="h-3 w-3 fill-current" />
                    <span>Pause</span>
                  </button>
                )}
                <button
                  onClick={stopSpeech}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600 border border-rose-500/30 text-rose-400 hover:text-white font-bold text-xs rounded-lg transition"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>Stop</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Micro-Steps Timeline Feed */}
      <div className="space-y-4">
        <div className={`flex items-center justify-between pb-1 border-b ${theme.headerBorder}`}>
          <span className={`text-xs font-mono tracking-widest ${theme.textSecondary} uppercase`}>Microscopic Action Timeline</span>
          <span className="text-[10px] font-mono text-indigo-400 dark:text-indigo-300 flex items-center space-x-1">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
            <span>Drag & drop pending steps to reorder</span>
          </span>
        </div>

        <div className={`relative border-l ${theme.cardBorder} ml-4 pl-6 space-y-6 pt-2`}>
          {plan.execution_plan.map((step, index) => {
            const isCompleted = plan.completedSteps.includes(step.step_number);
            const isExpanded = expandedSteps.includes(step.step_number);
            const isBeingSpoken = spokenStep === step.step_number;

            return (
              <div key={step.step_number} className="relative group">
                
                {/* Timeline Dot/Checkbox node */}
                <button
                  onClick={() => onToggleStep(step.step_number)}
                  className={`absolute -left-[37px] top-0.5 w-6 h-6 rounded-full flex items-center justify-center border transition z-10 cursor-pointer ${
                    isBeingSpoken
                      ? "bg-amber-500/20 border-amber-500 text-amber-400 ring-4 ring-amber-500/10"
                      : isCompleted 
                        ? "bg-emerald-600/10 border-emerald-500 text-emerald-400" 
                        : `${theme.inputBg} border-${themeMode === "light" ? "slate-200" : "slate-800"} hover:border-indigo-500 text-slate-500 hover:text-indigo-400`
                  }`}
                >
                  {isBeingSpoken ? (
                    <Volume2 className="h-3 w-3 animate-bounce" />
                  ) : isCompleted ? (
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  ) : (
                    <span className="text-[10px] font-mono font-bold">{step.step_number}</span>
                  )}
                </button>

                {/* Step Card */}
                <div 
                  draggable={!isCompleted}
                  onDragStart={(e) => handleDragStart(e, step.step_number)}
                  onDragOver={(e) => handleDragOver(e, step.step_number)}
                  onDragLeave={handleDragLeave}
                  onDragEnd={handleDragEnd}
                  onDrop={(e) => handleDrop(e, step.step_number)}
                  className={`${theme.inputBg} border p-5 rounded-2xl transition-all duration-300 ${
                    isBeingSpoken
                      ? "border-amber-500 bg-amber-500/[0.02] shadow-[0_0_20px_rgba(245,158,11,0.06)]"
                      : isCompleted 
                        ? "border-emerald-500/10 bg-emerald-500/[0.01] opacity-70" 
                        : isExpanded
                          ? `border-${themeMode === "light" ? "slate-300" : "slate-800"} shadow-[0_0_20px_rgba(99,102,241,0.02)]`
                          : `border-${themeMode === "light" ? "slate-100" : "slate-900"} hover:border-slate-400`
                  } ${
                    draggedStepNumber === step.step_number 
                      ? "opacity-40 border-dashed border-indigo-500" 
                      : dragOverStepNumber === step.step_number 
                        ? "border-indigo-500 bg-indigo-500/[0.03] scale-[1.01]" 
                        : ""
                  } ${!isCompleted ? "cursor-grab active:cursor-grabbing" : ""}`}
                >
                  
                  {/* Step Header */}
                  <div className="flex items-start justify-between gap-4">
                    {!isCompleted && (
                      <div 
                        className={`p-1 -ml-1 ${theme.textSecondary} opacity-40 group-hover:opacity-100 transition cursor-grab active:cursor-grabbing flex-shrink-0`}
                        title="Drag to reorder pending steps"
                      >
                        <GripVertical className="h-4 w-4" />
                      </div>
                    )}
                    <div className="flex-1" onClick={() => toggleExpand(step.step_number)}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className={`text-xs font-mono ${theme.textSecondary}`}>{step.suggested_time_block}</span>
                        <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/5 border border-indigo-500/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                          {cushionPercent > 0 ? Math.round(step.duration_minutes * (1 + cushionPercent / 100)) : step.duration_minutes}m
                          {cushionPercent > 0 && <span className="text-[10px] text-emerald-500 font-normal">({cushionPercent}% cushion active)</span>}
                        </span>
                        {isBeingSpoken && (
                          <span className="text-[10px] font-mono font-bold bg-amber-500/15 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full flex items-center space-x-1 animate-pulse">
                            <Volume2 className="h-3 w-3" />
                            <span>READING</span>
                          </span>
                        )}
                      </div>
                      <h3 className={`text-base font-bold ${theme.textPrimary} mt-1 cursor-pointer hover:text-indigo-400 transition ${isCompleted ? "line-through text-slate-500 opacity-65" : ""}`}>
                        {step.action_title}
                      </h3>
                    </div>

                    {/* Step Controls */}
                    <div className="flex items-center space-x-2 self-start pt-1">
                      <button
                        onClick={() => onLaunchFocus(index)}
                        className={`flex items-center space-x-1 px-3 py-1.5 ${theme.inputBg} hover:opacity-80 border ${theme.cardBorder} hover:border-indigo-500/50 text-indigo-400 font-semibold text-xs rounded-lg transition cursor-pointer`}
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Sprint</span>
                      </button>

                      <button
                        onClick={() => toggleExpand(step.step_number)}
                        className={`p-1.5 ${theme.textSecondary} hover:text-slate-300 transition cursor-pointer`}
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Proactive Asset Section */}
                  {isExpanded && (
                    <div className={`mt-4 pt-4 border-t ${theme.headerBorder} animate-fade-in`}>
                      <div className={`${theme.inputBg} border ${theme.cardBorder} rounded-xl p-4 relative`}>
                        <div className={`flex items-center justify-between mb-2 pb-2 border-b ${theme.cardBorder}`}>
                          <span className={`text-[10px] font-mono tracking-wider uppercase ${theme.textSecondary}`}>Proactive Asset</span>
                          <button
                            onClick={() => handleCopyStepAsset(step)}
                            className={`flex items-center space-x-1 px-2 py-1 text-[10px] font-mono ${theme.inputBg} border ${theme.cardBorder} ${theme.textSecondary} hover:text-white rounded hover:opacity-80 transition cursor-pointer`}
                          >
                            {copiedStep === step.step_number ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy Starter Draft</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className={`text-xs ${theme.textPrimary} font-sans leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto pr-2 scrollbar-thin`}>
                          {step.proactive_asset}
                        </pre>
                      </div>

                      {/* Integrated Persistent Scratchpad */}
                      <StepScratchpad planId={plan.id} stepNumber={step.step_number} theme={theme} />
                    </div>
                  )}

                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* Calendar recommendation card */}
      <div className={`${theme.cardBg} border ${theme.cardBorder} p-5 rounded-2xl flex items-start space-x-4`}>
        <div className="p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400 self-start">
          <Calendar className="h-5 w-5" />
        </div>
        <div>
          <h4 className={`text-sm font-bold ${theme.textPrimary}`}>Calendar Integration Strategy</h4>
          <p className={`${theme.textSecondary} text-sm mt-1 leading-relaxed`}>
            {plan.calendar_recommendation}
          </p>
        </div>
      </div>

    </div>
  );
}
