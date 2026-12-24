import type { CourseGraphEdge } from '../../../../api/types'

export interface CourseChain {
  prerequisites: Set<number>
  dependents: Set<number>
}

function reachable(start: number, next: Map<number, number[]>): Set<number> {
  const found = new Set<number>()
  const queue = [start]
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const neighbour of next.get(id) ?? []) {
      if (neighbour === start || found.has(neighbour)) continue
      found.add(neighbour)
      queue.push(neighbour)
    }
  }
  return found
}

function collect(edges: CourseGraphEdge[], from: 'source' | 'target', to: 'source' | 'target') {
  const map = new Map<number, number[]>()
  for (const edge of edges) {
    const list = map.get(edge[from])
    if (list) list.push(edge[to])
    else map.set(edge[from], [edge[to]])
  }
  return map
}

export function courseChain(edges: CourseGraphEdge[], courseId: number): CourseChain {
  return {
    prerequisites: reachable(courseId, collect(edges, 'target', 'source')),
    dependents: reachable(courseId, collect(edges, 'source', 'target')),
  }
}

export type NodeRole = 'selected' | 'prerequisite' | 'dependent' | 'outside' | 'none'
export type EdgeRole = Exclude<NodeRole, 'selected'>

export function nodeRole(id: number, selectedId: number | null, chain: CourseChain | null): NodeRole {
  if (selectedId === null || !chain) return 'none'
  if (id === selectedId) return 'selected'
  if (chain.prerequisites.has(id)) return 'prerequisite'
  return chain.dependents.has(id) ? 'dependent' : 'outside'
}

export function edgeRole(edge: CourseGraphEdge, selectedId: number | null, chain: CourseChain | null): EdgeRole {
  if (selectedId === null || !chain) return 'none'
  const { source, target } = edge
  if (chain.prerequisites.has(source) && (target === selectedId || chain.prerequisites.has(target)))
    return 'prerequisite'
  if (chain.dependents.has(target) && (source === selectedId || chain.dependents.has(source))) return 'dependent'
  return 'outside'
}
