import type { CourseGraph, CourseGraphEdge, CourseGraphNode } from '../../../../api/types'

export const NODE_WIDTH = 148
export const NODE_HEIGHT = 84
const NODE_GAP = 16
const LANE_WIDTH = 6
const LANE_GAP = 11
const ROW_GAP = 60
const PADDING = 14
export const LABEL_WIDTH = 82
const SWEEPS = 12

export interface PositionedCourse {
  course: CourseGraphNode
  row: number
  x: number
  y: number
}

export interface RoutedEdge extends CourseGraphEdge {
  id: string
  path: string
}

export interface GraphRow {
  semester: number
  y: number
  height: number
  totalHours: number
}

export interface GraphLayout {
  courses: PositionedCourse[]
  edges: RoutedEdge[]
  rows: GraphRow[]
  width: number
  height: number
}

interface Slot {
  course: CourseGraphNode | null
  row: number
  width: number
  x: number
  up: Slot[]
  down: Slot[]
}

const center = (slot: Slot) => slot.x + slot.width / 2
const gapBetween = (a: Slot, b: Slot) => (a.course && b.course ? NODE_GAP : LANE_GAP)

function packedOffsets(row: Slot[]): number[] {
  let offset = 0
  return row.map((slot, index) => {
    if (index > 0) offset += row[index - 1].width + gapBetween(row[index - 1], slot)
    return offset
  })
}

function packedWidth(row: Slot[]): number {
  return row.length === 0 ? 0 : packedOffsets(row)[row.length - 1] + row[row.length - 1].width
}

function place(row: Slot[], wanted: number[], width: number) {
  const offsets = packedOffsets(row)
  const blocks: { sum: number; weight: number; size: number }[] = []
  row.forEach((slot, index) => {
    const weight = slot.course ? 1 : 3
    blocks.push({ sum: (wanted[index] - offsets[index]) * weight, weight, size: 1 })
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1]
      const previous = blocks[blocks.length - 2]
      if (previous.sum / previous.weight <= last.sum / last.weight) break
      blocks.pop()
      previous.sum += last.sum
      previous.weight += last.weight
      previous.size += last.size
    }
  })
  const slack = width - packedWidth(row)
  let index = 0
  for (const block of blocks) {
    const shift = Math.min(slack, Math.max(0, block.sum / block.weight))
    for (let count = 0; count < block.size; count++, index++) row[index].x = offsets[index] + shift
  }
}

const average = (slots: Slot[]) => slots.reduce((total, slot) => total + center(slot), 0) / slots.length

function countCrossings(rows: Slot[][]): number {
  let crossings = 0
  for (const row of rows) {
    const segments = row.flatMap((slot) => slot.down.map((next) => [slot.x, next.x] as const))
    for (let a = 0; a < segments.length; a++)
      for (let b = a + 1; b < segments.length; b++)
        if ((segments[a][0] - segments[b][0]) * (segments[a][1] - segments[b][1]) < 0) crossings++
  }
  return crossings
}

function reduceCrossings(rows: Slot[][], width: number): Slot[][] {
  const pack = (row: Slot[]) => {
    const start = (width - packedWidth(row)) / 2
    packedOffsets(row).forEach((offset, index) => (row[index].x = start + offset))
  }
  rows.forEach(pack)
  let current = rows
  let best = rows
  let fewest = countCrossings(rows)
  for (let sweep = 0; sweep < SWEEPS && fewest > 0; sweep++) {
    const side = sweep % 2 === 0 ? 'up' : 'down'
    current = [...current]
    const order = current.map((_, index) => index)
    if (side === 'down') order.reverse()
    for (const index of order) {
      const key = new Map(current[index].map((slot) => [slot, slot[side].length ? average(slot[side]) : center(slot)]))
      current[index] = [...current[index]].sort((a, b) => key.get(a)! - key.get(b)!)
      pack(current[index])
    }
    const crossings = countCrossings(current)
    if (crossings < fewest) {
      fewest = crossings
      best = current
    }
  }
  best.forEach(pack)
  return best
}

