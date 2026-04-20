import { Candidate, LoopState, Task, LoopConfig, DEFAULT_CONFIG } from '../core/types';
import { GeneratorAgent } from './generator';
import { EvaluatorAgent } from './evaluator';
import { SelectorAgent } from './selector';

export interface OrchestratorEvents {
  onStateChange?: (state: LoopState) => void;
  onIterationStart?: (iteration: number) => void;
  onIterationComplete?: (iteration: number, bestScore: number) => void;
  onCandidateGenerated?: (candidate: Candidate, index: number, total: number) => void;
  onEvaluationComplete?: (candidateId: string, score: number) => void;
}

export class OrchestratorAgent {
  private task: Task;
  private config: LoopConfig;
  private state: LoopState;
  private generator: GeneratorAgent;
  private evaluator: EvaluatorAgent;
  private selector: SelectorAgent;
  private events: OrchestratorEvents;
  private abortController: AbortController;

  constructor(task: Task, events: OrchestratorEvents = {}) {
    this.task = task;
    this.config = { ...DEFAULT_CONFIG, ...task.config };
    this.events = events;
    this.abortController = new AbortController();

    this.state = {
      status: 'idle',
      currentIteration: 0,
      candidates: [],
      evaluations: [],
      history: [],
    };

    this.generator = new GeneratorAgent(task, this.config);
    this.evaluator = new EvaluatorAgent(task);
    this.selector = new SelectorAgent(this.config);
  }

  private updateState(partial: Partial<LoopState>) {
    this.state = { ...this.state, ...partial };
    this.events.onStateChange?.(this.state);
  }

  async execute(): Promise<Candidate> {
    this.updateState({ status: 'generating' });
    this.checkAbort();

    let bestCandidate: Candidate | undefined;
    let bestScore = 0;

    for (let iteration = 1; iteration <= this.config.maxIterations; iteration++) {
      this.checkAbort();
      this.updateState({ currentIteration: iteration });
      this.events.onIterationStart?.(iteration);

      const candidates = await this.generateCandidates(iteration, bestCandidate);
      this.updateState({ candidates, status: 'evaluating' });
      this.checkAbort();

      const evaluations = await this.evaluateCandidates(candidates);
      this.updateState({ evaluations, status: 'selecting' });
      this.checkAbort();

      const selectionResult = await this.selector.selectBest(candidates, evaluations, {
        targetScore: this.config.targetScore,
        maxIterations: this.config.maxIterations,
        currentIteration: iteration,
      });

      const currentBest = candidates.find(c => c.id === selectionResult.selected.id)!;
      const currentBestEval = evaluations.find(e => e.candidateId === currentBest.id)!;

      this.state.history.push({
        iteration,
        candidates,
        evaluations,
        bestScore: currentBestEval.score,
      });

      this.events.onIterationComplete?.(iteration, currentBestEval.score);

      if (currentBestEval.score > bestScore) {
        bestCandidate = currentBest;
        bestScore = currentBestEval.score;
      }

      if (!selectionResult.shouldContinue) {
        break;
      }

      if (iteration < this.config.maxIterations) {
        this.updateState({ status: 'generating' });
      }
    }

    const finalCandidate = await this.maybeSynthesize(bestCandidate!);

    this.updateState({
      bestCandidate: finalCandidate,
      status: 'completed',
    });

    return finalCandidate;
  }

  private async generateCandidates(
    iteration: number,
    previousBest: Candidate | undefined
  ): Promise<Candidate[]> {
    const candidates: Candidate[] = [];

    for (let i = 0; i < this.config.numCandidates; i++) {
      this.checkAbort();

      const candidate = await this.generator.generateCandidate(
        iteration,
        i,
        previousBest
      );

      candidates.push(candidate);
      this.events.onCandidateGenerated?.(candidate, i + 1, this.config.numCandidates);
    }

    return candidates;
  }

  private async evaluateCandidates(candidates: Candidate[]): Promise<Evaluation[]> {
    const evaluations: Evaluation[] = [];

    for (const candidate of candidates) {
      this.checkAbort();

      const evaluation = await this.evaluator.evaluateCandidate(candidate);
      evaluations.push(evaluation);
      this.events.onEvaluationComplete?.(candidate.id, evaluation.score);
    }

    return evaluations;
  }

  private async maybeSynthesize(bestCandidate: Candidate): Promise<Candidate> {
    if (this.state.history.length < 2) {
      return bestCandidate;
    }

    const lastEntry = this.state.history[this.state.history.length - 1];
    const shouldSynthesize = lastEntry.bestScore < this.config.targetScore && lastEntry.bestScore > 70;

    if (!shouldSynthesize) {
      return bestCandidate;
    }

    const allCandidates = this.state.history.flatMap(e => e.candidates);
    const allEvaluations = this.state.history.flatMap(e => e.evaluations);

    return this.selector.synthesizeFromCandidates(allCandidates, allEvaluations);
  }

  abort(): void {
    this.abortController.abort();
    this.updateState({ status: 'error' });
  }

  private checkAbort(): void {
    if (this.abortController.signal.aborted) {
      throw new Error('Operation aborted');
    }
  }

  getState(): LoopState {
    return this.state;
  }
}
