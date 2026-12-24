export const relevanceLabels: Record<number, string> = { 3: 'أساسي', 2: 'مهم', 1: 'مفيد' }

export function formatRelevance(level: number): string {
  return relevanceLabels[level] ?? String(level)
}

export function groupByRelevance<T extends { relevance_level: number }>(items: T[]): { level: number; items: T[] }[] {
  const groups = new Map<number, T[]>()
  for (const item of items) {
    const group = groups.get(item.relevance_level)
    if (group) group.push(item)
    else groups.set(item.relevance_level, [item])
  }
  return [...groups.entries()].sort(([a], [b]) => b - a).map(([level, group]) => ({ level, items: group }))
}
