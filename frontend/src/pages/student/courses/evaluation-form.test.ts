import { describe, expect, it } from 'vitest'
import type { Evaluation } from '../../../api/types'
import {
  evaluationValuesFrom,
  EXPERIENCE_MAX,
  toEvaluationPayload,
  validateEvaluation,
  type EvaluationFormValues,
} from './evaluation-form'

const valid: EvaluationFormValues = { difficulty: 'medium', recommended: 'no', experience: '  مشروع عملي مفيد.  ' }

describe('evaluation form', () => {
  it('requires the difficulty and the recommendation, not the text', () => {
    expect(validateEvaluation(evaluationValuesFrom(null))).toEqual({
      difficulty: 'اختر مستوى صعوبة المقرر.',
      recommended: 'حدّد إن كنت توصي بالمقرر.',
    })
    expect(validateEvaluation({ ...valid, experience: '' })).toEqual({})
  })

  it('limits the experience text', () => {
    expect(validateEvaluation({ ...valid, experience: 'ا'.repeat(EXPERIENCE_MAX) })).toEqual({})
    expect(validateEvaluation({ ...valid, experience: 'ا'.repeat(EXPERIENCE_MAX + 1) }).experience).toBeDefined()
  })

  it('builds the payload, with null for an empty text', () => {
    expect(toEvaluationPayload(valid)).toEqual({
      difficulty: 'medium',
      recommended: false,
      experience: 'مشروع عملي مفيد.',
    })
    expect(toEvaluationPayload({ ...valid, recommended: 'yes', experience: '   ' })).toEqual({
      difficulty: 'medium',
      recommended: true,
      experience: null,
    })
    expect(toEvaluationPayload(evaluationValuesFrom(null))).toBeNull()
  })

  it('reads the values of a saved evaluation', () => {
    const saved = { difficulty: 'hard', recommended: false, experience: null } as Evaluation
    expect(evaluationValuesFrom(saved)).toEqual({ difficulty: 'hard', recommended: 'no', experience: '' })
  })
})
