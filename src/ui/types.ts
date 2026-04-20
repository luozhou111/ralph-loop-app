import { LoopState, Task, Candidate, Evaluation } from '../core/types';

export interface AppState {
  currentView: 'input' | 'progress' | 'results';
  task?: Task;
  loopState?: LoopState;
  error?: string;
}

export interface ViewProps {
  state: AppState;
  setState: (state: Partial<AppState>) => void;
  onStart?: (task: Task) => void;
  onReset?: () => void;
}

export interface CandidateWithEval {
  candidate: Candidate;
  evaluation?: Evaluation;
}
