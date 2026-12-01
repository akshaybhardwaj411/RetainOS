import React, { useState } from 'react';
import { useRetention } from '../../context/RetentionContext';
import { Experiment } from '../../types/retention';
import {
  GitCompare,
  TrendingUp,
  Plus,
  CheckCircle2,
  Award,
  Sparkles,
} from 'lucide-react';

export const ExperimentsView: React.FC = () => {
  const { experiments, showToast } = useRetention();
  const [showNewExperimentModal, setShowNewExperimentModal] = useState(false);
  const [newExpName, setNewExpName] = useState('');
  const [variantAName, setVariantAName] = useState('15% Renewal Concession');
  const [variantBName, setVariantBName] = useState('Dedicated Solutions Architect (No Discount)');

  const handleCreateExperiment = () => {
    showToast(
      'A/B Test Created',
      `"${newExpName || 'Renewal Strategy Experiment'}" initiated with 50/50 randomized split.`,
      'success'
    );
    setShowNewExperimentModal(false);
    setNewExpName('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Intervention Experiments
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Compare retention strategies side-by-side to determine which interventions maximize preserved ARR.
          </p>
        </div>

        <button
          onClick={() => setShowNewExperimentModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New A/B Test</span>
        </button>
      </div>

      {/* New Experiment Modal */}
      {showNewExperimentModal && (
        <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-md space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-sm font-bold text-slate-900">Define New Retention Experiment</h2>
            <button
              onClick={() => setShowNewExperimentModal(false)}
              className="text-xs text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Experiment Hypothesis / Title
              </label>
              <input
                type="text"
                placeholder="e.g., Discount Concession vs Value-Add Architect"
                value={newExpName}
                onChange={(e) => setNewExpName(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Variant A (Control)
                </label>
                <input
                  type="text"
                  value={variantAName}
                  onChange={(e) => setVariantAName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Variant B (Challenger)
                </label>
                <input
                  type="text"
                  value={variantBName}
                  onChange={(e) => setVariantBName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleCreateExperiment}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg"
            >
              Launch Randomized Split Test
            </button>
          </div>
        </div>
      )}

      {/* Active Experiments Cards */}
      <div className="space-y-6">
        {experiments.map((exp) => (
          <div
            key={exp.id}
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{exp.name}</h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 uppercase border border-blue-200">
                    {exp.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Target: {exp.targetAudience} · Started {exp.startDate}
                </p>
              </div>

              {exp.winner && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                  <Award className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Outperforming Strategy: Variant {exp.winner}</span>
                </div>
              )}
            </div>

            {/* Comparison Split Columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {exp.variants.map((variant, idx) => {
                const isWinner = exp.winningVariantId === variant.id;
                return (
                  <div
                    key={variant.id}
                    className={`p-4 rounded-xl border ${
                      isWinner
                        ? 'border-emerald-300 bg-emerald-50/20'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">
                        {variant.name}
                      </span>
                      {isWinner && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Winner
                        </span>
                      )}
                      {variant.isControl && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                          Control
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Cohort Size</span>
                        <span className="font-bold text-slate-800">{variant.customerCount}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Response</span>
                        <span className="font-bold text-slate-800">{variant.responseRate}%</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Retention</span>
                        <span className="font-bold text-slate-900">{variant.retentionRate}%</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Saved ARR</span>
                        <span className="font-bold text-emerald-700">
                          ${(variant.revenueSaved / 1000).toFixed(0)}k
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
