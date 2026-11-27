// Shapes returned by the analyze-pricing and analyze-proposal edge functions.

export interface PricingResult {
  marketRange: { low: number; high: number; average: number; median: number };
  sampleSize: number;
  dataSource: string;
  confidence?: "high" | "medium" | "low";
  sources?: { name: string; url?: string; weight: number; sampleSize?: number }[];
  sourceCitations?: { name: string; url?: string }[];
  extractedProposal: {
    contractorName: string;
    totalCost: number;
    spaceType: string;
    scope: string;
    zipCode: string;
    squareFootage: number | null;
    lineItems: { item: string; cost: number }[];
    summary: string;
  };
  proposalAnalysis: { providedCost: number; percentileRank: number; verdict: string; reasoning: string };
  comparableProjects: {
    address: string;
    zipCode: string;
    cost: number;
    completionDate: string | null;
    daysToComplete: number | null;
    status: string;
    type: string;
    workDescription?: string;
    dwellingType?: string;
    squareFootage?: number | null;
  }[];
  componentRanges: Record<string, { low: number; high: number; average: number }>;
  haleoInsight: string;
}

export interface RedFlag {
  severity: "critical" | "warning" | "notice";
  category: string;
  title: string;
  detail: string;
  evidence: string;
  whatToDo: string;
  source: string;
}

export interface Insight {
  type: "positive" | "neutral" | "context";
  category: string;
  title: string;
  detail: string;
  source: string;
}

export interface HaleoTip {
  id: string;
  trigger: string;
  headline: string;
  body: string;
  derivedFrom: string[];
  placement: string;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed edge-function payloads */
export interface ContractResult {
  success: boolean;
  extracted: any;
  permit_intelligence: { permits: any[]; stats: any; narrative: string; error: string | null };
  license_verification: any;
  risk_score: {
    overall: number;
    label: string;
    summary: string;
    categories: Array<{ name: string; weight: number; score: number; explanation: string }>;
  };
  red_flags: RedFlag[];
  insights: Insight[];
  haleo_tips: HaleoTip[];
  questions_to_ask: string[];
  roadmap: Array<{ stage: string; duration: string; description: string; inspections: number; critical?: boolean }>;
  next_actions: Array<{ priority: string; action: string; detail: string; url?: string; deadline: string }>;
}
/* eslint-enable @typescript-eslint/no-explicit-any */
