export enum BikeStatus {
  ANALYZING = 'ANALYZING',
  SAVED = 'SAVED',
  PURCHASED = 'PURCHASED',
  SOLD = 'SOLD',
  REJECTED = 'REJECTED'
}

export interface WebSource {
  title: string;
  uri: string;
}

export interface Comparable {
  title: string;
  price: number;
  url: string;
  source: string;
  conditionMatch: string;
}

export interface AiAnalysisResult {
  estimatedValueLow: number;
  estimatedValueHigh: number;
  repairCostEstimateLow: number;
  repairCostEstimateHigh: number;
  verdict: 'GREAT_DEAL' | 'GOOD_DEAL' | 'FAIR' | 'RISKY' | 'AVOID';
  flipStrategy: 'QUICK_FLIP' | 'TUNE_UP' | 'RESTORATION' | 'PART_OUT' | 'PASS';
  summary: string;
  redFlags: string[];
  questionsForSeller: string[];
  mechanicNotes: string;
  webSources?: WebSource[];
  comparables?: Comparable[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface Bike {
  id: string;
  name: string;
  description: string;
  askingPrice: number;
  userNotes?: string;
  images: string[]; // Base64 strings
  status: BikeStatus;
  analysis: AiAnalysisResult | null;
  createdAt: number;
  chatHistory: ChatMessage[];
}

export interface AppState {
  bikes: Bike[];
}