function linePath(points: { x: number; top: number; bottom: number }[]): string {
  const round = (value: number) => Math.round(value * 10) / 10
  let path = `M${round(points[0].x)},${round(points[0].bottom)}`
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1]
    const to = points[index]
    const bend = Math.max(ROW_GAP / 2, Math.abs(to.top - from.bottom) / 2)
    path += ` C${round(from.x)},${round(from.bottom + bend)} ${round(to.x)},${round(to.top - bend)} ${round(to.x)},${round(to.top)}`
    if (index < points.length - 1) path += ` L${round(to.x)},${round(to.bottom)}`
  }
  return path
}

export function layoutCourseGraph(graph: CourseGraph): GraphLayout {
  const semesters = [...new Set(graph.nodes.map((node) => node.semester_number))].sort((a, b) => a - b)
  const rowOf = new Map(semesters.map((semester, index) => [semester, index]))
  let rows: Slot[][] = semesters.map(() => [])

  const slotOf = new Map<number, Slot>()
  for (const course of [...graph.nodes].reverse()) {
    const row = rowOf.get(course.semester_number)!
    const slot: Slot = { course, row, width: NODE_WIDTH, x: 0, up: [], down: [] }
    slotOf.set(course.id, slot)
    rows[row].push(slot)
  }

  const known = graph.edges.filter(
    ({ source, target }) => source !== target && slotOf.has(source) && slotOf.has(target),
  )

  const lanes = new Map<string, Slot>()
  const link = (from: Slot, to: Slot) => {
    if (from.down.includes(to)) return
    from.down.push(to)
    to.up.push(from)
  }
  const chains = known.map(({ source, target }) => {
    const chain = [slotOf.get(source)!]
    const end = slotOf.get(target)!
    for (let row = chain[0].row + 1; row < end.row; row++) {
      const key = `${source}:${row}`
      let lane = lanes.get(key)
      if (!lane) {
        lane = { course: null, row, width: LANE_WIDTH, x: 0, up: [], down: [] }
        lanes.set(key, lane)
        rows[row].push(lane)
      }
      link(chain[chain.length - 1], lane)
      chain.push(lane)
    }
    if (end.row > chain[0].row) link(chain[chain.length - 1], end)
    chain.push(end)
    return chain
  })

  const inner = Math.max(0, ...rows.map(packedWidth))
  rows = reduceCrossings(rows, inner)
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    const ordered = sweep % 2 === 0 ? rows : [...rows].reverse()
    for (const row of ordered) {
      const wanted = row.map((slot) => {
        const neighbours = [...slot.up, ...slot.down]
        return neighbours.length ? average(neighbours) - slot.width / 2 : slot.x
      })
      place(row, wanted, inner)
    }
  }

  const topOf = (row: number) => PADDING + row * (NODE_HEIGHT + ROW_GAP)
  return {
    courses: rows.flatMap((row, index) =>
      [...row].reverse().flatMap((slot) =>
        slot.course ? [{ course: slot.course, row: index, x: PADDING + slot.x, y: topOf(index) }] : [],
      ),
    ),
    edges: known.map(({ source, target }, index) => ({
      id: `${source}-${target}`,
      source,
      target,
      path: linePath(
        chains[index].map((slot) => ({
          x: PADDING + center(slot),
          top: topOf(slot.row),
          bottom: topOf(slot.row) + NODE_HEIGHT,
        })),
      ),
    })),
    rows: semesters.map((semester, index) => ({
      semester,
      y: topOf(index),
      height: NODE_HEIGHT,
      totalHours: graph.nodes
        .filter((node) => node.semester_number === semester)
        .reduce((total, node) => total + node.credit_hours, 0),
    })),
    width: inner + PADDING * 2 + LABEL_WIDTH,
    height: semesters.length === 0 ? 0 : topOf(semesters.length - 1) + NODE_HEIGHT + PADDING,
  }
}

export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'

export function neighbourCourse(layout: GraphLayout, courseId: number, key: ArrowKey): number | null {
  const current = layout.courses.find((item) => item.course.id === courseId)
  if (!current) return null
  const row = current.row + (key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0)
  let closest: PositionedCourse | null = null
  for (const item of layout.courses) {
    if (item.row !== row || item === current) continue
    if (key === 'ArrowLeft' && item.x > current.x) continue
    if (key === 'ArrowRight' && item.x < current.x) continue
    if (!closest || Math.abs(item.x - current.x) < Math.abs(closest.x - current.x)) closest = item
  }
  return closest?.course.id ?? null
}
