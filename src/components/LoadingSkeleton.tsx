import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSkeletonProps {
  progressSteps?: string[];
  steps?: string[];
  durationPerStep?: number;
  liveStatus?: string;
  streamPreview?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  progressSteps,
  steps,
  durationPerStep = 2200,
  liveStatus,
  streamPreview,
}) => {
  const activeSteps = steps || progressSteps || [
    'Fetching keyword ideas…',
    'Analyzing search volume…',
    'Calculating difficulty…',
    'Auditing SERP competitors…',
  ];
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => (prev + 1) % activeSteps.length);
    }, durationPerStep);
    return () => clearInterval(interval);
  }, [activeSteps, durationPerStep]);

  return (
    <div className="min-h-[460px] bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
      {/* Progress Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl">
        <div className="flex items-center gap-3 min-w-0">
          <Loader2 className="w-5 h-5 text-primary animate-spin shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-blue-950 dark:text-blue-200 uppercase tracking-wider">
              AI &amp; Search Engine Intelligence
            </div>
            <div className="text-sm font-extrabold text-blue-700 dark:text-blue-300 transition-all truncate">
              {liveStatus || activeSteps[currentStepIndex]}
            </div>
          </div>
        </div>
        <div className="text-xs font-semibold text-blue-700 dark:text-blue-300 flex items-center gap-1.5 shrink-0">
          <span>{streamPreview ? 'Streaming live output…' : 'Calibrating live metrics…'}</span>
        </div>
      </div>

      {streamPreview && (
        <div className="rounded-xl border border-border bg-surface-2/80 p-3.5 text-xs font-mono text-text-muted max-h-28 overflow-hidden whitespace-pre-wrap break-words">
          {streamPreview}
        </div>
      )}

      {/* Metrics Row Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-surface-2 rounded-xl p-4 space-y-2 animate-pulse">
            <div className="h-3 bg-border rounded w-1/2"></div>
            <div className="h-6 bg-border rounded w-3/4"></div>
            <div className="h-2 bg-border rounded w-1/3"></div>
          </div>
        ))}
      </div>

      {/* Main Content Area Skeleton */}
      <div className="space-y-3 animate-pulse">
        <div className="h-4 bg-border rounded w-1/4"></div>
        <div className="h-10 bg-surface-2 rounded"></div>
        <div className="h-10 bg-surface-2 rounded"></div>
        <div className="h-10 bg-surface-2 rounded"></div>
        <div className="h-10 bg-surface-2 rounded"></div>
      </div>
    </div>
  );
};
