/**
 * Character Error Rate (CER) evaluator for OCR benchmarks.
 */
export function normalizeOcrComparisonText(text: string): string {
  return (text || '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const s = Array.from(a);
  const t = Array.from(b);
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Uint32Array(n + 1);
  let curr = new Uint32Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const sc = s[i - 1];
    for (let j = 1; j <= n; j++) {
      const cost = sc === t[j - 1] ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      curr[j] = del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub;
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

export function computeCerPercent(
  expectedText: string,
  actualText: string
): { cerPercent: number; editDistance: number; refLength: number } {
  const ref = normalizeOcrComparisonText(expectedText);
  const hyp = normalizeOcrComparisonText(actualText);
  const refChars = Array.from(ref);
  if (refChars.length === 0) {
    return {
      cerPercent: hyp.length === 0 ? 0 : 100,
      editDistance: Array.from(hyp).length,
      refLength: 0,
    };
  }
  const dist = levenshteinDistance(ref, hyp);
  const cerPercent = Math.round((dist / refChars.length) * 10000) / 100;
  return {
    cerPercent,
    editDistance: dist,
    refLength: refChars.length,
  };
}
