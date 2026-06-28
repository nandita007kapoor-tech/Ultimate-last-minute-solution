import React, { useState, useEffect } from "react";
import { ThemeColors } from "../theme";
import { SavedPlan, MicroStep } from "../types";
import { parseTimeBlock, formatDuration, formatDateTime } from "../utils";
import { Calendar, Plus, Link, Check, ExternalLink, CalendarDays, Loader2, Sparkles, CheckCircle } from "lucide-react";

interface CalendarScheduleProps {
  plan: SavedPlan;
  theme: ThemeColors;
  themeMode: "light" | "dark";
  onConnectGoogleCalendar: () => void;
  gcalUser: any;
  gcalToken: string | null;
  onLogoutGoogleCalendar: () => void;
}

export default function CalendarSchedule({
  plan,
  theme,
  themeMode,
  onConnectGoogleCalendar,
  gcalUser,
  gcalToken,
  onLogoutGoogleCalendar,
}: CalendarScheduleProps) {
  const [syncedEvents, setSyncedEvents] = useState<Record<string, boolean>>({});
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingStepNumber, setSyncingStepNumber] = useState<number | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // Generate Google Calendar direct URL templates for one-click add without authentication
  const getGCalTemplateUrl = (step: MicroStep) => {
    try {
      const start = parseTimeBlock(step.suggested_time_block);
      const end = new Date(start.getTime() + step.duration_minutes * 60000);

      const formatGCalDate = (d: Date) => {
        return d.toISOString().replace(/[-:]/g, "").split(".")[0];
      };

      const title = `Rescue Plan: ${step.action_title}`;
      const dates = `${formatGCalDate(start)}/${formatGCalDate(end)}`;
      const details = `Emergency Plan: "${plan.title}"\n\n🎯 Starter Strategy / Asset:\n${step.proactive_asset}`;

      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${dates}&details=${encodeURIComponent(details)}&sf=true&output=xml`;
    } catch {
      return "#";
    }
  };

  // Google Calendar API Sync for authenticated users
  const handleSyncToGoogleCalendar = async (step: MicroStep) => {
    if (!gcalToken) {
      onConnectGoogleCalendar();
      return;
    }

    setSyncingStepNumber(step.step_number);
    setSyncStatus(`Syncing step ${step.step_number}...`);

    try {
      const start = parseTimeBlock(step.suggested_time_block);
      const end = new Date(start.getTime() + step.duration_minutes * 60000);

      const event = {
        summary: `Rescue Plan: ${step.action_title}`,
        description: `Plan: "${plan.title}"\n\n🎯 Activation Strategy:\n${step.proactive_asset}`,
        start: {
          dateTime: start.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        end: {
          dateTime: end.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: "popup", minutes: 5 },
            { method: "email", minutes: 15 },
          ],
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
        throw new Error("Failed to insert event into Google Calendar API");
      }

      setSyncedEvents((prev) => ({ ...prev, [`${step.step_number}`]: true }));
      setSyncStatus(`Successfully scheduled Step ${step.step_number}!`);
    } catch (err: any) {
      console.error(err);
      setSyncStatus(`Error: ${err?.message || "Sync failed"}`);
    } finally {
      setSyncingStepNumber(null);
      setTimeout(() => setSyncStatus(null), 4000);
    }
  };

  const handleSyncAllSteps = async () => {
    if (!gcalToken) {
      onConnectGoogleCalendar();
      return;
    }

    if (!window.confirm(`Would you like to sync all ${plan.execution_plan.length} steps directly into your Google Calendar account?`)) {
      return;
    }

    setSyncingAll(true);
    setSyncStatus("Scheduling all action blocks on Google Calendar...");

    try {
      for (const step of plan.execution_plan) {
        if (syncedEvents[`${step.step_number}`]) continue;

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

        await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${gcalToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(event),
        });

        setSyncedEvents((prev) => ({ ...prev, [`${step.step_number}`]: true }));
      }
      setSyncStatus("All steps successfully synced!");
    } catch (err: any) {
      console.error(err);
      setSyncStatus(`Sync error: ${err?.message || "Some steps failed"}`);
    } finally {
      setSyncingAll(false);
      setTimeout(() => setSyncStatus(null), 4000);
    }
  };

  // Generate hourly blocks to visualize daily calendar
  const hourBlocks = Array.from({ length: 14 }, (_, i) => i + 8); // 8 AM to 10 PM

  return (
    <div className={`${theme.cardBg} border ${theme.cardBorder} rounded-2xl p-5 backdrop-blur animate-fade-in`}>
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-3.5 mb-5 border-b border-slate-800/10 dark:border-slate-800/40 gap-3">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-indigo-500/10 rounded-lg border border-indigo-500/20 text-indigo-400">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-xs font-mono tracking-widest ${theme.textSecondary} uppercase`}>Hourly Day-Scheduler</h3>
            <p className={`text-xs ${theme.textSecondary} mt-0.5 opacity-80`}>Time-block micro-sprints on your visual timeline</p>
          </div>
        </div>

        {/* Sync Controls / OAuth States */}
        <div className="flex flex-wrap items-center gap-2.5">
          {gcalUser ? (
            <div className="flex items-center space-x-2 bg-emerald-500/[0.05] border border-emerald-500/20 px-3 py-1.5 rounded-xl">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-mono text-emerald-400 font-bold truncate max-w-[120px]">
                {gcalUser.displayName || "Google Connected"}
              </span>
              <button
                onClick={onLogoutGoogleCalendar}
                className="text-[9px] font-mono font-bold text-rose-400 hover:text-rose-300 ml-1.5 uppercase transition cursor-pointer"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={onConnectGoogleCalendar}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-mono font-bold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <span>Connect Google Calendar</span>
            </button>
          )}

          {gcalToken && (
            <button
              onClick={handleSyncAllSteps}
              disabled={syncingAll}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-[10px] font-mono font-bold flex items-center space-x-1.5 transition cursor-pointer"
            >
              {syncingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Calendar className="h-3.5 w-3.5" />
              )}
              <span>Sync All to GCal</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync alerts feedback banner */}
      {syncStatus && (
        <div className="p-2.5 rounded-xl border border-dashed border-indigo-500/30 bg-indigo-500/[0.02] text-xs font-mono text-indigo-400 mb-4 animate-pulse flex items-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>{syncStatus}</span>
        </div>
      )}

      {/* Split Grid: Left Column (Hourly Blocks) vs Right Column (Timeline Action blocks) */}
      <div className="grid lg:grid-cols-12 gap-5">
        
        {/* Visual Hour blocking (A structured grid makes focusing easier) */}
        <div className="lg:col-span-5 border border-slate-800/10 dark:border-slate-800/30 rounded-2xl p-4 bg-slate-950/5 max-h-[360px] overflow-y-auto">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-3 border-b border-slate-800/10 pb-1">Visual Block Runway</span>
          
          <div className="space-y-2.5 relative">
            {hourBlocks.map((hour) => {
              // Find steps that map to this hour block
              const stepsInHour = plan.execution_plan.filter((step) => {
                try {
                  const start = parseTimeBlock(step.suggested_time_block);
                  return start.getHours() === hour;
                } catch {
                  return false;
                }
              });

              return (
                <div key={hour} className="flex items-start gap-3 border-b border-slate-900/[0.03] dark:border-white/[0.03] pb-2 last:border-none">
                  <div className="w-12 text-right font-mono text-[10px] font-bold text-indigo-400/80 mt-1">
                    {hour === 12 ? "12:00 PM" : hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 AM`}
                  </div>
                  
                  <div className="flex-1 space-y-1">
                    {stepsInHour.length > 0 ? (
                      stepsInHour.map((step) => (
                        <div 
                          key={step.step_number} 
                          className="p-2 rounded-lg bg-indigo-600/10 border border-indigo-500/20 text-[11px] hover:border-indigo-400/40 transition"
                        >
                          <div className="flex justify-between font-bold text-slate-200">
                            <span className="truncate">Step {step.step_number}: {step.action_title}</span>
                            <span className="text-[10px] font-mono text-indigo-400 ml-1 flex-shrink-0">{step.duration_minutes}m</span>
                          </div>
                          <span className="text-[9px] font-mono text-slate-400 block mt-0.5">
                            {formatDateTime(step.suggested_time_block)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="h-6 rounded border border-dashed border-slate-800/5 dark:border-white/[0.02] bg-slate-950/[0.01] flex items-center px-2 text-[9px] text-slate-500 italic font-mono select-none">
                        Unscheduled Runway
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Direct interactive schedule mappings */}
        <div className="lg:col-span-7 space-y-3 max-h-[360px] overflow-y-auto pr-1">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block border-b border-slate-800/10 pb-1">Schedule Integrations</span>

          <div className="space-y-2.5">
            {plan.execution_plan.map((step) => {
              const isSynced = syncedEvents[`${step.step_number}`];
              const isCurrentlySyncing = syncingStepNumber === step.step_number;

              return (
                <div 
                  key={step.step_number} 
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${theme.inputBg} ${theme.cardBorder} hover:border-slate-500 transition`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className="w-5 h-5 rounded bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center font-mono text-[10px] font-bold">
                          {step.step_number}
                        </span>
                        <h4 className={`text-xs font-bold ${theme.textPrimary}`}>{step.action_title}</h4>
                      </div>
                      
                      <div className="flex items-center space-x-2.5 mt-1 text-[10px] font-mono text-slate-400">
                        <span>Start: {formatDateTime(step.suggested_time_block)}</span>
                        <span>•</span>
                        <span>Duration: {formatDuration(step.duration_minutes)}</span>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono font-bold bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-lg">
                      Time Block
                    </span>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center justify-end border-t border-slate-800/10 dark:border-slate-800/40 pt-2.5 gap-2.5">
                    
                    {/* One-click direct link (zero configuration needed) */}
                    <a 
                      href={getGCalTemplateUrl(step)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-slate-800/60 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-[9px] font-mono font-bold flex items-center space-x-1 transition"
                    >
                      <span>1-Click Add</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>

                    {/* Google API Direct Sync button */}
                    <button
                      onClick={() => handleSyncToGoogleCalendar(step)}
                      disabled={isCurrentlySyncing || isSynced}
                      className={`px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-bold flex items-center space-x-1 transition cursor-pointer ${
                        isSynced 
                          ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" 
                          : "bg-indigo-600 hover:bg-indigo-500 text-white"
                      }`}
                    >
                      {isCurrentlySyncing ? (
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                      ) : isSynced ? (
                        <Check className="h-2.5 w-2.5" />
                      ) : (
                        <Calendar className="h-2.5 w-2.5" />
                      )}
                      <span>{isSynced ? "Scheduled" : "Sync GCal"}</span>
                    </button>

                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
