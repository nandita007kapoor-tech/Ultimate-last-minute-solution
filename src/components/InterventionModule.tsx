import React, { useState, useEffect } from "react";
import { Zap, Copy, Check, Sparkles, AlertTriangle, Send, Loader2, RefreshCw, BookOpen, Flame, Heart, Smile, Wind, Brain, Info, Clock } from "lucide-react";
import { ThemeColors } from "../theme";

interface RoadblockPreset {
  id: string;
  label: string;
  description: string;
  context: string;
  assetTitle: string;
  assetContent: string;
}

interface InterventionModuleProps {
  theme: ThemeColors;
  themeMode: "light" | "dark";
  activePlanId?: string | null;
  onChangeBufferPercent?: (planId: string, percent: number) => void;
  activePlanBuffer?: number;
}

const ROADBLOCK_PRESETS: RoadblockPreset[] = [
  {
    id: "google-doc-skeleton",
    label: "Staring at Blank Google Doc",
    description: "Stuck starting a project submission document with Problem, Solution, and Key Features.",
    context: "Stuck staring at a blank screen, running out of time to draft a Google Doc containing: Problem Statement, Solution Overview, Key Features, and Technologies Used.",
    assetTitle: "Universal Project Proposal Skeleton (Fill-In-The-Blank)",
    assetContent: `# DOCUMENT TITLE: [Enter Your Project/Product Name Here]
# SUBTITLE: [A single punchy sentence describing what this project accomplishes]
# OWNER: [Your Name/Team] | DATE: [Current Date]

=========================================
SECTION 1: PROBLEM STATEMENT & GOAL
=========================================
[Pro Tip: Jot down 2-3 brief bullet points here first. Do not worry about perfect phrasing!]
- What is the urgent problem or pain point you are trying to solve?
  - *e.g., [State the core friction, e.g., Remote teams waste 5 hours a week searching for shared documents]*
- Who experiences this problem most acutely?
  - *e.g., [Target Audience, e.g., Project managers and engineers in growing tech startups]*
- What happens if this problem remains unsolved?
  - *e.g., [Implications, e.g., Project timelines slip, critical updates get lost, and team morale drops]*

=========================================
SECTION 2: PROPOSED SOLUTION
=========================================
[Pro Tip: Write a simple explanation as if describing it to a friend in 1 minute.]
- Core Concept: [Your Solution Name] is a [category, e.g., web app, internal tool, process] that solves the problem by [core mechanism/differentiator].
- Key Value Proposition: Unlike existing solutions, we focus on [unique speed, simplicity, or interface advantage].
- Primary Expected Outcomes:
  - 1. [Outcome 1, e.g., Reduces search time from 15 minutes to under 10 seconds]
  - 2. [Outcome 2, e.g., Centralizes reference links into one easily shareable, structured catalog]

=========================================
SECTION 3: KEY FEATURES & FUNCTIONALITY
=========================================
[Pro Tip: List ONLY the features required for a minimum viable product (MVP) to prevent over-engineering.]
- **Feature 1: [e.g., Smart Search Catalog]** - [Briefly describe what it does and why it is critical.]
- **Feature 2: [e.g., Automatic Link Tagging]** - [Briefly describe what it does and why it is critical.]
- **Feature 3: [e.g., One-Click Copy & Share]** - [Briefly describe what it does and why it is critical.]

=========================================
SECTION 4: SYSTEM DESIGN & TECHNOLOGY STACK
=========================================
[Pro Tip: Keep this short and focus on what is strictly needed to build the initial prototype.]
- **Frontend / Client UI**: [e.g., React, Tailwind CSS, TypeScript] for a fast, responsive user interface.
- **Backend / Server**: [e.g., Node.js, Express, Python] to handle data processing and business logic.
- **Database / Storage**: [e.g., PostgreSQL, Firebase Firestore, MongoDB] for reliable, secure persistence.
- **Core Integrations / APIs**: [e.g., OpenAI API, Google Calendar API] to power intelligent features.`
  },
  {
    id: "email-extension",
    label: "Requesting a Deadline Extension",
    description: "Need to write a high-stakes email to ask a boss or instructor for extra hours.",
    context: "Exhausted and behind on a critical deadline. Need to ask for an extension without sounding unprofessional or irresponsible.",
    assetTitle: "Professional Deadline Extension Request Template",
    assetContent: `Subject: Project Update & Requested Timeline Adjustment - [Project/Task Name]

Hi [Name],

I am writing to provide a brief status update on the [Project/Task Name] scheduled for submission by [Original Deadline]. 

To ensure the deliverable meets our professional standards and includes thorough validation, I am requesting a brief adjustment to the schedule. I am on track to deliver the completed, fully-vetted work by [Proposed New Time/Date, e.g., tomorrow at 10:00 AM].

Currently, the primary modules are developed, and this additional window will be dedicated strictly to [mention 1-2 key polish items, e.g., deep-testing the integrations and finalizing the summary documentation].

Please let me know if this short extension works on your end. I appreciate your guidance and understanding as we push this across the finish line.

Best regards,
[Your Name]
[Your Title]`
  },
  {
    id: "activation-friction",
    label: "severe Task Initiation Freeze",
    description: "Paralyzed by a complex project. Need a 5-minute kickstart protocol.",
    context: "Stuck in severe activation friction, feeling completely overwhelmed by a massive multi-part project.",
    assetTitle: "5-Minute Tactical Ignition Checklist",
    assetContent: `=========================================
THE 5-MINUTE TACTICAL IGNITION PROTOCOL
=========================================
To bypass cognitive inertia, you must make your starting step so small it is mathematically impossible to fail. Follow these 4 micro-tasks:

1. THE TOY STEP (Duration: 2 Minutes)
   - Open the primary file, terminal window, or document.
   - Write exactly ONE single sentence or a single line of draft code. Do not try to make it good. Just put characters on the screen.

2. THE ZERO-DISTRACTION LOCKDOWN (Duration: 1 Minute)
   - Minimize all browser tabs except the active document.
   - Put your phone screen-down across the room.
   - Start a 5-minute timer.

3. THE UGLY DRAFT RUN (Duration: 2 Minutes)
   - Set a goal to write the worst possible draft of the next sentence, paragraph, or feature. 
   - No editing, backspacing, or formatting. Speed is the only metric.

Congratulations. The screen is no longer blank. You have bypassed the initial activation threshold. Keep going.`
  }
];

