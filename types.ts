
export enum RequirementStatus {
  PENDING = 'PENDING',
  ANALYZING = 'ANALYZING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface AnalysisSection {
  title: string;
  score: number; // 0 to 100
  feedback: string;
  status: 'Pass' | 'Fail' | 'Warning';
}

export interface AnalysisResult {
  overallScore: number;
  status: RequirementStatus.APPROVED | RequirementStatus.REJECTED;
  summary: string;
  completeness: AnalysisSection;
  logic: AnalysisSection;
  feasibility: AnalysisSection;
  clarity: AnalysisSection;
  recommendations: string[];
}

export interface Requirement {
  id: string;
  title: string;
  content: string;
  description?: string;
  author: string;
  timestamp: string;
  status: RequirementStatus;
  analysis?: AnalysisResult;
}
