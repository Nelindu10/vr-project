export type EmployeeId = 'sarah' | 'david' | 'chloe';
export type InternshipDay = 1 | 2;
export type CharacterGender = 'female' | 'male';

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
  gender: CharacterGender;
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

export interface PatrolWaypoint {
  x: number;
  z: number;
  pauseDuration?: number;
  lookAngle?: number;
}

export type BackgroundHairStyle = 'short' | 'bob' | 'ponytail' | 'parted' | 'curly';
export type OutfitStyle = 'blazer' | 'plaid' | 'sweater' | 'cardigan' | 'button-down';

export interface BackgroundNpcProfile {
  id: string;
  name: string;
  role: string;
  label: string;
  mode: 'seated' | 'walking' | 'presenting' | 'meeting-seated';
  position: [number, number, number];
  rotationY: number;
  waypoints?: PatrolWaypoint[];
  walkSpeed?: number;
  outfitStyle?: OutfitStyle;
  jacketColor: string;
  shirtColor: string;
  tieColor?: string;
  pantsColor: string;
  bottomStyle?: 'trousers' | 'skirt';
  shoeColor?: string;
  skinColor: string;
  hairColor: string;
  hairStyle: BackgroundHairStyle;
  gender: CharacterGender;
  hasGlasses?: boolean;
  showBeard?: boolean;
  greeting: string;
}

export interface AmbientToastMessage {
  id: string;
  npcName: string;
  npcRole: string;
  text: string;
  accentHex: string;
}

export interface SubtitleMessage {
  id: string;
  speakerName: string;
  speakerRole: string;
  text: string;
  accentHex: string;
}

export type NearbyTarget =
  | { kind: 'employee'; employee: EmployeeProfile }
  | { kind: 'npc'; npc: BackgroundNpcProfile };

