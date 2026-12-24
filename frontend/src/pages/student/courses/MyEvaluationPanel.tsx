import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { CourseDetail, Evaluation } from '../../../api/types'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import {
  Alert,
  Button,
  Card,
  CardFooter,
  CardHeader,
  ErrorSummary,
  FieldError,
  HelpText,
  Label,
  SegmentedControl,
  Textarea,
  type ErrorSummaryItem,
} from '../../../components/ui'
import { DIFFICULTIES, difficultyLabels } from '../../../lib/evaluations'
import { formatDate } from '../../../lib/format'
import { useDeleteEvaluation, useSaveEvaluation } from '../../../queries/evaluations'
import {
  EVALUATION_FIELDS,
  evaluationValuesFrom,
  EXPERIENCE_MAX,
  toEvaluationPayload,
  validateEvaluation,
  type EvaluationErrors,
  type EvaluationField,
} from './evaluation-form'

export function MyEvaluationPanel({ course }: { course: CourseDetail }) {
  const [editing, setEditing] = useState(false)
  const evaluation = course.my_evaluation

  return (
    <Card>
      <CardHeader
        title="تقييمي للمقرر"
        description={
          course.can_evaluate ? 'يساعد تقييمك بقية الطلاب على اختيار مقرراتهم، ولا يظهر اسمك لهم.' : undefined
        }
      />
      {!course.can_evaluate && <NotAvailable course={course} />}
      {course.can_evaluate && (!evaluation || editing) ? (
        <EvaluationForm course={course} evaluation={evaluation} onClose={() => setEditing(false)} />
      ) : (
        evaluation && (
          <SavedEvaluation course={course} evaluation={evaluation} onEdit={() => setEditing(true)} />
        )
      )}
    </Card>
  )
}

function NotAvailable({ course }: { course: CourseDetail }) {
  const reason =
    course.my_status === 'failed'
      ? 'التقييم متاح لمن نجح في المقرر فقط، ونتيجتك المسجلة فيه «راسب».'
      : 'التقييم متاح لمن نجح في المقرر فقط، وهذا المقرر غير مسجل ضمن مقرراتك المنجزة.'
  return (
    <div className="px-5 py-4 text-[13px] leading-relaxed text-gray-700">
      <p>{reason}</p>
      {course.my_evaluation && <p>تقييمك السابق محفوظ، ولا يمكن تعديله أو حذفه إلا بعد تسجيل نجاحك في المقرر.</p>}
      <p className="mt-1">
        <Link to="/profile/courses" className="font-medium text-primary-700 hover:underline">
          تحديث المقررات المنجزة
        </Link>
      </p>
    </div>
  )
}

interface SavedEvaluationProps {
  course: CourseDetail
  evaluation: Evaluation
  onEdit: () => void
}

function SavedEvaluation({ course, evaluation, onEdit }: SavedEvaluationProps) {
  const deletion = useDeleteEvaluation(course.id)
  const [confirming, setConfirming] = useState(false)

  function confirmDelete() {
    setConfirming(false)
    deletion.mutate()
  }

  return (
    <>
      {deletion.isError && (
        <Alert variant="error" title="تعذّر حذف التقييم" className="mx-5 mt-4">
          {parseApiError(deletion.error).message}
        </Alert>
      )}
      <dl
        className={
          course.can_evaluate
            ? 'divide-y divide-gray-100 text-[13px]'
            : 'divide-y divide-gray-100 border-t border-gray-100 text-[13px]'
        }
      >
        <Row label="مستوى الصعوبة">{difficultyLabels[evaluation.difficulty]}</Row>
        <Row label="أوصي به">{evaluation.recommended ? 'نعم' : 'لا'}</Row>
        <Row label="تجربتي">
          {evaluation.experience ? (
            <span dir="auto" className="block leading-relaxed font-normal break-words whitespace-pre-line">
              {evaluation.experience}
            </span>
          ) : (
            <span className="font-normal text-gray-500">لم تكتب عن تجربتك.</span>
          )}
        </Row>
        <Row label="آخر تعديل">
          <span className="font-normal tabular-nums">{formatDate(evaluation.updated_at)}</span>
        </Row>
      </dl>
      {course.can_evaluate && (
        <CardFooter className="justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="text-red-700 hover:bg-red-50 hover:text-red-800"
            loading={deletion.isPending}
            onClick={() => setConfirming(true)}
          >
            حذف التقييم
          </Button>
          <Button variant="secondary" size="sm" disabled={deletion.isPending} onClick={onEdit}>
            تعديل التقييم
          </Button>
        </CardFooter>
      )}
      {confirming && (
        <ConfirmDialog
          title="حذف التقييم؟"
          confirmLabel="حذف التقييم"
          cancelLabel="إلغاء"
          destructive
          onConfirm={confirmDelete}
          onCancel={() => setConfirming(false)}
        >
          سيُحذف تقييمك لمقرر «{course.name}» ولن يدخل في إحصاءاته. يمكنك تقييمه من جديد لاحقاً.
        </ConfirmDialog>
      )}
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 px-5 py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900">{children}</dd>
    </div>
  )
}

