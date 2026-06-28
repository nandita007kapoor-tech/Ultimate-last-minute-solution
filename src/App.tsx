import React, { useState, useEffect } from "react";
import { SavedPlan, MicroStep } from "./types";
import PlanTimeline from "./components/PlanTimeline";
import FocusMode from "./components/FocusMode";
import { THEME_STYLES, ThemeMode, ThemePalette } from "./theme";
import InterventionModule from "./components/InterventionModule";
import PlanAdvisorChat from "./components/PlanAdvisorChat";
import { CelebrationOverlay, ToastContainer, ToastMessage } from "./components/Celebration";
import { 
  Sparkles, Clock, AlertCircle, ShieldAlert, ListRestart, 
  History, Calendar, Send, Compass, ArrowRight, BookOpen, Volume2,
  Sun, Moon, Star, Trash2, Zap, LogOut, User, Settings, Mail, Key, Save, Check, Loader2
} from "lucide-react";
import CalendarSchedule from "./components/CalendarSchedule";
import HabitTracker from "./components/HabitTracker";
import ContextReminders from "./components/ContextReminders";
import { initAuth, googleSignIn, logout, getIsFirebaseConfigured, updateUserProfile, updateUserEmail, updatePasswordEmail, getAuthInstance } from "./lib/firebase";
import LoginScreen from "./components/LoginScreen";

