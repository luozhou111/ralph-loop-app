import { Candidate, Evaluation, LoopConfig } from '../core/types';

export interface SelectionResult {
  selected: Candidate;
  shouldContinue: boolean;
  reasoning: string;
  insights: string[];
}

export interface SelectionOptions {
  targetScore: number;
  maxIterations: number;
  currentIteration: number;
  considerDiversity?: boolean;
}

export class SelectorAgent {
  private config: LoopConfig;

  constructor(config: LoopConfig) {
    this.config = config;
  }

  async selectBest(
    candidates: Candidate[],
    evaluations: Evaluation[],
    options: SelectionOptions
  ): Promise<SelectionResult> {
    const withScores = candidates.map((candidate) => {
      const evaluation = evaluations.find((e) => e.candidateId === candidate.id);
      return { candidate, evaluation: evaluation! };
    });

    withScores.sort((a, b) => b.evaluation.score - a.evaluation.score);

    const best = withScores[0];
    const nextBest = withScores[1];

    const shouldContinue = this.shouldContinueIteration(
      best.evaluation.score,
      options
    );

    const insights = this.generateInsights(withScores);
    const reasoning = this.buildReasoning(best, nextBest, shouldContinue, options);

    return {
      selected: best.candidate,
      shouldContinue,
      reasoning,
      insights,
    };
  }

  private shouldContinueIteration(
    bestScore: number,
    options: SelectionOptions
  ): boolean {
    if (bestScore >= options.targetScore) {
      return false;
    }
    if (options.currentIteration >= options.maxIterations) {
      return false;
    }
    return true;
  }

  private generateInsights(
    withScores: Array<{ candidate: Candidate; evaluation: Evaluation }>
  ): string[] {
    const insights: string[] = [];
    const best = withScores[0];
    const worst = withScores[withScores.length - 1];

    insights.push(`Best score: ${best.evaluation.score}`);
    insights.push(`Score range: ${worst.evaluation.score} - ${best.evaluation.score}`);

    const criteriaNames = Object.keys(best.evaluation.criteria);
    for (const criterion of criteriaNames) {
      const scores = withScores.map((w) => w.evaluation.criteria[criterion]);
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      insights.push(`Average ${criterion}: ${Math.round(avg)}`);
    }

    return insights;
  }

  private buildReasoning(
    best: { candidate: Candidate; evaluation: Evaluation },
    nextBest: { candidate: Candidate; evaluation: Evaluation } | undefined,
    shouldContinue: boolean,
    options: SelectionOptions
  ): string {
    const parts: string[] = [];

    parts.push(`Selected candidate "${best.candidate.id}" with score ${best.evaluation.score}.`);

    if (nextBest) {
      parts.push(
        `Outperformed "${nextBest.candidate.id}" by ${best.evaluation.score - nextBest.evaluation.score} points.`
      );
    }

    if (shouldContinue) {
      parts.push(
        `Score (${best.evaluation.score}) is below target (${options.targetScore}). Continuing to iteration ${options.currentIteration + 1}.`
      );
    } else if (best.evaluation.score >= options.targetScore) {
      parts.push(
        `Target score ${options.targetScore} reached or exceeded. Stopping iteration.`
      );
    } else {
      parts.push(
        `Max iterations (${options.maxIterations}) reached. Stopping iteration.`
      );
    }

    return parts.join(' ');
  }

  async synthesizeFromCandidates(
    candidates: Candidate[],
    evaluations: Evaluation[]
  ): Promise<Candidate> {
    const sorted = candidates
      .map((c) => ({
        candidate: c,
        evaluation: evaluations.find((e) => e.candidateId === c.id)!,
      }))
      .sort((a, b) => b.evaluation.score - a.evaluation.score);

    const topCandidates = sorted.slice(0, 3);

    const synthesisPrompt = this.buildSynthesisPrompt(topCandidates);
    const synthesizedContent = await this.callLLM(synthesisPrompt);

    return {
      id: `synthesized-${Date.now()}`,
      content: synthesizedContent,
      generation: sorted[0].candidate.generation + 0.5,
      metadata: {
        synthesizedFrom: topCandidates.map((t) => t.candidate.id),
        baseScores: topCandidates.map((t) => t.evaluation.score),
      },
    };
  }

  private buildSynthesisPrompt(
    topCandidates: Array<{ candidate: Candidate; evaluation: Evaluation }>
  ): string {
    const parts: string[] = [];

    parts.push('# Synthesis Task');
    parts.push('Create an improved solution by combining the best elements from the following top candidates:\n');

    for (const [index, { candidate, evaluation }] of topCandidates.entries()) {
      parts.push(`## Candidate ${index + 1} (ID: ${candidate.id}, Score: ${evaluation.score})`);
      parts.push('Content:');
      parts.push(candidate.content);
      parts.push('\nFeedback:');
      parts.push(evaluation.feedback);
      parts.push('');
    }

    parts.push('## Instructions');
    parts.push(
      '1. Analyze what works well in each candidate'
    );
    parts.push(
      '2. Combine the strongest elements into a single superior solution'
    );
    parts.push('3. Fix any weaknesses mentioned in the feedback');
    parts.push('4. Add any missing elements that would improve the solution');
    parts.push('\nProvide only the synthesized solution.');

    return parts.join('\n');
  }

  private async callLLM(prompt: string): Promise<string> {
    console.log('[Selector] Calling LLM for synthesis', {
      promptLength: prompt.length,
    });
    return `[Synthesized content combining best elements...]`;
  }
}
