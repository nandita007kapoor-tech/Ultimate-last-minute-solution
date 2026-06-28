import React, { useState, useEffect, useRef } from "react";
import { MicroStep, SavedPlan, FocusModeSound } from "../types";
import { playAmbientSound, stopAmbientSound, setAmbientVolume } from "./AmbientNoise";
import { ThemeColors } from "../theme";
import { 
  X, Play, Pause, RotateCcw, CheckCircle, Volume2, VolumeX, 
  ChevronRight, ChevronLeft, Copy, Check, Sparkles, BookOpen, FileText,
  Plus, Trash2, ListTodo, FlameKindling
} from "lucide-react";

interface FocusModeProps {
  plan: SavedPlan;
  initialStepIndex: number;
  onClose: () => void;
  onCompleteStep: (stepNumber: number) => void;
  completedSteps: number[];
  theme: ThemeColors;
  themeMode: "light" | "dark";
}

export default function FocusMode({ 
  plan, 
  initialStepIndex, 
  onClose, 
  onCompleteStep,
  completedSteps,
  theme,
  themeMode
}: FocusModeProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(initialStepIndex);
  const currentStep = plan.execution_plan[currentStepIndex];
  
  // Audio state
  const [soundType, setSoundType] = useState<FocusModeSound>("none");
  const [volume, setVolume] = useState(40); // default 40%
  const [copied, setCopied] = useState(false);
  const [editableAsset, setEditableAsset] = useState("");
  
  // Workspace tabs and notes state
  const [activeRightTab, setActiveRightTab] = useState<"proactive" | "notes" | "thoughts" | "breakdown">("proactive");
  const [stepNotes, setStepNotes] = useState("");

  // Intrusive Thoughts Distraction Log state
  const [distractionInput, setDistractionInput] = useState("");
  const [distractions, setDistractions] = useState<string[]>(() => {
    const saved = localStorage.getItem(`lifesaver_distractions_${plan.id}`);
    return saved ? JSON.parse(saved) : [];
  });

  // Micro-Slicing Sub-Steps Checklist state
  const [customSubStepText, setCustomSubStepText] = useState("");
  const [subSteps, setSubSteps] = useState<{ id: string; text: string; completed: boolean }[]>([]);

  // Timer states
  const bufferPercent = plan.timeBufferPercent || 0;
  const [isTwoMinCommit, setIsTwoMinCommit] = useState(false);

  const getStepDuration = (step: any) => {
    if (!step) return 0;
    if (isTwoMinCommit) return 2; // Override to 2 minutes
    return bufferPercent > 0 
      ? Math.round(step.duration_minutes * (1 + bufferPercent / 100))
      : step.duration_minutes;
  };

  const [timeLeft, setTimeLeft] = useState(currentStep ? getStepDuration(currentStep) * 60 : 0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync sub-steps checklist for the current step on step index change
  useEffect(() => {
    if (currentStep) {
      const storageKey = `lifesaver_substeps_${plan.id}_${currentStep.step_number}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setSubSteps(JSON.parse(saved));
      } else {
        // Auto-generate 3 friendly micro-slices to dissolve task paralysis
        const autoSlices = [
          { id: "1", text: "Setup workspace & close unrelated tabs (1 min)", completed: false },
          { id: "2", text: `Draft raw rough draft of: ${currentStep.action_title.split(' ')[0]}...`, completed: false },
          { id: "3", text: "Conduct a 1-minute read-over & submit", completed: false }
        ];
        setSubSteps(autoSlices);
        localStorage.setItem(storageKey, JSON.stringify(autoSlices));
      }
    }
  }, [currentStepIndex, plan.id]);

  // Sync editable asset and persistent notes when step changes
  useEffect(() => {
    if (currentStep) {
      setEditableAsset(currentStep.proactive_asset);
      setTimeLeft(getStepDuration(currentStep) * 60);
      setIsTimerRunning(false);
      
      const savedNotes = localStorage.getItem(`lifesaver_notes_${plan.id}_${currentStep.step_number}`);
      setStepNotes(savedNotes || "");
    }
  }, [currentStepIndex, plan.id, bufferPercent, isTwoMinCommit]);

  // Save distractions to storage when they change
  const handleAddDistraction = () => {
    if (!distractionInput.trim()) return;
    const updated = [...distractions, distractionInput.trim()];
    setDistractions(updated);
    localStorage.setItem(`lifesaver_distractions_${plan.id}`, JSON.stringify(updated));
    setDistractionInput("");
  };

  const handleClearDistractions = () => {
    setDistractions([]);
    localStorage.removeItem(`lifesaver_distractions_${plan.id}`);
  };

  // Handle volume changes
  useEffect(() => {
    // Map 0-100% to a comfortable, non-destructive gain range (0 to 0.20)
    const volValue = (volume / 100) * 0.20;
    setAmbientVolume(volValue);
  }, [volume]);

  // Handle ambient sound changes
  useEffect(() => {
    if (soundType === "none") {
      stopAmbientSound();
    } else {
      playAmbientSound(soundType);
    }
    return () => {
      stopAmbientSound();
    };
  }, [soundType]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Timer logic
  useEffect(() => {
    if (isTimerRunning && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            if (timerRef.current) clearInterval(timerRef.current);
            // Alert sound or simple audio beep
            playBeep();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.warn("Could not play alarm sound:", e);
    }
  };

  const formatTimer = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleCopyAsset = () => {
    navigator.clipboard.writeText(editableAsset);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const stepDuration = getStepDuration(currentStep);

  const progressPercentage = currentStep 
    ? ((stepDuration * 60 - timeLeft) / (stepDuration * 60)) * 100 
    : 0;

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const handleNextStep = () => {
    if (currentStepIndex < plan.execution_plan.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };

  const handleCompleteCurrentStep = () => {
    onCompleteStep(currentStep.step_number);
    playBeep();
    if (currentStepIndex < plan.execution_plan.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    } else {
      // Finished all steps!
      setIsTimerRunning(false);
    }
  };

  const isStepCompleted = completedSteps.includes(currentStep?.step_number);

  if (!currentStep) return null;

  return (
    <div className={`fixed inset-0 ${themeMode === "light" ? "bg-amber-50/70" : "bg-slate-950"} z-50 overflow-y-auto flex flex-col font-sans ${theme.textPrimary}`}>
      {/* Immersive Top Bar */}
      <header className={`flex items-center justify-between px-6 py-4 border-b ${theme.headerBorder} ${themeMode === "light" ? "bg-white/80" : "bg-slate-950/80"} backdrop-blur sticky top-0 z-10`}>
        <div className="flex items-center space-x-3">
          <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          <span className={`text-xs font-mono tracking-widest ${theme.textSecondary} uppercase`}>Immersive Focus Cockpit</span>
          <span className={`${themeMode === "light" ? "text-slate-300" : "text-slate-700"}`}>/</span>
          <span className="text-sm font-semibold truncate max-w-xs">{plan.title}</span>
        </div>

        {/* Ambient Sound Controls */}
        <div className="flex items-center space-x-2">
          <Volume2 className={`h-4 w-4 ${theme.textSecondary}`} />
          <div className={`${theme.inputBg} rounded-md p-1 border ${theme.cardBorder} flex`}>
            <button
              onClick={() => setSoundType("none")}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition cursor-pointer ${
                soundType === "none" ? "bg-rose-600 text-white" : `${theme.textSecondary} hover:text-indigo-400`
              }`}
            >
              Mute
            </button>
            <button
              onClick={() => setSoundType("beats")}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition cursor-pointer ${
                soundType === "beats" ? "bg-indigo-600 text-white animate-pulse" : `${theme.textSecondary} hover:text-indigo-400`
              }`}
              title="8Hz Alpha waves for mental flow and concentration"
            >
              Alpha Beats
            </button>
            <button
              onClick={() => setSoundType("drone")}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition cursor-pointer ${
                soundType === "drone" ? "bg-amber-600 text-white" : `${theme.textSecondary} hover:text-indigo-400`
              }`}
              title="Deep space cosmic background drone to reduce distraction"
            >
              Space Drone
            </button>
            <button
              onClick={() => setSoundType("static")}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition cursor-pointer ${
                soundType === "static" ? "bg-slate-700 text-white" : `${theme.textSecondary} hover:text-indigo-400`
              }`}
              title="Warm Brownian dynamic noise (simulated rain)"
            >
              Brownian Rain
            </button>
          </div>

          {soundType !== "none" && (
            <div className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-slate-900/30 border border-slate-800/30 rounded-lg animate-fade-in">
              <span className="text-[10px] font-mono text-slate-400">Vol:</span>
              <input 
                type="range"
                min="5"
                max="100"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-16 md:w-20 h-1 rounded-lg appearance-none cursor-pointer bg-slate-800 accent-indigo-500"
                title="Adjust background ambient volume"
              />
              <span className="text-[10px] font-mono text-slate-400 w-6 text-right">{volume}%</span>
            </div>
          )}

          <button 
            onClick={onClose}
            className={`p-1.5 ml-4 rounded-full ${theme.inputBg} border ${theme.cardBorder} hover:opacity-85 transition cursor-pointer`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Cockpit Workspace */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-5 gap-8 items-stretch">
        
        {/* Left Side: Timer & Action Controls (3 cols) */}
        <div className="md:col-span-3 flex flex-col justify-between space-y-8">
          
          {/* Step Metadata Card */}
          <div className={`${theme.cardBg} border ${theme.cardBorder} p-6 rounded-2xl relative overflow-hidden backdrop-blur shadow-sm`}>
            <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-500" />
            <div className="flex items-center space-x-2 text-indigo-500 dark:text-indigo-400 text-xs font-mono uppercase tracking-widest mb-2">
              <Sparkles className="h-3 w-3 animate-spin" />
              <span>Active Sprint • Step {currentStep.step_number} of {plan.execution_plan.length}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">{currentStep.action_title}</h1>
            <p className={`${theme.textSecondary} text-sm`}>
              Estimated duration: <strong className={theme.textPrimary}>{stepDuration} minutes</strong>
              {bufferPercent > 0 && !isTwoMinCommit && <span className="text-xs text-emerald-400 font-mono ml-2">(includes {bufferPercent}% time cushion)</span>}
              {isTwoMinCommit && <span className="text-xs text-amber-400 font-mono ml-2">(2-minute commitment override active)</span>}.
            </p>

            {/* Two-Minute Soft Commitment Rule Toggle */}
            <div className={`mt-3.5 flex items-center justify-between p-2.5 rounded-xl border border-dashed ${isTwoMinCommit ? 'border-amber-500/40 bg-amber-500/[0.02]' : 'border-slate-800/20 bg-slate-950/5'} transition-all`}>
              <div className="flex items-center space-x-2.5">
                <div className={`p-1.5 rounded-lg ${isTwoMinCommit ? 'bg-amber-500/10' : 'bg-slate-800/40'}`}>
                  <FlameKindling className={`h-4 w-4 ${isTwoMinCommit ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`} />
                </div>
                <div>
                  <span className={`text-[11px] font-bold font-sans block ${isTwoMinCommit ? 'text-amber-400' : 'text-slate-200'}`}>The 2-Minute Soft-Commitment Rule</span>
                  <span className="text-[9px] font-mono text-slate-400 block max-w-[280px] md:max-w-[340px] leading-tight">Can't get started? Promise just 120s of micro-focus to break friction.</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTwoMinCommit(!isTwoMinCommit)}
                className={`px-3 py-1 text-[10px] font-mono font-bold rounded-lg transition-all cursor-pointer flex-shrink-0 ${
                  isTwoMinCommit 
                    ? "bg-amber-500 text-slate-950 shadow-sm font-semibold" 
                    : `${theme.inputBg} border ${theme.cardBorder} ${theme.textSecondary} hover:border-slate-500`
                }`}
              >
                {isTwoMinCommit ? "ON • 2m" : "OFF"}
              </button>
            </div>
          </div>

          {/* Glowing Immersive Timer Circle */}
          <div className="flex flex-col items-center justify-center py-6">
            <div className={`relative w-64 h-64 md:w-72 md:h-72 rounded-full flex items-center justify-center border ${theme.cardBorder} ${theme.cardBg} shadow-2xl`}>
              {/* Radial Progress Border SVG */}
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle
                  cx="50%"
                  cy="50%"
                  r="46%"
                  stroke={themeMode === "light" ? "#f3f4f6" : "#1e293b"}
                  strokeWidth="4"
                  fill="transparent"
                />
                <circle
                  cx="50%"
                  cy="50%"
                  r="46%"
                  stroke={isStepCompleted ? "#10b981" : "#6366f1"}
                  strokeWidth="5"
                  fill="transparent"
                  strokeDasharray="290"
                  strokeDashoffset={290 - (290 * progressPercentage) / 100}
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>

              {/* Digital Countdown Display */}
              <div className="text-center z-10">
                <span className="text-5xl md:text-6xl font-mono font-bold tracking-tighter block">
                  {formatTimer(timeLeft)}
                </span>
                <span className={`text-xs font-mono tracking-widest uppercase mt-2 inline-block px-2 py-0.5 rounded ${
                  isTimerRunning ? "bg-emerald-500/10 text-emerald-500 animate-pulse" : `${theme.inputBg} ${theme.textSecondary}`
                }`}>
                  {isTimerRunning ? "Sprinting" : "Paused"}
                </span>
              </div>
            </div>

            {/* Timer Controller Controls */}
            <div className="flex items-center space-x-4 mt-8">
              <button
                onClick={() => setTimeLeft(stepDuration * 60)}
                className={`p-3 ${theme.inputBg} hover:opacity-85 border ${theme.cardBorder} ${theme.textSecondary} rounded-full transition cursor-pointer`}
                title="Reset step timer"
              >
                <RotateCcw className="h-5 w-5" />
              </button>

              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className={`flex items-center space-x-2 px-8 py-4 rounded-full font-semibold transition shadow-lg cursor-pointer ${
                  isTimerRunning 
                    ? `${themeMode === "light" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-950"}` 
                    : "bg-indigo-600 hover:bg-indigo-500 text-white hover:shadow-indigo-500/10"
                }`}
              >
                {isTimerRunning ? (
                  <>
                    <Pause className="h-5 w-5 fill-current" />
                    <span>Pause Sprint</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    <span>Start Sprint</span>
                  </>
                )}
              </button>

              <button
                onClick={handleCompleteCurrentStep}
                disabled={isStepCompleted}
                className={`p-3 rounded-full border transition cursor-pointer ${
                  isStepCompleted 
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500 cursor-not-allowed" 
                    : "bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white hover:shadow-emerald-500/10"
                }`}
                title="Mark this micro-task complete!"
              >
                <CheckCircle className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Stepper Footer Controls */}
          <div className={`flex items-center justify-between border-t ${theme.headerBorder} pt-6`}>
            <button
              onClick={handlePrevStep}
              disabled={currentStepIndex === 0}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs ${theme.textSecondary} hover:text-indigo-500 disabled:opacity-30 transition cursor-pointer`}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Prev Step</span>
            </button>

            <span className={`text-xs font-mono ${theme.textSecondary}`}>
              {currentStepIndex + 1} / {plan.execution_plan.length}
            </span>

            <button
              onClick={handleNextStep}
              disabled={currentStepIndex === plan.execution_plan.length - 1}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs ${theme.textSecondary} hover:text-indigo-500 disabled:opacity-30 transition cursor-pointer`}
            >
              <span>Next Step</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

        </div>

        {/* Right Side: Tabbed Workspace - Proactive Asset & Step Notes (2 cols) */}
        <div className="md:col-span-2 flex flex-col space-y-4">
          <div className={`${theme.cardBg} border ${theme.cardBorder} flex-1 flex flex-col rounded-2xl overflow-hidden backdrop-blur shadow-sm`}>
            
            {/* Tab Header */}
            <div className="grid grid-cols-4 border-b border-slate-800/10 dark:border-slate-800/40 bg-slate-950/5 p-1 gap-1">
              <button
                onClick={() => setActiveRightTab("proactive")}
                className={`flex flex-col items-center justify-center py-2 px-1 text-[10px] md:text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activeRightTab === "proactive"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : `${theme.textSecondary} hover:text-slate-200 hover:bg-slate-900/10`
                }`}
                title="Starter Draft templates to jumpstart work"
              >
                <BookOpen className="h-3.5 w-3.5 mb-0.5" />
                <span className="truncate">Starter Draft</span>
              </button>

              <button
                onClick={() => setActiveRightTab("breakdown")}
                className={`flex flex-col items-center justify-center py-2 px-1 text-[10px] md:text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activeRightTab === "breakdown"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : `${theme.textSecondary} hover:text-slate-200 hover:bg-slate-900/10`
                }`}
                title="Shatter the task into sub-step checklist"
              >
                <ListTodo className="h-3.5 w-3.5 mb-0.5" />
                <span className="truncate">Shatter Step</span>
              </button>

              <button
                onClick={() => setActiveRightTab("notes")}
                className={`flex flex-col items-center justify-center py-2 px-1 text-[10px] md:text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activeRightTab === "notes"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : `${theme.textSecondary} hover:text-slate-200 hover:bg-slate-900/10`
                }`}
                title="Scribble notes, logs, or drafts"
              >
                <FileText className="h-3.5 w-3.5 mb-0.5" />
                <span className="truncate">Notes</span>
              </button>

              <button
                onClick={() => setActiveRightTab("thoughts")}
                className={`flex flex-col items-center justify-center py-2 px-1 text-[10px] md:text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activeRightTab === "thoughts"
                    ? "bg-amber-600 text-slate-950 shadow-sm"
                    : `${theme.textSecondary} hover:text-slate-200 hover:bg-slate-900/10`
                }`}
                title="Intrusive thoughts later tray"
              >
                <Plus className="h-3.5 w-3.5 mb-0.5" />
                <span className="truncate">Later Tray</span>
              </button>
            </div>

            {/* TAB CONTENT: PROACTIVE STARTER */}
            {activeRightTab === "proactive" && (
              <div className="flex-1 flex flex-col p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-mono tracking-wider uppercase ${theme.textSecondary}`}>Pre-Drafted Blueprint Asset</span>
                  <button
                    onClick={handleCopyAsset}
                    className={`flex items-center space-x-1 px-2.5 py-1 text-2xs font-mono ${theme.inputBg} hover:opacity-85 border ${theme.cardBorder} ${theme.textSecondary} rounded transition cursor-pointer`}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Draft</span>
                      </>
                    )}
                  </button>
                </div>
                <p className={`text-xs ${theme.textSecondary} mb-3 leading-relaxed`}>
                  Use this pre-configured template to bypass activation energy. Tailor the placeholders and copy:
                </p>
                <textarea
                  value={editableAsset}
                  onChange={(e) => setEditableAsset(e.target.value)}
                  className={`flex-1 w-full ${theme.inputBg} text-sm font-sans leading-relaxed ${theme.textPrimary} border ${theme.inputBorder} hover:border-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl p-4 resize-none outline-none transition`}
                  placeholder="Starter template..."
                />
              </div>
            )}

            {/* TAB CONTENT: MICRO-SLICING CHECKLIST */}
            {activeRightTab === "breakdown" && (
              <div className="flex-1 flex flex-col p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-mono tracking-wider uppercase ${theme.textSecondary}`}>Micro-Slicing Checklist</span>
                  <span className="text-[10px] font-mono text-emerald-500">Break tasks into atomic sub-steps</span>
                </div>
                <p className={`text-xs ${theme.textSecondary} mb-3 leading-relaxed`}>
                  Task initiation friction is highest when a step feels too vague. Complete these atomic sub-actions to shatter resistance:
                </p>

                {/* Sub-steps render list */}
                <div className="space-y-2 flex-1 overflow-y-auto max-h-[220px] mb-4 pr-1">
                  {subSteps.map((sub) => (
                    <div 
                      key={sub.id} 
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                        sub.completed 
                          ? "bg-emerald-500/5 border-emerald-500/20 text-slate-400 line-through" 
                          : `${theme.inputBg} border-slate-800/10 dark:border-slate-800/40 text-slate-200`
                      }`}
                    >
                      <label className="flex items-center space-x-2.5 cursor-pointer flex-1 select-none">
                        <input 
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => {
                            const updated = subSteps.map(s => s.id === sub.id ? { ...s, completed: !s.completed } : s);
                            setSubSteps(updated);
                            localStorage.setItem(`lifesaver_substeps_${plan.id}_${currentStep.step_number}`, JSON.stringify(updated));
                          }}
                          className="rounded text-indigo-600 focus:ring-indigo-500 bg-slate-800 border-slate-700 h-4.5 w-4.5"
                        />
                        <span className="text-xs">{sub.text}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = subSteps.filter(s => s.id !== sub.id);
                          setSubSteps(updated);
                          localStorage.setItem(`lifesaver_substeps_${plan.id}_${currentStep.step_number}`, JSON.stringify(updated));
                        }}
                        className="p-1 hover:text-rose-400 transition text-slate-500 cursor-pointer"
                        title="Delete sub-step"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  {subSteps.length === 0 && (
                    <div className="text-center py-6 text-xs text-slate-500 font-mono">
                      No sub-steps added. Create your first micro-slice below!
                    </div>
                  )}
                </div>

                {/* Add Custom Sub-step Form */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customSubStepText.trim()) return;
                    const newSub = {
                      id: Date.now().toString(),
                      text: customSubStepText.trim(),
                      completed: false
                    };
                    const updated = [...subSteps, newSub];
                    setSubSteps(updated);
                    localStorage.setItem(`lifesaver_substeps_${plan.id}_${currentStep.step_number}`, JSON.stringify(updated));
                    setCustomSubStepText("");
                  }}
                  className="flex space-x-2"
                >
                  <input 
                    type="text"
                    value={customSubStepText}
                    onChange={(e) => setCustomSubStepText(e.target.value)}
                    placeholder="Add custom micro-slice..."
                    className={`flex-1 ${theme.inputBg} border ${theme.inputBorder} rounded-xl px-3 py-2 text-xs ${theme.textPrimary} outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500`}
                  />
                  <button
                    type="submit"
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl flex items-center justify-center transition cursor-pointer"
                    title="Add sub-step"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}

            {/* TAB CONTENT: AUTO-SAVING NOTES */}
            {activeRightTab === "notes" && (
              <div className="flex-1 flex flex-col p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-mono tracking-wider uppercase ${theme.textSecondary}`}>Self-Guided Scratchpad</span>
                  <span className="text-[10px] font-mono text-emerald-500 flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Auto-saves</span>
                  </span>
                </div>
                <p className={`text-xs ${theme.textSecondary} mb-3 leading-relaxed`}>
                  Write down active links, sub-tasks, observations, or draft code blocks specifically for this step:
                </p>
                <textarea
                  value={stepNotes}
                  onChange={(e) => {
                    const text = e.target.value;
                    setStepNotes(text);
                    localStorage.setItem(`lifesaver_notes_${plan.id}_${currentStep.step_number}`, text);
                  }}
                  className={`flex-1 w-full ${theme.inputBg} text-sm font-sans leading-relaxed ${theme.textPrimary} border ${theme.inputBorder} hover:border-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl p-4 resize-none outline-none transition font-mono`}
                  placeholder="Type anything here... notes are safely kept on your browser!"
                />
              </div>
            )}

            {/* TAB CONTENT: INTRUSIVE THOUGHTS LATER TRAY */}
            {activeRightTab === "thoughts" && (
              <div className="flex-1 flex flex-col p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-mono tracking-wider uppercase ${theme.textSecondary}`}>Intrusive Thoughts "Later Tray"</span>
                  {distractions.length > 0 && (
                    <button
                      onClick={handleClearDistractions}
                      className="text-[10px] font-mono text-rose-400 hover:text-rose-300 transition cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                <p className={`text-xs ${theme.textSecondary} mb-3 leading-relaxed`}>
                  Random ideas, urges, or chores pop up and hijack your focus? Park them safely here to deal with after your focus block is complete:
                </p>

                {/* Parked Thoughts Scrollbox */}
                <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[220px] mb-4 pr-1">
                  {distractions.map((item, index) => (
                    <div 
                      key={index} 
                      className={`flex items-start space-x-2 p-2 rounded-lg bg-amber-500/[0.02] border border-amber-500/10 text-xs text-slate-300`}
                    >
                      <span className="text-amber-500 font-bold mt-0.5">•</span>
                      <span className="flex-1 font-mono break-all">{item}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = distractions.filter((_, idx) => idx !== index);
                          setDistractions(updated);
                          localStorage.setItem(`lifesaver_distractions_${plan.id}`, JSON.stringify(updated));
                        }}
                        className="text-slate-500 hover:text-rose-400 transition cursor-pointer"
                        title="Delete item"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {distractions.length === 0 && (
                    <div className="text-center py-8 text-xs text-slate-500 font-mono border border-dashed border-slate-800/10 dark:border-slate-800/40 rounded-xl">
                      🧠 Brain is quiet. No distracting thoughts parked yet.
                    </div>
                  )}
                </div>

                {/* Add Parked Thought Box */}
                <div className="flex space-x-2">
                  <input 
                    type="text"
                    value={distractionInput}
                    onChange={(e) => setDistractionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleAddDistraction();
                      }
                    }}
                    placeholder="e.g., 'Check wash' or 'Search cat food'"
                    className={`flex-1 ${theme.inputBg} border ${theme.inputBorder} rounded-xl px-3 py-2 text-xs ${theme.textPrimary} outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500`}
                  />
                  <button
                    onClick={handleAddDistraction}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl flex items-center space-x-1 transition cursor-pointer"
                  >
                    <span>Park It</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>

      </main>
    </div>
  );
}
