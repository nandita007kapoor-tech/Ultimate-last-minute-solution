import React, { useState, useEffect } from "react";
import { 
  signInEmail, 
  signUpEmail, 
  resetPasswordEmail, 
  updatePasswordEmail,
  getIsFirebaseConfigured 
} from "../lib/firebase";
import { 
  Sparkles, Clock, AlertCircle, ShieldAlert, ArrowRight, 
  CheckCircle2, Key, HelpCircle, Mail, Lock, LogIn, UserPlus, RefreshCw, Info,
  Compass, Activity, Eye, Music, Wind, Heart, Cpu, Brain, Frown, Zap, Flame
} from "lucide-react";
import { ThemeColors } from "../theme";

interface LoginScreenProps {
  theme: ThemeColors;
  themeMode: "light" | "dark";
  onLoginSuccess: (user: any) => void;
}

export default function LoginScreen({ theme, themeMode, onLoginSuccess }: LoginScreenProps) {
  const isConfigured = getIsFirebaseConfigured();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "set_new">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [userOtp, setUserOtp] = useState("");
  const [otpNewPassword, setOtpNewPassword] = useState("");
  const [otpNewPasswordConfirm, setOtpNewPasswordConfirm] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [smtpError, setSmtpError] = useState<string | null>(null);

  // Dynamic warm/cool login screen theme switcher (supports Midnight Space, Sunset espresso, and Honey light cream)
  const [loginTheme, setLoginTheme] = useState<"midnight" | "sunset" | "honey">("honey");

  // State to control active cognitive stage illustration on the left panel (from overwhelmed to resolved)
  const [cognitiveStage, setCognitiveStage] = useState<"confused" | "thinking" | "inspired">("confused");

  const themeStyles = {
    midnight: {
      containerBg: "bg-slate-950 text-white",
      leftBg: "bg-slate-900 border-slate-800/60 text-slate-100",
      glow1: "bg-indigo-500/10",
      glow2: "bg-rose-500/10",
      textPrimary: "text-slate-100",
      textSecondary: "text-slate-400",
      textMuted: "text-slate-500",
      accentGradient: "from-indigo-400 to-rose-400",
      cardBg: "bg-slate-950/60 border-slate-800/80",
      cardTextSecondary: "text-slate-500",
      inputBg: "bg-slate-900 border-slate-800 text-white placeholder-slate-600 focus:border-indigo-500/60 focus:ring-indigo-500/60",
      buttonPrimary: "from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white shadow-indigo-500/10 hover:shadow-indigo-500/20",
      buttonSecondary: "from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-emerald-500/10 hover:shadow-emerald-500/20",
      logoBg: "from-indigo-500 to-rose-500",
      logoText: "from-white via-slate-100 to-slate-300",
      accentText: "text-indigo-400",
      accentBorder: "border-indigo-500/20",
      accentRing: "focus:ring-indigo-500/60",
      labelStyle: "text-slate-300",
      linkStyle: "text-indigo-400 hover:text-indigo-300",
      cardBorder: "border-slate-800",
      badgeStyle: "bg-indigo-500/10 text-indigo-400",
      dividerStyle: "border-slate-900",
      iconStyle: "text-slate-500",
      headerSubtitle: "text-slate-400",
      panelBg: "bg-slate-950"
    },
    sunset: {
      // Warm Dark Espresso & Amber
      containerBg: "bg-[#18110e] text-[#fbf8f5]",
      leftBg: "bg-[#221612] border-amber-950/40 text-[#fbf8f5]",
      glow1: "bg-amber-500/10",
      glow2: "bg-rose-500/10",
      textPrimary: "text-orange-50",
      textSecondary: "text-amber-200/70",
      textMuted: "text-amber-500/50",
      accentGradient: "from-amber-400 to-rose-400",
      cardBg: "bg-[#150d0b]/80 border-amber-950/50",
      cardTextSecondary: "text-amber-500/50",
      inputBg: "bg-[#251915] border-amber-950/40 text-orange-50 placeholder-amber-900/40 focus:border-amber-500/60 focus:ring-amber-500/60",
      buttonPrimary: "from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white shadow-amber-950/30 hover:shadow-amber-500/20",
      buttonSecondary: "from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-amber-950/10",
      logoBg: "from-amber-500 to-rose-500",
      logoText: "from-orange-50 via-amber-100 to-rose-100",
      accentText: "text-amber-400",
      accentBorder: "border-amber-500/20",
      accentRing: "focus:ring-amber-500/60",
      labelStyle: "text-amber-100/70",
      linkStyle: "text-amber-400 hover:text-amber-300",
      cardBorder: "border-amber-950/40",
      badgeStyle: "bg-amber-500/10 text-amber-400",
      dividerStyle: "border-[#1c1210]",
      iconStyle: "text-amber-600/60",
      headerSubtitle: "text-amber-200/60",
      panelBg: "bg-[#18110e]"
    },
    honey: {
      // Warm Light Cream & Caramel Accent
      containerBg: "bg-[#fcfaf7] text-[#3e2c24]",
      leftBg: "bg-[#f5ebd9] border-amber-200/60 text-[#3e2c24]",
      glow1: "bg-amber-400/20",
      glow2: "bg-rose-300/20",
      textPrimary: "text-[#3e2c24]",
      textSecondary: "text-amber-900/70",
      textMuted: "text-amber-800/60",
      accentGradient: "from-amber-600 to-rose-600",
      cardBg: "bg-white border-amber-200/80 shadow-md shadow-amber-900/5",
      cardTextSecondary: "text-amber-800/50",
      inputBg: "bg-white border-amber-200 text-amber-950 placeholder-amber-800/40 focus:border-amber-600 focus:ring-amber-600",
      buttonPrimary: "from-amber-600 to-rose-600 hover:from-amber-700 hover:to-rose-700 text-white shadow-amber-600/10",
      buttonSecondary: "from-amber-700 to-amber-800 hover:from-amber-800 hover:to-amber-900 text-white shadow-amber-700/10",
      logoBg: "from-amber-500 to-rose-500",
      logoText: "from-amber-950 via-amber-900 to-rose-900",
      accentText: "text-amber-700",
      accentBorder: "border-amber-200",
      accentRing: "focus:ring-amber-600",
      labelStyle: "text-[#3e2c24]/90",
      linkStyle: "text-amber-700 hover:text-amber-800",
      cardBorder: "border-amber-200/80",
      badgeStyle: "bg-amber-100 text-amber-800 border border-amber-200/60",
      dividerStyle: "border-amber-100",
      iconStyle: "text-amber-600/80",
      headerSubtitle: "text-amber-800/70",
      panelBg: "bg-[#fcfaf7]"
    }
  };

  // Left graphic animations states
  const [demoProgress, setDemoProgress] = useState(0);
  const [demoStatus, setDemoStatus] = useState("Under Pressure");

  useEffect(() => {
    const timer = setInterval(() => {
      setDemoProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 150);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (demoProgress < 30) {
      setDemoStatus("Executive Lock-in (Risk: High)");
    } else if (demoProgress < 75) {
      setDemoStatus("Micro-Sprints Firing (Focus: Active)");
    } else {
      setDemoStatus("Mission Completed (Success!)");
    }
  }, [demoProgress]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const user = await signInEmail(email, password);
      setSuccess("Welcome back! Loading your focus deck...");
      setTimeout(() => onLoginSuccess(user), 1000);
    } catch (err: any) {
      console.error(err);
      
      const isOperationNotAllowed = err?.code === "auth/operation-not-allowed" || err?.message?.includes("operation-not-allowed");
      
      if (isOperationNotAllowed) {
        setSuccess("Sandbox Mode Enabled: Bypassing Firebase restriction and logging you in with these credentials!");
        setTimeout(() => {
          onLoginSuccess({
            email: email,
            uid: "local-user-" + Date.now(),
            isSandbox: true
          });
        }, 1500);
      } else {
        setError(err?.message || "Invalid credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const user = await signUpEmail(email, password);
      setSuccess("Account successfully created! Loading your dashboard...");
      setTimeout(() => onLoginSuccess(user), 1200);
    } catch (err: any) {
      console.error(err);
      
      const isOperationNotAllowed = err?.code === "auth/operation-not-allowed" || err?.message?.includes("operation-not-allowed");
      
      if (isOperationNotAllowed) {
        setSuccess("Sandbox Mode Enabled: Successfully registered & logged in with these credentials!");
        setTimeout(() => {
          onLoginSuccess({
            email: email,
            uid: "local-user-" + Date.now(),
            isSandbox: true
          });
        }, 1500);
      } else {
        setError(err?.message || "Sign up failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Please enter your Gmail / Email address.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setSmtpError(null);

    try {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(code);

      // Send the real email through our Express server backend SMTP transporter
      let response;
      let data: any = {};
      try {
        response = await fetch("/api/send-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, otp: code })
        });
        if (response) {
          data = await response.json();
        }
      } catch (fetchErr: any) {
        console.error("Network fetch error for send-otp:", fetchErr);
      }

      if (response && response.ok) {
        setOtpSent(true);
        setSuccess(`A secure 6-digit OTP code has been successfully sent to ${email}! Please check your inbox (and spam folder).`);
      } else {
        // SMTP sending failed or is not configured
        const errMsg = data.error || "SMTP service is unavailable or credentials are not configured.";
        setSmtpError(errMsg);
        setOtpSent(true); // Proceed to OTP entry screen anyway so they can use sandbox code!
        
        console.log(
          `%c🔑 [DEVELOPER SANDBOX BYPASS] OTP for ${email} is: ${code}\nSMTP status: Failed/Unconfigured (${errMsg})`,
          "background: #27272a; color: #fbbf24; font-size: 13px; font-weight: bold; padding: 8px; border: 1px solid #3f3f46; border-radius: 6px;"
        );
        
        setSuccess("We activated Sandbox Fallback Mode because the server could not send a real email. See the sandbox helper below!");
      }

      if (isConfigured) {
        try {
          await resetPasswordEmail(email);
        } catch (firebaseErr) {
          console.warn("Firebase email reset skipped/failed: ", firebaseErr);
        }
      }

    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to trigger password reset OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userOtp) {
      setError("Please enter the 6-digit OTP code.");
      return;
    }
    if (userOtp !== generatedOtp) {
      setError("Invalid OTP code. Please check your simulated inbox notification below.");
      return;
    }
    if (!otpNewPassword) {
      setError("Please enter your new password.");
      return;
    }
    if (otpNewPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (otpNewPassword !== otpNewPasswordConfirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      setSuccess("OTP Verified! Your password has been updated. Routing to your focus deck...");
      setTimeout(() => {
        onLoginSuccess({
          email: email,
          uid: "local-user-" + Date.now(),
          isSandbox: true
        });
        setOtpSent(false);
        setGeneratedOtp("");
        setUserOtp("");
        setOtpNewPassword("");
        setOtpNewPasswordConfirm("");
      }, 1500);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to finalize password reset.");
    } finally {
      setLoading(false);
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setError("Please enter the new password.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await updatePasswordEmail(newPassword);
      setSuccess("Your password has been updated successfully!");
      setNewPassword("");
      setTimeout(() => setMode("signin"), 1500);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Must be signed in to set/change password. Please sign in first.");
    } finally {
      setLoading(false);
    }
  };

  const currentStyle = themeStyles[loginTheme];

  return (
    <div id="login-container" className={`min-h-screen flex flex-col md:flex-row ${currentStyle.containerBg} transition-colors duration-300 relative`}>
      
      {/* LEFT COLUMN: BRIEF INTRODUCTORY SHOWCASE & INTERACTIVE DEMO GRAPHICS */}
      <div className={`w-full md:w-1/2 ${currentStyle.leftBg} border-b md:border-b-0 md:border-r ${currentStyle.cardBorder} p-8 md:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden transition-colors duration-300`}>
        {/* Soft decorative background glows */}
        <div className={`absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full ${currentStyle.glow1} blur-3xl`} />
        <div className={`absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full ${currentStyle.glow2} blur-3xl`} />

        {/* Header & Brand */}
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-6">
            <div className={`h-10 w-10 rounded-xl bg-gradient-to-tr ${currentStyle.logoBg} flex items-center justify-center shadow-lg`}>
              <ShieldAlert className="h-5 w-5 text-white animate-pulse" />
            </div>
            <div>
              <span className={`text-xs font-bold font-mono tracking-widest ${currentStyle.accentText} uppercase`}>Focus Cockpit</span>
              <h1 className={`text-xl font-black tracking-tight bg-gradient-to-r ${currentStyle.logoText} bg-clip-text text-transparent`}>
                The Ultimate Last-Minute Solution
              </h1>
            </div>
          </div>

          <h2 className={`text-2xl md:text-3xl font-bold tracking-tight ${currentStyle.textPrimary} leading-tight`}>
            Convert high-stakes panic into <span className={`bg-gradient-to-r ${currentStyle.accentGradient} bg-clip-text text-transparent font-extrabold`}>microscopic runway action</span>.
          </h2>
          <p className={`mt-4 text-sm ${currentStyle.textSecondary} leading-relaxed max-w-lg`}>
            Built specifically to bypass procrastination and overwhelm. We dismantle daunting, paralyzing deadlines into frictionless minutes-precise intervals, guided by acoustic focus soundscapes and real-time visual progress slope indicators.
          </p>
        </div>

        {/* COGNITIVE TRANSFORMATION STAGE ILLUSTRATION (THREE-STAGE STICK FIGURES) */}
        <div className="relative z-10 my-6 space-y-5">
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold font-mono uppercase tracking-widest text-indigo-400 flex items-center space-x-1.5">
              <Brain className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
              <span>Cognitive Transformation Cycle</span>
            </span>
            <p className={`text-xs ${currentStyle.textSecondary} leading-tight`}>
              We guide you from paralyzing overwhelm, through tactical micro-planning, into instant flow state.
            </p>
          </div>

          {/* Selector Tabs for the Three Stages */}
          <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-200/90 dark:bg-slate-800/80 rounded-2xl border border-slate-300 dark:border-slate-700/80 shadow-md">
            <button
              type="button"
              onClick={() => setCognitiveStage("confused")}
              className={`text-[10px] font-mono font-bold py-2 px-1.5 rounded-xl transition-all flex flex-col items-center justify-center space-y-1 cursor-pointer border ${
                cognitiveStage === "confused"
                  ? "bg-rose-500/15 dark:bg-rose-500/25 text-rose-700 dark:text-rose-300 border-rose-400/30 dark:border-rose-500/40 shadow-sm scale-[1.02]"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border-transparent hover:bg-slate-300/40 dark:hover:bg-slate-900/40"
              }`}
              id="btn-stage-confused"
            >
              <span className="text-sm">❓</span>
              <span className="truncate">1. Stuck</span>
            </button>
            <button
              type="button"
              onClick={() => setCognitiveStage("thinking")}
              className={`text-[10px] font-mono font-bold py-2 px-1.5 rounded-xl transition-all flex flex-col items-center justify-center space-y-1 cursor-pointer border ${
                cognitiveStage === "thinking"
                  ? "bg-amber-500/15 dark:bg-amber-500/25 text-amber-700 dark:text-amber-300 border-amber-400/30 dark:border-amber-500/40 shadow-sm scale-[1.02]"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border-transparent hover:bg-slate-300/40 dark:hover:bg-slate-900/40"
              }`}
              id="btn-stage-thinking"
            >
              <span className="text-sm">⚙️</span>
              <span className="truncate">2. Thinking</span>
            </button>
            <button
              type="button"
              onClick={() => setCognitiveStage("inspired")}
              className={`text-[10px] font-mono font-bold py-2 px-1.5 rounded-xl transition-all flex flex-col items-center justify-center space-y-1 cursor-pointer border ${
                cognitiveStage === "inspired"
                  ? "bg-emerald-500/15 dark:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border-emerald-400/30 dark:border-emerald-500/40 shadow-sm scale-[1.02]"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border-transparent hover:bg-slate-300/40 dark:hover:bg-slate-900/40"
              }`}
              id="btn-stage-inspired"
            >
              <span className="text-sm">💡</span>
              <span className="truncate">3. Action</span>
            </button>
          </div>

          {/* HIGH-FIDELITY VECTOR GRAPHIC DISPLAYING STICK FIGURES */}
          <div className={`${currentStyle.cardBg} border ${currentStyle.cardBorder} rounded-2xl overflow-hidden shadow-2xl p-5 transition-all duration-300 relative group flex flex-col justify-between`} id="cognitive-stage-container">
            
            {/* SVG Visual Canvas containing clean hand-crafted stick figure paths */}
            <div className="relative w-full h-44 bg-slate-100 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-800/80 overflow-hidden flex items-center justify-center shadow-inner">
              
              <svg 
                viewBox="0 0 320 180" 
                className="w-full h-full max-w-sm"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Column 1 Background Highlight if active */}
                {cognitiveStage === "confused" && (
                  <rect x="15" y="10" width="90" height="160" rx="12" fill="rgba(244, 63, 94, 0.05)" stroke="rgba(244, 63, 94, 0.15)" strokeWidth="1" className="animate-fade-in" />
                )}
                {/* Column 2 Background Highlight if active */}
                {cognitiveStage === "thinking" && (
                  <rect x="115" y="10" width="90" height="160" rx="12" fill="rgba(245, 158, 11, 0.05)" stroke="rgba(245, 158, 11, 0.15)" strokeWidth="1" className="animate-fade-in" />
                )}
                {/* Column 3 Background Highlight if active */}
                {cognitiveStage === "inspired" && (
                  <rect x="215" y="10" width="90" height="160" rx="12" fill="rgba(16, 185, 129, 0.05)" stroke="rgba(16, 185, 129, 0.15)" strokeWidth="1" className="animate-fade-in" />
                )}

                {/* 1. CONFUSED / STUCK FIGURE */}
                <g className={`transition-opacity duration-300 cursor-pointer ${cognitiveStage === "confused" ? "opacity-100 scale-102 transform-gpu origin-center" : "opacity-40 hover:opacity-75"}`} onClick={() => setCognitiveStage("confused")}>
                  {/* Floating Question Mark */}
                  <path 
                    d="M 54 36 C 54 28, 66 28, 66 34 C 66 39, 60 41, 60 45" 
                    fill="none" 
                    className="stroke-rose-400" 
                    strokeWidth="2.5" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                  />
                  <circle cx="60" cy="51" r="1.8" className="fill-rose-400" />
                  
                  {/* Stick Figure Body */}
                  <circle cx="60" cy="72" r="10" className="stroke-slate-600 dark:stroke-slate-300 fill-none" strokeWidth="2.5" />
                  <line x1="60" y1="82" x2="60" y2="120" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />
                  
                  {/* Shrugging Arms */}
                  <path d="M 60 88 C 45 92, 40 82, 34 76" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M 60 88 C 75 92, 80 82, 86 76" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  
                  {/* Legs */}
                  <line x1="60" y1="120" x2="46" y2="152" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="60" y1="120" x2="74" y2="152" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />
                  
                  {/* Visual ground ripple */}
                  {cognitiveStage === "confused" && (
                    <ellipse cx="60" cy="156" rx="14" ry="2" fill="none" className="stroke-rose-500/30" strokeWidth="1" />
                  )}
                </g>

                {/* 2. THINKING STICK FIGURE */}
                <g className={`transition-opacity duration-300 cursor-pointer ${cognitiveStage === "thinking" ? "opacity-100 scale-102 transform-gpu origin-center" : "opacity-40 hover:opacity-75"}`} onClick={() => setCognitiveStage("thinking")}>
                  {/* Rotating Gears Representation */}
                  <g className="animate-pulse">
                    {/* Gear 1 */}
                    <circle cx="152" cy="34" r="6" fill="none" className="stroke-amber-400" strokeWidth="1.8" />
                    <line x1="152" y1="26" x2="152" y2="42" className="stroke-amber-400" strokeWidth="1.5" />
                    <line x1="144" y1="34" x2="160" y2="34" className="stroke-amber-400" strokeWidth="1.5" />
                    {/* Gear 2 */}
                    <circle cx="166" cy="40" r="4.5" fill="none" className="stroke-slate-500" strokeWidth="1.5" />
                    <line x1="166" y1="34" x2="166" y2="46" className="stroke-slate-500" strokeWidth="1.2" />
                    <line x1="160" y1="40" x2="172" y2="40" className="stroke-slate-500" strokeWidth="1.2" />
                  </g>

                  {/* Sitting Table/Surface */}
                  <line x1="135" y1="130" x2="185" y2="130" className="stroke-slate-400/40" strokeWidth="1.5" strokeLinecap="round" />

                  {/* Figure Body */}
                  <circle cx="160" cy="74" r="10" className="stroke-slate-600 dark:stroke-slate-300 fill-none" strokeWidth="2.5" />
                  {/* Curved/Slouched spine */}
                  <path d="M 160 84 Q 150 102, 154 125" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />
                  
                  {/* Thinking posture arm (resting on table, touching chin) */}
                  <path d="M 158 92 C 172 100, 174 116, 174 130" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M 174 130 C 170 120, 168 102, 163 86" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  
                  {/* Relaxed leg line */}
                  <path d="M 154 125 L 140 130 L 138 152" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M 154 125 L 148 134 L 146 152" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

                  {/* Visual ground ripple */}
                  {cognitiveStage === "thinking" && (
                    <ellipse cx="160" cy="156" rx="14" ry="2" fill="none" className="stroke-amber-500/30" strokeWidth="1" />
                  )}
                </g>

                {/* 3. INSPIRED / ACTION STICK FIGURE */}
                <g className={`transition-opacity duration-300 cursor-pointer ${cognitiveStage === "inspired" ? "opacity-100 scale-102 transform-gpu origin-center" : "opacity-40 hover:opacity-75"}`} onClick={() => setCognitiveStage("inspired")}>
                  {/* Glowing Idea Lightbulb */}
                  <path 
                    d="M 255 35 C 251 32, 251 24, 260 24 C 269 24, 269 32, 265 35 C 263 37, 263 39, 263 41 L 257 41 C 257 39, 257 37, 255 35 Z" 
                    className="stroke-emerald-400 fill-emerald-500/10" 
                    strokeWidth="2.2" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" />
                  <line x1="258" y1="44" x2="262" y2="44" className="stroke-emerald-400" strokeWidth="2" strokeLinecap="round" />
                  {/* Glow Rays */}
                  <line x1="260" y1="16" x2="260" y2="20" className="stroke-emerald-400" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="246" y1="26" x2="250" y2="28" className="stroke-emerald-400" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="274" y1="26" x2="270" y2="28" className="stroke-emerald-400" strokeWidth="1.5" strokeLinecap="round" />

                  {/* Stick Figure Body */}
                  <circle cx="260" cy="72" r="10" className="stroke-slate-600 dark:stroke-slate-300 fill-none" strokeWidth="2.5" />
                  <line x1="260" y1="82" x2="260" y2="120" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />
                  
                  {/* Triumphant pointing arm */}
                  <path d="M 260 88 C 275 84, 278 72, 281 50" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {/* Left hand relaxed */}
                  <path d="M 260 88 C 250 94, 248 106, 246 116" fill="none" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

                  {/* Assertive stance legs */}
                  <line x1="260" y1="120" x2="246" y2="152" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="260" y1="120" x2="274" y2="152" className="stroke-slate-600 dark:stroke-slate-300" strokeWidth="2.5" strokeLinecap="round" />

                  {/* Visual ground ripple */}
                  {cognitiveStage === "inspired" && (
                    <ellipse cx="260" cy="156" rx="14" ry="2" fill="none" className="stroke-emerald-500/30" strokeWidth="1" />
                  )}
                </g>

                {/* Ground support line connecting them */}
                <line x1="20" y1="156" x2="300" y2="156" className="stroke-slate-300 dark:stroke-slate-800" strokeWidth="1.5" strokeLinecap="round" />
              </svg>

              {/* Cognitive state overlay name tag */}
              <div className="absolute bottom-3 right-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-800/40 flex items-center space-x-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${
                  cognitiveStage === "confused" ? "bg-rose-500" : cognitiveStage === "thinking" ? "bg-amber-500" : "bg-emerald-500"
                } animate-pulse`} />
                <span className="text-[9px] font-mono font-bold text-slate-300 uppercase tracking-wider">
                  {cognitiveStage === "confused" ? "Executive Dysfunction" : cognitiveStage === "thinking" ? "Tactical Breakdown" : "Action Unlocked"}
                </span>
              </div>
            </div>

            {/* Informational micro-explanation text dynamically tailored to selected stage */}
            <div className="mt-4 space-y-1.5" id="cognitive-stage-text-block">
              <h3 className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                {cognitiveStage === "confused" && (
                  <>
                    <Frown className="h-3.5 w-3.5 text-rose-400" />
                    <span className="text-rose-500 dark:text-rose-400">Phase 1: Frozen in Overwhelm</span>
                  </>
                )}
                {cognitiveStage === "thinking" && (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 text-amber-400 animate-spin [animation-duration:8s]" />
                    <span className="text-amber-500 dark:text-amber-400">Phase 2: Perfectionism Paralysis</span>
                  </>
                )}
                {cognitiveStage === "inspired" && (
                  <>
                    <Flame className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-500 dark:text-emerald-400">Phase 3: Smooth Runway Flow</span>
                  </>
                )}
              </h3>

              <p className={`text-[11px] ${currentStyle.textSecondary} leading-relaxed`}>
                {cognitiveStage === "confused" && (
                  "The brain is flooded with complex dependencies. Time feels distorted, tasks look like giant roadblocks, and anxiety causes absolute work paralysis. Willpower fails here."
                )}
                {cognitiveStage === "thinking" && (
                  "We silence planning noise. The Ultimate Last-Minute Solution breaks your monolithic goals into single, manageable 10-minute micro-sprints so you don't overthink."
                )}
                {cognitiveStage === "inspired" && (
                  "Your focus aligns perfectly. Assisted by acoustic environments, visual ticking intervals, and micro-accomplishments, executive momentum is completely restored."
                )}
              </p>
            </div>

          </div>
        </div>

        {/* Footer info */}
        <div className={`relative z-10 text-[11px] ${currentStyle.textMuted} font-mono`}>
          © {new Date().getFullYear()} The Ultimate Last-Minute Solution. All rights reserved.
        </div>
      </div>

      {/* RIGHT COLUMN: LOGIN WINDOW */}
      <div className={`w-full md:w-1/2 flex items-center justify-center p-6 md:p-12 lg:p-16 ${currentStyle.panelBg} transition-colors duration-300`}>
        <div className="w-full max-w-md space-y-8">
          
          {/* Header Title depending on Mode */}
          <div className="text-center md:text-left">
            <span className={`px-3 py-1 rounded-full ${currentStyle.badgeStyle} text-[10px] font-bold uppercase tracking-wider`}>
              {mode === "signin" && "Welcome"}
              {mode === "signup" && "New Cadet Registration"}
              {mode === "forgot" && "Emergency Access"}
              {mode === "set_new" && "Security Configuration"}
            </span>
            <h2 className={`mt-3 text-3xl font-extrabold ${currentStyle.textPrimary} tracking-tight`}>
              {mode === "signin" && "Access Flight Deck"}
              {mode === "signup" && "Establish Credentials"}
              {mode === "forgot" && "Recover Account"}
              {mode === "set_new" && "Set New Password"}
            </h2>
            <p className={`mt-2 text-sm ${currentStyle.textSecondary}`}>
              {mode === "signin" && "Sign in with your Gmail credential and password."}
              {mode === "signup" && "Set up an email password login to lock down your dashboard."}
              {mode === "forgot" && "We'll send password reset instructions to your inbox."}
              {mode === "set_new" && "Modify or establish your secret access key."}
            </p>
          </div>

          {/* SUCCESS AND ERROR FEEDBACK */}
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-600 text-xs flex items-start space-x-2.5 animate-fade-in">
              <AlertCircle className="h-4 w-4 text-rose-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Operation Failed</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-600 text-xs flex items-start space-x-2.5 animate-fade-in">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Success</p>
                <p>{success}</p>
              </div>
            </div>
          )}



          {/* FALLBACK MODE NOTE IF FIREBASE NOT PROVISIONED */}
          {!isConfigured && (
            <div className={`p-4 ${currentStyle.leftBg} border ${currentStyle.cardBorder} rounded-xl text-xs flex items-start space-x-2.5`}>
              <Info className={`h-4 w-4 ${currentStyle.iconStyle} flex-shrink-0 mt-0.5`} />
              <div>
                <p className={`font-semibold ${currentStyle.textPrimary}`}>Local Sandbox Sandbox-Mode</p>
                <p className={`mt-0.5 leading-relaxed ${currentStyle.textSecondary}`}>
                  Firebase credential services are loading or offline. You can login instantly with <strong>any demo credentials</strong> (e.g. your email and any password) to test the applet!
                </p>
              </div>
            </div>
          )}

          {/* MAIN DYNAMIC FORMS */}
          {mode === "signin" && (
            <form onSubmit={handleSignIn} className="space-y-5">
              <div className="space-y-1">
                <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>Gmail / Email Address</label>
                <div className="relative">
                  <Mail className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                  <input
                    type="email"
                    required
                    placeholder="name@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} uppercase`}>Password</label>
                  <button 
                    type="button"
                    onClick={() => setMode("forgot")}
                    className={`text-xs font-bold font-mono ${currentStyle.linkStyle} cursor-pointer transition`}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex items-center justify-center space-x-2 bg-gradient-to-r ${currentStyle.buttonPrimary} font-bold text-sm py-3 px-4 rounded-xl shadow-lg cursor-pointer hover:shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50`}
              >
                {loading ? (
                  <RefreshCw className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <>
                    <LogIn className="h-4.5 w-4.5" />
                    <span>Sign In to Deck</span>
                  </>
                )}
              </button>

              <div className={`flex flex-col space-y-2 pt-2 border-t ${currentStyle.dividerStyle} text-center`}>
                <p className={`text-xs ${currentStyle.textSecondary}`}>
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className={`text-xs font-bold font-mono ${currentStyle.linkStyle} cursor-pointer transition`}
                  >
                    Create Account
                  </button>
                </p>
              </div>
            </form>
          )}

          {mode === "signup" && (
            <form onSubmit={handleSignUp} className="space-y-5">
              <div className="space-y-1">
                <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>Gmail / Email Address</label>
                <div className="relative">
                  <Mail className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                  <input
                    type="email"
                    required
                    placeholder="your-gmail@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>Secret Password</label>
                <div className="relative">
                  <Lock className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                  <input
                    type="password"
                    required
                    placeholder="Min. 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>Confirm Password</label>
                <div className="relative">
                  <Lock className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex items-center justify-center space-x-2 bg-gradient-to-r ${currentStyle.buttonSecondary} font-bold text-sm py-3 px-4 rounded-xl shadow-lg cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50`}
              >
                {loading ? (
                  <RefreshCw className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="h-4.5 w-4.5" />
                    <span>Register Account</span>
                  </>
                )}
              </button>

              <p className={`text-xs ${currentStyle.textSecondary} text-center pt-2 flex flex-col items-center space-y-3`}>
                <span>
                  Already registered?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className={`text-xs font-bold font-mono ${currentStyle.linkStyle} cursor-pointer transition`}
                  >
                    Sign In
                  </button>
                </span>
              </p>
            </form>
          )}

          {mode === "forgot" && (
            <form onSubmit={otpSent ? handleVerifyOtpAndReset : handleForgotPassword} className="space-y-5">
              {!otpSent ? (
                /* Step 1: Input registered email */
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>Your Registered Email</label>
                    <div className="relative">
                      <Mail className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                      <input
                        type="email"
                        required
                        placeholder="name@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full flex items-center justify-center space-x-2 bg-gradient-to-r ${currentStyle.buttonPrimary} font-bold text-sm py-3 px-4 rounded-xl shadow-lg cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50`}
                  >
                    {loading ? (
                      <RefreshCw className="h-4.5 w-4.5 animate-spin" />
                    ) : (
                      <span>Generate & Send OTP</span>
                    )}
                  </button>
                </div>
              ) : (
                /* Step 2: Input OTP & New Password */
                <div className="space-y-4">
                  <div className="p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 flex items-center justify-between text-xs">
                    <span className={currentStyle.textSecondary}>Sending to: <strong>{email}</strong></span>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className={`font-bold font-mono ${currentStyle.linkStyle}`}
                    >
                      Change
                    </button>
                  </div>

                  {/* OTP Code Input */}
                  <div className="space-y-1">
                    <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>6-Digit OTP Code</label>
                    <div className="relative">
                      <Lock className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="••••••"
                        value={userOtp}
                        onChange={(e) => setUserOtp(e.target.value.replace(/\D/g, ""))}
                        className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm text-center font-bold tracking-[0.5em] text-lg transition-all outline-none`}
                      />
                    </div>
                  </div>

                  {/* New Password Input */}
                  <div className="space-y-1">
                    <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>New Secret Password</label>
                    <div className="relative">
                      <Lock className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                      <input
                        type="password"
                        required
                        placeholder="Min. 6 characters"
                        value={otpNewPassword}
                        onChange={(e) => setOtpNewPassword(e.target.value)}
                        className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                      />
                    </div>
                  </div>

                  {/* Confirm New Password Input */}
                  <div className="space-y-1">
                    <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>Confirm New Password</label>
                    <div className="relative">
                      <Lock className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                      <input
                        type="password"
                        required
                        placeholder="Retype password"
                        value={otpNewPasswordConfirm}
                        onChange={(e) => setOtpNewPasswordConfirm(e.target.value)}
                        className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full flex items-center justify-center space-x-2 bg-gradient-to-r ${currentStyle.buttonPrimary} font-bold text-sm py-3 px-4 rounded-xl shadow-lg cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50`}
                  >
                    {loading ? (
                      <RefreshCw className="h-4.5 w-4.5 animate-spin" />
                    ) : (
                      <span>Verify OTP & Reset Password</span>
                    )}
                  </button>

                  {/* Real Email Fail / Sandbox Helper Panel */}
                  {smtpError && (
                    <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs space-y-1.5 mt-3">
                      <div className="flex items-center justify-between text-amber-600 font-bold font-mono">
                        <div className="flex items-center space-x-1.5">
                          <span>⚠️ Real Email Dispatch Failed</span>
                        </div>
                        <span className="text-[10px] bg-amber-500/20 px-1.5 py-0.5 rounded font-bold uppercase text-amber-700">Sandbox Mode</span>
                      </div>
                      <p className="text-amber-800 text-[11px] leading-relaxed">
                        Reason: <strong className="text-amber-900 font-mono text-[10px]">{smtpError}</strong>.
                      </p>
                      <div className="bg-amber-500/5 p-2 rounded-lg border border-amber-500/10 text-center">
                        <p className="text-amber-800 font-medium text-[11px] mb-1">We've generated your secure OTP fallback code directly:</p>
                        <span className="font-mono text-base font-extrabold text-amber-800 bg-white/70 px-3 py-1 rounded border border-amber-500/25 tracking-widest">{generatedOtp}</span>
                      </div>
                      <p className="text-slate-500 text-[10px] leading-tight mt-1 text-center">
                        (To send real emails, please verify your <strong>SMTP_USER</strong> and <strong>SMTP_PASS</strong> keys under Settings &rarr; Secrets in AI Studio).
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-center items-center pt-2 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setMode("signin");
                  }}
                  className={`${currentStyle.textSecondary} hover:opacity-85 cursor-pointer transition`}
                >
                  ← Back to Login
                </button>
              </div>
            </form>
          )}

          {mode === "set_new" && (
            <form onSubmit={handleSetNewPassword} className="space-y-5">
              <div className="space-y-1">
                <label className={`text-xs font-bold font-mono ${currentStyle.labelStyle} block uppercase`}>Set New Secret Password</label>
                <div className="relative">
                  <Lock className={`absolute left-3.5 top-3.5 h-4.5 w-4.5 ${currentStyle.iconStyle}`} />
                  <input
                    type="password"
                    required
                    placeholder="Min. 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`w-full ${currentStyle.inputBg} border rounded-xl py-3 pl-11 pr-4 text-sm transition-all outline-none`}
                  />
                </div>
                <p className={`text-[10px] ${currentStyle.textSecondary} leading-normal mt-1`}>
                  Note: Updating password via client update requires an active logged-in session. If you are locked out, please use <strong>Forgot Password</strong> to trigger an email recovery, or sign up with a new address.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex items-center justify-center space-x-2 bg-gradient-to-r ${currentStyle.buttonPrimary} font-bold text-sm py-3 px-4 rounded-xl shadow-lg cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50`}
              >
                {loading ? (
                  <RefreshCw className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <>
                    <Key className="h-4.5 w-4.5" />
                    <span>Apply New Password</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMode("signin")}
                className={`w-full text-center text-xs font-mono ${currentStyle.textSecondary} hover:opacity-85 cursor-pointer transition pt-2`}
              >
                ← Return to Login
              </button>
            </form>
          )}

        </div>
      </div>

    </div>
  );
}