export default function InterventionModule({ 
  theme, 
  themeMode,
  activePlanId,
  onChangeBufferPercent,
  activePlanBuffer = 0
}: InterventionModuleProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("google-doc-skeleton");
  const [customInput, setCustomInput] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Custom generated outcome states
  const [customTitle, setCustomTitle] = useState("");
  const [customAsset, setCustomAsset] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  const [copied, setCopied] = useState(false);

  // Stress Check-in and Adaptive Intervention states
  const [selectedStress, setSelectedStress] = useState<string | null>(null);
  const [breathingSecond, setBreathingSecond] = useState(0);
  const [brainDump, setBrainDump] = useState("");
  const [cushionAppliedMessage, setCushionAppliedMessage] = useState<string | null>(null);

  // Breathing guide timer loop
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (selectedStress === "panic") {
      interval = setInterval(() => {
        setBreathingSecond((prev) => (prev + 1) % 16);
      }, 1000);
    } else {
      setBreathingSecond(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [selectedStress]);

  const applyCushionFromCheckIn = (percent: number) => {
    if (!activePlanId || !onChangeBufferPercent) {
      setCushionAppliedMessage("⚠️ Open or Select a Saved Rescue Blueprint to apply this cushion!");
      setTimeout(() => setCushionAppliedMessage(null), 4000);
      return;
    }
    onChangeBufferPercent(activePlanId, percent);
    setCushionAppliedMessage(`🛡️ Applied +${percent}% Crisis Cushion buffer successfully! Open Dashboard to see updated timings.`);
    setTimeout(() => setCushionAppliedMessage(null), 5000);
  };

  // Active details to display
  const activePreset = ROADBLOCK_PRESETS.find(p => p.id === selectedPresetId);
  const displayTitle = customAsset ? customTitle : (activePreset?.assetTitle || "");
  const displayContent = customAsset ? customAsset : (activePreset?.assetContent || "");

  const handleCopy = () => {
    navigator.clipboard.writeText(displayContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCustomUnblock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;

    setLoading(true);
    setError(null);
    setCustomAsset("");

    try {
      const response = await fetch("/api/unblock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadblock: customInput })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate customized intervention.");
      }

      setCustomTitle(`Custom Solution: Unblocking "${customInput.slice(0, 30)}..."`);
      setCustomAsset(data.asset);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Model is busy. Please copy the pre-configured solution skeleton below to get started instantly!");
    } finally {
      setLoading(false);
    }
  };

  const resetCustom = () => {
    setCustomAsset("");
    setCustomTitle("");
    setCustomInput("");
    setError(null);
  };

  return (
    <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-5 backdrop-blur animate-fade-in ${theme.textPrimary}`}>
      
      {/* Title block */}
      <div className={`flex items-center space-x-2 text-rose-400 text-xs font-mono uppercase tracking-wider mb-4 pb-2 border-b ${theme.headerBorder}`}>
        <Flame className="h-4 w-4 animate-pulse text-rose-500" />
        <span>Proactive Intervention Module</span>
      </div>

      {/* Dynamic Cognitive Stress Check-In */}
      <div className="mb-6 p-4 rounded-xl border border-indigo-500/15 bg-indigo-500/[0.01] dark:bg-indigo-500/[0.02]">
        <div className="flex items-center space-x-1.5 text-xs font-mono uppercase tracking-wider text-indigo-400 mb-2.5">
          <Heart className="h-4 w-4 text-rose-500 animate-pulse" />
          <span>Interactive Cognitive State Check-In</span>
        </div>
        <p className={`text-xs ${theme.textSecondary} mb-4 leading-relaxed`}>
          Select your current mental workload/stress level. The system will adapt on-the-fly and offer tailored cognitive decompression:
        </p>

        {/* State Selection Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
          <button
            onClick={() => setSelectedStress(selectedStress === "panic" ? null : "panic")}
            className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center cursor-pointer ${
              selectedStress === "panic"
                ? "bg-rose-500/20 border-rose-500 text-rose-200 shadow-sm"
                : `${theme.inputBg} ${theme.cardBorder} hover:border-rose-500/40 text-slate-400 hover:text-rose-400`
            }`}
          >
            <span className="text-xl mb-1">🚨</span>
            <span className="text-xs font-bold font-mono">Panic / Frozen</span>
            <span className="text-[9px] opacity-60">Stress 9-10</span>
          </button>

          <button
            onClick={() => setSelectedStress(selectedStress === "overwhelmed" ? null : "overwhelmed")}
            className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center cursor-pointer ${
              selectedStress === "overwhelmed"
                ? "bg-amber-500/20 border-amber-500 text-amber-200 shadow-sm"
                : `${theme.inputBg} ${theme.cardBorder} hover:border-amber-500/40 text-slate-400 hover:text-amber-400`
            }`}
          >
            <span className="text-xl mb-1">🌀</span>
            <span className="text-xs font-bold font-mono">Overwhelmed</span>
            <span className="text-[9px] opacity-60">Stress 7-8</span>
          </button>

          <button
            onClick={() => setSelectedStress(selectedStress === "exhausted" ? null : "exhausted")}
            className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center cursor-pointer ${
              selectedStress === "exhausted"
                ? "bg-indigo-500/20 border-indigo-500 text-indigo-200 shadow-sm"
                : `${theme.inputBg} ${theme.cardBorder} hover:border-indigo-500/40 text-slate-400 hover:text-indigo-400`
            }`}
          >
            <span className="text-xl mb-1">🔋</span>
            <span className="text-xs font-bold font-mono">Exhausted</span>
            <span className="text-[9px] opacity-60">Stress 5-6</span>
          </button>

          <button
            onClick={() => setSelectedStress(selectedStress === "calm" ? null : "calm")}
            className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center cursor-pointer ${
              selectedStress === "calm"
                ? "bg-emerald-500/20 border-emerald-500 text-emerald-200 shadow-sm"
                : `${theme.inputBg} ${theme.cardBorder} hover:border-emerald-500/40 text-slate-400 hover:text-emerald-400`
            }`}
          >
            <span className="text-xl mb-1">🧘</span>
            <span className="text-xs font-bold font-mono">Calm & Focus</span>
            <span className="text-[9px] opacity-60">Stress 1-4</span>
          </button>
        </div>

        {/* Dynamic Cushion Status Message */}
        {cushionAppliedMessage && (
          <div className="mb-4 bg-emerald-950/20 border border-emerald-800 text-emerald-400 rounded-xl p-3 flex items-start space-x-2 text-xs animate-fade-in">
            <Check className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <div className="font-mono">{cushionAppliedMessage}</div>
          </div>
        )}

        {/* Adaptive Calming Panels */}
        {selectedStress === "panic" && (
          <div className="p-4 border border-rose-500/20 bg-rose-500/[0.01] rounded-xl animate-fade-in space-y-4 text-left">
            <div className="flex items-center space-x-2 text-rose-400">
              <Wind className="h-4 w-4 animate-spin text-rose-500" />
              <h5 className="text-xs font-bold uppercase tracking-wider font-mono">Active SOS Box-Breathing Decompression Guide</h5>
            </div>
            
            {/* Visual breathing circle */}
            <div className="flex flex-col items-center py-4">
              <div 
                className={`w-28 h-28 rounded-full border border-rose-500/30 bg-rose-500/5 flex flex-col items-center justify-center transition-all duration-1000 transform ${
                  breathingSecond < 4 ? "scale-125 bg-rose-500/15" : 
                  breathingSecond >= 4 && breathingSecond < 8 ? "scale-125" :
                  breathingSecond >= 8 && breathingSecond < 12 ? "scale-75 bg-rose-500/5" :
                  "scale-75"
                }`}
              >
                <span className="text-[10px] font-mono font-bold tracking-tight text-rose-300">
                  {breathingSecond < 4 ? "BREATHE IN" : 
                   breathingSecond >= 4 && breathingSecond < 8 ? "HOLD" :
                   breathingSecond >= 8 && breathingSecond < 12 ? "BREATHE OUT" :
                   "HOLD"}
                </span>
                <span className="text-lg font-mono font-bold text-white mt-1">
                  {(breathingSecond % 4) + 1}s
                </span>
              </div>
              <p className="text-[10px] font-mono text-slate-400 mt-4 text-center max-w-xs">
                {breathingSecond < 4 ? "💨 Draw in air deeply, filling your abdomen..." : 
                 breathingSecond >= 4 && breathingSecond < 8 ? "🧘 Keep the oxygen suspended in your lungs..." :
                 breathingSecond >= 8 && breathingSecond < 12 ? "🍃 Release slowly through pursed lips..." :
                 "🧘 Suspend empty before the next draw..."}
              </p>
            </div>

            <div className="border-t border-rose-500/10 pt-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-left">
                <span className="text-[10px] font-mono text-slate-400 block">PANIC STRESS ACTION PROTOCOL</span>
                <span className="text-xs text-rose-300">Inject immediate breathing buffer to active blueprint:</span>
              </div>
              <button
                type="button"
                onClick={() => applyCushionFromCheckIn(30)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 transition cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Inject +30% Panic Cushion</span>
              </button>
            </div>
          </div>
        )}

        {selectedStress === "overwhelmed" && (
          <div className="p-4 border border-amber-500/20 bg-amber-500/[0.01] rounded-xl animate-fade-in space-y-4 text-left">
            <div className="flex items-center space-x-2 text-amber-400">
              <Brain className="h-4 w-4 text-amber-500" />
              <h5 className="text-xs font-bold uppercase tracking-wider font-mono">Mental Brain-Dump & Purge Arena</h5>
            </div>
            
            <p className="text-[11px] text-slate-400 leading-relaxed">
              When thoughts tangle, write them down immediately. Purge tasks, friction, or dread words. This arena does not affect your active blueprint; it strictly declutters your prefrontal cortex:
            </p>

            <textarea
              value={brainDump}
              onChange={(e) => setBrainDump(e.target.value)}
              placeholder="Dump whatever is freezing your mind here..."
              rows={3}
              className={`w-full ${theme.inputBg} text-xs border ${theme.inputBorder} rounded-xl px-3.5 py-2.5 ${theme.textPrimary} placeholder-slate-700 outline-none resize-none transition font-sans`}
            />

            <div className="border-t border-amber-500/10 pt-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-left">
                <span className="text-[10px] font-mono text-slate-400 block">OVERWHELM DECOMPRESSION PROTOCOL</span>
                <span className="text-xs text-amber-300">Inject pacing cushion to active blueprint:</span>
              </div>
              <button
                type="button"
                onClick={() => applyCushionFromCheckIn(15)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 transition cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Inject +15% Cushion</span>
              </button>
            </div>
          </div>
        )}

        {selectedStress === "exhausted" && (
          <div className="p-4 border border-indigo-500/20 bg-indigo-500/[0.01] rounded-xl animate-fade-in space-y-3 text-left">
            <div className="flex items-center space-x-2 text-indigo-400 mb-1">
              <Info className="h-4 w-4 text-indigo-500" />
              <h5 className="text-xs font-bold uppercase tracking-wider font-mono">Fatigue & Pacing Protocol</h5>
            </div>
            <ul className="text-xs text-slate-300 space-y-2 list-disc pl-4 leading-relaxed font-sans">
              <li>
                <strong className="text-white">Hydration Reset:</strong> Drink a full glass of cold water right now. This increases cardiovascular efficiency.
              </li>
              <li>
                <strong className="text-white">Visual Decompression:</strong> Look away from all digital displays for exactly 20 seconds at something 20 feet away (20-20-20 rule).
              </li>
              <li>
                <strong className="text-white">Postural Alignment:</strong> Roll your shoulders back and complete 3 deep, audible sighs to discharge muscular rigidity.
              </li>
            </ul>
            <p className="text-[10px] font-mono text-indigo-300 bg-indigo-500/5 p-2 rounded border border-indigo-500/10">
              💡 Exhaustion recommendation: Open your active sprint inside the Dashboard and use "Space Drone" ambient music at 25% volume. This provides non-distracting sensory alignment.
            </p>
          </div>
        )}

        {selectedStress === "calm" && (
          <div className="p-4 border border-emerald-500/20 bg-emerald-500/[0.01] rounded-xl animate-fade-in text-center py-6">
            <div className="text-2xl mb-1">🔥</div>
            <h5 className="text-sm font-bold text-emerald-400 font-mono mb-1 uppercase tracking-wider">Cognitive Alignment Locked</h5>
            <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
              Your mind is focused, primed, and quiet. Do not wait or ponder — click "Sprint" inside your timeline to immediately mount and launch your first work block!
            </p>
          </div>
        )}
      </div>

      <p className={`text-xs ${theme.textSecondary} mb-4 leading-relaxed`}>
        Stuck staring at a blank screen or facing severe task initiation friction? Pick a preset rescue asset or type your custom roadblock to break paralysis instantly.
      </p>

      {/* Selector Tabs */}
      <div className="grid grid-cols-1 gap-2.5 mb-4">
        <div className="flex flex-col space-y-1">
          <span className={`text-[10px] font-mono ${theme.textSecondary} uppercase tracking-wider`}>Select Roadblock Scenario</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {ROADBLOCK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  setSelectedPresetId(preset.id);
                  resetCustom();
                }}
                className={`text-left p-2.5 rounded-xl border text-xs transition flex flex-col justify-between ${
                  selectedPresetId === preset.id && !customAsset
                    ? "bg-rose-500/10 border-rose-500/40 text-rose-200"
                    : `${theme.inputBg} ${theme.cardBorder} hover:border-slate-400 ${theme.textSecondary}`
                }`}
              >
                <span className="font-bold block truncate w-full">{preset.label}</span>
                <span className={`text-[9px] ${theme.textSecondary} line-clamp-1 mt-1 font-mono`}>{preset.description}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Roadblock Solver Form */}
      <form onSubmit={handleCustomUnblock} className="space-y-3 mb-4">
        <div>
          <label className={`block text-[10px] font-mono ${theme.textSecondary} uppercase tracking-wider mb-1`}>
            Or Describe Your Custom Roadblock
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="e.g. Can't write the introductory email to a potential client..."
              className={`flex-1 ${theme.inputBg} text-xs border ${theme.inputBorder} rounded-xl px-3.5 py-2.5 ${theme.textPrimary} placeholder-slate-600 outline-none transition`}
            />
            <button
              type="submit"
              disabled={loading || !customInput.trim()}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <span>Solve</span>
                  <Send className="h-3 w-3" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Local Error Banner */}
      {error && (
        <div className="bg-amber-950/20 border border-amber-900 text-amber-400 rounded-xl p-3 mb-4 flex items-start space-x-2 text-xs">
          <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Notice:</span> {error}
          </div>
        </div>
      )}

      {/* Active Output Asset Panel */}
      <div className={`${theme.inputBg} border ${theme.cardBorder} rounded-xl overflow-hidden flex flex-col`}>
        <div className={`px-4 py-2.5 border-b ${theme.cardBorder} bg-slate-950/20 flex items-center justify-between`}>
          <div className="flex items-center space-x-2 text-rose-400 font-mono text-[10px] uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            <span className="truncate max-w-[200px] sm:max-w-xs">{displayTitle}</span>
          </div>

          <button
            onClick={handleCopy}
            className={`flex items-center space-x-1 px-2.5 py-1 text-[10px] font-mono ${theme.inputBg} hover:opacity-80 border ${theme.cardBorder} ${theme.textSecondary} hover:text-white rounded transition`}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy Asset</span>
              </>
            )}
          </button>
        </div>

        <div className="p-4 bg-black/10">
          <div className="text-[10px] font-mono text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 px-2 py-1 rounded mb-3 flex items-center space-x-1">
            <Sparkles className="h-3 w-3 animate-pulse" />
            <span>PROACTIVE REMEDIAL ASSET GENERATED: COPY-PASTE TO BEAT INERTIA INSTANTLY</span>
          </div>
          <pre className={`text-xs ${theme.textPrimary} font-sans leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto pr-1 scrollbar-thin`}>
            {displayContent}
          </pre>
        </div>
      </div>

    </div>
  );
}
