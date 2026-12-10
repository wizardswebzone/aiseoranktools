import { describe, expect, it } from 'vitest';
import { AI_DETECTOR_BENCHMARK_SAMPLES } from '../../../tests/fixtures/aiDetectorFixtures';
import {
  AI_DETECTOR_BENCHMARK_SUMMARY,
  evaluateAiDetectorBenchmark,
  scoreTextStylometry,
} from '../aiDetectorScorer';

describe('AI Content Detector 100-Sample Benchmark (50 Human / 50 AI)', () => {
  it('evaluates 50 human and 50 AI texts and reports non-exaggerated accuracy, FPR, and FNR', () => {
    const humanSamples = AI_DETECTOR_BENCHMARK_SAMPLES.filter((s) => s.label === 'human');
    const aiSamples = AI_DETECTOR_BENCHMARK_SAMPLES.filter((s) => s.label === 'ai');

    expect(humanSamples).toHaveLength(50);
    expect(aiSamples).toHaveLength(50);

    const summary = evaluateAiDetectorBenchmark(AI_DETECTOR_BENCHMARK_SAMPLES);
    expect(summary.totalSamples).toBe(100);
    expect(summary.accuracyPct).toBe(AI_DETECTOR_BENCHMARK_SUMMARY.accuracyPct);
    expect(summary.falsePositiveRatePct).toBe(AI_DETECTOR_BENCHMARK_SUMMARY.falsePositiveRatePct);
    expect(summary.falseNegativeRatePct).toBe(AI_DETECTOR_BENCHMARK_SUMMARY.falseNegativeRatePct);
    expect(summary.accuracyPct).toBeGreaterThanOrEqual(85);
    expect(summary.accuracyPct).toBeLessThan(100);
  });

  it('produces well-bounded probabilities for individual human and AI exemplars', () => {
    const humanSample = AI_DETECTOR_BENCHMARK_SAMPLES.find((s) => s.label === 'human')!;
    const aiSample = AI_DETECTOR_BENCHMARK_SAMPLES.find((s) => s.label === 'ai')!;

    const hScore = scoreTextStylometry(humanSample.text);
    const aScore = scoreTextStylometry(aiSample.text);

    expect(hScore.aiProbability).toBeGreaterThanOrEqual(0);
    expect(hScore.aiProbability).toBeLessThanOrEqual(100);
    expect(aScore.aiProbability).toBeGreaterThan(hScore.aiProbability);
  });
});
