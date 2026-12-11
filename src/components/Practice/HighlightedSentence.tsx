import { Fragment } from 'react';

interface HighlightedSentenceProps {
  text: string;
  keywords: string[];
  highlight: boolean;
  className?: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightedSentence({
  text,
  keywords,
  highlight,
  className = 'font-serif text-lg leading-relaxed text-ink',
}: HighlightedSentenceProps) {
  if (!highlight || keywords.length === 0) {
    return <p lang="fr" className={`${className} break-words`}>{text}</p>;
  }

  const uniqueSorted = Array.from(new Set(keywords.filter((k) => k.trim().length > 0))).sort(
    (a, b) => b.length - a.length,
  );

  if (uniqueSorted.length === 0) {
    return <p lang="fr" className={`${className} break-words`}>{text}</p>;
  }

  const pattern = new RegExp(`(${uniqueSorted.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);

  return (
    <p lang="fr" className={`${className} break-words`}>
      {parts.map((part, idx) => {
        const isMatch = uniqueSorted.some((kw) => kw.toLowerCase() === part.toLowerCase());
        if (!isMatch) {
          return <Fragment key={idx}>{part}</Fragment>;
        }
        return (
          <mark
            key={idx}
            data-testid="signal-highlight"
            className="border-b-2 border-warn bg-warn-soft px-0.5 font-semibold text-ink"
          >
            {part}
          </mark>
        );
      })}
    </p>
  );
}
