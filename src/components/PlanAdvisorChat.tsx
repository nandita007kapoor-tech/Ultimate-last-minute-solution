import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, X, Send, Loader2, Sparkles, AlertCircle, RefreshCw, Minimize2, Trash2, ArrowRight } from "lucide-react";
import { SavedPlan } from "../types";
import { ThemeColors } from "../theme";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface PlanAdvisorChatProps {
  activePlan: SavedPlan | null;
  theme: ThemeColors;
  themeMode: "light" | "dark";
}

const PRESET_QUESTIONS = [
  "How can I speed up the current step?",
  "Give me a quick, high-tempo pep talk!",
  "Where can I shave off 15 minutes?",
  "Draft a realistic timeline safety margin."
];

export default function PlanAdvisorChat({ activePlan, theme, themeMode }: PlanAdvisorChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading]);

  // Welcome message when active plan changes
  useEffect(() => {
    if (activePlan) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: `Hey! I'm your Ultimate Last-Minute Solution advisor. I've analyzed your active plan: **"${activePlan.title}"**. \n\nGot a bottleneck or feeling stuck? Click a suggestion below or ask me any tactical question!`,
          timestamp: new Date()
        }
      ]);
      setError(null);
    } else {
      setMessages([
        {
          id: "no-plan",
          role: "assistant",
          content: "No active deadline-rescue plan is loaded. Please enter your task and generate a plan to begin tactical coaching!",
          timestamp: new Date()
        }
      ]);
    }
  }, [activePlan?.id]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      id: Math.random().toString(),
      role: "user",
      content: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      // Build previous messages payload for AI context (excluding no-plan / welcome msgs if needed)
      const messageHistory = messages
        .filter(m => m.id !== "welcome" && m.id !== "no-plan")
        .concat(userMsg)
        .map(m => ({
          role: m.role,
          content: m.content
        }));

      const response = await fetch("/api/plan-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planTitle: activePlan?.title || "No active plan",
          urgencyScore: activePlan?.urgency_score || 5,
          executionPlan: activePlan?.execution_plan || [],
          completedSteps: activePlan?.completedSteps || [],
          messages: messageHistory
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to receive guidance.");
      }

      const assistantMsg: Message = {
        id: Math.random().toString(),
        role: "assistant",
        content: data.response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Something went wrong. Let's try again!");
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(input);
  };

  const clearHistory = () => {
    if (activePlan) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: `Chat history cleared. How else can I help you conquer **"${activePlan.title}"**?`,
          timestamp: new Date()
        }
      ]);
    } else {
      setMessages([]);
    }
    setError(null);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans">
      <AnimatePresence>
        {/* Floating Chat Window */}
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{ type: "spring", damping: 22, stiffness: 280 }}
            className={`${theme.cardBg} border ${theme.cardBorder} rounded-3xl shadow-2xl flex flex-col overflow-hidden backdrop-blur-xl w-[360px] sm:w-[400px] h-[520px]`}
          >
            {/* Header */}
            <div className={`p-4 ${theme.cardBg} border-b ${theme.headerBorder} flex items-center justify-between`}>
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <h3 className={`text-xs font-mono tracking-widest ${theme.textSecondary} uppercase`}>Tactical AI Advisor</h3>
                  {activePlan ? (
                    <span className="text-[10px] text-emerald-400 font-mono block mt-0.5 truncate max-w-[200px]">
                      Active: {activePlan.title}
                    </span>
                  ) : (
                    <span className={`text-[10px] ${theme.textSecondary} block mt-0.5`}>Ready to assist</span>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-1">
                {messages.length > 1 && (
                  <button
                    onClick={clearHistory}
                    title="Clear history"
                    className={`p-1.5 hover:bg-slate-500/15 ${theme.textSecondary} hover:text-slate-300 rounded-lg transition cursor-pointer`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className={`p-1.5 hover:bg-slate-500/15 ${theme.textSecondary} hover:text-rose-400 rounded-lg transition cursor-pointer`}
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Chat Messages Panel */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {messages.map((m) => {
                const isUser = m.role === "user";
                return (
                  <div
                    key={m.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"} animate-fade-in`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        isUser
                          ? "bg-indigo-600 text-white rounded-tr-none font-medium shadow-md shadow-indigo-600/10"
                          : `${theme.inputBg} border ${theme.cardBorder} ${theme.textPrimary} rounded-tl-none`
                      }`}
                    >
                      <div className="whitespace-pre-wrap font-sans">
                        {m.content}
                      </div>
                      <span className={`text-[8px] ${theme.textSecondary} font-mono block mt-1 text-right opacity-80`}>
                        {m.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Loader indicator */}
              {loading && (
                <div className="flex justify-start animate-pulse">
                  <div className={`${theme.inputBg} border ${theme.cardBorder} rounded-2xl rounded-tl-none px-4 py-3 text-xs ${theme.textSecondary} flex items-center space-x-2`}>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                    <span>Analyzing roadblock & planning response...</span>
                  </div>
                </div>
              )}

              {/* Local Error message */}
              {error && (
                <div className="p-3 bg-rose-950/10 border border-rose-900/40 text-rose-400 rounded-xl text-xs flex items-start space-x-2">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Sticky Preset Suggestions list */}
            {activePlan && !loading && (
              <div className={`px-4 py-2 ${theme.inputBg} border-t ${theme.headerBorder} flex flex-wrap gap-1.5 max-h-24 overflow-y-auto scrollbar-none`}>
                {PRESET_QUESTIONS.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q)}
                    className={`text-[10px] ${theme.inputBg} hover:opacity-85 border ${theme.cardBorder} ${theme.textSecondary} hover:text-indigo-400 rounded-full px-2.5 py-1 transition flex items-center space-x-1 max-w-full truncate cursor-pointer`}
                  >
                    <span>{q}</span>
                    <ArrowRight className="h-2.5 w-2.5 flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {/* Input Form footer */}
            <form onSubmit={handleFormSubmit} className={`p-3 ${theme.cardBg} border-t ${theme.headerBorder} flex items-center space-x-2`}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={activePlan ? "Ask a quick tactical question..." : "Select an active plan first..."}
                disabled={!activePlan || loading}
                className={`flex-1 ${theme.inputBg} border ${theme.inputBorder} hover:border-slate-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs ${theme.textPrimary} placeholder-slate-600 outline-none transition disabled:opacity-50 disabled:cursor-not-allowed`}
              />
              <button
                type="submit"
                disabled={!input.trim() || loading || !activePlan}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-850 text-white disabled:text-slate-500 rounded-xl transition disabled:cursor-not-allowed cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`p-4 rounded-full shadow-2xl flex items-center justify-center relative border transition-all duration-300 ${
          isOpen
            ? "bg-rose-600 hover:bg-rose-500 border-rose-500/30 text-white"
            : "bg-indigo-600 hover:bg-indigo-500 border-indigo-500/30 text-white"
        }`}
      >
        {isOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <MessageSquare className="h-5 w-5" />
            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-slate-950 text-[9px] font-mono font-extrabold px-1.5 py-0.5 rounded-full border border-slate-950 animate-pulse">
              AI PEER
            </span>
          </>
        )}
      </motion.button>
    </div>
  );
}
