export interface Candidate {
  id: string;
  content: string;
  generation: number;
  metadata?: Record<string, any>;
}

export interface Evaluation {
  candidateId: string;
  score: number; // 0-100
  criteria: Record<string, number>;
  feedback: string;
}

export interface LoopConfig {
  numCandidates: number; // 每轮生成的候选数量
  maxIterations: number; // 最大迭代次数
  targetScore: number; // 目标分数
  temperature: number; // 生成多样性参数
}

export interface LoopState {
  status: 'idle' | 'generating' | 'evaluating' | 'selecting' | 'completed' | 'error';
  currentIteration: number;
  candidates: Candidate[];
  evaluations: Evaluation[];
  bestCandidate?: Candidate;
  history: Array<{
    iteration: number;
    candidates: Candidate[];
    evaluations: Evaluation[];
    bestScore: number;
  }>;
}

export interface Task {
  id: string;
  description: string;
  context?: string;
  config: LoopConfig;
}

export const DEFAULT_CONFIG: LoopConfig = {
  numCandidates: 3,
  maxIterations: 3,
  targetScore: 90,
  temperature: 0.8,
};
