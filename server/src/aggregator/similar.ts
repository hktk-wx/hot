const STOPWORDS = new Set([
  '的', '了', '和', '与', '是', '在', '及', '为', '个', '新', '被', '将', '或', '等', '这', '那', '又', '也', '就',
  'a', 'an', 'the', 'of', 'and', 'to', 'in', 'for', 'on', 'with', 'is', 'at', 'by', 'as', 'it', 'from',
]);

function tokens(s: string): Set<string> {
  const parts = s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return new Set(parts.filter((x) => x.length > 1 && !STOPWORDS.has(x)));
}

export function textSimilarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const x of ta) if (tb.has(x)) inter += 1;
  return inter / (ta.size + tb.size - inter);
}
