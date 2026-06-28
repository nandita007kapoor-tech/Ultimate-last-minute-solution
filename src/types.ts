export interface MicroStep {
  step_number: number;
  action_title: string;
  duration_minutes: number;
  suggested_time_block: string;
  proactive_asset: string;
}

export interface SavedPlan {
  id: string;
  title: string;
  deadline: string;
  currentTime: string;
  context: string;
  urgency_score: number;
  analysis: string;
  execution_plan: MicroStep[];
  calendar_recommendation: string;
  createdAt: string;
  completedSteps: number[]; // Array of step_numbers
  isHighPriority?: boolean;
  timeBufferPercent?: number;
}

export type FocusModeSound = "none" | "beats" | "drone" | "static";
