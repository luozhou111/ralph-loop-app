import {
  Candidate,
  Evaluation,
  LoopConfig,
  LoopState,
  Task,
  DEFAULT_CONFIG,
} from './types';

export class RalphLoop {
  private state: LoopState;
  private config: LoopConfig;
  private task: Task;
  private onStateChange?: (state: LoopState) => void;

  constructor(task: Task, onStateChange?: (state: LoopState) => void) {
    this.task = task;
    this.config = { ...DEFAULT_CONFIG, ...task.config };
    this.onStateChange = onStateChange;
    this.state = {
      status: 'idle',
      currentIteration: 0,
      candidates: [],
      evaluations: [],
      history: [],
    };
  }

  private updateState(partial: Partial<LoopState>) {
    this.state = { ...this.state, ...partial };
    this.onStateChange?.(this.state);
  }

  async run(): Promise<Candidate> {
    this.updateState({ status: 'generating' });

    for (let i = 0; i < this.config.maxIterations; i++) {
      this.updateState({ currentIteration: i + 1 });

      const candidates = await this.generateCandidates(i + 1);
      this.updateState({ candidates, status: 'evaluating' });

      const evaluations = await this.evaluateCandidates(candidates);
      this.updateState({ evaluations, status: 'selecting' });

      const bestEval = this.getBestEvaluation(evaluations);

      this.state.history.push({
        iteration: i + 1,
        candidates,
        evaluations,
        bestScore: bestEval.score,
      });

      if (bestEval.score >= this.config.targetScore) {
        const bestCandidate = candidates.find(c => c.id === bestEval.candidateId)!;
        this.updateState({ bestCandidate, status: 'completed' });
        return bestCandidate;
      }

      if (i < this.config.maxIterations - 1) {
        this.updateState({ status: 'generating' });
      }
    }

    const finalBest = this.getBestFromHistory();
    this.updateState({ bestCandidate: finalBest, status: 'completed' });
    return finalBest;
  }

  private async generateCandidates(generation: number): Promise<Candidate[]> {
    const candidates: Candidate[] = [];

    for (let i = 0; i < this.config.numCandidates; i++) {
      const candidate = await this.generateSingleCandidate(generation, i);
      candidates.push(candidate);
    }

    return candidates;
  }

  private async generateSingleCandidate(generation: number, index: number): Promise<Candidate> {
    const previousBest = this.getBestFromHistory();

    const prompt = this.buildGenerationPrompt(generation, previousBest);

    const content = await this.callLLM(prompt, {
      temperature: this.config.temperature + (index * 0.1),
    });

    return {
      id: `gen-${generation}-${index}`,
      content,
      generation,
      metadata: { index, previousScore: previousBest ? this.getScoreForCandidate(previousBest) : 0 },
    };
  }

  private buildGenerationPrompt(generation: number, previousBest?: Candidate): string {
    let prompt = `Task: ${this.task.description}\n\n`;

    if (this.task.context) {
      prompt += `Context: ${this.task.context}\n\n`;
    }

    prompt += `Generation: ${generation}\n\n`;

    if (previousBest && generation > 1) {
      const previousScore = this.getScoreForCandidate(previousBest);
      prompt += `Previous best solution (score: ${previousScore}):\n`;
      prompt += `${previousBest.content}\n\n`;
      prompt += `Please create an improved solution or explore a different approach.\n\n`;
    }

    prompt += `Please provide a solution. Be creative and thorough.`;

    return prompt;
  }

  private async evaluateCandidates(candidates: Candidate[]): Promise<Evaluation[]> {
    const evaluations: Evaluation[] = [];

    for (const candidate of candidates) {
      const evaluation = await this.evaluateSingleCandidate(candidate);
      evaluations.push(evaluation);
    }

    return evaluations;
  }

  private async evaluateSingleCandidate(candidate: Candidate): Promise<Evaluation> {
    const prompt = this.buildEvaluationPrompt(candidate);

    const response = await this.callLLM(prompt, { temperature: 0.3 });

    return this.parseEvaluationResponse(response, candidate.id);
  }

  private buildEvaluationPrompt(candidate: Candidate): string {
    return `Task: ${this.task.description}

Evaluate the following solution on a scale of 0-100 for each criteria:

Solution:
${candidate.content}

Evaluation criteria:
1. quality - Overall quality and correctness
2. creativity - Creativity and originality
3. completeness - Completeness and thoroughness
4. clarity - Clarity and readability

Respond in JSON format:
{
  "quality": <score>,
  "creativity": <score>,
  "completeness": <score>,
  "clarity": <score>,
  "feedback": "<constructive feedback>"
}`;
  }

  private parseEvaluationResponse(response: string, candidateId: string): Evaluation {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {
        quality: 50,
        creativity: 50,
        completeness: 50,
        clarity: 50,
        feedback: 'Failed to parse evaluation',
      };

      const criteria = {
        quality: parsed.quality || 50,
        creativity: parsed.creativity || 50,
        completeness: parsed.completeness || 50,
        clarity: parsed.clarity || 50,
      };

      const score = Object.values(criteria).reduce((a, b) => a + b, 0) / 4;

      return {
        candidateId,
        score: Math.round(score),
        criteria,
        feedback: parsed.feedback || '',
      };
    } catch {
      return {
        candidateId,
        score: 50,
        criteria: { quality: 50, creativity: 50, completeness: 50, clarity: 50 },
        feedback: 'Evaluation failed',
      };
    }
  }

  private getBestEvaluation(evaluations: Evaluation[]): Evaluation {
    return evaluations.reduce((best, current) =>
      current.score > best.score ? current : best
    );
  }

  private getBestFromHistory(): Candidate | undefined {
    if (this.state.history.length === 0) return undefined;

    let best: { candidate: Candidate; score: number } | undefined;

    for (const entry of this.state.history) {
      for (const candidate of entry.candidates) {
        const evaluation = entry.evaluations.find(e => e.candidateId === candidate.id);
        if (evaluation && (!best || evaluation.score > best.score)) {
          best = { candidate, score: evaluation.score };
        }
      }
    }

    return best?.candidate;
  }

  private getScoreForCandidate(candidate: Candidate): number {
    for (const entry of this.state.history) {
      const evaluation = entry.evaluations.find(e => e.candidateId === candidate.id);
      if (evaluation) return evaluation.score;
    }
    return 0;
  }

  private async callLLM(prompt: string, options: { temperature: number }): Promise<string> {
    console.log('[LLM Call]', { promptLength: prompt.length, ...options });
    return `[Simulated LLM response for: ${prompt.substring(0, 50)}...]`;
  }

  getState(): LoopState {
    return this.state;
  }
}
