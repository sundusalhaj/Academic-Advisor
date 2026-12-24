import type { Difficulty, Evaluation, EvaluationPayload } from '../../../api/types'

export const EXPERIENCE_MAX = 1000

export interface EvaluationFormValues {
  difficulty: Difficulty | null
  recommended: 'yes' | 'no' | null
  experience: string
}

export type EvaluationField = keyof EvaluationFormValues
export type EvaluationErrors = Partial<Record<EvaluationField, string>>

export const EVALUATION_FIELDS: EvaluationField[] = ['difficulty', 'recommended', 'experience']

export function evaluationValuesFrom(evaluation: Evaluation | null): EvaluationFormValues {
  if (!evaluation) return { difficulty: null, recommended: null, experience: '' }
  return {
    difficulty: evaluation.difficulty,
    recommended: evaluation.recommended ? 'yes' : 'no',
    experience: evaluation.experience ?? '',
  }
}

export function validateEvaluation(values: EvaluationFormValues): EvaluationErrors {
  const errors: EvaluationErrors = {}
  if (!values.difficulty) errors.difficulty = 'اختر مستوى صعوبة المقرر.'
  if (!values.recommended) errors.recommended = 'حدّد إن كنت توصي بالمقرر.'
  if (values.experience.trim().length > EXPERIENCE_MAX)
    errors.experience = `يجب ألا يتجاوز النص ${EXPERIENCE_MAX} حرف.`
  return errors
}

export function toEvaluationPayload(values: EvaluationFormValues): EvaluationPayload | null {
  if (!values.difficulty || !values.recommended) return null
  return {
    difficulty: values.difficulty,
    recommended: values.recommended === 'yes',
    experience: values.experience.trim() || null,
  }
}
