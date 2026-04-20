import React, { useState } from 'react';
import { Task, DEFAULT_CONFIG } from '../core/types';
import { ViewProps } from './types';

export const TaskInput: React.FC<ViewProps> = ({ state, onStart }) => {
  const [description, setDescription] = useState('');
  const [context, setContext] = useState('');
  const [numCandidates, setNumCandidates] = useState(DEFAULT_CONFIG.numCandidates);
  const [maxIterations, setMaxIterations] = useState(DEFAULT_CONFIG.maxIterations);
  const [targetScore, setTargetScore] = useState(DEFAULT_CONFIG.targetScore);
  const [temperature, setTemperature] = useState(DEFAULT_CONFIG.temperature);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    const task: Task = {
      id: `task-${Date.now()}`,
      description: description.trim(),
      context: context.trim() || undefined,
      config: {
        numCandidates,
        maxIterations,
        targetScore,
        temperature,
      },
    };

    onStart?.(task);
  };

  return (
    <div className="task-input-container">
      <div className="header">
        <h1>Ralph Loop</h1>
        <p className="subtitle">Generate, evaluate, and iterate to produce better outputs</p>
      </div>

      <form onSubmit={handleSubmit} className="task-form">
        <div className="form-section">
          <label htmlFor="description">Task Description *</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you want to accomplish..."
            rows={4}
            required
          />
        </div>

        <div className="form-section">
          <label htmlFor="context">Additional Context (Optional)</label>
          <textarea
            id="context"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Any background information, constraints, or examples..."
            rows={3}
          />
        </div>

        <details className="advanced-settings">
          <summary>Advanced Configuration</summary>

          <div className="config-grid">
            <div className="config-item">
              <label>Number of Candidates: {numCandidates}</label>
              <input
                type="range"
                min="2"
                max="5"
                value={numCandidates}
                onChange={(e) => setNumCandidates(Number(e.target.value))}
              />
              <span className="help-text">More candidates = more diversity</span>
            </div>

            <div className="config-item">
              <label>Max Iterations: {maxIterations}</label>
              <input
                type="range"
                min="1"
                max="5"
                value={maxIterations}
                onChange={(e) => setMaxIterations(Number(e.target.value))}
              />
              <span className="help-text">More iterations = more refinement</span>
            </div>

            <div className="config-item">
              <label>Target Score: {targetScore}</label>
              <input
                type="range"
                min="50"
                max="100"
                value={targetScore}
                onChange={(e) => setTargetScore(Number(e.target.value))}
              />
              <span className="help-text">Loop stops early if this score is reached</span>
            </div>

            <div className="config-item">
              <label>Temperature: {temperature.toFixed(1)}</label>
              <input
                type="range"
                min="0.1"
                max="1.5"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
              />
              <span className="help-text">Higher = more creative, Lower = more focused</span>
            </div>
          </div>
        </details>

        <button type="submit" className="start-button" disabled={!description.trim()}>
          Start Ralph Loop
        </button>
      </form>

      <style jsx>{`
        .task-input-container {
          max-width: 700px;
          margin: 0 auto;
          padding: 2rem;
        }

        .header {
          text-align: center;
          margin-bottom: 2.5rem;
        }

        .header h1 {
          font-size: 2.5rem;
          font-weight: 700;
          margin-bottom: 0.5rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .subtitle {
          color: #666;
          font-size: 1.1rem;
        }

        .task-form {
          background: white;
          border-radius: 12px;
          padding: 2rem;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
        }

        .form-section {
          margin-bottom: 1.5rem;
        }

        .form-section label {
          display: block;
          font-weight: 600;
          margin-bottom: 0.5rem;
          color: #333;
        }

        .form-section textarea {
          width: 100%;
          padding: 0.75rem;
          border: 2px solid #e5e7eb;
          border-radius: 8px;
          font-size: 1rem;
          font-family: inherit;
          resize: vertical;
          transition: border-color 0.2s;
        }

        .form-section textarea:focus {
          outline: none;
          border-color: #667eea;
        }

        .advanced-settings {
          margin: 1.5rem 0;
          padding: 1rem;
          background: #f9fafb;
          border-radius: 8px;
        }

        .advanced-settings summary {
          cursor: pointer;
          font-weight: 600;
          color: #667eea;
        }

        .config-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
          margin-top: 1.5rem;
        }

        .config-item label {
          display: block;
          font-weight: 500;
          margin-bottom: 0.5rem;
        }

        .config-item input[type="range"] {
          width: 100%;
        }

        .help-text {
          display: block;
          font-size: 0.85rem;
          color: #666;
          margin-top: 0.25rem;
        }

        .start-button {
          width: 100%;
          padding: 1rem;
          font-size: 1.1rem;
          font-weight: 600;
          color: white;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .start-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 12px rgba(102, 126, 234, 0.4);
        }

        .start-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};
