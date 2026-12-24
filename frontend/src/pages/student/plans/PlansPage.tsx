import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import type { StudyPlan } from '../../../api/types'
import { QueryError } from '../../../components/QueryError'
import { buttonClasses, Card, EmptyState, PageHeader, Skeleton, Table, Td, Th } from '../../../components/ui'
import { formatDate, formatSemester } from '../../../lib/format'
import { termLabels } from '../../../lib/terms'
import { usePlans } from '../../../queries/plans'

const newPlanLink = (
  <Link to="/plans/new" className={buttonClasses({ size: 'sm' })}>
    <Plus className="size-4" aria-hidden="true" />
    خطة جديدة
  </Link>
)

export function PlansPage() {
  const plans = usePlans()

  function renderBody() {
    if (plans.isError) {
      return (
        <QueryError
          error={plans.error}
          onRetry={() => void plans.refetch()}
          retrying={plans.isFetching}
          title="تعذّر تحميل الخطط المحفوظة"
        />
      )
    }
    if (!plans.data) return <ListSkeleton />
    if (plans.data.length === 0) {
      return (
        <EmptyState
          title="لا توجد خطط محفوظة"
          description="تظهر هنا الخطط التي تحفظها للفصول القادمة مع مقرراتها وساعاتها."
          action={newPlanLink}
        />
      )
    }
    return <PlansTable plans={plans.data} />
  }

  return (
    <>
      <PageHeader
        title="الخطة الدراسية"
        description="خططك المحفوظة للفصول القادمة، من الأحدث إلى الأقدم."
        actions={plans.data?.length === 0 ? undefined : newPlanLink}
      />
      <Card>{renderBody()}</Card>
    </>
  )
}

function PlansTable({ plans }: { plans: StudyPlan[] }) {
  const navigate = useNavigate()
  return (
    <Table className="min-w-[640px]" aria-label="الخطط المحفوظة">
      <thead>
        <tr>
          <Th>الفصل المستهدف</Th>
          <Th className="w-32">نوع الفصل</Th>
          <Th className="w-44">تاريخ الحفظ</Th>
          <Th numeric className="w-28">
            عدد المقررات
          </Th>
          <Th numeric className="w-40">
            الساعات
          </Th>
        </tr>
      </thead>
      <tbody>
        {plans.map((plan) => (
          <tr
            key={plan.id}
            onClick={() => navigate(`/plans/${plan.id}`)}
            className="cursor-pointer transition-colors hover:bg-gray-50"
          >
            <Td>
              <Link
                to={`/plans/${plan.id}`}
                onClick={(event) => event.stopPropagation()}
                className="font-medium text-gray-900 hover:text-primary-700 hover:underline"
              >
                {formatSemester(plan.target_semester)}
              </Link>
            </Td>
            <Td>{termLabels[plan.term]}</Td>
            <Td className="whitespace-nowrap tabular-nums">{formatDate(plan.created_at)}</Td>
            <Td numeric>{plan.courses.length}</Td>
            <Td numeric>
              {plan.total_credit_hours}{' '}
              <span className="text-gray-500">
                {plan.total_credit_hours > plan.max_credit_hours
                  ? `(الحد حالياً ${plan.max_credit_hours})`
                  : `من ${plan.max_credit_hours}`}
              </span>
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-gray-100" aria-busy="true" aria-label="جارٍ تحميل الخطط">
      <div className="h-9 bg-gray-50" />
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex items-center gap-6 px-4 py-3">
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-16" />
        </div>
      ))}
    </div>
  )
}
