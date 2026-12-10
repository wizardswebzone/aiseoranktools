import React from 'react';

interface ToolProgressBarProps {
  percent: number;
  label?: string;
}

export const ToolProgressBar: React.FC<ToolProgressBarProps> = ({ percent, label }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="space-y-1.5 w-full" aria-live="polite">
      <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
        <span className="truncate pr-2">{label || 'Processing...'}</span>
        <span className="font-mono font-bold text-text tabular-nums shrink-0">{clamped}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-label={label || 'Processing progress'}
        className="w-full h-2.5 rounded-full bg-surface-2 border border-border overflow-hidden"
      >
        <div
          className="h-full bg-primary transition-[width] duration-200 ease-out rounded-full"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