interface EvaluationFormProps {
  course: CourseDetail
  evaluation: Evaluation | null
  onClose: () => void
}

function EvaluationForm({ course, evaluation, onClose }: EvaluationFormProps) {
  const [values, setValues] = useState(() => evaluationValuesFrom(evaluation))
  const [errors, setErrors] = useState<EvaluationErrors>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const mutation = useSaveEvaluation(course.id)

  const baseId = useId()
  const idFor = (field: EvaluationField) => `${baseId}-${field}`
  const errorIdFor = (field: EvaluationField) => `${baseId}-${field}-error`
  const focusSummary = () => requestAnimationFrame(() => summaryRef.current?.focus())

  function update(change: Partial<typeof values>) {
    setValues((previous) => ({ ...previous, ...change }))
    setErrors((previous) => {
      const next = { ...previous }
      for (const field of Object.keys(change)) delete next[field as EvaluationField]
      return next
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneralError(null)
    const clientErrors = validateEvaluation(values)
    setErrors(clientErrors)
    const payload = toEvaluationPayload(values)
    if (Object.keys(clientErrors).length > 0 || !payload) {
      focusSummary()
      return
    }

    mutation.mutate(payload, {
      onSuccess: onClose,
      onError: (error) => {
        const apiError = parseApiError(error)
        const fieldErrors: EvaluationErrors = {}
        for (const field of EVALUATION_FIELDS) {
          if (apiError.fieldErrors[field]) fieldErrors[field] = apiError.fieldErrors[field]
        }
        setErrors(fieldErrors)
        if (Object.keys(fieldErrors).length > 0) focusSummary()
        else setGeneralError(apiError.message)
      },
    })
  }

  const summaryItems: ErrorSummaryItem[] = EVALUATION_FIELDS.flatMap((field) => {
    const message = errors[field]
    return message ? [{ fieldId: idFor(field), message }] : []
  })

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="تقييم المقرر">
      <div className="space-y-4 px-5 py-4">
        <ErrorSummary ref={summaryRef} items={summaryItems} title="تعذّر حفظ التقييم. يرجى تصحيح ما يلي:" />
        {generalError && (
          <Alert variant="error" title="تعذّر حفظ التقييم">
            {generalError}
          </Alert>
        )}

        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <FieldTitle>مستوى الصعوبة</FieldTitle>
            <SegmentedControl
              id={idFor('difficulty')}
              name={idFor('difficulty')}
              legend="مستوى الصعوبة"
              value={values.difficulty}
              options={DIFFICULTIES.map((value) => ({
                value,
                label: difficultyLabels[value],
                disabled: mutation.isPending,
              }))}
              invalid={Boolean(errors.difficulty)}
              describedBy={errorIdFor('difficulty')}
              onChange={(difficulty) => update({ difficulty })}
            />
            <FieldError id={errorIdFor('difficulty')} message={errors.difficulty} />
          </div>
          <div>
            <FieldTitle>هل توصي به زملاءك؟</FieldTitle>
            <SegmentedControl
              id={idFor('recommended')}
              name={idFor('recommended')}
              legend="هل توصي به زملاءك؟"
              value={values.recommended}
              options={[
                { value: 'yes', label: 'نعم', disabled: mutation.isPending },
                { value: 'no', label: 'لا', disabled: mutation.isPending },
              ]}
              invalid={Boolean(errors.recommended)}
              describedBy={errorIdFor('recommended')}
              onChange={(recommended) => update({ recommended })}
            />
            <FieldError id={errorIdFor('recommended')} message={errors.recommended} />
          </div>
        </div>

        <div>
          <Label htmlFor={idFor('experience')} optional>
            تجربتك في المقرر
          </Label>
          <Textarea
            id={idFor('experience')}
            value={values.experience}
            maxLength={EXPERIENCE_MAX}
            disabled={mutation.isPending}
            invalid={Boolean(errors.experience)}
            aria-describedby={`${idFor('experience')}-hint ${errorIdFor('experience')}`}
            onChange={(event) => update({ experience: event.target.value })}
          />
          <HelpText id={`${idFor('experience')}-hint`}>
            ما الذي يفيد من سيدرس المقرر بعدك؟ يظهر النص لبقية الطلاب، فلا تذكر فيه أسماء.{' '}
            <span className="tabular-nums">
              ({values.experience.length} من {EXPERIENCE_MAX} حرف)
            </span>
          </HelpText>
          <FieldError id={errorIdFor('experience')} message={errors.experience} />
        </div>
      </div>
      <CardFooter className="justify-end">
        {evaluation && (
          <Button variant="ghost" size="sm" onClick={onClose} disabled={mutation.isPending}>
            إلغاء
          </Button>
        )}
        <Button type="submit" size="sm" loading={mutation.isPending}>
          {mutation.isPending ? 'جارٍ الحفظ…' : evaluation ? 'حفظ التعديل' : 'إرسال التقييم'}
        </Button>
      </CardFooter>
    </form>
  )
}

function FieldTitle({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1 text-[13px] font-medium text-gray-800" aria-hidden="true">
      {children}
      <span className="ms-0.5 text-red-700">*</span>
    </p>
  )
}
