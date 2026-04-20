import React, { useState } from 'react';
import { ViewProps, CandidateWithEval } from './types';
import { Candidate, Evaluation } from '../core/types';

export const ResultView: React.FC<ViewProps> = ({ state, onReset }) => {
  const [activeTab, setActiveTab] = useState<'best' | 'all' | 'history'>('best');
  const loopState = state.loopState;
  const task = state.task;

  if (!loopState || !loopState.bestCandidate) return null;

  const bestCandidate = loopState.bestCandidate;
  const bestEvaluation = loopState.history.length > 0
    ? loopState.history[loopState.history.length - 1].evaluations.find(
        e => e.candidateId === bestCandidate.id
      )
    : undefined;

  const allCandidatesWithEval: CandidateWithEval[] = [];
  for (const entry of loopState.history) {
    for (const candidate of entry.candidates) {
      const evaluation = entry.evaluations.find(e => e.candidateId === candidate.id);
      allCandidatesWithEval.push({ candidate, evaluation });
    }
  }

  allCandidatesWithEval.sort((a, b) =>
    (b.evaluation?.score || 0) - (a.evaluation?.score || 0)
  );

  return (
    <div className="result-container">
      <div className="result-header">
        <div className="result-icon">🎉</div>
        <h1>Ralph Loop Complete!</h1>
        <p className="result-subtitle">
          {loopState.history.length} iterations • {allCandidatesWithEval.length} total candidates
        </p>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'best' ? 'active' : ''}`}
          onClick={() => setActiveTab('best')}
        >
          🏆 Best Result
        </button>
        <button
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          📊 All Candidates
        </button>
        <button
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          📈 Evolution History
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'best' && (
          <BestResult
            candidate={bestCandidate}
            evaluation={bestEvaluation}
            task={task}
          />
        )}

        {activeTab === 'all' && (
          <AllCandidates candidates={allCandidatesWithEval} />
        )}

        {activeTab === 'history' && (
          <EvolutionHistory history={loopState.history} />
        )}
      </div>

      <div className="actions">
        <button className="reset-button" onClick={onReset}>
          Start New Loop
        </button>
      </div>

      <style jsx>{`
        .result-container {
          max-width: 900px;
          margin: 0 auto;
          padding: 2rem;
        }

        .result-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .result-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
        }

        .result-header h1 {
          font-size: 2rem;
          font-weight: 700;
          margin-bottom: 0.5rem;
          color: #333;
        }

        .result-subtitle {
          color: #666;
        }

        .tabs {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
          background: white;
          padding: 0.5rem;
          border-radius: 12px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .tab {
          flex: 1;
          padding: 0.75rem 1rem;
          border: none;
          background: transparent;
          border-radius: 8px;
          font-size: 0.95rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          color: #666;
        }

        .tab:hover {
          background: #f3f4f6;
        }

        .tab.active {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .tab-content {
          background: white;
          border-radius: 12px;
          padding: 2rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .actions {
          text-align: center;
        }

        .reset-button {
          padding: 0.875rem 2rem;
          font-size: 1rem;
          font-weight: 600;
          color: #667eea;
          background: white;
          border: 2px solid #667eea;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .reset-button:hover {
          background: #667eea;
          color: white;
        }
      `}</style>
    </div>
  );
};

interface BestResultProps {
  candidate: Candidate;
  evaluation?: Evaluation;
  task?: Task;
}

const BestResult: React.FC<BestResultProps> = ({ candidate, evaluation, task }) => (
  <div className="best-result">
    {task && (
      <div className="task-section">
        <h3>Original Task</h3>
        <p className="task-description">{task.description}</p>
      </div>
    )}

    <div className="result-score-section">
      {evaluation && (
        <div className="score-display">
          <span className="score-label">Final Score</span>
          <span className="score-value">{evaluation.score}</span>
        </div>
      )}
      <div className="meta-info">
        <span className="meta-item">Generation {candidate.generation}</span>
        <span className="meta-item">ID: {candidate.id}</span>
      </div>
    </div>

    {evaluation && (
      <div className="criteria-section">
        <h4>Evaluation Breakdown</h4>
        <div className="criteria-grid">
          {Object.entries(evaluation.criteria).map(([name, score]) => (
            <div key={name} className="criterion-item">
              <div className="criterion-header">
                <span className="criterion-name">{name}</span>
                <span className="criterion-score">{score}</span>
              </div>
              <div className="criterion-bar">
                <div
                  className="criterion-fill"
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        {evaluation.feedback && (
          <div className="feedback-section">
            <h4>Feedback</h4>
            <p className="feedback-text">{evaluation.feedback}</p>
          </div>
        )}
      </div>
    )}

    <div className="content-section">
      <h3>Result</h3>
      <div className="result-content">
        {candidate.content}
      </div>
    </div>

    <style jsx>{`
      .best-result {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }

      .task-section,
      .content-section,
      .criteria-section {
        padding-bottom: 1.5rem;
        border-bottom: 1px solid #e5e7eb;
      }

      .task-section:last-child,
      .content-section:last-child,
      .criteria-section:last-child {
        border-bottom: none;
        padding-bottom: 0;
      }

      .task-section h3,
      .content-section h3,
      .criteria-section h4 {
        font-size: 0.95rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #666;
        margin-bottom: 0.75rem;
      }

      .task-description {
        line-height: 1.6;
        color: #333;
        background: #f9fafb;
        padding: 1rem;
        border-radius: 8px;
      }

      .result-score-section {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1.5rem;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 12px;
        color: white;
      }

      .score-display {
        display: flex;
        flex-direction: column;
      }

      .score-label {
        font-size: 0.9rem;
        opacity: 0.9;
      }

      .score-value {
        font-size: 3rem;
        font-weight: 700;
        line-height: 1;
      }

      .meta-info {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        text-align: right;
        font-size: 0.9rem;
        opacity: 0.9;
      }

      .criteria-grid {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .criterion-item {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .criterion-header {
        display: flex;
        justify-content: space-between;
        font-weight: 500;
      }

      .criterion-bar {
        height: 8px;
        background: #e5e7eb;
        border-radius: 4px;
        overflow: hidden;
      }

      .criterion-fill {
        height: 100%;
        background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
        border-radius: 4px;
        transition: width 0.5s ease-out;
      }

      .feedback-section {
        margin-top: 1.5rem;
      }

      .feedback-text {
        line-height: 1.6;
        color: #333;
        background: #f0f9ff;
        padding: 1rem;
        border-radius: 8px;
        border-left: 4px solid #0ea5e9;
      }

      .result-content {
        line-height: 1.7;
        white-space: pre-wrap;
        background: #f9fafb;
        padding: 1.5rem;
        border-radius: 8px;
        font-family: 'SF Mono', Monaco, 'Cascadia Code', monospace;
        font-size: 0.95rem;
      }
    `}</style>
  </div>
);

interface AllCandidatesProps {
  candidates: CandidateWithEval[];
}

const AllCandidates: React.FC<AllCandidatesProps> = ({ candidates }) => (
  <div className="all-candidates">
    <div className="candidates-list">
      {candidates.map(({ candidate, evaluation }, index) => (
        <div key={candidate.id} className="candidate-row">
          <div className="candidate-rank">#{index + 1}</div>
          <div className="candidate-main">
            <div className="candidate-header">
              <span className="candidate-id">{candidate.id}</span>
              <span className="candidate-gen">Gen {candidate.generation}</span>
              {evaluation && (
                <span className={`candidate-score ${evaluation.score >= 80 ? 'good' : evaluation.score >= 60 ? 'medium' : 'low'}`}>
                  {evaluation.score}
                </span>
              )}
            </div>
            <div className="candidate-preview">
              {candidate.content.substring(0, 200)}...
            </div>
          </div>
        </div>
      ))}
    </div>

    <style jsx>{`
      .all-candidates {
        max-height: 600px;
        overflow-y: auto;
      }

      .candidates-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .candidate-row {
        display: flex;
        gap: 1rem;
        padding: 1rem;
        background: #f9fafb;
        border-radius: 8px;
        border-left: 4px solid #667eea;
      }

      .candidate-rank {
        font-weight: 700;
        font-size: 1.25rem;
        color: #667eea;
        min-width: 40px;
      }

      .candidate-main {
        flex: 1;
        min-width: 0;
      }

      .candidate-header {
        display: flex;
        gap: 0.75rem;
        align-items: center;
        margin-bottom: 0.5rem;
      }

      .candidate-id {
        font-weight: 500;
      }

      .candidate-gen {
        font-size: 0.85rem;
        color: #666;
        background: #e5e7eb;
        padding: 0.125rem 0.5rem;
        border-radius: 4px;
      }

      .candidate-score {
        margin-left: auto;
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
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `}</style>
  </div>
);

interface EvolutionHistoryProps {
  history: LoopState['history'];
}

const EvolutionHistory: React.FC<EvolutionHistoryProps> = ({ history }) => {
  const maxScore = Math.max(...history.map(h => h.bestScore), 100);

  return (
    <div className="evolution-history">
      <div className="chart-container">
        {history.map((entry, index) => (
          <div key={index} className="chart-bar-container">
            <div className="bar-label">Iteration {entry.iteration}</div>
            <div className="bar-wrapper">
              <div
                className="bar-fill"
                style={{ height: `${(entry.bestScore / maxScore) * 100}%` }}
              />
            </div>
            <div className="bar-score">{entry.bestScore}</div>
          </div>
        ))}
      </div>

      <div className="history-details">
        {history.map((entry, index) => (
          <div key={index} className="detail-item">
            <div className="detail-header">
              <span className="detail-title">Iteration {entry.iteration}</span>
              <span className="detail-score">{entry.bestScore}</span>
            </div>
            <div className="detail-meta">
              {entry.candidates.length} candidates generated
            </div>
          </div>
        ))}
      </div>

      <style jsx>{`
        .evolution-history {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .chart-container {
          display: flex;
          gap: 2rem;
          align-items: flex-end;
          justify-content: center;
          padding: 2rem;
          min-height: 250px;
        }

        .chart-bar-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
          width: 80px;
        }

        .bar-label {
          font-size: 0.85rem;
          color: #666;
        }

        .bar-wrapper {
          height: 150px;
          width: 100%;
          background: #f3f4f6;
          border-radius: 8px;
          display: flex;
          align-items: flex-end;
          overflow: hidden;
        }

        .bar-fill {
          width: 100%;
          background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
          border-radius: 8px 8px 0 0;
          transition: height 0.5s ease-out;
        }

        .bar-score {
          font-weight: 700;
          font-size: 1.25rem;
          color: #333;
        }

        .history-details {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .detail-item {
          padding: 1rem;
          background: #f9fafb;
          border-radius: 8px;
        }

        .detail-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.25rem;
        }

        .detail-title {
          font-weight: 500;
        }

        .detail-score {
          font-weight: 700;
          color: #667eea;
        }

        .detail-meta {
          font-size: 0.85rem;
          color: #666;
        }
      `}</style>
    </div>
  );
};
