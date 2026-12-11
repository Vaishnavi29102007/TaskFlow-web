import { Loader2 } from 'lucide-react';

export const LoadingState = ({ label = 'Loading data...' }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="relative">
      <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-violet-400 animate-spin" />
      </div>
    </div>
    <p className="mt-4 text-sm font-medium text-slate-300">{label}</p>
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="glass-card p-6 border-rose-500/30 bg-rose-500/[0.06] text-center max-w-md mx-auto my-8">
    <p className="text-sm font-semibold text-rose-300">Something went wrong</p>
    <p className="text-xs text-slate-300 mt-1.5">{message || 'Unable to load records.'}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="btn-secondary mt-4 text-xs py-2 px-3">
        Try Again
      </button>
    )}
  </div>
);
