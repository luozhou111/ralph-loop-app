import React, { useState, useCallback } from 'react';
import { Task, LoopState } from '../core/types';
import { OrchestratorAgent } from '../agents/orchestrator';
import { AppState } from './types';
import { TaskInput } from './TaskInput';
import { ProgressView } from './ProgressView';
import { ResultView } from './ResultView';

const initialState: AppState = {
  currentView: 'input',
};

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(initialState);
  const [orchestrator, setOrchestrator] = useState<OrchestratorAgent | null>(null);

  const updateState = useCallback((partial: Partial<AppState>) => {
    setState(prev => ({ ...prev, ...partial }));
  }, []);

  const handleStart = useCallback(async (task: Task) => {
    const orchestrator = new OrchestratorAgent(task, {
      onStateChange: (loopState: LoopState) => {
        updateState({ loopState });
      },
      onIterationStart: (iteration: number) => {
        console.log(`Starting iteration ${iteration}`);
      },
      onIterationComplete: (iteration: number, bestScore: number) => {
        console.log(`Iteration ${iteration} complete, best score: ${bestScore}`);
      },
      onCandidateGenerated: (candidate, index, total) => {
        console.log(`Generated candidate ${index}/${total}: ${candidate.id}`);
      },
      onEvaluationComplete: (candidateId, score) => {
        console.log(`Evaluated ${candidateId}: ${score}`);
      },
    });

    setOrchestrator(orchestrator);
    updateState({
      currentView: 'progress',
      task,
      loopState: orchestrator.getState(),
      error: undefined,
    });

    try {
      await orchestrator.execute();
      updateState({ currentView: 'results' });
    } catch (error) {
      updateState({
        error: error instanceof Error ? error.message : 'An error occurred',
        currentView: 'input',
      });
    }
  }, [updateState]);

  const handleReset = useCallback(() => {
    setOrchestrator(null);
    setState(initialState);
  }, []);

  const renderView = () => {
    switch (state.currentView) {
      case 'input':
        return (
          <TaskInput
            state={state}
            setState={updateState}
            onStart={handleStart}
          />
        );
      case 'progress':
        return (
          <ProgressView
            state={state}
            setState={updateState}
          />
        );
      case 'results':
        return (
          <ResultView
            state={state}
            setState={updateState}
            onReset={handleReset}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="app">
      {state.error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span className="error-message">{state.error}</span>
        </div>
      )}
      {renderView()}

      <style jsx global>{`
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
        }

        .app {
          min-height: 100vh;
          padding: 2rem 0;
        }

        .error-banner {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          padding: 1rem;
          background: #fee2e2;
          color: #991b1b;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 0.75rem;
          z-index: 1000;
        }

        .error-icon {
          font-size: 1.25rem;
        }
      `}</style>
    </div>
  );
};
