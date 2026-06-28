import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, Trophy, Sparkles, X, Flame, ShieldAlert, Award, Star } from "lucide-react";

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: "success" | "celebration";
}

interface CelebrationProps {
  show: boolean;
  onClose: () => void;
  planTitle: string;
}

export function CelebrationOverlay({ show, onClose, planTitle }: CelebrationProps) {
  const [particles, setParticles] = useState<{ id: number; x: number; y: number; size: number; color: string; delay: number }[]>([]);

  useEffect(() => {
    if (show) {
      // Generate randomized particle locations for a premium background celebration effect
      const colors = ["#f59e0b", "#10b981", "#6366f1", "#ec4899", "#3b82f6"];
      const newParticles = Array.from({ length: 40 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100, // percentage x
        y: Math.random() * 100, // percentage y
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 2,
      }));
      setParticles(newParticles);
    }
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/85 backdrop-blur-md"
          />

          {/* Particle Burst Overlay */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {particles.map((p) => (
              <motion.div
                key={p.id}
                initial={{ y: "110vh", x: `${p.x}vw`, opacity: 0, scale: 0 }}
                animate={{
                  y: "-10vh",
                  x: `${p.x + (Math.random() * 10 - 5)}vw`,
                  opacity: [0, 1, 1, 0],
                  scale: [0, 1, 1.2, 0.5],
                  rotate: Math.random() * 360,
                }}
                transition={{
                  duration: Math.random() * 3 + 4,
                  delay: p.delay,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute rounded-full"
                style={{
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  filter: "blur(0.5px)",
                  boxShadow: `0 0 10px ${p.color}`,
                }}
              />
            ))}
          </div>

          {/* Celebratory Card Modal */}
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 350 }}
            className="relative bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl shadow-emerald-500/10 text-center overflow-hidden"
          >
            {/* Background glowing rings */}
            <div className="absolute -top-12 -left-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Main Trophy Icon with micro-animation */}
            <motion.div
              initial={{ rotate: -10, scale: 0.8 }}
              animate={{ rotate: [0, -10, 10, -5, 5, 0], scale: 1 }}
              transition={{ delay: 0.2, duration: 0.8, type: "spring" }}
              className="inline-flex p-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-2xl mb-5 shadow-inner"
            >
              <Trophy className="h-10 w-10" />
            </motion.div>

            {/* Sparkles element */}
            <div className="flex items-center justify-center space-x-1.5 text-xs text-emerald-400 font-mono tracking-widest uppercase mb-2">
              <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
              <span>DEADLINE CONQUERED</span>
              <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
            </div>

            <h2 className="text-2xl font-bold text-white tracking-tight leading-snug">
              Awesome Work!
            </h2>
            <p className="text-sm text-slate-400 mt-2.5 max-w-sm mx-auto leading-relaxed">
              You've crossed off every single item on your rescue blueprint for: <br />
              <span className="text-emerald-400 font-semibold block mt-1">"{planTitle}"</span>
            </p>

            <div className="bg-slate-950/60 border border-slate-900 rounded-2xl p-4 my-5 flex items-center justify-between gap-3 text-left">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] font-mono text-slate-500 block uppercase">Momemtum Level</span>
                  <span className="text-xs text-slate-200 font-bold">100% Critical Flight Path Cleared</span>
                </div>
              </div>
              <div className="flex items-center space-x-0.5 text-amber-400">
                <Star className="h-3 w-3 fill-current" />
                <Star className="h-3 w-3 fill-current" />
                <Star className="h-3 w-3 fill-current" />
                <Star className="h-3 w-3 fill-current" />
                <Star className="h-3 w-3 fill-current" />
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed font-mono">
              The blank screen is gone. The deadline pressure is managed. Go ahead and submit your work with total confidence!
            </p>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="mt-6 w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl tracking-wider uppercase transition shadow-lg shadow-emerald-500/10"
            >
              Let's Wrap Up
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onRemove: (id: string) => void;
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col space-y-3 pointer-events-none max-w-sm w-full">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            className="pointer-events-auto w-full bg-slate-900/95 border border-slate-850/90 rounded-2xl p-4 shadow-2xl shadow-indigo-950/20 backdrop-blur flex items-start space-x-3"
          >
            <div className={`p-1.5 rounded-lg flex-shrink-0 mt-0.5 ${
              toast.type === "celebration" 
                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" 
                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
            }`}>
              {toast.type === "celebration" ? (
                <Trophy className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h5 className="text-xs font-bold text-slate-100">{toast.title}</h5>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed truncate">{toast.message}</p>
            </div>

            <button
              onClick={() => onRemove(toast.id)}
              className="text-slate-500 hover:text-slate-300 transition flex-shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
