import { Candidate, Evaluation, Task } from '../core/types';

export interface EvaluationCriteria {
  name: string;
  description: string;
  weight: number;
}

export const DEFAULT_CRITERIA: EvaluationCriteria[] = [
  { name: 'quality', description: 'Overall quality and correctness', weight: 0.3 },
  { name: 'creativity', description: 'Creativity and originality', weight: 0.2 },
  { name: 'completeness', description: 'Completeness and thoroughness', weight: 0.3 },
  { name: 'clarity', description: 'Clarity and readability', weight: 0.2 },
];

export class EvaluatorAgent {
  private task: Task;
  private criteria: EvaluationCriteria[];

  constructor(task: Task, criteria?: EvaluationCriteria[]) {
    this.task = task;
    this.criteria = criteria || DEFAULT_CRITERIA;
  }

  async evaluateCandidate(candidate: Candidate): Promise<Evaluation> {
    const prompt = this.buildEvaluationPrompt(candidate);
    const response = await this.callLLM(prompt);
    return this.parseResponse(response, candidate.id);
  }

  async evaluateCandidates(candidates: Candidate[]): Promise<Evaluation[]> {
    const evaluations: Evaluation[] = [];
    for (const candidate of candidates) {
      const evaluation = await this.evaluateCandidate(candidate);
      evaluations.push(evaluation);
    }
    return evaluations;
  }

  private buildEvaluationPrompt(candidate: Candidate): string {
    const criteriaList = this.criteria
      .map(c => `- ${c.name} (${c.description}) - weight: ${c.weight}`)
      .join('\n');

    return `# Evaluation Task

## Original Task
${this.task.description}

${this.task.context ? `## Context\n${this.task.context}\n` : ''}

## Solution to Evaluate
Generation: ${candidate.generation}
ID: ${candidate.id}

\`\`\`
${candidate.content}
\`\`\`

## Evaluation Criteria
${criteriaList}

## Instructions
Evaluate the solution above. For each criterion, provide a score from 0 to 100.
Also provide overall constructive feedback.

Respond ONLY with a JSON object in this format:
{
  "scores": {
    "${this.criteria[0].name}": <number>,
    ${this.criteria.slice(1).map(c => `"${c.name}": <number>`).join(',\n    ')}
  },
  "feedback": "<constructive feedback>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"]
}`;
  }

  private parseResponse(response: string, candidateId: string): Evaluation {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      const criteriaScores: Record<string, number> = {};
      let totalWeightedScore = 0;
      let totalWeight = 0;

      for (const criterion of this.criteria) {
        const score = parsed.scores?.[criterion.name] ?? 50;
        criteriaScores[criterion.name] = score;
        totalWeightedScore += score * criterion.weight;
        totalWeight += criterion.weight;
      }

      const overallScore = Math.round(totalWeightedScore / totalWeight);

      return {
        candidateId,
        score: overallScore,
        criteria: criteriaScores,
        feedback: parsed.feedback || 'No feedback provided',
      };
    } catch (error) {
      console.warn('[Evaluator] Failed to parse response:', error);
      return this.createFallbackEvaluation(candidateId);
    }
  }

  private createFallbackEvaluation(candidateId: string): Evaluation {
    const criteria: Record<string, number> = {};
    for (const c of this.criteria) {
      criteria[c.name] = 50;
    }
    return {
      candidateId,
      score: 50,
      criteria,
      feedback: 'Evaluation failed, using default score.',
    };
  }

  async compareCandidates(candidates: Candidate[]): Promise<{
    evaluations: Evaluation[];
    ranked: Array<{ candidate: Candidate; evaluation: Evaluation; rank: number }>;
  }> {
    const evaluations = await this.evaluateCandidates(candidates);
    const ranked = candidates
      .map((candidate, i) => ({
        candidate,
        evaluation: evaluations[i],
        rank: 0,
      }))
      .sort((a, b) => b.evaluation.score - a.evaluation.score)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    return { evaluations, ranked };
  }

  private async callLLM(prompt: string): Promise<string> {
    console.log('[Evaluator] Calling LLM', { promptLength: prompt.length });
    return `{
      "scores": {
        "quality": 85,
        "creativity": 72,
        "completeness": 90,
        "clarity": 78
      },
      "feedback": "Good solution overall. Could use more creative approaches.",
      "strengths": ["Well-structured", "Thorough"],
      "weaknesses": ["Lacks innovation", "Some sections unclear"]
    }`;
  }
}
