import React, { useMemo } from 'react';

interface JsonLdCodeViewerProps {
  jsonLdString: string;
}

interface HighlightToken {
  text: string;
  className: string;
}

function tokenizeJsonLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  const regex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), className: 'text-code-muted' });
    }

    if (match[1] && match[2]) {
      tokens.push({ text: match[1], className: 'text-sky-300' });
      tokens.push({ text: match[2], className: 'text-code-muted' });
    } else if (match[1]) {
      tokens.push({ text: match[1], className: 'text-emerald-300' });
    } else if (match[3]) {
      tokens.push({ text: match[3], className: 'text-amber-300' });
    } else {
      tokens.push({ text: match[0], className: 'text-purple-300' });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), className: 'text-code-muted' });
  }

  return tokens;
}

export const JsonLdCodeViewer: React.FC<JsonLdCodeViewerProps> = ({ jsonLdString }) => {
  const lines = useMemo(() => jsonLdString.split('\n'), [jsonLdString]);

  return (
    <pre tabIndex={0} className="text-xs font-mono bg-code-bg text-code-text p-4 rounded-lg overflow-x-auto max-h-[460px] min-h-[260px] border border-code-border select-all leading-relaxed">
      <code>
        <span className="text-rose-300">{'<script type="application/ld+json">\n'}</span>
        {lines.map((line, idx) => (
          <React.Fragment key={idx}>
            {tokenizeJsonLine(line).map((tok, tIdx) => (
              <span key={tIdx} className={tok.className}>
                {tok.text}
              </span>
            ))}
            {'\n'}
          </React.Fragment>
        ))}
        <span className="text-rose-300">{'</script>'}</span>
      </code>
    </pre>
  );
};

export default JsonLdCodeViewer;
