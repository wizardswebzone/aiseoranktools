import React from 'react';
import { TrendingUp } from 'lucide-react';

interface TrendPoint {
  month: string;
  searches: number;
}

interface KeywordTrendChartProps {
  countryName: string;
  historicalTrend: TrendPoint[];
}

export const KeywordTrendChart: React.FC<KeywordTrendChartProps> = ({
  countryName,
  historicalTrend,
}) => {
  const maxVal = Math.max(1, ...historicalTrend.map((x) => x.searches));

  return (
    <div className="bg-surface border border-border rounded-xl p-5 shadow-xs space-y-3 min-h-[228px]">
      <div className="flex items-center justify-between border-b border-border pb-2.5">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-bold text-text uppercase tracking-wider">
            12-Month Search Volume Trend &amp; Seasonality ({countryName})
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
          +14% YoY Growth
        </span>
      </div>

      <div className="pt-2">
        <div className="h-40 flex items-end gap-1.5 sm:gap-2.5 border-b border-border pb-2">
          {historicalTrend.map((t, idx) => {
            const heightPercent = Math.max(12, Math.round((t.searches / maxVal) * 100));
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1 group h-full justify-end">
                <div className="opacity-0 group-hover:opacity-100 text-[10px] font-bold text-text transition-opacity">
                  {t.searches >= 1000 ? (t.searches / 1000).toFixed(1) + 'K' : t.searches}
                </div>
                <div
                  className="w-full bg-primary hover:bg-primary-hover rounded-t transition-all group-hover:scale-y-105"
                  style={{ height: `${heightPercent}%` }}
                ></div>
                <span className="text-[9px] sm:text-[10px] text-text-muted font-semibold truncate max-w-full">
                  {t.month.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default KeywordTrendChart;
