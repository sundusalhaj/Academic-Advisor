import { describe, expect, it } from 'vitest'
import { formatRelevance, groupByRelevance } from './relevance'

describe('relevance', () => {
  it('names the three levels', () => {
    expect([3, 2, 1].map(formatRelevance)).toEqual(['أساسي', 'مهم', 'مفيد'])
  })

  it('groups from core to useful and keeps the order inside a level', () => {
    const items = [
      { id: 1, relevance_level: 1 },
      { id: 2, relevance_level: 3 },
      { id: 3, relevance_level: 1 },
    ]
    expect(groupByRelevance(items).map(({ level, items: group }) => [level, group.map((item) => item.id)])).toEqual([
      [3, [2]],
      [1, [1, 3]],
    ])
  })
})
