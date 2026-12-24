import { describe, expect, it } from 'vitest'
import type { CourseGraph, CourseGraphNode } from '../../../../api/types'
import { courseChain, edgeRole, nodeRole } from './course-chain'
import { LABEL_WIDTH, layoutCourseGraph, neighbourCourse, NODE_HEIGHT, NODE_WIDTH } from './graph-layout'

function node(id: number, semester: number): CourseGraphNode {
  return {
    id,
    code: `C${id}`,
    name: `مقرر ${id}`,
    semester_number: semester,
    credit_hours: 3,
    status: null,
    in_career_path: false,
  }
}

const edges = [
  { source: 1, target: 3 },
  { source: 2, target: 3 },
  { source: 3, target: 5 },
  { source: 5, target: 6 },
  { source: 4, target: 6 },
]

describe('courseChain', () => {
  it('follows prerequisites and dependents all the way', () => {
    const chain = courseChain(edges, 3)
    expect([...chain.prerequisites].sort()).toEqual([1, 2])
    expect([...chain.dependents].sort()).toEqual([5, 6])
  })

  it('leaves out siblings: another prerequisite of a dependent is not in the chain', () => {
    const chain = courseChain(edges, 3)
    expect(nodeRole(4, 3, chain)).toBe('outside')
    expect(edgeRole({ source: 4, target: 6 }, 3, chain)).toBe('outside')
  })

  it('gives every node and edge its role', () => {
    const chain = courseChain(edges, 3)
    expect([3, 1, 6].map((id) => nodeRole(id, 3, chain))).toEqual(['selected', 'prerequisite', 'dependent'])
    expect(edges.slice(0, 4).map((edge) => edgeRole(edge, 3, chain))).toEqual([
      'prerequisite',
      'prerequisite',
      'dependent',
      'dependent',
    ])
    expect(nodeRole(1, null, null)).toBe('none')
  })

  it('is empty for a course without edges and survives a cycle', () => {
    expect(courseChain(edges, 99)).toEqual({ prerequisites: new Set(), dependents: new Set() })
    const cycle = [
      { source: 1, target: 2 },
      { source: 2, target: 1 },
    ]
    expect(courseChain(cycle, 1).prerequisites).toEqual(new Set([2]))
  })
})

describe('layoutCourseGraph', () => {
  const graph: CourseGraph = {
    nodes: [node(1, 1), node(2, 1), node(7, 1), node(3, 2), node(4, 2), node(5, 3), node(6, 5)],
    edges: [...edges, { source: 1, target: 6 }, { source: 1, target: 404 }],
  }
  const layout = layoutCourseGraph(graph)
  const at = (id: number) => layout.courses.find((item) => item.course.id === id)!

  it('puts each semester in its own row, in ascending order', () => {
    expect(layout.rows.map((row) => row.semester)).toEqual([1, 2, 3, 5])
    expect(at(1).y).toBe(at(7).y)
    expect(at(3).y).toBeGreaterThanOrEqual(at(1).y + NODE_HEIGHT)
    expect(at(6).y).toBe(layout.rows[3].y)
    expect(layout.rows[0].totalHours).toBe(9)
  })

  it('never overlaps courses and keeps them inside the canvas, clear of the row names', () => {
    for (const a of layout.courses) {
      expect(a.x).toBeGreaterThanOrEqual(0)
      expect(a.x + NODE_WIDTH).toBeLessThanOrEqual(layout.width - LABEL_WIDTH)
      for (const b of layout.courses) {
        if (a !== b && a.row === b.row) expect(Math.abs(a.x - b.x)).toBeGreaterThan(NODE_WIDTH)
      }
    }
  })

  it('draws every known edge once and skips courses outside the graph', () => {
    expect(layout.edges.map((edge) => edge.id)).toEqual(['1-3', '2-3', '3-5', '5-6', '4-6', '1-6'])
  })

  it('routes an edge that skips a semester around the courses of that semester', () => {
    const path = layout.edges.find((edge) => edge.id === '1-6')!.path
    const lanes = [...path.matchAll(/ L([\d.]+),([\d.]+)/g)].map((match) => [Number(match[1]), Number(match[2])])
    expect(lanes).toHaveLength(2)
    for (const [x, bottom] of lanes) {
      const row = layout.courses.filter((item) => item.y + NODE_HEIGHT === bottom)
      expect(row.length).toBeGreaterThan(0)
      for (const item of row) expect(x < item.x || x > item.x + NODE_WIDTH).toBe(true)
    }
  })

  it('handles an empty graph and an edge inside one semester', () => {
    expect(layoutCourseGraph({ nodes: [], edges: [] })).toMatchObject({ courses: [], edges: [], height: 0 })
    const same = layoutCourseGraph({ nodes: [node(1, 1), node(2, 1)], edges: [{ source: 1, target: 2 }] })
    expect(same.edges).toHaveLength(1)
  })

  it('moves between courses with the arrow keys', () => {
    const [right, middle] = layout.courses.filter((item) => item.row === 0)
    expect(right.x).toBeGreaterThan(middle.x)
    expect(neighbourCourse(layout, right.course.id, 'ArrowLeft')).toBe(middle.course.id)
    expect(neighbourCourse(layout, middle.course.id, 'ArrowRight')).toBe(right.course.id)
    expect(neighbourCourse(layout, right.course.id, 'ArrowRight')).toBeNull()
    expect(neighbourCourse(layout, 5, 'ArrowDown')).toBe(6)
    expect(neighbourCourse(layout, 6, 'ArrowDown')).toBeNull()
  })
})
