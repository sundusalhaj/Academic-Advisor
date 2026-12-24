import { CalendarDays, ChevronLeft, Circle, CircleCheck, ListChecks, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/auth-context'
import { QueryError } from '../../components/QueryError'
import { Badge, Card, CardHeader, PageHeader, Skeleton } from '../../components/ui'
import { cn } from '../../lib/cn'
import { formatAcademicYear, formatDate, formatHourCount, formatSemester } from '../../lib/format'
import { usePlans } from '../../queries/plans'
import { useStudentCourses } from '../../queries/student'
import { summarize } from './profile/completed-courses'

const NOT_SET = 'غير محدد'

export function DashboardPage() {
  const { user } = useAuth()
  const records = useStudentCourses()
  const plans = usePlans()
  const profile = user?.profile
  if (!user || !profile) return null

  const rows: { label: string; value: string; numeric?: boolean; ltr?: boolean }[] = [
    { label: 'الرقم الجامعي', value: profile.university_id, numeric: true, ltr: true },
    { label: 'الاسم الكامل', value: profile.full_name },
    { label: 'السنة الدراسية', value: formatAcademicYear(profile.academic_year) },
    { label: 'المعدل التراكمي', value: profile.gpa !== null ? profile.gpa.toFixed(2) : NOT_SET, numeric: true },
    { label: 'الاختصاص', value: profile.specialization?.name ?? NOT_SET },
    { label: 'المسار المهني', value: profile.career_path?.name ?? NOT_SET },
    { label: 'البريد الإلكتروني', value: user.email ?? NOT_SET, ltr: user.email !== null },
    { label: 'تاريخ إنشاء الحساب', value: formatDate(user.created_at), numeric: true },
  ]

  const summary = records.data ? summarize(records.data.map((record) => ({ ...record.course, status: record.status }))) : null

  const checklist: ChecklistItemProps[] = [
    {
      label: 'المعدل التراكمي مُدخل',
      done: profile.gpa !== null,
      detail: profile.gpa !== null ? <span className="tabular-nums">{profile.gpa.toFixed(2)} من 4.00</span> : 'يحدد الحد الأعلى للساعات في الفصل',
      to: '/profile',
      action: profile.gpa !== null ? 'تعديل' : 'إدخال المعدل',
    },
    {
      label: 'الاختصاص محدد',
      done: profile.specialization !== null,
      detail: profile.specialization?.name ?? 'يحدد مقررات خطتك الدراسية',
      to: '/profile',
      action: profile.specialization ? 'تعديل' : 'تحديد الاختصاص',
    },
    {
      label: 'المقررات المنجزة مُدخلة',
      done: records.data ? records.data.length > 0 : null,
      detail: records.data
        ? records.data.length > 0
          ? `عدد المقررات المسجلة: ${records.data.length}`
          : 'تُبنى عليها المقررات المقترحة لك'
        : null,
      to: '/profile/courses',
      action: records.data && records.data.length > 0 ? 'تعديل' : 'إدخال المقررات',
    },
  ]
  const latestPlan = plans.data?.[0]
  const doneCount = checklist.filter((item) => item.done).length

  return (
    <>
      <PageHeader title="الرئيسية" description={`مرحباً ${profile.full_name}.`} />

      <div className="mb-5 grid items-start gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="اكتمال الملف الأكاديمي"
            description="تعتمد المقررات المقترحة والخطط الدراسية على هذه البيانات."
            actions={
              <Badge variant={doneCount === checklist.length ? 'success' : 'warning'}>
                <span className="tabular-nums">
                  {doneCount} من {checklist.length}
                </span>
              </Badge>
            }
          />
          {records.isError ? (
            <QueryError
              error={records.error}
              onRetry={() => void records.refetch()}
              retrying={records.isFetching}
              title="تعذّر تحميل المقررات المنجزة"
              className="py-6"
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {checklist.map((item) => (
                <ChecklistItem key={item.label} {...item} />
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="الإنجاز الدراسي" description="حسب المقررات المنجزة المسجلة." />
          <dl className="divide-y divide-gray-100 text-[13px]">
            <StatRow label="الساعات المنجزة" value={summary?.passedHours} />
            <StatRow label="المقررات الناجحة" value={summary?.passedCount} />
            <StatRow label="المقررات الراسبة" value={summary?.failedCount} />
          </dl>
          <div className="border-t border-gray-200 px-5 py-2.5">
            <Link
              to="/profile/courses"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-primary-700 hover:underline"
            >
              إدارة المقررات المنجزة
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </div>

      <Card className="mb-5">
        <CardHeader title="التخطيط للفصل القادم" />
        <ul className="divide-y divide-gray-100">
          <PlanningItem
            icon={ListChecks}
            label="المقررات التالية"
            detail="المقررات التي استوفيت متطلباتها السابقة، مرتبة بحسب الأولوية."
            to="/recommendations"
            action="عرض المقررات"
          />
          <PlanningItem
            icon={CalendarDays}
            label="الخطة الدراسية"
            detail={
              latestPlan
                ? `آخر خطة محفوظة: ${formatSemester(latestPlan.target_semester)}، ${formatHourCount(latestPlan.total_credit_hours)}، بتاريخ ${formatDate(latestPlan.created_at)}.`
                : 'اختيار مقررات الفصل القادم ضمن الحد الأعلى للساعات وحفظها.'
            }
            to={latestPlan ? '/plans' : '/plans/new'}
            action={latestPlan ? 'عرض الخطط' : 'إنشاء خطة'}
          />
        </ul>
      </Card>

      <Card>
        <CardHeader
          title="بيانات الطالب"
          description="البيانات المسجلة في النظام."
          actions={<Badge variant="success">حساب مفعّل</Badge>}
        />
        <dl className="divide-y divide-gray-100">
          {rows.map((row) => (
            <div key={row.label} className="grid gap-1 px-5 py-2.5 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4">
              <dt className="text-[13px] text-gray-500">{row.label}</dt>
              <dd
                className={cn(
                  'text-[13px] font-medium',
                  row.value === NOT_SET ? 'text-gray-400' : 'text-gray-900',
                  row.numeric && 'tabular-nums',
                )}
              >
                {row.ltr ? <span dir="ltr">{row.value}</span> : row.value}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  )
}

interface ChecklistItemProps {
  label: string
  done: boolean | null
  detail: ReactNode
  to: string
  action: string
}

function ChecklistItem({ label, done, detail, to, action }: ChecklistItemProps) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      {done === null ? (
        <Skeleton className="size-4 rounded-full" />
      ) : done ? (
        <CircleCheck className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />
      ) : (
        <Circle className="size-4 shrink-0 text-gray-400" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-gray-900">
          {label}
          {done !== null && <span className="sr-only">{done ? ' (مكتمل)' : ' (غير مكتمل)'}</span>}
        </p>
        {done === null ? (
          <Skeleton className="mt-1 h-3 w-32" />
        ) : (
          <p className="text-xs text-gray-500">{detail}</p>
        )}
      </div>
      <Link
        to={to}
        className={cn(
          'inline-flex shrink-0 items-center gap-1 text-[13px] font-medium hover:underline',
          done ? 'text-gray-600' : 'text-primary-700',
        )}
      >
        {action}
        <ChevronLeft className="size-4" aria-hidden="true" />
      </Link>
    </li>
  )
}

interface PlanningItemProps {
  icon: LucideIcon
  label: string
  detail: string
  to: string
  action: string
}

function PlanningItem({ icon: Icon, label, detail, to, action }: PlanningItemProps) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <Icon className="size-4 shrink-0 text-primary-700" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-500">{detail}</p>
      </div>
      <Link
        to={to}
        className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary-700 hover:underline"
      >
        {action}
        <ChevronLeft className="size-4" aria-hidden="true" />
      </Link>
    </li>
  )
}

function StatRow({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-base font-semibold text-gray-900 tabular-nums">
        {value === undefined ? <Skeleton className="h-4 w-8" /> : value}
      </dd>
    </div>
  )
}
