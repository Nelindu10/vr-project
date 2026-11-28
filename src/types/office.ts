export type EmployeeId = 'sarah' | 'david';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface EmployeeProfile {
  id: EmployeeId;
  name: string;
  role: string;
  label: string;
  initials: string;
  accentHex: string;
  position: [number, number, number];
  rotationY: number;
  initialGreeting: string;
  quickPrompts: string[];
}

export interface PlanEvaluationResult {
  passed: boolean;
  score: number;
  feedback: string;
  submittedPlan: string;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
