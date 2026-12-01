import React from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Layers,
  Database,
  BarChart,
  Headphones,
  CreditCard,
  Plus,
} from 'lucide-react';

export const IntegrationsView: React.FC = () => {
  const { integrations, toggleIntegration, showToast } = useRetention();

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'crm':
        return Database;
      case 'analytics':
        return BarChart;
      case 'support':
        return Headphones;
      case 'billing':
        return CreditCard;
      default:
        return Layers;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Integrations &amp; Data Sources
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Connect your CRM, telemetry events, support tickets, and subscription billing systems.
          </p>
        </div>

        <button
          onClick={() =>
            showToast('Integration Requested', 'Webhook and custom REST API setup documentation opened.', 'info')
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Connect Custom Webhook</span>
        </button>
      </div>

      {/* Grid of integrations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((integ) => {
          const Icon = getCategoryIcon(integ.category);
          return (
            <div
              key={integ.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-700">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{integ.name}</h3>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">
                        {integ.category}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full capitalize ${
                      integ.status === 'connected'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {integ.status}
                  </span>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">{integ.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  {integ.lastSync ? `Synced ${integ.lastSync}` : 'Never synced'}
                </span>

                <button
                  id={`btn-toggle-integ-${integ.id}`}
                  onClick={() => toggleIntegration(integ.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    integ.status === 'connected'
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {integ.status === 'connected' ? 'Disconnect' : 'Connect'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
