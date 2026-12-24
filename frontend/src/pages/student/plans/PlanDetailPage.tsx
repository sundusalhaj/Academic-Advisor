import { ArrowRight, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { parseApiError } from '../../../api/errors'
import type { StudyPlan } from '../../../api/types'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { CourseCode } from '../../../components/CourseStatusBadge'
import { QueryError } from '../../../components/QueryError'
import {
  Alert,
  Button,
  buttonClasses,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Skeleton,
  Table,
  Td,
  Th,
} from '../../../components/ui'
import { formatCourseCount, formatDate, formatHourCount, formatSemester } from '../../../lib/format'
import { termLabels } from '../../../lib/terms'
import { useDeletePlan, usePlan } from '../../../queries/plans'

const backLink = (
  <Link to="/plans" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
    <ArrowRight className="size-4" aria-hidden="true" />
    العودة إلى الخطط
  </Link>
)

export function PlanDetailPage() {
  const id = Number(useParams().planId)
  const validId = Number.isInteger(id) && id > 0
  const plan = usePlan(id)

  if (!validId || (plan.isError && parseApiError(plan.error).status === 404)) {
    return (
      <Card>
        <EmptyState
          title="الخطة غير موجودة"
          description="ربما حُذفت هذه الخطة أو أن الرابط غير صحيح."
          action={backLink}
        />
      </Card>
    )
  }

  if (plan.isError) {
    return (
      <Card>
        <QueryError
          error={plan.error}
          onRetry={() => void plan.refetch()}
          retrying={plan.isFetching}
          title="تعذّر تحميل الخطة"
        />
      </Card>
    )
  }

  if (!plan.data) return <DetailSkeleton />
  return <PlanDetails plan={plan.data} />
}

function PlanDetails({ plan }: { plan: StudyPlan }) {
  const navigate = useNavigate()
  const deletion = useDeletePlan()
  const [confirming, setConfirming] = useState(false)

  function confirmDelete() {
    setConfirming(false)
    deletion.mutate(plan.id, { onSuccess: () => void navigate('/plans', { replace: true }) })
  }

  return (
    <>
      <PageHeader
        title={`خطة ${formatSemester(plan.target_semester)}`}
        description={`${termLabels[plan.term]}، حُفظت في ${formatDate(plan.created_at)}.`}
        actions={
          <>
            {backLink}
            <Button
              variant="ghost"
              size="sm"
              className="text-red-700 hover:bg-red-50 hover:text-red-800"
              loading={deletion.isPending}
              onClick={() => setConfirming(true)}
            >
              {!deletion.isPending && <Trash2 className="size-4" aria-hidden="true" />}
              حذف الخطة
            </Button>
          </>
        }
      />

      {deletion.isError && (
        <Alert variant="error" title="تعذّر حذف الخطة" className="mb-4">
          {parseApiError(deletion.error).message}
        </Alert>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader title="مقررات الخطة" />
          <Table className="min-w-[520px]" aria-label="مقررات الخطة">
            <thead>
              <tr>
                <Th className="w-28">الرمز</Th>
                <Th>اسم المقرر</Th>
                <Th className="w-32">الفصل في الخطة</Th>
                <Th numeric className="w-20">
                  الساعات
                </Th>
              </tr>
            </thead>
            <tbody>
              {plan.courses.map((course) => (
                <tr key={course.id} className="transition-colors hover:bg-gray-50">
                  <Td>
                    <CourseCode code={course.code} />
                  </Td>
                  <Td>
                    <Link
                      to={`/courses/${course.id}`}
                      className="font-medium text-gray-900 hover:text-primary-700 hover:underline"
                    >
                      {course.name}
                    </Link>
                  </Td>
                  <Td className="whitespace-nowrap">{formatSemester(course.semester_number)}</Td>
                  <Td numeric>{course.credit_hours}</Td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 text-[13px] font-semibold text-gray-900">
                <td colSpan={3} className="px-4 py-2.5">
                  المجموع
                </td>
                <td className="px-4 py-2.5 text-center tabular-nums">{plan.total_credit_hours}</td>
              </tr>
            </tfoot>
          </Table>
        </Card>

        <Card>
          <CardHeader title="بيانات الخطة" />
          <dl className="divide-y divide-gray-100 text-[13px]">
            <InfoRow label="الفصل المستهدف">{formatSemester(plan.target_semester)}</InfoRow>
            <InfoRow label="نوع الفصل">{termLabels[plan.term]}</InfoRow>
            <InfoRow label="عدد المقررات">{formatCourseCount(plan.courses.length)}</InfoRow>
            <InfoRow label="مجموع الساعات">{formatHourCount(plan.total_credit_hours)}</InfoRow>
            <InfoRow label="الحد الأعلى حالياً">{formatHourCount(plan.max_credit_hours)}</InfoRow>
          </dl>
          {plan.total_credit_hours > plan.max_credit_hours && (
            <p className="border-t border-gray-100 px-5 py-2.5 text-xs leading-relaxed text-gray-500">
              يُحسب الحد الأعلى من معدلك الحالي، وقد حُفظت هذه الخطة عندما كان الحد أعلى.
            </p>
          )}
        </Card>
      </div>

      {confirming && (
        <ConfirmDialog
          title="حذف الخطة؟"
          confirmLabel="حذف الخطة"
          cancelLabel="إلغاء"
          destructive
          onConfirm={confirmDelete}
          onCancel={() => setConfirming(false)}
        >
          ستُحذف خطة {formatSemester(plan.target_semester)} المحفوظة في {formatDate(plan.created_at)} نهائياً، ولا يمكن
          استعادتها.
        </ConfirmDialog>
      )}
    </>
  )
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900 tabular-nums">{children}</dd>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="جارٍ تحميل الخطة">
      <div className="mb-5 border-b border-gray-200 pb-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-3 h-3 w-64" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Card className="space-y-3 p-5 lg:col-span-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </Card>
        <Card className="space-y-3 p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
        </Card>
      </div>
    </div>
  )
}
