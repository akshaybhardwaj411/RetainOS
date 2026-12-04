import React, { useState } from 'react';
import { useRetention } from '../../context/RetentionContext';
import {
  Presentation,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  BookOpen,
  Sparkles,
  ShieldAlert,
  Cpu,
  Layers,
  CheckCircle2,
  FileText,
  Users,
  BarChart3,
  Download,
} from 'lucide-react';

export const PresentationView: React.FC = () => {
  const { customers, currentOrganization } = useRetention();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: 'RetainOS: AI-Powered Customer Retention Platform',
      subtitle: 'College Project Evaluation Deck',
      category: 'Project Overview',
      icon: Presentation,
      content: (
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-gradient-to-br from-blue-900 to-indigo-950 text-white shadow-xl">
            <h3 className="text-2xl font-bold mb-2">RetainOS Enterprise Retention OS</h3>
            <p className="text-blue-200 text-sm leading-relaxed">
              An intelligent, full-stack customer success and churn prediction platform built to identify at-risk Annual Recurring Revenue (ARR), analyze ML risk weights, and automate personalized AI retention playbooks.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              <span className="px-3 py-1 rounded-full bg-blue-700/60 text-blue-100 font-medium">React 19 & TypeScript</span>
              <span className="px-3 py-1 rounded-full bg-indigo-700/60 text-indigo-100 font-medium">Express & TypeScript Backend</span>
              <span className="px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-100 font-medium">Logistic Regression ML Engine</span>
              <span className="px-3 py-1 rounded-full bg-amber-700/60 text-amber-100 font-medium">Google Gemini AI Integration</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="text-xs font-semibold text-blue-600 uppercase mb-1">Active Accounts</div>
              <div className="text-2xl font-bold text-slate-900">{customers.length.toLocaleString()} Customers</div>
              <p className="text-xs text-slate-500 mt-1">Loaded in workspace storage</p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="text-xs font-semibold text-emerald-600 uppercase mb-1">Total Monitored ARR</div>
              <div className="text-2xl font-bold text-slate-900">
                ${customers.reduce((acc, c) => acc + c.customerValue, 0).toLocaleString()}
              </div>
              <p className="text-xs text-slate-500 mt-1">Real-time revenue tracking</p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
              <div className="text-xs font-semibold text-rose-600 uppercase mb-1">Risk Coverage</div>
              <div className="text-2xl font-bold text-slate-900">
                {customers.filter(c => c.riskLevel === 'critical' || c.riskLevel === 'at-risk').length} At-Risk Accounts
              </div>
              <p className="text-xs text-slate-500 mt-1">Prioritized in Action Center</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Problem Statement & Motivation',
      subtitle: 'Why Traditional Customer Success Fails',
      category: 'Motivation',
      icon: ShieldAlert,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-rose-50 border border-rose-200/80">
              <h4 className="font-bold text-rose-900 mb-2 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                The SaaS Churn Crisis
              </h4>
              <ul className="space-y-2 text-xs text-rose-800">
                <li>• Acquiring a new customer costs 5x more than retaining an existing one.</li>
                <li>• Customer churn often goes unnoticed until cancellation notices arrive.</li>
                <li>• Customer Success Managers (CSMs) drown in manual spreadsheets without unified telemetry.</li>
              </ul>
            </div>
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200/80">
              <h4 className="font-bold text-emerald-900 mb-2 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                The RetainOS Solution
              </h4>
              <ul className="space-y-2 text-xs text-emerald-800">
                <li>• Proactive churn prediction using custom L2-Regularized Logistic Regression.</li>
                <li>• AI-powered root-cause risk explanations via Google Gemini.</li>
                <li>• Automated retention playbooks with execution tracking and revenue saved metrics.</li>
              </ul>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <h5 className="font-bold text-slate-800 text-sm mb-1">Key Evaluation Highlights</h5>
            <p className="text-xs text-slate-600">
              RetainOS bridges the gap between raw customer telemetry (logins, support tickets, ARR) and actionable executive intervention, providing a complete end-to-end retention workflow for enterprise teams.
            </p>
          </div>
        </div>
      ),
    },
    {
      title: 'System Architecture & Tech Stack',
      subtitle: 'Modern Full-Stack Web Application',
      category: 'Architecture',
      icon: Cpu,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 mb-3">
                <Layers className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">Frontend Layer</h4>
              <p className="text-xs text-slate-600">
                React 19 SPA powered by Vite, Tailwind CSS v4, Lucide icons, and robust client-side routing with hash history synchronization.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 mb-3">
                <Cpu className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">Backend Server</h4>
              <p className="text-xs text-slate-600">
                Node.js & Express server with TypeScript supporting API proxy routes, caching, and server-side Gemini SDK integration.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 mb-3">
                <FileText className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">Data & Persistence</h4>
              <p className="text-xs text-slate-600">
                IndexedDB & localStorage workspace storage layer supporting full CRUD, CSV bulk import, and model state persistence.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Machine Learning Churn Model',
      subtitle: 'Custom L2-Regularized Logistic Regression',
      category: 'Data Science',
      icon: BarChart3,
      content: (
        <div className="space-y-4">
          <div className="p-5 rounded-xl bg-white border border-slate-200">
            <h4 className="font-bold text-slate-900 mb-3">Model Specifications & Training Pipeline</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-semibold text-slate-800">Algorithm:</span> L2-Regularized Logistic Regression trained via Gradient Descent on normalized workspace features.
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-semibold text-slate-800">Key Features:</span> Days inactive, open support tickets, WAU drop percentage, license utilization, and ARR value.
                </div>
              </div>
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-semibold text-slate-800">Evaluation Metrics:</span> Empirical ROC-AUC score, Precision, Recall, and confusion matrix computed dynamically.
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-semibold text-slate-800">Interpretability:</span> Direct weight inspection showing exact positive and negative feature contributions.
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Gemini AI Integration',
      subtitle: 'Advanced Generative Intelligence via @google/genai',
      category: 'Artificial Intelligence',
      icon: Sparkles,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-blue-50 border border-blue-200">
              <h4 className="font-bold text-blue-900 mb-2">AI Risk Explanation</h4>
              <p className="text-xs text-blue-800 leading-relaxed">
                Synthesizes telemetry metrics and ML feature weights into crisp 2-3 sentence root-cause summaries and 3 actionable risk drivers for Customer Success Managers.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-indigo-50 border border-indigo-200">
              <h4 className="font-bold text-indigo-900 mb-2">Personalized Retention Emails</h4>
              <p className="text-xs text-indigo-800 leading-relaxed">
                Generates tailored outreach drafts matching custom tone settings (Empathetic, Concise, ROI-focused) with structured JSON schema responses.
              </p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
            <span className="font-semibold">Robust Fallback Architecture:</span> Includes server-side caching and intelligent fallback generation to guarantee 100% reliability during live faculty evaluations even if API keys or rate limits fluctuate.
          </div>
        </div>
      ),
    },
    {
      title: 'Core Workflows & Examiner Guide',
      subtitle: 'Walkthrough of Key Features',
      category: 'Demonstration',
      icon: Users,
      content: (
        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-lg bg-white border border-slate-200 flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold shrink-0">1</div>
            <div>
              <span className="font-bold text-slate-900">Customer Management:</span> Add, edit, delete with confirmation, search, filter, and view detailed 360 customer profiles with live timeline and metrics.
            </div>
          </div>
          <div className="p-3 rounded-lg bg-white border border-slate-200 flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold shrink-0">2</div>
            <div>
              <span className="font-bold text-slate-900">CSV Bulk Import:</span> Upload customer datasets with automatic column mapping, validation, duplicate prevention, and instant directory refresh.
            </div>
          </div>
          <div className="p-3 rounded-lg bg-white border border-slate-200 flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold shrink-0">3</div>
            <div>
              <span className="font-bold text-slate-900">Action Center & Execution:</span> Execute tailored retention playbooks, track status, and view real-time revenue impact calculations.
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Conclusion & Future Scope',
      subtitle: 'Project Summary',
      category: 'Conclusion',
      icon: CheckCircle2,
      content: (
        <div className="space-y-5">
          <div className="p-6 rounded-xl bg-emerald-900 text-white">
            <h4 className="text-xl font-bold mb-2">Project Success & Readiness</h4>
            <p className="text-emerald-200 text-xs leading-relaxed">
              RetainOS successfully delivers a production-grade, fully functional customer retention and churn prediction platform that meets all academic evaluation requirements with robust data persistence and AI capabilities.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
            <span className="font-bold text-slate-900">Future Enhancements:</span> Automated webhook integrations with CRM platforms (Salesforce, HubSpot), advanced time-series churn forecasting, and multi-tenant enterprise RBAC permissions.
          </div>
        </div>
      ),
    },
  ];

  const slide = slides[currentSlide];
  const IconComponent = slide.icon;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
            <Presentation className="w-4 h-4" />
            <span>College Project Presentation Deck</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">RetainOS Evaluation Slides</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Main Slide Viewer */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden flex flex-col min-h-[480px]">
        {/* Slide Top Bar */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <IconComponent className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">{slide.category}</span>
              <h3 className="text-sm font-bold text-slate-900">{slide.title}</h3>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-200 text-slate-700">
            Slide {currentSlide + 1} of {slides.length}
          </span>
        </div>

        {/* Slide Body */}
        <div className="p-8 flex-1 flex flex-col justify-center">
          <div className="max-w-3xl mx-auto w-full space-y-4">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-slate-900">{slide.title}</h2>
              <p className="text-sm text-slate-500 mt-1">{slide.subtitle}</p>
            </div>
            {slide.content}
          </div>
        </div>

        {/* Slide Navigation Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={() => setCurrentSlide((prev) => Math.max(0, prev - 1))}
            disabled={currentSlide === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold disabled:opacity-40 hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  currentSlide === idx ? 'bg-blue-600 w-6' : 'bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => setCurrentSlide((prev) => Math.min(slides.length - 1, prev + 1))}
            disabled={currentSlide === slides.length - 1}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-40 hover:bg-blue-700 transition-colors shadow-xs"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
