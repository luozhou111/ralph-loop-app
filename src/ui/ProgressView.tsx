import React from 'react';
import { LoopState } from '../core/types';
import { ViewProps } from './types';

const statusMessages: Record<LoopState['status'], string> = {
  idle: 'Preparing...',
  generating: 'Generating candidate solutions...',
  evaluating: 'Evaluating candidates...',
  selecting: 'Selecting the best candidate...',
  completed: 'Complete!',
  error: 'An error occurred',
};

const statusIcons: Record<LoopState['status'], string> = {
  idle: '⏳',
  generating: '✨',
  evaluating: '🔍',
  selecting: '🏆',
  completed: '🎉',
  error: '⚠️',
};

export const ProgressView: React.FC<ViewProps> = ({ state }) => {
  const loopState = state.loopState;
  if (!loopState) return null;

  const currentStatus = loopState.status;
  const currentIteration = loopState.currentIteration;
  const totalIterations = state.task?.config.maxIterations || 3;

  const history = loopState.history;
  const bestScoreSoFar = history.length > 0
    ? Math.max(...history.map(h => h.bestScore))
    : 0;

  return (
    <div className="progress-container">
      <div className="progress-header">
        <div className="status-icon">{statusIcons[currentStatus]}</div>
        <h2>{statusMessages[currentStatus]}</h2>
      </div>

      <div className="iteration-tracker">
        <div className="iteration-label">
          Iteration {currentIteration} of {totalIterations}
        </div>
        <div className="iteration-bar">
          {Array.from({ length: totalIterations }, (_, i) => (
            <div
              key={i}
              className={`iteration-dot ${i < currentIteration ? 'completed' : ''} ${i === currentIteration - 1 ? 'current' : ''}`}
            />
          ))}
        </div>
      </div>

      <div className="score-card">
        <div className="score-label">Best Score So Far</div>
        <div className="score-value">{bestScoreSoFar}</div>
        <div className="score-target">Target: {state.task?.config.targetScore}</div>
      </div>

      {history.length > 0 && (
        <div className="history-section">
          <h3>Iteration History</h3>
          <div className="history-list">
            {history.map((entry, index) => (
              <div key={index} className="history-item">
                <div className="history-iteration">Iteration {entry.iteration}</div>
                <div className="history-score">
                  <span className="score-label">Best:</span>
                  <span className="score-number">{entry.bestScore}</span>
                </div>
                <div className="history-candidates">
                  {entry.candidates.length} candidates
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loopState.candidates.length > 0 && (
        <div className="candidates-section">
          <h3>Current Candidates</h3>
          <div className="candidates-grid">
            {loopState.candidates.map((candidate, index) => {
              const evaluation = loopState.evaluations.find(e => e.candidateId === candidate.id);
              return (
                <div key={candidate.id} className="candidate-card">
                  <div className="candidate-header">
                    <span className="candidate-index">Candidate {index + 1}</span>
                    {evaluation && (
                      <span className={`candidate-score ${evaluation.score >= 80 ? 'good' : evaluation.score >= 60 ? 'medium' : 'low'}`}>
                        {evaluation.score}
                      </span>
                    )}
                  </div>
                  <div className="candidate-preview">
                    {candidate.content.substring(0, 150)}...
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <style jsx>{`
        .progress-container {
          max-width: 800px;
          margin: 0 auto;
          padding: 2rem;
        }

        .progress-header {
          text-align: center;
          margin-bottom: 2.5rem;
        }

        .status-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        .progress-header h2 {
          font-size: 1.5rem;
          font-weight: 600;
          color: #333;
        }

        .iteration-tracker {
          background: white;
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .iteration-label {
          text-align: center;
          font-weight: 500;
          margin-bottom: 1rem;
          color: #666;
        }

        .iteration-bar {
          display: flex;
          justify-content: center;
          gap: 0.75rem;
        }

        .iteration-dot {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #e5e7eb;
          transition: all 0.3s;
        }

        .iteration-dot.completed {
          background: #10b981;
        }

        .iteration-dot.current {
          background: #667eea;
          transform: scale(1.3);
          box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.2);
        }

        .score-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 12px;
          padding: 2rem;
          text-align: center;
          color: white;
          margin-bottom: 1.5rem;
        }

        .score-label {
          font-size: 0.95rem;
          opacity: 0.9;
          margin-bottom: 0.5rem;
        }

        .score-value {
          font-size: 4rem;
          font-weight: 700;
          line-height: 1;
          margin-bottom: 0.5rem;
        }

        .score-target {
          font-size: 0.9rem;
          opacity: 0.8;
        }

        .history-section,
        .candidates-section {
          background: white;
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .history-section h3,
        .candidates-section h3 {
          font-size: 1.1rem;
          font-weight: 600;
          margin-bottom: 1rem;
          color: #333;
        }

        .history-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .history-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background: #f9fafb;
          border-radius: 8px;
        }

        .history-iteration {
          font-weight: 500;
        }

        .history-score .score-label {
          color: #666;
          margin-right: 0.5rem;
        }

        .history-score .score-number {
          font-weight: 600;
          color: #10b981;
        }

        .history-candidates {
          color: #666;
          font-size: 0.9rem;
        }

        .candidates-grid {
          display: grid;
          gap: 1rem;
        }

        .candidate-card {
          padding: 1rem;
          background: #f9fafb;
          border-radius: 8px;
          border: 2px solid transparent;
          transition: border-color 0.2s;
        }

        .candidate-card:hover {
          border-color: #667eea;
        }

        .candidate-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }

        .candidate-index {
          font-weight: 500;
        }

        .candidate-score {
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-weight: 600;
          font-size: 0.9rem;
        }

        .candidate-score.good {
          background: #d1fae5;
          color: #059669;
        }

        .candidate-score.medium {
          background: #fef3c7;
          color: #d97706;
        }

        .candidate-score.low {
          background: #fee2e2;
          color: #dc2626;
        }

        .candidate-preview {
          color: #666;
          font-size: 0.9rem;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
};