export default function App() {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [context, setContext] = useState("");
  const [currentTime, setCurrentTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("Analyzing constraints...");
  const [error, setError] = useState<string | null>(null);

  // Theme states
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    return (localStorage.getItem("lifesaver_theme_mode") as ThemeMode) || "dark";
  });
  const [themePalette, setThemePalette] = useState<ThemePalette>(() => {
    return (localStorage.getItem("lifesaver_theme_palette") as ThemePalette) || "slate";
  });

  useEffect(() => {
    localStorage.setItem("lifesaver_theme_mode", themeMode);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem("lifesaver_theme_palette", themePalette);
  }, [themePalette]);

  const theme = THEME_STYLES[themePalette][themeMode];

  // Persistence
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [activeScreen, setActiveScreen] = useState<"home" | "intervention" | "dashboard">("home");

  // Focus interactive sub-features state
  const [activeDashboardTab, setActiveDashboardTab] = useState<"timeline" | "calendar" | "reminders" | "habits">("timeline");

  // Session authentication states
  const [appUser, setAppUser] = useState<any>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Profile modal states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileDisplayName, setProfileDisplayName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePassword, setProfilePassword] = useState("");
  const [profileConfirmPassword, setProfileConfirmPassword] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Sync profile details when opening modal or appUser loads
  useEffect(() => {
    if (appUser) {
      setProfileDisplayName(appUser.displayName || "");
      setProfileEmail(appUser.email || "");
    }
    setProfilePassword("");
    setProfileConfirmPassword("");
  }, [appUser, showProfileModal]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess(null);
    setProfileError(null);

    try {
      if (appUser?.isSandbox) {
        if (profilePassword.trim()) {
          if (profilePassword !== profileConfirmPassword) {
            throw new Error("Passwords do not match.");
          }
          if (profilePassword.length < 6) {
            throw new Error("Password must be at least 6 characters.");
          }
        }
        // Save sandbox details locally
        const updatedUser = {
          ...appUser,
          displayName: profileDisplayName,
          email: profileEmail,
        };
        setAppUser(updatedUser);
        localStorage.setItem("lifesaver_sandbox_user", JSON.stringify(updatedUser));
        setProfilePassword("");
        setProfileConfirmPassword("");
        setProfileSuccess("Sandbox profile updated successfully! (Since you are in Sandbox Mode, changes are stored in your browser)");
        setProfileSaving(false);
        return;
      }

      const authInstance = getAuthInstance();
      const currentUser = authInstance?.currentUser;

      if (!currentUser) {
        throw new Error("No authenticated session found.");
      }

      // 1. Update Display Name if changed
      if (profileDisplayName !== (appUser.displayName || "")) {
        await updateUserProfile(profileDisplayName);
      }

      // 2. Update Email if changed
      if (profileEmail !== (appUser.email || "")) {
        await updateUserEmail(profileEmail);
      }

      // 3. Update Password if set/changed
      if (profilePassword.trim()) {
        if (profilePassword !== profileConfirmPassword) {
          throw new Error("Passwords do not match.");
        }
        if (profilePassword.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }
        await updatePasswordEmail(profilePassword);
        setProfilePassword(""); // Reset password input after successful update
        setProfileConfirmPassword("");
      }

      // 4. Force state refresh
      setAppUser({
        ...currentUser,
        displayName: currentUser.displayName,
        email: currentUser.email,
      });

      setProfileSuccess("Your profile details and security keys have been successfully updated!");
    } catch (err: any) {
      console.error("Failed to save profile:", err);
      let errMsg = err.message || "Failed to update profile.";
      if (err.code === "auth/requires-recent-login") {
        errMsg = "For security reasons, changing your email or password requires a recent login. Please sign out and log back in, then try again.";
      }
      setProfileError(errMsg);
    } finally {
      setProfileSaving(false);
    }
  };

  // Google Calendar integration auth states
  const [gcalUser, setGcalUser] = useState<any>(null);
  const [gcalToken, setGcalToken] = useState<string | null>(null);

  // Initialize auth state listener
  useEffect(() => {
    // Check for saved sandbox user on mount
    try {
      const savedSandbox = localStorage.getItem("lifesaver_sandbox_user");
      if (savedSandbox) {
        setAppUser(JSON.parse(savedSandbox));
        setAuthChecking(false);
      }
    } catch (e) {
      console.error(e);
    }

    const unsubscribe = initAuth(
      (user, token) => {
        setAppUser(user);
        setAuthChecking(false);
        if (token) {
          setGcalUser(user);
          setGcalToken(token);
        }
      },
      () => {
        // If there's an active sandbox user in state or storage, keep it instead of resetting to null
        const savedSandbox = localStorage.getItem("lifesaver_sandbox_user");
        if (!savedSandbox) {
          setAppUser(null);
          setGcalUser(null);
          setGcalToken(null);
        }
        setAuthChecking(false);
      }
    );
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const handleConnectGoogleCalendar = async () => {
    const isConfigured = getIsFirebaseConfigured();
    if (!isConfigured) {
      const toastId = Math.random().toString();
      setToasts((prev) => [
        ...prev,
        {
          id: toastId,
          title: "Setup Required",
          message: "Please authorize the Google Calendar integration in the AI Studio card first.",
          type: "info",
        },
      ]);
    } else {
      try {
        const res = await googleSignIn();
        if (res) {
          setGcalUser(res.user);
          setGcalToken(res.accessToken);
          
          const toastId = Math.random().toString();
          setToasts((prev) => [
            ...prev,
            {
              id: toastId,
              title: "Connected! 📅",
              message: `Logged in as ${res.user.displayName || "Google User"}. Ready to sync.`,
              type: "success",
            },
          ]);
        }
      } catch (err: any) {
        console.error(err);
        const toastId = Math.random().toString();
        setToasts((prev) => [
          ...prev,
          {
            id: toastId,
            title: "Connection Failed",
            message: err?.message || "Could not log into Google.",
            type: "error",
          },
        ]);
      }
    }
  };

  const handleLogoutGoogleCalendar = async () => {
    await logout();
    setGcalUser(null);
    setGcalToken(null);
    const toastId = Math.random().toString();
    setToasts((prev) => [
      ...prev,
      {
        id: toastId,
        title: "Disconnected",
        message: "Logged out of your Google account.",
        type: "success",
      },
    ]);
  };
  
  // Immersive Focus Mode state
  const [focusStepIndex, setFocusStepIndex] = useState<number | null>(null);

  // Toast and Celebration states for positive reinforcement
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showCelebration, setShowCelebration] = useState(false);

  // Real-time ticking clock for general context
  const [systemClock, setSystemClock] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setSystemClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Initialize inputs on mount with smart defaults
  useEffect(() => {
    // Default deadline to 3 hours from now
    const now = new Date();
    const future = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    
    const formatForInput = (d: Date) => {
      const pad = (num: number) => String(num).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    setDeadline(formatForInput(future));
    setCurrentTime(formatForInput(now));

    // Load plans from LocalStorage
    try {
      const stored = localStorage.getItem("lifesaver_plans");
      if (stored) {
        const parsed: SavedPlan[] = JSON.parse(stored);
        setSavedPlans(parsed);
        if (parsed.length > 0) {
          // Default to the most recent active plan
          setActivePlanId(parsed[0].id);
        }
      }
    } catch (e) {
      console.error("Failed to load saved plans:", e);
    }
  }, []);

  // Update localStorage whenever plans change
  const savePlansToStorage = (updated: SavedPlan[]) => {
    setSavedPlans(updated);
    try {
      localStorage.setItem("lifesaver_plans", JSON.stringify(updated));
    } catch (e) {
      console.error("Failed to persist plans:", e);
    }
  };

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline) {
      setError("Please provide both a deadline title and target due time.");
      return;
    }

    setLoading(true);
    setError(null);

    const statuses = [
      "Assessing urgency level...",
      "Mapping micro-sprints to minimize cognitive friction...",
      "Synthesizing customized starter templates...",
      "Constructing optimal execution runway...",
      "Ready to deliver rescue package..."
    ];

    let statusIdx = 0;
    const statusInterval = setInterval(() => {
      if (statusIdx < statuses.length - 1) {
        statusIdx++;
        setLoadingStatus(statuses[statusIdx]);
      }
    }, 1800);

    try {
      // Format YYYY-MM-DD HH:MM
      const formatToAPIString = (dateTimeStr: string) => {
        return dateTimeStr.replace("T", " ");
      };

      const response = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          deadline: formatToAPIString(deadline),
          currentTime: formatToAPIString(currentTime),
          context
        })
      });

      const data = await response.json();
      clearInterval(statusInterval);

      if (!response.ok) {
        throw new Error(data.error || "Generation request failed.");
      }

      const newPlan: SavedPlan = {
        ...data,
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
        title,
        deadline: formatToAPIString(deadline),
        currentTime: formatToAPIString(currentTime),
        context,
        createdAt: new Date().toISOString(),
        completedSteps: []
      };

      const updatedPlans = [newPlan, ...savedPlans];
      savePlansToStorage(updatedPlans);
      setActivePlanId(newPlan.id);
      setActiveScreen("dashboard");
      
      // Clear main inputs to keep workflow fresh
      setTitle("");
      setContext("");
    } catch (err: any) {
      clearInterval(statusInterval);
      setError(err?.message || "An unexpected network or model error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStep = (stepNumber: number) => {
    if (!activePlanId) return;
    let singleStepCompleted = false;
    let allStepsCompleted = false;
    let completedStepTitle = "";

    const updated = savedPlans.map(plan => {
      if (plan.id === activePlanId) {
        const isCurrentlyCompleted = plan.completedSteps.includes(stepNumber);
        const stepObj = plan.execution_plan.find(s => s.step_number === stepNumber);
        completedStepTitle = stepObj ? stepObj.action_title : `Step ${stepNumber}`;

        let completedSteps = [];
        if (isCurrentlyCompleted) {
          completedSteps = plan.completedSteps.filter(num => num !== stepNumber);
        } else {
          completedSteps = [...plan.completedSteps, stepNumber];
          singleStepCompleted = true;
          if (completedSteps.length === plan.execution_plan.length) {
            allStepsCompleted = true;
          }
        }
        return { ...plan, completedSteps };
      }
      return plan;
    });

    savePlansToStorage(updated);

    if (singleStepCompleted) {
      const toastId = Math.random().toString();
      const newToast: ToastMessage = {
        id: toastId,
        title: "Step Completed! 🎉",
        message: `"${completedStepTitle}" marked as complete. Keep up the great pace!`,
        type: "success"
      };
      setToasts(prev => [...prev, newToast]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toastId));
      }, 4000);
    }

    if (allStepsCompleted) {
      setShowCelebration(true);
      const toastId = Math.random().toString();
      const newToast: ToastMessage = {
        id: toastId,
        title: "Deadline Conquered! 🏆",
        message: "Amazing! Every single task has been successfully cleared.",
        type: "celebration"
      };
      setToasts(prev => [...prev, newToast]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toastId));
      }, 6000);
    }
  };

  const handleCompleteFocusStep = (stepNumber: number) => {
    handleToggleStep(stepNumber);
  };

  const handleReorderSteps = (reorderedSteps: MicroStep[], updatedCompletedSteps: number[]) => {
    if (!activePlanId) return;
    const updated = savedPlans.map(plan => {
      if (plan.id === activePlanId) {
        return { 
          ...plan, 
          execution_plan: reorderedSteps,
          completedSteps: updatedCompletedSteps
        };
      }
      return plan;
    });
    savePlansToStorage(updated);
  };

  const handleChangeBufferPercent = (planId: string, percent: number) => {
    const updated = savedPlans.map(plan => {
      if (plan.id === planId) {
        return { ...plan, timeBufferPercent: percent };
      }
      return plan;
    });
    savePlansToStorage(updated);
  };

  const handleTogglePriority = (planId: string) => {
    const updated = savedPlans.map(plan => {
      if (plan.id === planId) {
        return { ...plan, isHighPriority: !plan.isHighPriority };
      }
      return plan;
    });
    // Sort so high-priority ones are at the top, then newest first
    const sorted = [...updated].sort((a, b) => {
      if (a.isHighPriority && !b.isHighPriority) return -1;
      if (!a.isHighPriority && b.isHighPriority) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    savePlansToStorage(sorted);
  };

  const handleDeleteSavedPlan = (planId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const remaining = savedPlans.filter(p => p.id !== planId);
    savePlansToStorage(remaining);
    if (activePlanId === planId) {
      setActivePlanId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const handleDeletePlan = () => {
    if (!activePlanId) return;
    const remaining = savedPlans.filter(p => p.id !== activePlanId);
    savePlansToStorage(remaining);
    setActivePlanId(remaining.length > 0 ? remaining[0].id : null);
  };

  const activePlan = savedPlans.find(p => p.id === activePlanId);

  if (authChecking) {
    return (
      <div id="auth-checking-container" className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white font-mono">
        <div className="relative flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          <div className="absolute h-8 w-8 rounded-full border border-indigo-500/20 animate-pulse" />
        </div>
        <p className="mt-4 text-xs font-bold text-slate-400 animate-pulse uppercase tracking-wider">
          Securing Connection to Flight Deck...
        </p>
      </div>
    );
  }

  if (!appUser) {
    return (
      <LoginScreen 
        theme={theme} 
        themeMode={themeMode} 
        onLoginSuccess={(user) => {
          if (user?.isSandbox) {
            localStorage.setItem("lifesaver_sandbox_user", JSON.stringify(user));
          }
          setAppUser(user);
        }}
      />
    );
  }

  return (
    <div className={`min-h-screen ${theme.bodyBg} flex flex-col font-sans selection:bg-rose-500/30 selection:text-white transition-colors duration-300 relative`}>
      
      {/* Background Decorative Grid Accent */}
      <div className={`absolute inset-0 ${theme.gridLine} bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-40`} />

      {/* Primary Container */}
      <div className="max-w-6xl w-full mx-auto px-4 py-8 flex-1 flex flex-col relative z-10">
        {/* Elite Header section */}
        <header className={`flex flex-col pb-6 mb-8 border-b ${theme.headerBorder} gap-4`}>
          {/* Top Row: Brand & User Profile */}
          <div className="flex flex-row items-center justify-between w-full gap-4">
            <div className="flex items-center space-x-2.5">
              <div className="bg-rose-500 text-white p-1.5 rounded-lg shadow-lg shadow-rose-500/10 border border-rose-400 shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="flex items-center space-x-1.5 flex-wrap">
                <h1 className={`text-xl font-bold tracking-tight bg-gradient-to-r ${themeMode === "dark" ? "from-white via-slate-100 to-slate-400" : "from-slate-900 via-slate-800 to-slate-600"} bg-clip-text text-transparent`}>
                  The Ultimate Last-Minute Solution
                </h1>
                <span className="text-[10px] font-mono bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-500/20">
                  v1.2 Elite
                </span>
              </div>
            </div>

            {/* User Profile & Sign Out - Pinned to the Far Right of the page */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => {
                  setProfileSuccess(null);
                  setProfileError(null);
                  setShowProfileModal(true);
                }}
                className={`flex items-center space-x-2.5 p-1.5 rounded-full ${theme.cardBg} border ${theme.cardBorder} hover:border-indigo-500/55 hover:shadow-md backdrop-blur text-xs shadow-sm transition-all cursor-pointer group`}
                title="Manage Pilot Profile & Security Settings"
              >
                <div className="h-7 w-7 rounded-full bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/20 group-hover:text-indigo-300 flex items-center justify-center border border-indigo-500/20 transition-all">
                  <User className="h-3.5 w-3.5" />
                </div>
                <div className="hidden sm:block text-left pr-1.5">
                  <span className={`text-[9px] ${theme.textSecondary} block uppercase font-mono font-bold leading-tight group-hover:text-indigo-400 transition-colors`}>Pilot Profile</span>
                  <span className={`${theme.textPrimary} font-mono font-bold text-[11px] leading-none`}>
                    {appUser.displayName || (appUser.email ? appUser.email.split("@")[0] : "Demo Pilot")}
                  </span>
                </div>
              </button>

              <div className={`flex items-center p-1 rounded-full ${theme.cardBg} border ${theme.cardBorder} shadow-sm`}>
                <button
                  onClick={async () => {
                    localStorage.removeItem("lifesaver_sandbox_user");
                    await logout();
                    setAppUser(null);
                  }}
                  className="p-1.5 rounded-full text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition border border-transparent hover:border-rose-500/20 cursor-pointer flex items-center justify-center"
                  title="Sign Out of App Session"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Row: Description & System Cockpit */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <p className={`text-xs ${theme.textSecondary} max-w-xl`}>
              Imminent deadline? Do not panic. Our tactical core splits overwhelming tasks into high-tempo, micro-blocked actions paired with low-friction starting assets.
            </p>

            {/* Theme Cockpit & System Readout */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Palette Selectors */}
              <div className={`flex items-center space-x-1.5 p-1.5 rounded-xl ${theme.cardBg} border ${theme.cardBorder} backdrop-blur`}>
                <span className={`text-[10px] font-mono uppercase px-2 ${theme.textSecondary}`}>Palette:</span>
                <button
                  onClick={() => setThemePalette("slate")}
                  title="Cosmic Slate"
                  className={`w-5 h-5 rounded-full bg-slate-800 border-2 transition ${
                    themePalette === "slate" ? "border-indigo-500 scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                />
                <button
                  onClick={() => setThemePalette("warm")}
                  title="Warm Sunset"
                  className={`w-5 h-5 rounded-full bg-amber-700 border-2 transition ${
                    themePalette === "warm" ? "border-amber-450 scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                />
                <button
                  onClick={() => setThemePalette("forest")}
                  title="Forest Sage"
                  className={`w-5 h-5 rounded-full bg-emerald-800 border-2 transition ${
                    themePalette === "forest" ? "border-emerald-400 scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                />
                <button
                  onClick={() => setThemePalette("ocean")}
                  title="Ocean Breeze"
                  className={`w-5 h-5 rounded-full bg-sky-850 border-2 transition ${
                    themePalette === "ocean" ? "border-sky-400 scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                />
                <button
                  onClick={() => setThemePalette("royal")}
                  title="Royal Purple"
                  className={`w-5 h-5 rounded-full bg-purple-800 border-2 transition ${
                    themePalette === "royal" ? "border-purple-400 scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                />
                <button
                  onClick={() => setThemePalette("crimson")}
                  title="Crimson Rose"
                  className={`w-5 h-5 rounded-full bg-rose-800 border-2 transition ${
                    themePalette === "crimson" ? "border-rose-400 scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                />
              </div>

              {/* Mode Switcher */}
              <div className={`flex items-center p-1 rounded-xl ${theme.cardBg} border ${theme.cardBorder} backdrop-blur`}>
                <button
                  onClick={() => setThemeMode("light")}
                  className={`p-1.5 rounded-lg transition ${
                    themeMode === "light" 
                      ? "bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-inner" 
                      : "text-slate-500 hover:text-slate-300"
                  }`}
                  title="Light Mode"
                >
                  <Sun className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setThemeMode("dark")}
                  className={`p-1.5 rounded-lg transition ${
                    themeMode === "dark" 
                      ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-inner" 
                      : "text-slate-500 hover:text-slate-300"
                  }`}
                  title="Dark Mode"
                >
                  <Moon className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* UTC Readout */}
              <div className={`hidden sm:flex items-center space-x-2.5 p-2 rounded-xl ${theme.cardBg} border ${theme.cardBorder} backdrop-blur text-xs font-mono`}>
                <Clock className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                <div>
                  <span className={`text-[9px] ${theme.textSecondary} block uppercase font-bold`}>System Time</span>
                  <span className={`${theme.textPrimary} font-bold`}>
                    {systemClock.toLocaleTimeString(undefined, { hour12: false })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Screen Switcher Tabs */}
        {!loading && (
          <div className={`flex border-b ${theme.headerBorder} mb-8 space-x-1 overflow-x-auto whitespace-nowrap scrollbar-none`}>
            <button
              onClick={() => setActiveScreen("home")}
              className={`flex items-center space-x-2 px-6 py-3 border-b-2 font-semibold text-sm transition-all duration-200 cursor-pointer ${
                activeScreen === "home"
                  ? "border-rose-500 text-rose-500"
                  : `border-transparent ${theme.textSecondary} hover:text-slate-200`
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>1. Configure Rescue Mission</span>
            </button>

            <button
              onClick={() => setActiveScreen("intervention")}
              className={`flex items-center space-x-2 px-6 py-3 border-b-2 font-semibold text-sm transition-all duration-200 cursor-pointer ${
                activeScreen === "intervention"
                  ? "border-rose-500 text-rose-500"
                  : `border-transparent ${theme.textSecondary} hover:text-slate-200`
              }`}
            >
              <Zap className="h-4 w-4" />
              <span>2. Proactive Intervention Module</span>
            </button>
            
            <button
              onClick={() => setActiveScreen("dashboard")}
              className={`flex items-center space-x-2 px-6 py-3 border-b-2 font-semibold text-sm transition-all duration-200 cursor-pointer relative ${
                activeScreen === "dashboard"
                  ? "border-rose-500 text-rose-500"
                  : `border-transparent ${theme.textSecondary} hover:text-slate-200`
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>3. Rescue Dashboard</span>
              {activePlan && (
                <span className="flex h-1.5 w-1.5 relative ml-1">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
                </span>
              )}
            </button>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="bg-rose-950/20 border border-rose-900 text-rose-400 rounded-xl p-4 mb-6 flex items-start space-x-3 text-sm animate-fade-in">
            <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Rescue Blueprint Interrupted:</span> {error}
            </div>
          </div>
        )}

        {/* Dynamic loading state */}
        {loading && (
          <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-12 text-center my-8 flex flex-col items-center justify-center space-y-6 max-w-2xl mx-auto backdrop-blur animate-pulse`}>
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
              <Sparkles className="h-6 w-6 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
            </div>
            <div>
              <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Generating Microscopic Action Plan</h3>
              <p className="text-xs font-mono text-indigo-400 mt-2">{loadingStatus}</p>
            </div>
          </div>
        )}

        {/* Main Work Area */}
        {!loading && (
          <div>
            {/* SCREEN 1: CONFIGURE & SAVED (HOME) */}
            {activeScreen === "home" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
                
                {/* Left Column: Form & Configuration (6 cols) */}
                <div className="lg:col-span-6 space-y-6">
                  
                  <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-6 backdrop-blur`}>
                    <div className={`flex items-center space-x-2 text-indigo-400 text-xs font-mono uppercase tracking-wider mb-4 pb-2 border-b ${theme.headerBorder}`}>
                      <Compass className="h-3.5 w-3.5" />
                      <span>Configure Rescue Mission</span>
                    </div>

                    <form onSubmit={handleGeneratePlan} className="space-y-4">
                      <div>
                        <label className={`block text-xs font-semibold ${theme.textPrimary} mb-1.5`}>
                          Deadline Target / Task Title
                        </label>
                        <input
                          type="text"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="e.g. Deploy backend hotfix, Draft board proposal"
                          required
                          className={`w-full ${theme.inputBg} text-sm border ${theme.inputBorder} rounded-xl px-4 py-3 ${theme.textPrimary} placeholder-slate-600 outline-none transition`}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={`block text-xs font-semibold ${theme.textPrimary} mb-1.5`}>
                            Due Date & Time
                          </label>
                          <input
                            type="datetime-local"
                            value={deadline}
                            onChange={(e) => setDeadline(e.target.value)}
                            required
                            className={`w-full ${theme.inputBg} text-xs border ${theme.inputBorder} rounded-xl px-3 py-2.5 ${theme.textPrimary} outline-none transition`}
                          />
                        </div>

                        <div>
                          <label className={`block text-xs font-semibold ${theme.textPrimary} mb-1.5`}>
                            Current Time Reference
                          </label>
                          <input
                            type="datetime-local"
                            value={currentTime}
                            onChange={(e) => setCurrentTime(e.target.value)}
                            required
                            className={`w-full ${theme.inputBg} text-xs border ${theme.inputBorder} rounded-xl px-3 py-2.5 ${theme.textPrimary} outline-none transition`}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className={`block text-xs font-semibold ${theme.textPrimary}`}>
                            Friction Points / Context (Optional)
                          </label>
                          <span className={`text-[10px] ${theme.textSecondary} font-mono`}>Guards fatigue</span>
                        </div>
                        <textarea
                          value={context}
                          onChange={(e) => setContext(e.target.value)}
                          placeholder="e.g. Feeling exhausted, need frequent breaks; need copy-paste friendly email drafts; written report template"
                          rows={3}
                          className={`w-full ${theme.inputBg} text-sm border ${theme.inputBorder} rounded-xl px-4 py-3 ${theme.textPrimary} placeholder-slate-600 outline-none resize-none transition`}
                        />
                      </div>

                      <button
                        type="submit"
                        className={`w-full flex items-center justify-center space-x-2 ${theme.buttonPrimary} py-3.5 px-4 rounded-xl font-semibold text-sm shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 transition active:scale-98 cursor-pointer mt-2`}
                      >
                        <span>Generate Emergency Blueprint</span>
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                </div>

                {/* Right Column: methodology & historical plans list */}
                <div className="lg:col-span-6 space-y-6">
                  {/* Methodology / Onboarding Guide */}
                  <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-6 backdrop-blur`}>
                    <div className="flex items-center space-x-2 text-amber-500 text-xs font-mono uppercase tracking-wider mb-4 pb-2 border-b border-slate-800/10 dark:border-slate-800/40">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>The Runway Protocol</span>
                    </div>
                    <div className="space-y-4">
                      <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                        This system converts high-stakes, paralyzing deadlines into ultra-realistic, low-friction micro-sprints.
                      </p>
                      
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3 text-xs">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center font-mono font-bold text-[10px]">1</span>
                          <div>
                            <h4 className={`font-bold ${theme.textPrimary}`}>Configure Your Mission</h4>
                            <p className={`${theme.textSecondary} text-[11px] leading-relaxed mt-0.5`}>Submit your due time and fatigue context to build a microscopic minutes-precise checklist.</p>
                          </div>
                        </div>

                        <div className="flex items-start space-x-3 text-xs">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center font-mono font-bold text-[10px]">2</span>
                          <div>
                            <h4 className={`font-bold ${theme.textPrimary}`}>Proactive Intervention</h4>
                            <p className={`${theme.textSecondary} text-[11px] leading-relaxed mt-0.5`}>Experiencing executive freeze? Switch to the **Intervention** screen to do a stress check-in or generate custom starter drafts.</p>
                          </div>
                        </div>

                        <div className="flex items-start space-x-3 text-xs">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-mono font-bold text-[10px]">3</span>
                          <div>
                            <h4 className={`font-bold ${theme.textPrimary}`}>Micro-Sprint Execution</h4>
                            <p className={`${theme.textSecondary} text-[11px] leading-relaxed mt-0.5`}>Crush your checklist step-by-step on the **Rescue Dashboard** with customized starting templates and 1-click calendar sync.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Saved Blueprints List (Historical Drawer) */}
                  {savedPlans.length > 0 && (
                    <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-6`}>
                      <div className={`flex items-center space-x-2 ${theme.textSecondary} text-xs font-mono uppercase tracking-wider mb-4`}>
                        <History className="h-3.5 w-3.5" />
                        <span>Saved Rescue Blueprints ({savedPlans.length})</span>
                      </div>

                      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                        {savedPlans.map((p) => {
                          const isActive = p.id === activePlanId;
                          const doneCount = p.completedSteps.length;
                          const totalCount = p.execution_plan.length;
                          return (
                            <div
                              key={p.id}
                              onClick={() => {
                                setActivePlanId(p.id);
                                setActiveScreen("dashboard");
                              }}
                              className={`w-full text-left p-3.5 rounded-xl border transition flex flex-col justify-between cursor-pointer relative group ${
                                isActive 
                                  ? "bg-indigo-500/15 border-indigo-500/50 shadow-sm" 
                                  : `${theme.inputBg} ${theme.cardBorder} hover:border-slate-400`
                              }`}
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    {p.isHighPriority && (
                                      <span className="flex-shrink-0 bg-amber-500 text-white text-[9px] font-mono font-bold px-1 py-0.5 rounded uppercase">
                                        PRIORITY
                                      </span>
                                    )}
                                    <div className={`font-semibold text-sm ${theme.textPrimary} truncate`}>
                                      {p.title}
                                    </div>
                                  </div>
                                </div>
                                
                                {/* Action Buttons */}
                                <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleTogglePriority(p.id);
                                    }}
                                    title={p.isHighPriority ? "Remove priority" : "Mark as high priority"}
                                    className={`p-1.5 rounded-lg transition hover:bg-amber-500/20 ${
                                      p.isHighPriority 
                                        ? "text-amber-500" 
                                        : `${theme.textSecondary} hover:text-amber-400`
                                    }`}
                                  >
                                    <Star className={`h-4 w-4 ${p.isHighPriority ? "fill-amber-500" : ""}`} />
                                  </button>
                                  
                                  <button
                                    onClick={(e) => handleDeleteSavedPlan(p.id, e)}
                                    title="Delete saved plan"
                                    className={`p-1.5 rounded-lg transition hover:bg-rose-500/20 ${theme.textSecondary} hover:text-rose-450`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>

                              <div className={`flex justify-between items-center text-[10px] font-mono mt-2.5 ${theme.textSecondary}`}>
                                <span className="flex items-center gap-1">
                                  Threat: <strong className={p.urgency_score >= 8 ? "text-rose-500" : p.urgency_score >= 5 ? "text-amber-500" : "text-emerald-500"}>{p.urgency_score}/10</strong>
                                </span>
                                <span>{doneCount}/{totalCount} steps done</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SCREEN 2: PROACTIVE INTERVENTION MODULE */}
            {activeScreen === "intervention" && (
              <div className="max-w-4xl mx-auto animate-fade-in">
                <InterventionModule 
                  theme={theme} 
                  themeMode={themeMode} 
                  activePlanId={activePlanId}
                  onChangeBufferPercent={handleChangeBufferPercent}
                  activePlanBuffer={activePlan?.timeBufferPercent || 0}
                />
              </div>
            )}

            {/* SCREEN 2: ACTIVE BLUEPRINT (DASHBOARD) */}
            {activeScreen === "dashboard" && (
              <div className="max-w-4xl mx-auto animate-fade-in space-y-6">
                {activePlan ? (
                  <>
                    {/* Dashboard Sub-Tabs */}
                    <div className="flex border-b border-slate-800/10 dark:border-slate-800/30 overflow-x-auto whitespace-nowrap scrollbar-none space-x-1 mb-2">
                      <button
                        onClick={() => setActiveDashboardTab("timeline")}
                        className={`px-4 py-2 text-xs font-bold font-mono transition border-b-2 cursor-pointer ${
                          activeDashboardTab === "timeline"
                            ? "border-indigo-500 text-indigo-400"
                            : "border-transparent text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        ⏱️ Action Runway
                      </button>
                      <button
                        onClick={() => setActiveDashboardTab("calendar")}
                        className={`px-4 py-2 text-xs font-bold font-mono transition border-b-2 cursor-pointer ${
                          activeDashboardTab === "calendar"
                            ? "border-indigo-500 text-indigo-400"
                            : "border-transparent text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        📅 Focus Calendar
                      </button>
                      <button
                        onClick={() => setActiveDashboardTab("reminders")}
                        className={`px-4 py-2 text-xs font-bold font-mono transition border-b-2 cursor-pointer ${
                          activeDashboardTab === "reminders"
                            ? "border-indigo-500 text-indigo-400"
                            : "border-transparent text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        🔔 Reminders & Nudges
                      </button>
                      <button
                        onClick={() => setActiveDashboardTab("habits")}
                        className={`px-4 py-2 text-xs font-bold font-mono transition border-b-2 cursor-pointer ${
                          activeDashboardTab === "habits"
                            ? "border-indigo-500 text-indigo-400"
                            : "border-transparent text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        🏆 Gamified Habits
                      </button>
                    </div>

                    {/* Active Sub-Tab View */}
                    {activeDashboardTab === "timeline" && (
                      <PlanTimeline
                        plan={activePlan}
                        onToggleStep={handleToggleStep}
                        onLaunchFocus={(stepIndex) => setFocusStepIndex(stepIndex)}
                        onDeletePlan={handleDeletePlan}
                        theme={theme}
                        themeMode={themeMode}
                        onReorderSteps={handleReorderSteps}
                        onChangeBufferPercent={handleChangeBufferPercent}
                        onConnectGoogleCalendar={handleConnectGoogleCalendar}
                        gcalUser={gcalUser}
                        gcalToken={gcalToken}
                      />
                    )}

                    {activeDashboardTab === "calendar" && (
                      <CalendarSchedule
                        plan={activePlan}
                        theme={theme}
                        themeMode={themeMode}
                        onConnectGoogleCalendar={handleConnectGoogleCalendar}
                        gcalUser={gcalUser}
                        gcalToken={gcalToken}
                        onLogoutGoogleCalendar={handleLogoutGoogleCalendar}
                      />
                    )}

                    {activeDashboardTab === "reminders" && (
                      <ContextReminders
                        plan={activePlan}
                        currentStepIndex={activePlan.completedSteps.length < activePlan.execution_plan.length ? Math.max(0, activePlan.execution_plan.findIndex(s => !activePlan.completedSteps.includes(s.step_number))) : 0}
                        theme={theme}
                        themeMode={themeMode}
                      />
                    )}

                    {activeDashboardTab === "habits" && (
                      <HabitTracker
                        theme={theme}
                        themeMode={themeMode}
                      />
                    )}
                  </>
                ) : (
                  <div className={`border border-dashed ${theme.cardBorder} rounded-3xl p-16 text-center ${theme.textSecondary}`}>
                    <BookOpen className={`h-10 w-10 ${theme.textSecondary} mx-auto mb-4 opacity-50`} />
                    <h3 className={`text-base font-semibold ${theme.textPrimary}`}>No Blueprint Active</h3>
                    <p className={`text-xs ${theme.textSecondary} max-w-sm mx-auto mt-2 leading-relaxed`}>
                      Configure and launch a deadline rescue target to generate a microscopic, time-blocked action sprint list.
                    </p>
                    <button
                      onClick={() => setActiveScreen("home")}
                      className={`mt-6 inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 px-4 rounded-xl shadow-lg transition cursor-pointer`}
                    >
                      <span>Configure a Mission</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Profile Settings Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative z-10 p-6 space-y-6 transition-all duration-300`}>
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-850 pb-4">
              <div className="flex items-center space-x-2.5">
                <div className="bg-indigo-500/10 text-indigo-400 p-2 rounded-xl border border-indigo-500/20">
                  <Settings className="h-4 w-4" />
                </div>
                <div>
                  <h2 className={`text-base font-bold tracking-tight ${theme.textPrimary}`}>Pilot Flight Profile</h2>
                  <p className={`text-[10px] font-mono uppercase tracking-wider ${theme.textSecondary}`}>Secured Account Operations</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowProfileModal(false);
                  setProfileSuccess(null);
                  setProfileError(null);
                }}
                className={`text-xs ${theme.textSecondary} hover:text-slate-200 transition bg-slate-800/10 hover:bg-slate-800/30 h-7 w-7 rounded-full flex items-center justify-center border border-slate-800/10 cursor-pointer`}
              >
                ✕
              </button>
            </div>

            {/* Profile Form */}
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {profileSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 flex items-start space-x-2">
                  <Check className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              {profileError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-start space-x-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{profileError}</span>
                </div>
              )}

              {/* Display Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                  Pilot Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={profileDisplayName}
                    onChange={(e) => setProfileDisplayName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full bg-slate-950/40 border border-slate-800/20 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                  Registered Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="w-full bg-slate-950/40 border border-slate-800/20 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
                  />
                </div>
              </div>

              {/* Password Section */}
              <div className="pt-2 border-t border-slate-800/10 dark:border-slate-800/30 space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-300 flex items-center space-x-1.5">
                    <Key className="h-3.5 w-3.5 text-amber-500" />
                    <span>Security Clearance Keys</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Configure or change your secure login credentials below.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    New Security Password
                  </label>
                  <input
                    type="password"
                    value={profilePassword}
                    onChange={(e) => setProfilePassword(e.target.value)}
                    placeholder="Leave blank to keep unchanged"
                    className="w-full bg-slate-950/40 border border-slate-800/20 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={profileConfirmPassword}
                    onChange={(e) => setProfileConfirmPassword(e.target.value)}
                    placeholder="Confirm your new password"
                    className="w-full bg-slate-950/40 border border-slate-800/20 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 transition"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex items-center justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileModal(false);
                    setProfileSuccess(null);
                    setProfileError(null);
                  }}
                  className={`text-xs font-semibold py-2.5 px-4 rounded-xl transition hover:bg-slate-800/30 text-slate-400 hover:text-white cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 disabled:opacity-50 text-white text-xs font-semibold py-2.5 px-5 rounded-xl shadow-lg transition cursor-pointer"
                >
                  {profileSaving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Profile Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Focus Mode Immersive overlay */}
      {focusStepIndex !== null && activePlan && (
        <FocusMode
          plan={activePlan}
          initialStepIndex={focusStepIndex}
          onClose={() => setFocusStepIndex(null)}
          onCompleteStep={handleCompleteFocusStep}
          completedSteps={activePlan.completedSteps}
          theme={theme}
          themeMode={themeMode}
        />
      )}

      {/* Dynamic Toast Notifications */}
      <ToastContainer
        toasts={toasts}
        onRemove={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Immersive full-plan completion celebration overlay */}
      <CelebrationOverlay
        show={showCelebration}
        onClose={() => setShowCelebration(false)}
        planTitle={activePlan ? activePlan.title : ""}
      />

      {/* Persistent mini-chat assistant widget */}
      <PlanAdvisorChat activePlan={activePlan} theme={theme} themeMode={themeMode} />

    </div>
  );
}
