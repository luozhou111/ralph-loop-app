import { Candidate, Task, LoopConfig } from '../core/types';

export interface GenerationOptions {
  temperature: number;
  style?: 'conservative' | 'balanced' | 'creative';
  focus?: string;
}

export class GeneratorAgent {
  private task: Task;
  private config: LoopConfig;

  constructor(task: Task, config: LoopConfig) {
    this.task = task;
    this.config = config;
  }

  async generateCandidate(
    generation: number,
    index: number,
    previousBest?: Candidate,
    options?: Partial<GenerationOptions>
  ): Promise<Candidate> {
    const mergedOptions: GenerationOptions = {
      temperature: this.config.temperature + (index * 0.1),
      style: index === 0 ? 'conservative' : index === 1 ? 'balanced' : 'creative',
      ...options,
    };

    const prompt = this.buildPrompt(generation, previousBest, mergedOptions);
    const content = await this.callLLM(prompt, mergedOptions);

    return {
      id: `gen-${generation}-${index}`,
      content,
      generation,
      metadata: {
        index,
        style: mergedOptions.style,
        previousScore: previousBest ? this.getCandidateScore(previousBest) : 0,
      },
    };
  }

  private buildPrompt(
    generation: number,
    previousBest: Candidate | undefined,
    options: GenerationOptions
  ): string {
    const parts: string[] = [];

    parts.push(`# Task: ${this.task.description}`);

    if (this.task.context) {
      parts.push(`\n## Context\n${this.task.context}`);
    }

    parts.push(`\n## Generation Info`);
    parts.push(`- Iteration: ${generation}`);
    parts.push(`- Style: ${options.style}`);

    if (options.focus) {
      parts.push(`- Focus: ${options.focus}`);
    }

    if (previousBest && generation > 1) {
      const score = this.getCandidateScore(previousBest);
      parts.push(`\n## Previous Best (Score: ${score})`);
      parts.push(previousBest.content);
      parts.push(`\n## Instructions`);
      parts.push(this.getStyleInstructions(options.style!, score));
    } else {
      parts.push(`\n## Instructions`);
      parts.push(this.getInitialInstructions(options.style!));
    }

    return parts.join('\n');
  }

  private getInitialInstructions(style: string): string {
    switch (style) {
      case 'conservative':
        return `Provide a solid, conventional solution. Focus on correctness and best practices.`;
      case 'balanced':
        return `Provide a well-rounded solution. Balance practicality with creativity.`;
      case 'creative':
        return `Provide an innovative, outside-the-box solution. Don't be afraid to take risks.`;
      default:
        return `Provide a solution.`;
    }
  }

  private getStyleInstructions(style: string, previousScore: number): string {
    switch (style) {
      case 'conservative':
        return `Build upon the previous solution but be more thorough and precise. Fix any gaps.`;
      case 'balanced':
        return `Improve upon the previous solution. Add new ideas but keep it grounded.`;
      case 'creative':
        return `Try a completely different approach from the previous solution. Explore new territory.`;
      default:
        return `Improve the solution.`;
    }
  }

  private getCandidateScore(candidate: Candidate): number {
    return candidate.metadata?.score || 0;
  }

  private async callLLM(prompt: string, options: GenerationOptions): Promise<string> {
    console.log('[Generator] Calling LLM', {
      style: options.style,
      temperature: options.temperature,
      promptLength: prompt.length,
    });
    return `[Generated content for ${options.style} style...]`;
  }
}
