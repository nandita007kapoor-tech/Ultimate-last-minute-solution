import React from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Cell,
  Area,
  CartesianGrid
} from "recharts";
import { SavedPlan } from "../types";
import { ThemeColors } from "../theme";
import { formatDuration } from "../utils";
import { LayoutDashboard, TrendingDown, CheckCircle2, Clock, Zap } from "lucide-react";

interface PlanDashboardProps {
  plan: SavedPlan;
  theme: ThemeColors;
  themeMode: "light" | "dark";
}

export default function PlanDashboard({ plan, theme, themeMode }: PlanDashboardProps) {
  const totalSteps = plan.execution_plan.length;
  const completedStepsCount = plan.completedSteps.length;
  const completionRate = Math.round((completedStepsCount / totalSteps) * 100) || 0;

  const totalDuration = plan.execution_plan.reduce((sum, s) => sum + s.duration_minutes, 0);
  const completedDuration = plan.execution_plan
    .filter((s) => plan.completedSteps.includes(s.step_number))
    .reduce((sum, s) => sum + s.duration_minutes, 0);
  const remainingDuration = totalDuration - completedDuration;

  // Build high-tempo chronological timeline data for Recharts
  let rollingRemainingWorkload = totalDuration;
  const chartData = plan.execution_plan.map((step) => {
    const isCompleted = plan.completedSteps.includes(step.step_number);
    const stepDuration = step.duration_minutes;
    const currentRemaining = rollingRemainingWorkload;
    
    // Subtract step duration for next steps
    rollingRemainingWorkload = Math.max(0, rollingRemainingWorkload - stepDuration);

    return {
      stepLabel: `S${step.step_number}`,
      stepNumber: step.step_number,
      title: step.action_title,
      duration: stepDuration,
      remainingWorkload: currentRemaining,
      completed: isCompleted ? 100 : 0,
      status: isCompleted ? "Completed" : "Pending",
    };
  });

  // Custom tooltips for clean UI aesthetics
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className={`${themeMode === "light" ? "bg-white/95 border-slate-200 text-slate-950" : "bg-slate-950/95 border-slate-800 text-slate-100"} border p-3.5 rounded-xl shadow-2xl backdrop-blur-md max-w-xs font-sans text-xs`}>
          <div className="font-semibold mb-1 flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <span>Step {data.stepNumber}: {data.title}</span>
          </div>
          <div className={`space-y-1 mt-2 font-mono ${themeMode === "light" ? "text-slate-600" : "text-slate-400"}`}>
            <div className="flex justify-between gap-4">
              <span>Duration:</span>
              <span className={`font-bold ${themeMode === "light" ? "text-slate-900" : "text-slate-200"}`}>{data.duration} mins</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Status:</span>
              <span className={data.status === "Completed" ? "text-emerald-500 font-bold" : "text-indigo-500"}>
                {data.status}
              </span>
            </div>
            <div className={`flex justify-between gap-4 border-t ${themeMode === "light" ? "border-slate-100" : "border-slate-900"} pt-1.5 mt-1`}>
              <span>Rescue Runway:</span>
              <span className="text-amber-500 font-bold">{data.remainingWorkload}m remaining</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-5 backdrop-blur animate-fade-in`}>
      
      {/* Header Info Banner */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-5 border-b ${theme.headerBorder} gap-4`}>
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-indigo-500/10 rounded-lg border border-indigo-500/20 text-indigo-400">
            <LayoutDashboard className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-xs font-mono tracking-widest ${theme.textSecondary} uppercase`}>Interactive Progress Dashboard</h3>
            <p className={`text-xs ${theme.textSecondary} mt-0.5 opacity-80`}>Tactical timeline monitoring step-by-step</p>
          </div>
        </div>

        {/* Dashboard Stats Panel */}
        <div className="flex items-center space-x-6">
          <div className="text-left font-mono">
            <span className={`text-[10px] ${theme.textSecondary} block uppercase tracking-wider`}>Completion Rate</span>
            <span className="text-sm font-bold text-emerald-500 flex items-center space-x-1 mt-0.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{completionRate}%</span>
            </span>
          </div>
          <div className={`text-left font-mono border-l ${themeMode === "light" ? "border-slate-200" : "border-slate-800"} pl-4`}>
            <span className={`text-[10px] ${theme.textSecondary} block uppercase tracking-wider`}>Burned Runway</span>
            <span className={`text-sm font-bold ${theme.textPrimary} flex items-center space-x-1 mt-0.5`}>
              <Clock className="h-3.5 w-3.5 text-indigo-400" />
              <span>{completedDuration}m / {totalDuration}m</span>
            </span>
          </div>
          <div className={`text-left font-mono border-l ${themeMode === "light" ? "border-slate-200" : "border-slate-800"} pl-4`}>
            <span className={`text-[10px] ${theme.textSecondary} block uppercase tracking-wider`}>Remaining Task Load</span>
            <span className="text-sm font-bold text-amber-500 flex items-center space-x-1 mt-0.5">
              <TrendingDown className="h-3.5 w-3.5" />
              <span>{remainingDuration}m</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Combined Progress Chart */}
      <div className="h-56 w-full text-xs">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
          >
            <defs>
              {/* Runway decline slope gradient */}
              <linearGradient id="runwayGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15}/>
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={themeMode === "light" ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)"} vertical={false} />
            
            <XAxis 
              dataKey="stepLabel" 
              stroke={themeMode === "light" ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.4)"} 
              fontSize={10} 
              tickLine={false} 
              axisLine={{ stroke: themeMode === "light" ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.1)" }}
            />
            
            <YAxis 
              stroke={themeMode === "light" ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.4)"} 
              fontSize={10} 
              tickLine={false} 
              axisLine={{ stroke: themeMode === "light" ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.1)" }}
            />
            
            <Tooltip content={<CustomTooltip />} />
            
            {/* Background area indicating remaining runway decline */}
            <Area 
              type="monotone" 
              dataKey="remainingWorkload" 
              stroke="#f59e0b" 
              strokeWidth={1.5}
              fillOpacity={1} 
              fill="url(#runwayGradient)" 
              name="Rescue Runway Remaining (min)"
            />

            {/* Bars for step durations */}
            <Bar 
              dataKey="duration" 
              radius={[4, 4, 0, 0]}
              barSize={20}
              name="Step Duration (min)"
            >
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.status === "Completed" ? "#10b981" : "#4f46e5"} 
                  fillOpacity={entry.status === "Completed" ? 0.85 : 0.6}
                  stroke={entry.status === "Completed" ? "#059669" : "#6366f1"}
                  strokeWidth={1}
                />
              ))}
            </Bar>

            {/* Trend line for step workload reduction */}
            <Line 
              type="monotone" 
              dataKey="remainingWorkload" 
              stroke="#d97706" 
              strokeWidth={2}
              dot={{ r: 3, fill: '#f59e0b', stroke: themeMode === "light" ? '#fff' : '#020a15', strokeWidth: 1.5 }}
              activeDot={{ r: 5, strokeWidth: 0 }}
              name="Remaining Runway (min)"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend and helpful hint */}
      <div className={`flex flex-wrap items-center justify-between text-[10px] ${theme.textSecondary} font-mono mt-3 pt-3 border-t ${theme.headerBorder} gap-2`}>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-1.5 rounded-sm bg-emerald-500/80 border border-emerald-600 block" />
            <span>Completed Step</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-1.5 rounded-sm bg-indigo-500/60 border border-indigo-500 block" />
            <span>Pending Step</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-0.5 bg-amber-500 block" />
            <span>Rescue Runway Slope</span>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <Zap className="h-3 w-3 text-amber-500 animate-pulse" />
          <span>Completed steps burn down the remaining workload runway.</span>
        </div>
      </div>

    </div>
  );
}
