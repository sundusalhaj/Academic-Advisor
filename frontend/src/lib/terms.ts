import type { Term } from '../api/types'

export const termLabels: Record<Term, string> = { regular: 'فصل عادي', summer: 'فصل صيفي' }

export const termOptions: { value: Term; label: string }[] = [
  { value: 'regular', label: termLabels.regular },
  { value: 'summer', label: termLabels.summer },
]

export function parseTerm(value: string | null): Term {
  return value === 'summer' ? 'summer' : 'regular'
}
